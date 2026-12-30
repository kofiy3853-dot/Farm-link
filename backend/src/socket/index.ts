import { Server, type Socket } from 'socket.io';
import type http from 'http';
import { Role, type Message } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { verifyToken } from '../utils/jwt.js';
import logger from '../config/logger.js';

interface SocketUser {
    id: string;
    role: Role;
}

interface SendMessagePayload {
    chatId?: string;
    content?: string;
    type?: 'TEXT' | 'OFFER' | 'CONTRACT';
    offerPrice?: number;
    offerQuantity?: number;
}

interface RespondOfferPayload {
    messageId?: unknown;
    accepted?: unknown;
}

/** Acknowledgement returned to the client for socket actions. */
type AckResult = { ok: boolean; error?: string };
type AckCallback = (result: AckResult) => void;

type PersistResult = { ok: true; message: Message } | { ok: false; error: string };

const MESSAGE_TYPES = ['TEXT', 'OFFER', 'CONTRACT'];

let io: Server | undefined;

const userRoom = (userId: string) => `user:${userId}`;
const orderRoom = (orderId: string) => `order:${orderId}`;
const chatRoom = (chatId: string) => `chat:${chatId}`;

function stripPrefix(value: string, prefix: string): string {
    return value.startsWith(prefix) ? value.slice(prefix.length) : value;
}

async function canAccessOrder(user: SocketUser, orderId: string): Promise<boolean> {
    if (user.role === Role.ADMIN) return true;
    const order = await prisma.order.findUnique({
        where: { id: orderId },
        select: { customerId: true, product: { select: { farmerId: true } } },
    });
    if (!order) return false;
    return order.customerId === user.id || order.product.farmerId === user.id;
}

async function canAccessChat(user: SocketUser, chatId: string): Promise<boolean> {
    if (user.role === Role.ADMIN) return true;
    const chat = await prisma.chat.findUnique({
        where: { id: chatId },
        select: { customerId: true, product: { select: { farmerId: true } } },
    });
    if (!chat) return false;
    return chat.customerId === user.id || chat.product.farmerId === user.id;
}

/**
 * Create an in-app notification for the other participant of a chat and push
 * it to their user room in real time. Shared by the socket and REST paths so
 * both produce the same badge updates.
 */
export async function notifyChatRecipient(chatId: string, senderId: string): Promise<void> {
    const chat = await prisma.chat.findUnique({
        where: { id: chatId },
        select: {
            customerId: true,
            product: { select: { farmerId: true, name: true } },
        },
    });
    if (!chat) return;

    const recipientId = chat.customerId === senderId ? chat.product.farmerId : chat.customerId;
    if (recipientId === senderId) return;

    const notification = await prisma.notification.create({
        data: {
            userId: recipientId,
            type: 'chat',
            message: `New message about ${chat.product.name}`,
        },
    });
    io?.to(userRoom(recipientId)).emit('notification', notification);
}

async function persistMessage(socket: Socket, payload: SendMessagePayload): Promise<PersistResult> {
    const user = (socket.data as { user?: SocketUser }).user;
    if (!user) return { ok: false, error: 'Not authenticated.' };

    const chatId = typeof payload?.chatId === 'string' ? payload.chatId : '';
    const content = typeof payload?.content === 'string' ? payload.content.trim() : '';
    if (!chatId) return { ok: false, error: 'Missing conversation id.' };
    if (!content) return { ok: false, error: 'Message cannot be empty.' };
    if (content.length > 5000) return { ok: false, error: 'Message is too long (max 5000 characters).' };
    if (payload.type !== undefined && !MESSAGE_TYPES.includes(payload.type)) {
        return { ok: false, error: 'Invalid message type.' };
    }
    if (payload.offerPrice !== undefined && (!Number.isFinite(payload.offerPrice) || payload.offerPrice <= 0)) {
        return { ok: false, error: 'Offer price must be greater than zero.' };
    }
    if (payload.offerQuantity !== undefined && (!Number.isInteger(payload.offerQuantity) || payload.offerQuantity <= 0)) {
        return { ok: false, error: 'Offer quantity must be a whole number greater than zero.' };
    }
    // Same participant check as the REST routes — never trust the client.
    if (!(await canAccessChat(user, chatId))) {
        return { ok: false, error: 'You are not a participant in this conversation.' };
    }

    const message = await prisma.message.create({
        data: {
            chatId,
            senderId: user.id,
            content,
            ...(payload.type ? { type: payload.type } : {}),
            ...(payload.offerPrice !== undefined ? { offerPrice: payload.offerPrice } : {}),
            ...(payload.offerQuantity !== undefined ? { offerQuantity: payload.offerQuantity } : {}),
        },
        include: { sender: { select: { id: true, name: true } } },
    });

    io?.to(chatRoom(chatId)).emit('receive_message', message);

    // Notify the other participant so their inbox updates even when the chat is closed.
    try {
        await notifyChatRecipient(chatId, user.id);
    } catch (error) {
        logger.warn(`Failed to notify chat recipient: ${error}`);
    }

    return { ok: true, message };
}

/**
 * Records an accept/decline on an OFFER message. `Message.isAccepted` was
 * previously never written by any endpoint — the UI faked it in local state,
 * so a reload (or the other party's device) showed the offer as pending again.
 */
