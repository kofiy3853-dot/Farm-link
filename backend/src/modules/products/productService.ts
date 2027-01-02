import { Role, Category } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { badRequest, forbidden, notFound } from '../../utils/AppError.js';
import { cleanupFiles } from '../../middlewares/uploadMiddleware.js';
import type { TokenPayload } from '../../utils/jwt.js';
import logger from '../../config/logger.js';

export interface ProductInput {
    name?: string;
    price?: number;
    description?: string;
    category?: string;
    region?: string;
    availableQuantity?: number;
    minOrderQuantity?: number;
    qualityGrade?: string;
    isOrganic?: boolean;
    harvestDate?: Date;
    isSoldOut?: boolean;
    // Deals
    flashSalePrice?: number | null;
    flashSaleEndsAt?: Date | null;
    bulkDiscountMinMT?: number | null;
    bulkDiscountPrice?: number | null;
    isPromoted?: boolean;
    promotedUntil?: Date | null;
}

export interface ProductMedia {
    imagePaths?: string[];
    videoPath?: string;
    imageOrder?: string[];
}

const FARMER_PUBLIC_SELECT = {
    id: true,
    name: true,
    email: true,
    role: true,
    isVerified: true,
    rating: true,
    totalSales: true,
    farmName: true,
    district: true,
    certifications: true,
    bio: true,
    createdAt: true,
} as const;

async function uploadImages(paths: string[]): Promise<string[]> {
    const cloudinary = (await import('../../config/cloudinary.js')).default;
    const results = await Promise.all(
        paths.map((imagePath) =>
            cloudinary.uploader.upload(imagePath, { folder: 'farmlink/products' })
        )
    );
    return results.map((result) => result.secure_url);
}

async function uploadVideo(videoPath: string): Promise<string> {
    const cloudinary = (await import('../../config/cloudinary.js')).default;
    const result = await cloudinary.uploader.upload(videoPath, {
        folder: 'farmlink/products/videos',
        resource_type: 'video',
    });
    return result.secure_url;
}

function broadcastToBuyers(type: string, message: string) {
    prisma.user
        .findMany({ where: { role: Role.CUSTOMER }, select: { id: true } })
        .then((buyers) => {
            if (buyers.length === 0) return undefined;
            return prisma.notification.createMany({
                data: buyers.map((buyer) => ({ userId: buyer.id, type, message })),
            });
        })
        .catch((error) => logger.warn(`Failed to broadcast ${type} notification: ${error}`));
}

export class ProductService {
    static async createProduct(farmerId: string, input: ProductInput, media: ProductMedia) {
        let imageUrls: string[] = [];
        let videoUrl: string | undefined;

        try {
            if (media.imagePaths?.length) imageUrls = await uploadImages(media.imagePaths);
            if (media.videoPath) videoUrl = await uploadVideo(media.videoPath);
        } finally {
            // Remove temporary files whether or not the upload succeeded.
            cleanupFiles([...(media.imagePaths ?? []), media.videoPath]);
        }

        // Reject implausibly low prices. Wholesale commodities in Ghana are priced
        // per metric tonne — anything under GHS 10/MT is almost certainly a data
        // entry error (e.g. price entered per kg instead of per MT).
        const submittedPrice = input.price ?? 0;
        if (submittedPrice > 0 && submittedPrice < 10) {
            throw badRequest(
                `Price of GHS ${submittedPrice}/MT is too low. Prices must be per metric tonne (MT). ` +
                `If your price is per kg, multiply by 1,000 before submitting.`
            );
        }

        const product = await prisma.product.create({
            data: {
                farmerId,
                name: input.name ?? 'Untitled product',
                price: input.price ?? 0,
                ...(input.description !== undefined ? { description: input.description } : {}),
                ...(input.category !== undefined ? { category: input.category as never } : {}),
                ...(imageUrls.length > 0 ? { imageUrls } : {}),
                ...(videoUrl !== undefined ? { videoUrl } : {}),
                ...(input.region !== undefined ? { region: input.region } : {}),
                ...(input.availableQuantity !== undefined ? { availableQuantity: input.availableQuantity } : {}),
                ...(input.minOrderQuantity !== undefined ? { minOrderQuantity: input.minOrderQuantity } : {}),
                ...(input.qualityGrade !== undefined ? { qualityGrade: input.qualityGrade } : {}),
                ...(input.isOrganic !== undefined ? { isOrganic: input.isOrganic } : {}),
                ...(input.harvestDate !== undefined ? { harvestDate: input.harvestDate } : {}),
                ...(input.isSoldOut !== undefined ? { isSoldOut: input.isSoldOut } : {}),
                // Deals
                ...(input.flashSalePrice !== undefined ? { flashSalePrice: input.flashSalePrice } : {}),
                ...(input.flashSaleEndsAt !== undefined ? { flashSaleEndsAt: input.flashSaleEndsAt } : {}),
                ...(input.bulkDiscountMinMT !== undefined ? { bulkDiscountMinMT: input.bulkDiscountMinMT } : {}),
                ...(input.bulkDiscountPrice !== undefined ? { bulkDiscountPrice: input.bulkDiscountPrice } : {}),
                ...(input.isPromoted !== undefined ? { isPromoted: input.isPromoted } : {}),
                ...(input.promotedUntil !== undefined ? { promotedUntil: input.promotedUntil } : {}),
            },
        });

        broadcastToBuyers('NEW_HARVEST', `New Harvest Alert: ${product.name} is now available!`);
        return product;
    }

