import type { Request, Response } from 'express';
import { Role } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { asyncHandler, badRequest, conflict, notFound } from '../../utils/AppError.js';
import { getPaginationParams } from '../../utils/pagination.js';
import {
    DEFAULT_SETTINGS,
    getSettings as getPlatformSettings,
    updateSettings as persistPlatformSettings,
    type PlatformSettings,
} from '../../config/platformSettings.js';

export class AdminController {
    static getDashboardStats = asyncHandler(async (_req: Request, res: Response) => {
        const [totalUsers, totalFarmers, totalProducts, totalOrders, recentUsers, recentOrders] =
            await Promise.all([
                prisma.user.count(),
                prisma.user.count({ where: { role: Role.FARMER } }),
                prisma.product.count(),
                prisma.order.count(),
                prisma.user.findMany({
                    take: 5,
                    orderBy: { createdAt: 'desc' },
                    select: { id: true, name: true, email: true, role: true, createdAt: true },
                }),
                prisma.order.findMany({
                    take: 5,
                    orderBy: { createdAt: 'desc' },
                    include: {
                        customer: { select: { name: true } },
                        product: { select: { name: true, price: true } },
                    },
                }),
            ]);

        res.json({
            stats: { totalUsers, totalFarmers, totalProducts, totalOrders },
            recentUsers,
            recentOrders,
        });
    });

    static getAllUsers = asyncHandler(async (req: Request, res: Response) => {
        const { skip, limit } = getPaginationParams(
            Number(req.query.page) || 1,
            Number(req.query.limit) || 100
        );

        const [users, total] = await Promise.all([
            prisma.user.findMany({
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
                select: { id: true, name: true, email: true, role: true, createdAt: true },
            }),
            prisma.user.count(),
        ]);

        res.json({ data: users, total, limit });
    });

    static updateUserRole = asyncHandler(async (req: Request, res: Response) => {
        const id = req.params.id as string;
        const { role } = req.body as { role: Role };

        if (id === req.user?.id) {
            throw badRequest('You cannot change your own role');
        }

        const target = await prisma.user.findUnique({ where: { id }, select: { role: true } });
        if (!target) throw notFound('User not found');

        // Never leave the platform without an administrator.
        if (target.role === Role.ADMIN && role !== Role.ADMIN) {
            const adminCount = await prisma.user.count({ where: { role: Role.ADMIN } });
            if (adminCount <= 1) throw conflict('Cannot demote the last administrator');
        }

        const updatedUser = await prisma.user.update({
            where: { id },
            data: { role },
            select: { id: true, name: true, email: true, role: true },
        });

        res.json(updatedUser);
    });

    static deleteUser = asyncHandler(async (req: Request, res: Response) => {
        const id = req.params.id as string;
        if (id === req.user?.id) throw badRequest('You cannot delete your own account');

        const target = await prisma.user.findUnique({ where: { id }, select: { role: true } });
        if (!target) throw notFound('User not found');
        if (target.role === Role.ADMIN) {
            const adminCount = await prisma.user.count({ where: { role: Role.ADMIN } });
            if (adminCount <= 1) throw conflict('Cannot delete the last administrator');
        }

        await prisma.$transaction(async (tx) => {
            // Un-link relations that do not cascade.
            await tx.deliveryRoute.updateMany({ where: { driverId: id }, data: { driverId: null } });

            const vehicles = await tx.vehicle.findMany({ where: { ownerId: id }, select: { id: true } });
            const vehicleIds = vehicles.map((v) => v.id);
            if (vehicleIds.length > 0) {
                await tx.deliveryRoute.updateMany({
                    where: { vehicleId: { in: vehicleIds } },
                    data: { vehicleId: null },
                });
            }

            await tx.dispute.deleteMany({ where: { raisedById: id } });
            await tx.warehouseInventory.deleteMany({ where: { ownerId: id } });
            await tx.warehouse.deleteMany({ where: { managerId: id } });

            await tx.user.delete({ where: { id } });
        });

        res.json({ message: 'User successfully deleted' });
    });

    static getAllProducts = asyncHandler(async (req: Request, res: Response) => {
        const { skip, limit } = getPaginationParams(
            Number(req.query.page) || 1,
            Number(req.query.limit) || 100
        );

        const [products, total] = await Promise.all([
            prisma.product.findMany({
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
                include: { farmer: { select: { name: true, email: true } } },
            }),
            prisma.product.count(),
        ]);

        res.json({ data: products, total, limit });
    });