async function respondToOffer(user: SocketUser, payload: RespondOfferPayload): Promise<AckResult> {
    const messageId = typeof payload?.messageId === 'string' ? payload.messageId : '';
    if (!messageId || typeof payload?.accepted !== 'boolean') {
        return { ok: false, error: 'Invalid offer response.' };
    }
    const accepted = payload.accepted;

    const offer = await prisma.message.findUnique({
        where: { id: messageId },
        select: {
            id: true, chatId: true, senderId: true, type: true,
            isAccepted: true, offerPrice: true, offerQuantity: true,
        },
    });
    if (!offer || offer.type !== 'OFFER') return { ok: false, error: 'Offer not found.' };
    if (offer.senderId === user.id) return { ok: false, error: 'You cannot respond to your own offer.' };
    if (!(await canAccessChat(user, offer.chatId))) {
        return { ok: false, error: 'You are not a participant in this conversation.' };
    }

    // First response wins: only flips isAccepted while it is still unanswered.
    // NOTE: on Prisma+MongoDB the field is *absent* until first written, and
    // `isAccepted: null` only matches an explicit BSON null — `isSet: false`
    // is the filter that matches "never answered".
    const guard = await prisma.message.updateMany({
        where: { id: messageId, isAccepted: { isSet: false } },
        data: { isAccepted: accepted },
    });
    if (guard.count === 0) return { ok: false, error: 'This offer has already been answered.' };

    const terms = offer.offerQuantity !== null && offer.offerPrice !== null
        ? `${offer.offerQuantity} MT at GH₵${offer.offerPrice}/MT`
        : 'the proposed terms';

    const responseMessage = await prisma.message.create({
        data: {
            chatId: offer.chatId,
            senderId: user.id,
            type: accepted ? 'CONTRACT' : 'TEXT',
            content: accepted
                ? `Offer accepted: ${terms}.`
                : 'Counter-offer declined. Let us discuss revised terms.',
            ...(accepted && offer.offerPrice !== null ? { offerPrice: offer.offerPrice } : {}),
            ...(accepted && offer.offerQuantity !== null ? { offerQuantity: offer.offerQuantity } : {}),
        },
        include: { sender: { select: { id: true, name: true } } },
    });

    io?.to(chatRoom(offer.chatId)).emit('offer_updated', {
        messageId: offer.id,
        isAccepted: accepted,
        respondedBy: user.id,
    });
    io?.to(chatRoom(offer.chatId)).emit('receive_message', responseMessage);

    try {
        await notifyChatRecipient(offer.chatId, user.id);
    } catch (error) {
        logger.warn(`Failed to notify chat recipient after offer response: ${error}`);
    }

    return { ok: true };
}

export function initSocket(server: http.Server): Server {
    io = new Server(server, {
        cors: {
            origin: env.allowedOrigins,
            credentials: true,
            methods: ['GET', 'POST'],
        },
    });

    // Authenticate every connection. Previously a client could claim any userId.
    io.use((socket, next) => {
        const authToken = socket.handshake.auth?.token;
        const header = socket.handshake.headers.authorization;
        const token =
            typeof authToken === 'string' && authToken.length > 0
                ? authToken
                : typeof header === 'string' && header.startsWith('Bearer ')
                    ? header.slice(7)
                    : null;

        const decoded = token ? verifyToken(token) : null;
        if (!decoded) return next(new Error('Unauthorized'));

        socket.data.user = { id: decoded.id, role: decoded.role };
        return next();
    });

    io.on('connection', (socket) => {
        const user = socket.data.user as SocketUser;
        socket.join(userRoom(user.id));
        logger.info(`Socket connected: ${socket.id} (user ${user.id})`);

        socket.on('joinRoom', async (roomId: unknown) => {
            if (typeof roomId !== 'string' || roomId.length === 0) return;
            const orderId = stripPrefix(roomId, 'order:');
            if (!(await canAccessOrder(user, orderId))) return;
            await socket.join(orderRoom(orderId));
        });

        socket.on('join_chat', async (chatId: unknown) => {
            if (typeof chatId !== 'string' || chatId.length === 0) return;
            const id = stripPrefix(chatId, 'chat:');
            if (!(await canAccessChat(user, id))) return;
            await socket.join(chatRoom(id));
        });

        // Legacy event kept for old clients; identity always comes from the token.
        socket.on('register', () => {
            void socket.join(userRoom(user.id));
        });

        socket.on('send_message', (data: SendMessagePayload, ack?: unknown) => {
            const reply = typeof ack === 'function' ? (ack as AckCallback) : null;
            void persistMessage(socket, data ?? {})
                .then((result) => reply?.(result.ok ? { ok: true } : { ok: false, error: result.error }))
                .catch((error) => {
                    logger.warn(`Failed to persist socket message: ${error}`);
                    reply?.({ ok: false, error: 'Message could not be sent.' });
                });
        });

        socket.on('respond_offer', (data: RespondOfferPayload, ack?: unknown) => {
            const reply = typeof ack === 'function' ? (ack as AckCallback) : null;
            void respondToOffer(user, data ?? {})
                .then((result) => reply?.(result))
                .catch((error) => {
                    logger.warn(`Failed to respond to offer: ${error}`);
                    reply?.({ ok: false, error: 'Could not record your response.' });
                });
        });

        socket.on('disconnect', () => {
            logger.info(`Socket disconnected: ${socket.id}`);
        });
    });

    return io;
}

export const getIO = (): Server => {
    if (!io) {
        throw new Error('Socket.io not initialized. Call initSocket(server) first.');
    }
    return io;
};

/** Emit an event to a single authenticated user's room. */
export function emitToUser(userId: string, event: string, payload: unknown): void {
    io?.to(userRoom(userId)).emit(event, payload);
}

/** Emit an event to everyone authorised to watch an order (buyer, farmer, admin). */
export function emitToOrder(orderId: string, event: string, payload: unknown): void {
    io?.to(orderRoom(orderId)).emit(event, payload);
}

/** Emit an event to the two participants of a chat. */
export function emitToChat(chatId: string, event: string, payload: unknown): void {
    io?.to(chatRoom(chatId)).emit(event, payload);
}
