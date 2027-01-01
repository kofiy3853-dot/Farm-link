import type { Request, Response } from 'express';
import { prisma } from '../../config/prisma.js';
import { asyncHandler, notFound } from '../../utils/AppError.js';
import { currentUser } from '../../middlewares/authMiddleware.js';

const WISHLIST_PRODUCT_INCLUDE = {
    product: {
        include: {
            farmer: {
                select: {
                    id: true,
                    name: true,
                    isVerified: true,
                    rating: true,
                },
            },
        },
    },
} as const;

async function fetchUserWishlist(userId: string) {
    const rows = await prisma.wishlistItem.findMany({
        where: { userId },
        include: WISHLIST_PRODUCT_INCLUDE,
        orderBy: { createdAt: 'desc' },
        take: 200,
    });

    const items = rows
        .filter((row) => Boolean(row.product))
        .map((row) => ({
            id: row.id,
            productId: row.productId,
            addedAt: row.createdAt,
            product: row.product,
        }));

    return {
        items,
        productIds: items.map((i) => i.productId),
    };
}

export class WishlistController {
    static list = asyncHandler(async (req: Request, res: Response) => {
        const result = await fetchUserWishlist(currentUser(req).id);
        res.json(result);
    });

    static add = asyncHandler(async (req: Request, res: Response) => {
        const userId = currentUser(req).id;
        const { productId } = req.body as { productId: string };

        const product = await prisma.product.findUnique({
            where: { id: productId },
            select: { id: true },
        });
        if (!product) {
            throw notFound('Product not found');
        }

        await prisma.wishlistItem.upsert({
            where: {
                userId_productId: { userId, productId },
            },
            create: { userId, productId },
            update: {},
        });

        const result = await fetchUserWishlist(userId);
        res.status(201).json(result);
    });

    static sync = asyncHandler(async (req: Request, res: Response) => {
        const userId = currentUser(req).id;
        const { productIds } = req.body as { productIds: string[] };

        const uniqueIds = Array.from(new Set(productIds));
        if (uniqueIds.length > 0) {
            const validProducts = await prisma.product.findMany({
                where: { id: { in: uniqueIds } },
                select: { id: true },
            });

            await Promise.all(
                validProducts.map((p) =>
                    prisma.wishlistItem.upsert({
                        where: {
                            userId_productId: { userId, productId: p.id },
                        },
                        create: { userId, productId: p.id },
                        update: {},
                    })
                )
            );
        }

        const result = await fetchUserWishlist(userId);
        res.json(result);
    });

    static remove = asyncHandler(async (req: Request, res: Response) => {
        const userId = currentUser(req).id;
        const productId = req.params.productId as string;

        await prisma.wishlistItem.deleteMany({
            where: { userId, productId },
        });

        const result = await fetchUserWishlist(userId);
        res.json(result);
    });
}
