import { Role } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { forbidden, notFound } from '../../utils/AppError.js';
import type { TokenPayload } from '../../utils/jwt.js';

const CHAT_INCLUDE = {
    product: {
        include: {
            farmer: { select: { id: true, name: true, email: true } },
        },
    },
    customer: { select: { id: true, name: true, email: true } },
} as const;

export class ChatService {
    /** Every chat the user participates in, as buyer or as the product's farmer. */
    static async getUserChats(userId: string, role: Role) {
        const where = role === Role.FARMER
            ? { product: { farmerId: userId } }
            : role === Role.ADMIN
                ? {}
                : { customerId: userId };

        return prisma.chat.findMany({
            where,
            include: {
                ...CHAT_INCLUDE,
                messages: { orderBy: { createdAt: 'desc' }, take: 1 },
            },
            orderBy: { createdAt: 'desc' },
            take: 100,
        });
    }

    /** Loads a chat and verifies the caller is the buyer, the farmer, or an admin. */
    static async assertAccess(chatId: string, actor: TokenPayload) {
        const chat = await prisma.chat.findUnique({
            where: { id: chatId },
            include: { product: { select: { farmerId: true } } },
        });
        if (!chat) throw notFound('Chat not found');

        const isParticipant = chat.customerId === actor.id || chat.product.farmerId === actor.id;
        if (actor.role !== Role.ADMIN && !isParticipant) {
            throw forbidden('You are not a participant in this chat');
        }
        return chat;
    }

    static async getChatById(chatId: string, actor: TokenPayload) {
        await ChatService.assertAccess(chatId, actor);
        return prisma.chat.findUnique({ where: { id: chatId }, include: CHAT_INCLUDE });
    }

    static async createChat(customerId: string, productId: string) {
        const product = await prisma.product.findUnique({ where: { id: productId } });
        if (!product) throw notFound('Product not found');
        if (product.farmerId === customerId) throw forbidden('You cannot start a chat with yourself');

        const existing = await prisma.chat.findFirst({ where: { customerId, productId }, include: CHAT_INCLUDE });
        if (existing) return existing;

        return prisma.chat.create({
            data: { customerId, productId },
            include: CHAT_INCLUDE,
        });
    }

    static async getChatMessages(chatId: string, actor: TokenPayload) {
        await ChatService.assertAccess(chatId, actor);
        return prisma.message.findMany({
            where: { chatId },
            include: { sender: { select: { id: true, name: true, email: true } } },
            orderBy: { createdAt: 'asc' },
            take: 500,
        });
    }

    static async sendMessage(
        chatId: string,
        senderId: string,
        content: string,
        extra?: { type?: 'TEXT' | 'OFFER' | 'CONTRACT'; offerPrice?: number; offerQuantity?: number }
    ) {
        return prisma.message.create({
            data: {
                chatId,
                senderId,
                content,
                ...(extra?.type ? { type: extra.type } : {}),
                ...(extra?.offerPrice !== undefined ? { offerPrice: extra.offerPrice } : {}),
                ...(extra?.offerQuantity !== undefined ? { offerQuantity: extra.offerQuantity } : {}),
            },
            include: { sender: { select: { id: true, name: true, email: true } } },
        });
    }
}