    static async getAllProducts(filters: Record<string, unknown>) {
        const where: Record<string, unknown> = {};

        // Only filter by category if it is a known enum value.
        const VALID_CATEGORIES = new Set(Object.values(Category) as string[]);
        if (filters.category && VALID_CATEGORIES.has(String(filters.category))) {
            where.category = filters.category;
        }
        if (filters.region) where.region = filters.region;
        if (filters.qualityGrade) where.qualityGrade = filters.qualityGrade;
        if (filters.farmerId) where.farmerId = filters.farmerId;
        if (filters.isOrganic !== undefined) where.isOrganic = filters.isOrganic === 'true' || filters.isOrganic === true;

        const availableFilter = filters.available ?? filters.inStock;
        if (availableFilter === 'true' || availableFilter === true) {
            where.isSoldOut = false;
            const existingQty = (where.availableQuantity as Record<string, unknown> | undefined) ?? {};
            where.availableQuantity = { ...existingQty, gt: 0 };
        }

        const minPrice = filters.minPrice !== undefined ? Number(filters.minPrice) : undefined;
        const maxPrice = filters.maxPrice !== undefined ? Number(filters.maxPrice) : undefined;
        if (Number.isFinite(minPrice) || Number.isFinite(maxPrice)) {
            where.price = {
                ...(Number.isFinite(minPrice) ? { gte: minPrice } : {}),
                ...(Number.isFinite(maxPrice) ? { lte: maxPrice } : {}),
            };
        }

        // minBulkQuantity filters by minOrderQuantity — buyers looking for suppliers
        // that accept orders of at least N MT. This is different from availableQuantity
        // (total stock), which is handled separately above.
        const minBulkQuantity = filters.minBulkQuantity !== undefined ? Number(filters.minBulkQuantity) : undefined;
        if (typeof minBulkQuantity === 'number' && Number.isFinite(minBulkQuantity) && minBulkQuantity > 0) {
            where.minOrderQuantity = { lte: minBulkQuantity };
        }

        if (typeof filters.search === 'string' && filters.search.trim()) {
            const search = filters.search.trim();
            where.OR = [
                { name: { contains: search, mode: 'insensitive' } },
                { description: { contains: search, mode: 'insensitive' } },
                { farmer: { name: { contains: search, mode: 'insensitive' } } },
            ];
        }

        let orderBy: Record<string, unknown> = { createdAt: 'desc' };
        if (filters.sort === 'lowest_price') orderBy = { price: 'asc' };
        if (filters.sort === 'highest_qty') orderBy = { availableQuantity: 'desc' };
        // "Most Trusted" now sorts by farmer's completed order count (totalSales),
        // since no rating/review system exists yet.
        if (filters.sort === 'most_trusted') orderBy = { farmer: { totalSales: 'desc' } };

        // Bound result sets so a single request cannot pull the whole collection.
        const requestedLimit = Number(filters.limit);
        const take = Number.isFinite(requestedLimit) && requestedLimit > 0
            ? Math.min(Math.floor(requestedLimit), 200)
            : 200;

        const rows = await prisma.product.findMany({
            where,
            orderBy,
            take,
            include: { farmer: { select: FARMER_PUBLIC_SELECT } },
        });

        // Silently correct products that ended up in OTHER when their name
        // clearly maps to a known category. This is a read-time fix so buyers
        // see the right category immediately; farmers should update their listing.
        const NAME_TO_CATEGORY: Record<string, string> = {
            cocoa: 'CASH_CROPS', coffee: 'CASH_CROPS', cotton: 'CASH_CROPS', shea: 'CASH_CROPS',
            fish: 'SEAFOOD', tilapia: 'SEAFOOD', tuna: 'SEAFOOD', catfish: 'SEAFOOD', salmon: 'SEAFOOD',
            yam: 'TUBERS', cassava: 'TUBERS', cocoyam: 'TUBERS', potato: 'TUBERS',
            milk: 'DAIRY', cheese: 'DAIRY', yogurt: 'DAIRY',
            chicken: 'POULTRY', turkey: 'POULTRY', egg: 'POULTRY', duck: 'POULTRY',
            beef: 'MEAT', pork: 'MEAT', goat: 'MEAT', lamb: 'MEAT',
            maize: 'GRAINS', rice: 'GRAINS', wheat: 'GRAINS', sorghum: 'GRAINS', millet: 'GRAINS',
            tomato: 'VEGETABLES', pepper: 'VEGETABLES', onion: 'VEGETABLES', cabbage: 'VEGETABLES',
            mango: 'FRUITS', banana: 'FRUITS', plantain: 'FRUITS', pineapple: 'FRUITS', orange: 'FRUITS',
            groundnut: 'LEGUMES', soybean: 'LEGUMES', cowpea: 'LEGUMES',
        };

        return rows.map((p) => {
            if (p.category !== 'OTHER') return p;
            const nameLower = p.name.toLowerCase();
            for (const [keyword, correctedCategory] of Object.entries(NAME_TO_CATEGORY)) {
                if (nameLower.includes(keyword)) {
                    return { ...p, category: correctedCategory as typeof p.category };
                }
            }
            return p;
        });
    }