    static deleteProduct = asyncHandler(async (req: Request, res: Response) => {
        const id = req.params.id as string;

        const product = await prisma.product.findUnique({ where: { id }, select: { id: true } });
        if (!product) throw notFound('Product not found');

        const activeOrders = await prisma.order.count({
            where: {
                productId: id,
                status: { in: ['pending', 'processing', 'packed', 'shipped', 'delivered', 'disputed'] },
            },
        });
        if (activeOrders > 0) {
            throw conflict('This product has active orders and cannot be deleted');
        }

        await prisma.product.delete({ where: { id } });
        res.json({ message: 'Product successfully deleted' });
    });

    static getFinanceStats = asyncHandler(async (_req: Request, res: Response) => {
        const completedOrders = await prisma.order.findMany({
            where: { status: 'completed' },
            orderBy: { createdAt: 'desc' },
            include: {
                customer: { select: { name: true, email: true } },
                product: {
                    select: {
                        name: true,
                        price: true,
                        category: true,
                        farmer: { select: { name: true } },
                    },
                },
            },
        });

        // Commission rate comes from the admin-configured `platformFee`
        // (a percentage) rather than a hardcoded constant.
        const commissionRate = (Number(getPlatformSettings().platformFee) || 0) / 100;
        const totalPlatformVolume = completedOrders.reduce(
            (sum, order) => sum + order.totalprice,
            0
        );
        const totalCommission = totalPlatformVolume * commissionRate;

        res.json({
            stats: {
                totalPlatformVolume,
                totalCommission,
                farmerEarnings: totalPlatformVolume - totalCommission,
                transactionCount: completedOrders.length,
            },
            recentTransactions: completedOrders.slice(0, 50),
        });
    });

    static getLogisticsStats = asyncHandler(async (_req: Request, res: Response) => {
        const [statusGroups, activeDeliveries, recentCompleted] = await Promise.all([
            prisma.order.groupBy({ by: ['status'], _count: { _all: true } }),
            prisma.order.findMany({
                where: { status: { in: ['processing', 'packed', 'shipped'] } },
                orderBy: { createdAt: 'desc' },
                take: 100,
                include: {
                    customer: { select: { name: true, email: true } },
                    product: {
                        select: {
                            name: true,
                            category: true,
                            farmer: { select: { name: true, email: true } },
                        },
                    },
                },
            }),
            prisma.order.findMany({
                where: { status: 'delivered' },
                orderBy: { updatedAt: 'desc' },
                take: 10,
                include: {
                    customer: { select: { name: true } },
                    product: { select: { name: true, category: true } },
                },
            }),
        ]);

        const stats: Record<string, number> = {};
        for (const group of statusGroups) {
            stats[group.status] = group._count._all;
        }

        res.json({ stats, activeDeliveries, recentCompleted });
    });

    static getComplianceStats = asyncHandler(async (_req: Request, res: Response) => {
        const [unverifiedUsers, products] = await Promise.all([
            prisma.user.findMany({
                where: { isVerified: false },
                orderBy: { createdAt: 'desc' },
                take: 100,
                select: { id: true, name: true, email: true, role: true, createdAt: true },
            }),
            prisma.product.findMany({
                orderBy: { price: 'desc' },
                take: 200,
                include: { farmer: { select: { name: true, email: true } } },
            }),
        ]);

        // Factual flagging: compare each listing with its category average.
        const categoryTotals = new Map<string, { sum: number; count: number }>();
        for (const product of products) {
            const key = String(product.category);
            const entry = categoryTotals.get(key) ?? { sum: 0, count: 0 };
            entry.sum += product.price;
            entry.count += 1;
            categoryTotals.set(key, entry);
        }

        const flaggedListings = products
            .filter((product) => {
                const totals = categoryTotals.get(String(product.category));
                if (!totals || totals.count < 2) return false;
                const average = totals.sum / totals.count;
                return average > 0 && product.price > average * 3;
            })
            .slice(0, 25)
            .map((product) => ({
                id: product.id,
                name: product.name,
                price: product.price,
                category: String(product.category),
                farmer: product.farmer,
                createdAt: product.createdAt,
                issue: 'Price is more than 3x the category average',
            }));

        res.json({
            stats: {
                pendingKYC: unverifiedUsers.length,
                activeFlags: flaggedListings.length,
                securityLevel: flaggedListings.length > 0 ? 'Elevated' : 'Normal',
            },
            flaggedUsers: unverifiedUsers.map((user) => ({
                ...user,
                issue: 'Identity not verified',
            })),
            flaggedListings,
        });
    });

