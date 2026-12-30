import { OrderStatus, Role } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { AppError, badRequest, conflict, forbidden, notFound } from '../../utils/AppError.js';
import { roundMoney } from '../../utils/money.js';
import type { TokenPayload } from '../../utils/jwt.js';
import {
    calculateDeliveryCost,
    calculateOrderTotal,
    canTransitionOrder,
    normalizePaymentMethod,
    type OrderStatusValue,
} from '../../domain/orders.js';
import { NotificationService } from '../notifications/notifyService.js';
import { WalletService } from '../wallet/walletService.js';
import { getIO } from '../../socket/index.js';
import logger from '../../config/logger.js';

export interface CreateOrderInput {
    productId: string;
    quantity: number;
    paymentMethod: string;
    logisticsPartner: string;
    deliveryRegion: string;
    isRecurring?: boolean;
    recurringInterval?: string;
}

export interface QuoteOrderInput {
    productId: string;
    quantity: number;
    logisticsPartner: string;
    deliveryRegion: string;
}

interface PricedProduct {
    id: string;
    name: string;
    price: number;
    region: string;
    farmerId: string;
    availableQuantity: number;
    minOrderQuantity: number;
    isSoldOut: boolean;
}

const ORDER_INCLUDE = {
    product: {
        include: {
            farmer: { select: { id: true, name: true, email: true } },
        },
    },
    customer: { select: { id: true, name: true, email: true } },
    delivery: true,
} as const;

function notifySafely(userId: string, type: string, message: string) {
    NotificationService.createNotification(userId, type, message).catch((error) =>
        logger.warn(`Failed to create notification for ${userId}: ${error}`)
    );
}

function emitSafely(room: string, event: string, payload: unknown) {
    try {
        getIO().to(room).emit(event, payload);
    } catch (error) {
        logger.warn(`Socket emit failed (${event} -> ${room}): ${error}`);
    }
}

export class OrderService {
    /**
     * Validate an order request and return server-computed pricing.
     * Shared by checkout previews and order creation so both always agree.
     */
    private static priceOrder(product: PricedProduct, input: QuoteOrderInput) {
        if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
            throw badRequest('Quantity must be a positive whole number');
        }
        if (input.quantity < product.minOrderQuantity) {
            throw badRequest(`Minimum order quantity is ${product.minOrderQuantity} MT`);
        }
        if (input.quantity > product.availableQuantity) {
            throw conflict(`Only ${product.availableQuantity} MT available`);
        }

        let deliveryCost: number;
        try {
            deliveryCost = calculateDeliveryCost({
                productRegion: product.region,
                deliveryRegion: input.deliveryRegion,
                logisticsPartner: input.logisticsPartner,
                quantity: input.quantity,
            });
        } catch (error) {
            throw badRequest(error instanceof Error ? error.message : 'Invalid delivery options');
        }

        const subtotal = roundMoney(product.price * input.quantity);
        const totalPrice = calculateOrderTotal(product.price, input.quantity, deliveryCost);

