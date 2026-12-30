import { prisma } from "../../config/prisma.js";

export class NotificationService {
    static async getUserNotifications(userId: string) {
        return prisma.notification.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' },
            take: 100,
        });
    }

    /** Returns false when the notification does not exist or belongs to someone else. */
    static async markAsRead(id: string, userId: string) {
        const result = await prisma.notification.updateMany({
            where: { id, userId },
            data: { isRead: true },
        });
        return result.count > 0;
    }

    static async deleteNotification(id: string, userId: string) {
        const result = await prisma.notification.deleteMany({ where: { id, userId } });
        return result.count > 0;
    }

    static async createNotification(userId: string, type: string, message: string) {
        return prisma.notification.create({
            data: { userId, type, message },
        });
    }
}
