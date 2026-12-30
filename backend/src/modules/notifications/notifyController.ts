import type { Request, Response } from 'express';
import { NotificationService } from './notifyService.js';
import { asyncHandler, notFound } from '../../utils/AppError.js';
import { currentUser } from '../../middlewares/authMiddleware.js';

export class NotificationController {
    static getNotifications = asyncHandler(async (req: Request, res: Response) => {
        const notifications = await NotificationService.getUserNotifications(currentUser(req).id);
        res.json(notifications);
    });

    static markAsRead = asyncHandler(async (req: Request, res: Response) => {
        const updated = await NotificationService.markAsRead(req.params.id as string, currentUser(req).id);
        if (!updated) throw notFound('Notification not found');
        res.json({ success: true });
    });

    static deleteNotification = asyncHandler(async (req: Request, res: Response) => {
        const deleted = await NotificationService.deleteNotification(req.params.id as string, currentUser(req).id);
        if (!deleted) throw notFound('Notification not found');
        res.json({ message: 'Notification deleted' });
    });
}