        return { unitPrice: product.price, quantity: input.quantity, subtotal, deliveryCost, totalPrice };
    }

    static async quoteOrder(customer: TokenPayload, input: QuoteOrderInput) {
        if (customer.role !== Role.CUSTOMER) {
            throw forbidden('Only customer accounts can request order quotes');
        }

        const product = await prisma.product.findUnique({ where: { id: input.productId } });
        if (!product) throw notFound('Product not found');
        if (product.isSoldOut) throw conflict('This product is sold out');
        if (product.farmerId === customer.id) throw badRequest('You cannot order your own product');

        return OrderService.priceOrder(product, input);
    }

    static async createOrder(customer: TokenPayload, input: CreateOrderInput) {
        if (customer.role !== Role.CUSTOMER) {
            throw forbidden('Only customer accounts can place orders');
        }

        const product = await prisma.product.findUnique({ where: { id: input.productId } });
        if (!product) throw notFound('Product not found');
        if (product.isSoldOut) throw conflict('This product is sold out');
        if (product.farmerId === customer.id) throw badRequest('You cannot order your own product');

        const paymentMethod = normalizePaymentMethod(input.paymentMethod);
        if (!paymentMethod) throw badRequest('Unsupported payment method');

        const { deliveryCost, totalPrice } = OrderService.priceOrder(product, {
            productId: input.productId,
            quantity: input.quantity,
            logisticsPartner: input.logisticsPartner,
            deliveryRegion: input.deliveryRegion,
        });
        const isEscrow = paymentMethod === 'ESCROW';
        const isSelfPickup = input.logisticsPartner === 'Self-Pickup';

        const order = await prisma.$transaction(async (tx) => {
            // Reserve stock atomically; the guard prevents overselling under concurrency.
            const updatedProduct = await tx.product.updateMany({
                where: { id: product.id, availableQuantity: { gte: input.quantity } },
                data: { availableQuantity: { decrement: input.quantity } },
            });
            if (updatedProduct.count !== 1) {
                throw conflict('Not enough stock available for this order');
            }

            const created = await tx.order.create({
                data: {
                    customerId: customer.id,
                    productId: product.id,
                    quantity: input.quantity,
                    totalprice: totalPrice,
                    paymentMethod,
                    paymentStatus: isEscrow ? 'HELD' : 'PENDING',
                    logisticsPartner: input.logisticsPartner,
                    deliveryCost,
                    deliveryRegion: input.deliveryRegion,
                    isRecurring: input.isRecurring ?? false,
                    ...(input.recurringInterval ? { recurringInterval: input.recurringInterval } : {}),
                },
                include: ORDER_INCLUDE,
            });

            if (isEscrow) {
                await WalletService.holdEscrow(tx, {
                    buyerId: customer.id,
                    farmerId: product.farmerId,
                    amount: totalPrice,
                    orderId: created.id,
                    description: `Escrow hold for ${product.name} (${input.quantity} MT)`,
                });
            }

            const remaining = await tx.product.findUnique({
                where: { id: product.id },
                select: { availableQuantity: true },
            });
            if (remaining && remaining.availableQuantity <= 0) {
                await tx.product.update({ where: { id: product.id }, data: { isSoldOut: true } });
            }

            if (!isSelfPickup) {
                await tx.deliveryRoute.create({
                    data: {
                        orderId: created.id,
                        pickupLocation: product.region || 'Accra Central',
                        // No geocoding available — store null instead of fake Accra coordinates
                        pickupLat: null,
                        pickupLng: null,
                        dropoffLocation: input.deliveryRegion,
                        dropoffLat: null,
                        dropoffLng: null,
                        routeStatus: 'PENDING',
                    },
                });
            }

            return created;
        });

        notifySafely(customer.id, 'order', 'Your order has been created');
        const farmerId = order.product.farmer?.id;
        if (farmerId) {
            notifySafely(farmerId, 'order', 'A new order has been placed');
            emitSafely(farmerId, 'notification', {
                type: 'order',
                message: 'A new order has been placed',
                timestamp: new Date(),
            });
        }

        return order;
    }

    static async getCustomerOrders(customerId: string) {
        return prisma.order.findMany({
            where: { customerId },
            include: ORDER_INCLUDE,
            orderBy: { createdAt: 'desc' },
            take: 200,
        });
    }

    static async getFarmerOrders(farmerId: string) {
        return prisma.order.findMany({
            where: { product: { farmerId } },
            include: ORDER_INCLUDE,
            orderBy: { createdAt: 'desc' },
            take: 200,
        });
    }

    static async updateOrderStatus(
        orderId: string,
        nextStatus: OrderStatus,
        actor: TokenPayload,
        options?: { logisticsPartner?: string | undefined }
    ) {
        const existing = await prisma.order.findUnique({
            where: { id: orderId },
            include: { product: true },
        });
        if (!existing) throw notFound('Order not found');

        const isCustomer = existing.customerId === actor.id;
        const isFarmer = existing.product.farmerId === actor.id;

        if (actor.role !== Role.ADMIN && !isCustomer && !isFarmer) {
            throw forbidden('You are not a party to this order');
        }

        const allowed = canTransitionOrder(
            { id: actor.id, role: actor.role, isCustomer, isFarmer },
            existing.status as OrderStatusValue,
            nextStatus as OrderStatusValue
        );
        if (!allowed) {
            throw badRequest(`Cannot change order status from "${existing.status}" to "${nextStatus}"`);
        }

        const updated = await prisma.$transaction(async (tx) => {
            // Re-read inside the transaction so concurrent requests see fresh state.
            const current = await tx.order.findUnique({
                where: { id: orderId },
                include: { product: true },
            });
            if (!current) throw notFound('Order not found');
            if (current.status !== existing.status) {
                throw conflict('Order was updated by someone else. Please refresh and try again.');
            }

            let paymentStatus = current.paymentStatus;

            if (nextStatus === OrderStatus.completed && current.paymentStatus === 'HELD') {
                await WalletService.releaseEscrow(tx, {
                    buyerId: current.customerId,
                    farmerId: current.product.farmerId,
                    amount: roundMoney(current.totalprice),
                    orderId: current.id,
                    description: `Escrow release for Order #${current.id.slice(0, 8)}`,
                });
                paymentStatus = 'RELEASED';
            }

            if (nextStatus === OrderStatus.cancelled) {
                if (current.paymentStatus === 'HELD') {
                    await WalletService.refundEscrow(tx, {
                        buyerId: current.customerId,
                        farmerId: current.product.farmerId,
                        amount: roundMoney(current.totalprice),
                        orderId: current.id,
                        description: `Refund for cancelled Order #${current.id.slice(0, 8)}`,
                    });
                    paymentStatus = 'REFUNDED';
                }

                await tx.product.update({
                    where: { id: current.productId },
                    data: {
                        availableQuantity: { increment: current.quantity },
                        isSoldOut: false,
                    },
                });

                await tx.deliveryRoute.updateMany({
                    where: { orderId: current.id },
                    data: { routeStatus: 'CANCELLED' },
                });
            }

            // Non-escrow orders are never marked PAID by the platform —
            // payment happens offline. Keep the status honest.
            if (nextStatus === OrderStatus.completed && current.paymentMethod !== 'ESCROW') {
                paymentStatus = 'PENDING';
            }

            const order = await tx.order.update({
                where: { id: current.id },
                data: {
                    status: nextStatus,
                    paymentStatus,
                    // Only written when the caller supplied one, so unrelated
                    // status changes never blank out the checkout selection.
                    ...(options?.logisticsPartner ? { logisticsPartner: options.logisticsPartner } : {}),
                },
                include: ORDER_INCLUDE,
            });

            if (current.paymentStatus === 'HELD' && paymentStatus === 'RELEASED') {
                await tx.user.update({
                    where: { id: current.product.farmerId },
                    data: { totalSales: { increment: 1 } },
                });
            }

            return order;
        });

        const messages: Record<string, string> = {
            shipped: `Your order for ${existing.product.name} has been shipped and is on the way!`,
            delivered: `Your order for ${existing.product.name} has been delivered. Please confirm receipt to release escrow.`,
            cancelled: `Your order for ${existing.product.name} has been cancelled.`,
            completed: `Your order for ${existing.product.name} is complete. Thank you!`,
        };
        notifySafely(
            existing.customerId,
            'ORDER_UPDATE',
            messages[nextStatus] ?? `Your order for ${existing.product.name} is now ${nextStatus}.`
        );

        return updated;
    }

    static async getOrderById(orderId: string, actor: TokenPayload) {
        const order = await prisma.order.findUnique({
            where: { id: orderId },
            include: ORDER_INCLUDE,
        });
        if (!order) throw notFound('Order not found');

        const isParticipant =
            order.customerId === actor.id || order.product.farmerId === actor.id;
        if (actor.role !== Role.ADMIN && !isParticipant) {
            throw forbidden('You are not allowed to view this order');
        }

        return order;
    }

    static async cancelOrder(orderId: string, actor: TokenPayload) {
        return OrderService.updateOrderStatus(orderId, OrderStatus.cancelled, actor);
    }

    static async getAllOrders(skip: number, take: number) {
        const [orders, total] = await Promise.all([
            prisma.order.findMany({
                skip,
                take,
                include: {
                    product: { select: { name: true, price: true, imageUrls: true } },
                    customer: { select: { id: true, name: true, email: true } },
                },
                orderBy: { createdAt: 'desc' },
            }),
            prisma.order.count(),
        ]);

        return { orders, total };
    }

    /** Throws unless the caller owns the product behind the order (or is an admin). */
    static async assertOrderFarmer(orderId: string, actor: TokenPayload) {
        const order = await prisma.order.findUnique({
            where: { id: orderId },
            include: { product: { select: { farmerId: true } } },
        });
        if (!order) throw new AppError(404, 'Order not found', 'NOT_FOUND');
        if (actor.role !== Role.ADMIN && order.product.farmerId !== actor.id) {
            throw forbidden('You do not own the product for this order');
        }
        return order;
    }
}