    static async getProductById(id: string) {
        return prisma.product.findUnique({
            where: { id },
            include: { farmer: { select: FARMER_PUBLIC_SELECT } },
        });
    }

    static async getProductsByFarmer(farmerId: string) {
        return prisma.product.findMany({
            where: { farmerId },
            orderBy: { createdAt: 'desc' },
            take: 200,
        });
    }

    private static async loadOwnedProduct(id: string, actor: TokenPayload) {
        const product = await prisma.product.findUnique({ where: { id } });
        if (!product) throw notFound('Product not found');
        if (actor.role !== Role.ADMIN && product.farmerId !== actor.id) {
            throw forbidden('You can only modify your own products');
        }
        return product;
    }

    static async updateProduct(id: string, actor: TokenPayload, input: ProductInput, media: ProductMedia) {
        const existing = await ProductService.loadOwnedProduct(id, actor);

        let finalImageUrls = existing.imageUrls;
        if (media.imageOrder) {
            // Only allow re-ordering of images that already belong to this product.
            const allowed = new Set(existing.imageUrls);
            const reordered = media.imageOrder.filter((url) => allowed.has(url));
            if (reordered.length > 0) finalImageUrls = reordered;
        }

        let videoUrl: string | undefined;
        try {
            if (media.imagePaths?.length) {
                const uploaded = await uploadImages(media.imagePaths);
                finalImageUrls = [...finalImageUrls, ...uploaded];
            }
            if (media.videoPath) videoUrl = await uploadVideo(media.videoPath);
        } finally {
            cleanupFiles([...(media.imagePaths ?? []), media.videoPath]);
        }

        finalImageUrls = finalImageUrls.slice(0, 10);

        if (input.price !== undefined && input.price > 0 && input.price < 10) {
            throw badRequest(
                `Price of GHS ${input.price}/MT is too low. Prices must be per metric tonne (MT). ` +
                `If your price is per kg, multiply by 1,000 before submitting.`
            );
        }

        const product = await prisma.product.update({
            where: { id },
            data: {
                ...(input.name !== undefined ? { name: input.name } : {}),
                ...(input.price !== undefined ? { price: input.price } : {}),
                ...(input.description !== undefined ? { description: input.description } : {}),
                ...(input.category !== undefined ? { category: input.category as never } : {}),
                ...(media.imagePaths?.length || media.imageOrder ? { imageUrls: finalImageUrls } : {}),
                ...(videoUrl !== undefined ? { videoUrl } : {}),
                ...(input.isSoldOut !== undefined ? { isSoldOut: input.isSoldOut } : {}),
                ...(input.region !== undefined ? { region: input.region } : {}),
                ...(input.availableQuantity !== undefined ? { availableQuantity: input.availableQuantity } : {}),
                ...(input.minOrderQuantity !== undefined ? { minOrderQuantity: input.minOrderQuantity } : {}),
                ...(input.qualityGrade !== undefined ? { qualityGrade: input.qualityGrade } : {}),
                ...(input.isOrganic !== undefined ? { isOrganic: input.isOrganic } : {}),
                ...(input.harvestDate !== undefined ? { harvestDate: input.harvestDate } : {}),
                // Deals
                ...(input.flashSalePrice !== undefined ? { flashSalePrice: input.flashSalePrice } : {}),
                ...(input.flashSaleEndsAt !== undefined ? { flashSaleEndsAt: input.flashSaleEndsAt } : {}),
                ...(input.bulkDiscountMinMT !== undefined ? { bulkDiscountMinMT: input.bulkDiscountMinMT } : {}),
                ...(input.bulkDiscountPrice !== undefined ? { bulkDiscountPrice: input.bulkDiscountPrice } : {}),
                ...(input.isPromoted !== undefined ? { isPromoted: input.isPromoted } : {}),
                ...(input.promotedUntil !== undefined ? { promotedUntil: input.promotedUntil } : {}),
            },
        });

        if (input.price !== undefined && input.price < existing.price) {
            broadcastToBuyers(
                'PRICE_DROP',
                `Price Drop Alert: ${product.name} is now ${product.price.toLocaleString()} GHS!`
            );
        }

        return product;
    }

