import { prisma } from '../../config/prisma.js';
import { forbidden } from '../../utils/AppError.js';
import type { TokenPayload } from '../../utils/jwt.js';

/**
 * Farmer-side CRM. Every customer and every number shown here is derived from
 * real orders placed against the signed-in farmer's own products. No contact
 * lists, purchase scores or payment reliability figures are inferred or seeded.
 */
const MAX_ORDERS = 1000;

const BUYER_PROFILE_SELECT = {
    id: true,
    name: true,
    email: true,
    phone: true,
    avatarUrl: true,
    businessName: true,
    industryType: true,
    region: true,
    district: true,
    isVerified: true,
    createdAt: true,
} as const;

const ORDER_SELECT = {
    id: true,
    customerId: true,
    quantity: true,
    totalprice: true,
    paymentMethod: true,
    paymentStatus: true,
    status: true,
    deliveryRegion: true,
    createdAt: true,
    product: { select: { id: true, name: true, price: true } },
    customer: { select: BUYER_PROFILE_SELECT },
} as const;

const ACTIVE_STATUSES = new Set(['pending', 'processing', 'packed', 'shipped']);
const COMPLETED_STATUSES = new Set(['delivered', 'completed']);

interface CustomerGroup {
    profile: {
        id: string;
        name: string;
        email: string | null;
        phone: string | null;
        avatarUrl: string | null;
        businessName: string | null;
        industryType: string | null;
        region: string | null;
        district: string | null;
        isVerified: boolean;
        createdAt: Date;
    };
    orders: Array<{
        id: string;
        product: { id: string; name: string; price: number };
        quantity: number;
        totalprice: number;
        paymentMethod: string;
        paymentStatus: string;
        status: string;
        deliveryRegion: string | null;
        createdAt: Date;
    }>;
    summary: {
        totalOrders: number;
        activeOrders: number;
        completedOrders: number;
        cancelledOrders: number;
        disputedOrders: number;
        /** Sum of totalprice on all orders except cancelled ones. */
        orderValueExclCancelled: number;
        /** Sum of totalprice on delivered/completed orders only. */
        completedOrderValue: number;
        totalQuantity: number;
        distinctProducts: number;
        firstOrderAt: string;
        lastOrderAt: string;
    };
    productBreakdown: Array<{
        productId: string;
        productName: string;
        orderCount: number;
        totalQuantity: number;
        totalValue: number;
    }>;
}

export class CustomerService {
    static async listFarmerCustomers(actor: TokenPayload, search?: string) {
        if (actor.role !== 'FARMER') {
            throw forbidden('Only farmer accounts can view customer records');
        }

        const orders = await prisma.order.findMany({
            where: { product: { farmerId: actor.id } },
            select: ORDER_SELECT,
            orderBy: { createdAt: 'desc' },
            take: MAX_ORDERS,
        });

        const byCustomer = new Map<string, CustomerGroup>();
        for (const order of orders) {
            if (!order.customer) continue;
            let group = byCustomer.get(order.customerId);
            if (!group) {
                group = {
                    profile: order.customer,
                    orders: [],
                    summary: {
                        totalOrders: 0,
                        activeOrders: 0,
                        completedOrders: 0,
                        cancelledOrders: 0,
                        disputedOrders: 0,
                        orderValueExclCancelled: 0,
                        completedOrderValue: 0,
                        totalQuantity: 0,
                        distinctProducts: 0,
                        firstOrderAt: order.createdAt.toISOString(),
                        lastOrderAt: order.createdAt.toISOString(),
                    },
                    productBreakdown: [],
                };
                byCustomer.set(order.customerId, group);
            }

            const sum = group.summary;
            sum.totalOrders += 1;
            if (ACTIVE_STATUSES.has(order.status)) sum.activeOrders += 1;
            if (COMPLETED_STATUSES.has(order.status)) sum.completedOrders += 1;
            if (order.status === 'cancelled') sum.cancelledOrders += 1;
            if (order.status === 'disputed') sum.disputedOrders += 1;
            if (order.status !== 'cancelled') sum.orderValueExclCancelled += order.totalprice;
            if (COMPLETED_STATUSES.has(order.status)) sum.completedOrderValue += order.totalprice;
            sum.totalQuantity += order.quantity;
            if (order.createdAt < new Date(sum.firstOrderAt)) {
                sum.firstOrderAt = order.createdAt.toISOString();
            }
            if (order.createdAt > new Date(sum.lastOrderAt)) {
                sum.lastOrderAt = order.createdAt.toISOString();
            }

            group.orders.push({
                id: order.id,
                product: order.product,
                quantity: order.quantity,
                totalprice: order.totalprice,
                paymentMethod: order.paymentMethod,
                paymentStatus: order.paymentStatus,
                status: order.status,
                deliveryRegion: order.deliveryRegion,
                createdAt: order.createdAt,
            });

            const existing = group.productBreakdown.find((p) => p.productId === order.product.id);
            if (existing) {
                existing.orderCount += 1;
                existing.totalQuantity += order.quantity;
                if (order.status !== 'cancelled') existing.totalValue += order.totalprice;
            } else {
                group.productBreakdown.push({
                    productId: order.product.id,
                    productName: order.product.name,
                    orderCount: 1,
                    totalQuantity: order.quantity,
                    totalValue: order.status === 'cancelled' ? 0 : order.totalprice,
                });
            }
        }

        const customers = [...byCustomer.values()]
            .map((group) => ({
                ...group,
                isSelf: group.profile.id === actor.id,
                summary: { ...group.summary, distinctProducts: group.productBreakdown.length },
            }))
            .sort((a, b) =>
                b.summary.lastOrderAt.localeCompare(a.summary.lastOrderAt) ||
                b.summary.totalOrders - a.summary.totalOrders
            );

        const q = search?.trim().toLowerCase();
        const filtered = q
            ? customers.filter((c) =>
                [c.profile.name, c.profile.businessName, c.profile.email, c.profile.region, c.profile.district]
                    .some((value) => value?.toLowerCase().includes(q))
            )
            : customers;

        return {
            totalCustomers: customers.length,
            matchingCustomers: filtered.length,
            totalOrders: orders.length,
            truncated: orders.length === MAX_ORDERS,
            customers: filtered,
        };
    }
}
