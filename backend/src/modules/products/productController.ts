import type { Request, Response } from 'express';
import { ProductService, type ProductInput, type ProductMedia } from './productService.js';
import { asyncHandler } from '../../utils/AppError.js';
import { currentUser } from '../../middlewares/authMiddleware.js';
import type { UploadedFiles } from '../../middlewares/uploadMiddleware.js';

function extractMedia(req: Request): ProductMedia {
    const files = req.files as UploadedFiles;
    const imagePaths = files?.images?.map((file) => file.path) ?? [];
    const videoPath = files?.video?.[0]?.path;

    let imageOrder: string[] | undefined;
    if (typeof req.body?.imageOrder === 'string') {
        try {
            const parsed: unknown = JSON.parse(req.body.imageOrder);
            if (Array.isArray(parsed) && parsed.every((value) => typeof value === 'string')) {
                imageOrder = parsed as string[];
            }
        } catch {
            // Ignore malformed optional ordering hints.
        }
    }

    return {
        ...(imagePaths.length > 0 ? { imagePaths } : {}),
        ...(videoPath ? { videoPath } : {}),
        ...(imageOrder ? { imageOrder } : {}),
    };
}

export class ProductController {
    static create = asyncHandler(async (req: Request, res: Response) => {
        const product = await ProductService.createProduct(
            currentUser(req).id,
            req.body as ProductInput,
            extractMedia(req)
        );
        res.status(201).json(product);
    });

    static getAll = asyncHandler(async (req: Request, res: Response) => {
        const products = await ProductService.getAllProducts(req.query as Record<string, unknown>);
        res.json(products);
    });

    static getDeals = asyncHandler(async (_req: Request, res: Response) => {
        const deals = await ProductService.getDeals();
        res.json(deals);
    });

    static getById = asyncHandler(async (req: Request, res: Response) => {
        const product = await ProductService.getProductById(req.params.id as string);
        if (!product) {
            res.status(404).json({ error: 'Product not found' });
            return;
        }
        res.json(product);
    });

    static getMine = asyncHandler(async (req: Request, res: Response) => {
        const products = await ProductService.getProductsByFarmer(currentUser(req).id);
        res.json(products);
    });

    static update = asyncHandler(async (req: Request, res: Response) => {
        const product = await ProductService.updateProduct(
            req.params.id as string,
            currentUser(req),
            req.body as ProductInput,
            extractMedia(req)
        );
        res.json(product);
    });

    static remove = asyncHandler(async (req: Request, res: Response) => {
        await ProductService.deleteProduct(req.params.id as string, currentUser(req));
        res.json({ message: 'Product deleted' });
    });
}
