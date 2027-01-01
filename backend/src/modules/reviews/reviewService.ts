import { Role } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { badRequest, forbidden, notFound } from '../../utils/AppError.js';
import type { TokenPayload } from '../../utils/jwt.js';

export interface ReviewInput {
    rating: number;
    comment?: string;
}

const REVIEWER_SELECT = {
    id: true,
    name: true,
} as const;

/**
 * Reviews are only created by real buyer accounts. "Verified purchase" is
 * derived from the buyer's completed/delivered orders for this product — it is
 * never a self-reported or seeded flag.
 */
async function loadVerifiedReviewers(productId: string, reviewerIds: string[]): Promise<Set<string>> {
    if (reviewerIds.length === 0) return new Set();
    const orders = await prisma.order.findMany({
        where: {
            productId,
            customerId: { in: reviewerIds },
            status: { in: ['delivered', 'completed'] },
        },
        select: { customerId: true },
        take: 500,
    });
    return new Set(orders.map((order) => order.customerId));
}

export class ReviewService {
    static async getProductReviews(productId: string, viewerId?: string) {
        const product = await prisma.product.findUnique({
            where: { id: productId },
            select: { id: true },
        });
        if (!product) throw notFound('Product not found');

        const [rows, aggregate, grouped] = await Promise.all([
            prisma.productReview.findMany({
                where: { productId },
                include: { reviewer: { select: REVIEWER_SELECT } },
                orderBy: { createdAt: 'desc' },
                take: 200,
            }),
            prisma.productReview.aggregate({
                where: { productId },
                _avg: { rating: true },
                _count: { _all: true },
            }),
            prisma.productReview.groupBy({
                by: ['rating'],
                where: { productId },
                _count: { _all: true },
            }),
        ]);

        const verifiedReviewers = await loadVerifiedReviewers(
            productId,
            rows.map((row) => row.reviewerId)
        );

        const distribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
        for (const group of grouped) {
            const bucket = distribution[group.rating];
            if (bucket !== undefined) distribution[group.rating] = bucket + group._count._all;
        }

        const totalReviews = aggregate._count._all;
        const averageRating = totalReviews > 0 && aggregate._avg.rating !== null
            ? Math.round(aggregate._avg.rating * 10) / 10
            : null;

        return {
            summary: { totalReviews, averageRating, distribution },
            reviews: rows.map((row) => ({
                id: row.id,
                productId: row.productId,
                rating: row.rating,
                comment: row.comment,
                createdAt: row.createdAt,
                reviewer: row.reviewer,
                verifiedPurchase: verifiedReviewers.has(row.reviewerId),
                isMine: Boolean(viewerId && viewerId === row.reviewerId),
            })),
        };
    }

    static async saveReview(productId: string, actor: TokenPayload, input: ReviewInput) {
        if (actor.role !== Role.CUSTOMER) {
            throw forbidden('Only buyer accounts can leave product reviews');
        }

        const product = await prisma.product.findUnique({
            where: { id: productId },
            select: { id: true },
        });
        if (!product) throw notFound('Product not found');

        if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
            throw badRequest('Rating must be a whole number between 1 and 5');
        }

        await prisma.productReview.upsert({
            where: {
                productId_reviewerId: { productId, reviewerId: actor.id },
            },
            create: {
                productId,
                reviewerId: actor.id,
                rating: input.rating,
                comment: input.comment ?? null,
            },
            update: {
                rating: input.rating,
                comment: input.comment ?? null,
            },
        });

        return ReviewService.getProductReviews(productId, actor.id);
    }

    static async deleteReview(reviewId: string, actor: TokenPayload) {
        const review = await prisma.productReview.findUnique({ where: { id: reviewId } });
        if (!review) throw notFound('Review not found');
        if (actor.role !== Role.ADMIN && review.reviewerId !== actor.id) {
            throw forbidden('You can only delete your own reviews');
        }

        await prisma.productReview.delete({ where: { id: reviewId } });
        return ReviewService.getProductReviews(review.productId, actor.id);
    }
}