    static getAnalytics = asyncHandler(async (_req: Request, res: Response) => {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const recentOrders = await prisma.order.findMany({
            where: { createdAt: { gte: thirtyDaysAgo } },
            include: { product: { select: { category: true } } },
            orderBy: { createdAt: 'asc' },
        });

        const dailyRevenue = new Map<string, number>();
        const categoryDistribution = new Map<string, number>();

        for (const order of recentOrders) {
            const dateKey = order.createdAt.toISOString().split('T')[0] ?? 'UNKNOWN';
            dailyRevenue.set(dateKey, (dailyRevenue.get(dateKey) ?? 0) + (order.totalprice || 0));

            const category = String(order.product?.category ?? 'UNKNOWN');
            categoryDistribution.set(category, (categoryDistribution.get(category) ?? 0) + 1);
        }

        res.json({
            revenueTrend: Array.from(dailyRevenue.entries())
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([date, revenue]) => ({ date, revenue })),
            productCategories: Array.from(categoryDistribution.entries()).map(([name, value]) => ({
                name,
                value,
            })),
            totalOrdersLast30Days: recentOrders.length,
        });
    });

    static getCommunications = asyncHandler(async (_req: Request, res: Response) => {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        const [recentAnnouncements, activeChatsCount, recentMessagesCount, topCommunicators] =
            await Promise.all([
                prisma.notification.findMany({
                    where: { type: 'SYSTEM_ANNOUNCEMENT' },
                    orderBy: { createdAt: 'desc' },
                    take: 10,
                    include: { user: { select: { name: true, role: true } } },
                }),
                prisma.chat.count(),
                prisma.message.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
                prisma.user.findMany({
                    orderBy: { messages: { _count: 'desc' } },
                    take: 5,
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        role: true,
                        _count: { select: { messages: true } },
                    },
                }),
            ]);

        res.json({
            stats: { activeChats: activeChatsCount, messagesLast7Days: recentMessagesCount },
            recentAnnouncements,
            topCommunicators,
        });
    });

    static sendGlobalAnnouncement = asyncHandler(async (req: Request, res: Response) => {
        const { message } = req.body as { message: string };

        const allUsers = await prisma.user.findMany({ select: { id: true } });
        if (allUsers.length > 0) {
            await prisma.notification.createMany({
                data: allUsers.map((user) => ({
                    userId: user.id,
                    type: 'SYSTEM_ANNOUNCEMENT',
                    message,
                })),
            });
        }

        res.json({ success: true, message: `Announcement sent to ${allUsers.length} users.` });
    });

    // Settings are persisted to disk (see config/platformSettings.ts) so a
    // saved change survives a server restart instead of silently reverting.
    static getSettings = asyncHandler(async (_req: Request, res: Response) => {
        res.json(getPlatformSettings());
    });

    static updateSettings = asyncHandler(async (req: Request, res: Response) => {
        const body = (req.body ?? {}) as Partial<PlatformSettings>;
        if (typeof body !== 'object' || Array.isArray(body)) {
            throw badRequest('Settings payload must be an object.');
        }

        // Accept only known keys so arbitrary properties can't be injected.
        const patch: Partial<PlatformSettings> = {};
        for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof PlatformSettings)[]) {
            const value = body[key];
            if (value === undefined) continue;
            if (typeof value !== typeof DEFAULT_SETTINGS[key]) {
                throw badRequest(`Invalid type for setting "${key}".`);
            }
            (patch as Record<string, unknown>)[key] = value;
        }

        const settings = persistPlatformSettings(patch);
        res.json({ success: true, settings });
    });

    // -------------------------------------------------------------------
    // Transporter onboarding review
    // -------------------------------------------------------------------

    static listTransporterApplications = asyncHandler(async (_req: Request, res: Response) => {
        const applications = await prisma.transporterApplication.findMany({
            orderBy: { updatedAt: 'desc' },
            take: 200,
        });
        res.json(applications);
    });

    static reviewTransporterApplication = asyncHandler(async (req: Request, res: Response) => {
        const id = req.params.id as string;
        const { decision, note } = req.body as { decision: 'APPROVED' | 'REJECTED' | 'UNDER_REVIEW'; note?: string };

        const application = await prisma.transporterApplication.findUnique({ where: { id } });
        if (!application) throw notFound('Application not found');

        const updated = await prisma.transporterApplication.update({
            where: { id },
            data: {
                reviewStatus: decision,
                reviewNote:
                    note ??
                    (decision === 'APPROVED'
                        ? 'Identity and vehicle documentation verified. Operator is listed in the public directory.'
                        : decision === 'REJECTED'
                            ? 'Application declined after review.'
                            : 'Application moved to manual review.'),
            },
        });

        if (decision === 'APPROVED' && application.applicantId) {
            await prisma.user.update({
                where: { id: application.applicantId },
                data: {
                    role: Role.LOGISTICS,
                    isVerified: true,
                    insuranceVerified: true,
                    region: application.baseRegion,
                    serviceRegions: application.operatingRegions,
                    cargoCategories: application.cargoCategories,
                },
            });
        }

        res.json(updated);
    });
}
