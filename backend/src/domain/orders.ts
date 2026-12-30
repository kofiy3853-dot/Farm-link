/**
 * Pure order-domain rules. Kept free of Prisma/env imports so they can be unit
 * tested without a database or environment variables.
 */
import { roundMoney } from '../utils/money.js';

export const PAYMENT_METHODS = ['ESCROW', 'MOMO'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const LOGISTICS_PARTNERS = ['FarmLink Fleet', 'Third-Party Transporter', 'Self-Pickup'] as const;
export type LogisticsPartner = (typeof LOGISTICS_PARTNERS)[number];

export const ORDER_STATUSES = [
    'pending',
    'processing',
    'packed',
    'shipped',
    'delivered',
    'cancelled',
    'completed',
    'disputed',
] as const;
export type OrderStatusValue = (typeof ORDER_STATUSES)[number];

/**
 * Normalise the payment method coming from clients/legacy data.
 * The checkout UI sends ESCROW_BANK / MOMO_PAY; older clients send escrow/momo.
 */
export function normalizePaymentMethod(input: unknown): PaymentMethod | null {
    if (typeof input !== 'string') return null;
    switch (input.trim().toUpperCase()) {
        case 'ESCROW':
        case 'ESCROW_BANK':
        case 'ESCROW-BANK':
        case 'BANK':
            return 'ESCROW';
        case 'MOMO':
        case 'MOMO_PAY':
        case 'MOMO-PAY':
        case 'MOBILE_MONEY':
            return 'MOMO';
        default:
            return null;
    }
}

const SAME_REGION_RATE_PER_MT = 50;
const CROSS_REGION_RATE_PER_MT = 150;
const PARTNER_MULTIPLIERS: Record<LogisticsPartner, number> = {
    'FarmLink Fleet': 1.2,
    'Third-Party Transporter': 0.9,
    'Self-Pickup': 0,
};

export interface DeliveryQuoteInput {
    productRegion: string;
    deliveryRegion: string;
    logisticsPartner: string;
    quantity: number;
}

/**
 * Server-side delivery pricing. The client never supplies the price directly.
 */
export function calculateDeliveryCost(input: DeliveryQuoteInput): number {
    if (!LOGISTICS_PARTNERS.includes(input.logisticsPartner as LogisticsPartner)) {
        throw new Error('Unknown logistics partner');
    }
    if (!Number.isFinite(input.quantity) || input.quantity <= 0) {
        throw new Error('Quantity must be a positive number');
    }

    const partner = input.logisticsPartner as LogisticsPartner;
    const multiplier = PARTNER_MULTIPLIERS[partner];
    if (multiplier === 0) return 0;

    const sameRegion = input.productRegion.trim().toLowerCase() === input.deliveryRegion.trim().toLowerCase();
    const baseRate = sameRegion ? SAME_REGION_RATE_PER_MT : CROSS_REGION_RATE_PER_MT;

    return roundMoney(baseRate * input.quantity * multiplier);
}

/** Final order total: produce value + delivery, rounded once. */
export function calculateOrderTotal(unitPrice: number, quantity: number, deliveryCost: number): number {
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) throw new Error('Invalid product price');
    if (!Number.isInteger(quantity) || quantity <= 0) throw new Error('Quantity must be a positive integer');
    if (!Number.isFinite(deliveryCost) || deliveryCost < 0) throw new Error('Invalid delivery cost');
    return roundMoney(unitPrice * quantity + deliveryCost);
}

const TERMINAL_STATUSES: readonly OrderStatusValue[] = ['completed', 'cancelled'];

export interface TransitionActor {
    id: string;
    role: string;
    isCustomer: boolean;
    isFarmer: boolean;
}

/**
 * Role-aware order state machine.
 * - Farmers drive fulfilment: processing -> packed -> shipped -> delivered.
 * - Customers may confirm receipt (completed), cancel before dispatch, or dispute.
 * - Admins may do anything.
 */
export function canTransitionOrder(
    actor: TransitionActor,
    current: OrderStatusValue,
    next: OrderStatusValue
): boolean {
    if (actor.role === 'ADMIN') return true;
    if (current === next) return false;
    if (TERMINAL_STATUSES.includes(current) && current !== 'cancelled') return false;

    const isParticipant = actor.isCustomer || actor.isFarmer;
    if (!isParticipant) return false;

    if (next === 'disputed') return isParticipant && current !== 'cancelled';

    if (actor.isFarmer) {
        const farmerTransitions: Record<string, OrderStatusValue[]> = {
            pending: ['processing', 'cancelled'],
            processing: ['packed', 'shipped', 'cancelled'],
            packed: ['shipped', 'cancelled'],
            shipped: ['delivered'],
            delivered: ['completed'],
            cancelled: [],
            completed: [],
            disputed: ['completed', 'cancelled'],
        };
        return (farmerTransitions[current] ?? []).includes(next);
    }

    if (actor.isCustomer) {
        if (next === 'completed') return current === 'delivered' || current === 'shipped';
        if (next === 'cancelled') return current === 'pending' || current === 'processing';
        return false;
    }

    return false;
}
