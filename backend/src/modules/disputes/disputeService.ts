import { OrderStatus, Role } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { badRequest, conflict, forbidden, notFound } from '../../utils/AppError.js';
import { roundMoney } from '../../utils/money.js';
import type { TokenPayload } from '../../utils/jwt.js';
import { NotificationService } from '../notifications/notifyService.js';
import { WalletService } from '../wallet/walletService.js';

const SAFE_USER_SELECT = { id: true, name: true, email: true, role: true } as const;

export class DisputeService {
    static async raiseDispute(
        orderId: string,
        actor: TokenPayload,
        reason: string,
        evidenceUrl?: string
    ) {
        const order = await prisma.order.findUnique({
            where: { id: orderId },
            include: { product: { select: { farmerId: true, name: true } } },
        });
        if (!order) throw notFound('Order not found');

        const isCustomer = order.customerId === actor.id;
        const isFarmer = order.product.farmerId === actor.id;
        if (actor.role !== Role.ADMIN && !isCustomer && !isFarmer) {
            throw forbidden('You are not a party to this order');
        }
        if (order.status === OrderStatus.cancelled) {
            throw badRequest('Cancelled orders cannot be disputed');
        }
        if (order.status === OrderStatus.completed) {
            throw badRequest('Completed orders cannot be disputed');
        }

        const existingDispute = await prisma.dispute.findUnique({ where: { orderId } });
        if (existingDispute) throw conflict('A dispute already exists for this order');

        const dispute = await prisma.$transaction(async (tx) => {
            const created = await tx.dispute.create({
                data: {
                    orderId,
                    raisedById: actor.id,
                    reason,
                    ...(evidenceUrl ? { evidenceUrl } : {}),
                },
            });

            await tx.order.update({
                where: { id: orderId },
                data: { status: OrderStatus.disputed },
            });

            await tx.auditLog.create({
                data: {
                    action: 'DISPUTE_RAISED',
                    entityId: orderId,
                    entityType: 'ORDER',
                    performedBy: actor.id,
                    details: { reason, evidenceUrl: evidenceUrl ?? null },
                },
            });

            return created;
        });

        const targetUserId = isCustomer ? order.product.farmerId : order.customerId;
        await NotificationService.createNotification(
            targetUserId,
            'DISPUTE_OPENED',
            `A dispute has been raised regarding Order #${order.id.slice(0, 8)}.`
        );

        return dispute;
    }

    static async getAllDisputes() {
        return prisma.dispute.findMany({
            include: {
                order: {
                    include: {
                        product: { select: { id: true, name: true, price: true, farmerId: true } },
                        customer: { select: SAFE_USER_SELECT },
                    },
                },
                raisedBy: { select: SAFE_USER_SELECT },
            },
            orderBy: { createdAt: 'desc' },
            take: 500,
        });
    }

    static async getDisputesByUser(userId: string) {
        return prisma.dispute.findMany({
            where: {
                OR: [
                    { raisedById: userId },
                    { order: { customerId: userId } },
                    { order: { product: { farmerId: userId } } },
                ],
            },
            include: {
                order: { include: { product: true } },
                raisedBy: { select: SAFE_USER_SELECT },
            },
            orderBy: { createdAt: 'desc' },
            take: 200,
        });
    }

    /** Loads a dispute only if the caller is a party to the underlying order (or an admin). */
    static async getDisputeById(disputeId: string, actor: TokenPayload) {
        const dispute = await prisma.dispute.findUnique({
            where: { id: disputeId },
            include: {
                order: {
                    include: {
                        product: { select: { id: true, name: true, farmerId: true, price: true } },
                        customer: { select: SAFE_USER_SELECT },
                    },
                },
                raisedBy: { select: SAFE_USER_SELECT },
            },
        });
        if (!dispute) throw notFound('Dispute not found');

        const isParticipant =
            dispute.raisedById === actor.id ||
            dispute.order.customerId === actor.id ||
            dispute.order.product.farmerId === actor.id;
        if (actor.role !== Role.ADMIN && !isParticipant) {
            throw forbidden('You are not allowed to view this dispute');
        }

        return dispute;
    }

    static async resolveDispute(
        disputeId: string,
        resolution: 'RESOLVED_REFUND' | 'RESOLVED_RELEASE',
        adminId: string,
        adminNotes?: string
    ) {
        await prisma.$transaction(async (tx) => {
            const dispute = await tx.dispute.findUnique({
                where: { id: disputeId },
                include: { order: { include: { product: true } } },
            });

            if (!dispute) throw notFound('Dispute not found');
            if (dispute.status !== 'OPEN' && dispute.status !== 'UNDER_REVIEW') {
                throw conflict('Dispute is already resolved');
            }

            const order = dispute.order;
            const amount = roundMoney(order.totalprice);

            if (resolution === 'RESOLVED_REFUND') {
                if (order.paymentStatus === 'HELD') {
                    await WalletService.refundEscrow(tx, {
                        buyerId: order.customerId,
                        farmerId: order.product.farmerId,
                        amount,
                        orderId: order.id,
                        description: `Dispute refund for Order #${order.id.slice(0, 8)}`,
                    });
                }
                await tx.order.update({
                    where: { id: order.id },
                    data: {
                        status: OrderStatus.cancelled,
                        paymentStatus: order.paymentStatus === 'HELD' ? 'REFUNDED' : order.paymentStatus,
                    },
                });
            } else {
                if (order.paymentStatus === 'HELD') {
                    await WalletService.releaseEscrow(tx, {
                        buyerId: order.customerId,
                        farmerId: order.product.farmerId,
                        amount,
                        orderId: order.id,
                        description: `Dispute release for Order #${order.id.slice(0, 8)}`,
                    });
                }
                await tx.order.update({
                    where: { id: order.id },
                    data: {
                        status: OrderStatus.completed,
                        paymentStatus: order.paymentStatus === 'HELD' ? 'RELEASED' : order.paymentStatus,
                    },
                });
            }

            await tx.dispute.update({
                where: { id: disputeId },
                data: {
                    status: resolution,
                    ...(adminNotes ? { adminNotes } : {}),
                },
            });

            await tx.auditLog.create({
                data: {
                    action: resolution,
                    entityId: disputeId,
                    entityType: 'DISPUTE',
                    performedBy: adminId,
                    details: { adminNotes: adminNotes ?? null },
                },
            });
        });

        const dispute = await prisma.dispute.findUnique({
            where: { id: disputeId },
            include: { order: { include: { product: true } } },
        });
        if (dispute) {
            const message = `Dispute for Order #${dispute.order.id.slice(0, 8)} has been closed.`;
            await NotificationService.createNotification(dispute.order.customerId, 'DISPUTE_RESOLVED', message);
            await NotificationService.createNotification(
                dispute.order.product.farmerId,
                'DISPUTE_RESOLVED',
                message
            );
        }

        return { message: 'Dispute resolved successfully' };
    }
}
