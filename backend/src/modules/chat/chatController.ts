import type { Request, Response } from 'express';
import { ChatService } from './chatService.js';
import { asyncHandler } from '../../utils/AppError.js';
import { currentUser } from '../../middlewares/authMiddleware.js';
import { emitToChat, notifyChatRecipient } from '../../socket/index.js';
import logger from '../../config/logger.js';

export class ChatController {
    static getChats = asyncHandler(async (req: Request, res: Response) => {
        const actor = currentUser(req);
        const chats = await ChatService.getUserChats(actor.id, actor.role);
        res.json(chats);
    });

    static getChatById = asyncHandler(async (req: Request, res: Response) => {
        const chat = await ChatService.getChatById(req.params.id as string, currentUser(req));
        res.json(chat);
    });

    static createChat = asyncHandler(async (req: Request, res: Response) => {
        const actor = currentUser(req);
        const { productId } = req.body as { productId: string };
        const chat = await ChatService.createChat(actor.id, productId);
        res.status(201).json(chat);
    });

    static getMessages = asyncHandler(async (req: Request, res: Response) => {
        const messages = await ChatService.getChatMessages(
            req.params.id as string,
            currentUser(req)
        );
        res.json(messages);
    });

    static sendMessage = asyncHandler(async (req: Request, res: Response) => {
        const actor = currentUser(req);
        const chatId = req.params.id as string;
        const body = req.body as {
            content: string;
            type?: 'TEXT' | 'OFFER' | 'CONTRACT';
            offerPrice?: number;
            offerQuantity?: number;
        };

        // Ownership is checked before the message row is created.
        await ChatService.assertAccess(chatId, actor);

        const message = await ChatService.sendMessage(chatId, actor.id, body.content, {
            ...(body.type !== undefined ? { type: body.type } : {}),
            ...(body.offerPrice !== undefined ? { offerPrice: body.offerPrice } : {}),
            ...(body.offerQuantity !== undefined ? { offerQuantity: body.offerQuantity } : {}),
        });

        // Push the message to both participants in real time (socket clients).
        emitToChat(chatId, 'receive_message', message);

        // REST sends must badge the recipient too — previously only the socket
        // path created notifications, so REST-originated messages produced no badge.
        try {
            await notifyChatRecipient(chatId, actor.id);
        } catch (error) {
            logger.warn(`Failed to notify chat recipient: ${error}`);
        }

        res.status(201).json(message);
    });
}