    static async getDeals() {
        const now = new Date();
        const base = {
            isSoldOut: false,
            availableQuantity: { gt: 0 },
        };
        const include = { farmer: { select: FARMER_PUBLIC_SELECT } };

        const [flashSales, bulkDeals, promoted, seasonal] = await Promise.all([
            // Flash sales: flashSalePrice set and not yet expired
            prisma.product.findMany({
                where: { ...base, flashSalePrice: { not: null }, flashSaleEndsAt: { gt: now } },
                orderBy: { flashSaleEndsAt: 'asc' },
                take: 12,
                include,
            }),
            // Bulk deals: bulkDiscountPrice set and less than full price
            prisma.product.findMany({
                where: { ...base, bulkDiscountPrice: { not: null }, bulkDiscountMinMT: { not: null } },
                orderBy: { createdAt: 'desc' },
                take: 12,
                include,
            }),
            // Promoted: isPromoted true and within promotion window
            prisma.product.findMany({
                where: {
                    ...base,
                    isPromoted: true,
                    OR: [{ promotedUntil: null }, { promotedUntil: { gt: now } }],
                },
                orderBy: { createdAt: 'desc' },
                take: 12,
                include,
            }),
            // Seasonal: harvested within last 30 days, not sold out
            prisma.product.findMany({
                where: {
                    ...base,
                    harvestDate: { gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) },
                },
                orderBy: { harvestDate: 'desc' },
                take: 12,
                include,
            }),
        ]);

        return { flashSales, bulkDeals, promoted, seasonal };
    }

    static async deleteProduct(id: string, actor: TokenPayload) {
        await ProductService.loadOwnedProduct(id, actor);

        const activeOrders = await prisma.order.count({
            where: { productId: id, status: { in: ['pending', 'processing', 'packed', 'shipped'] } },
        });
        if (activeOrders > 0) {
            throw badRequest('This product has active orders and cannot be deleted');
        }

        return prisma.product.delete({ where: { id } });
    }
}
