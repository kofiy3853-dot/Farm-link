import type { Request, Response } from 'express';
import { ReviewService, type ReviewInput } from './reviewService.js';
import { asyncHandler } from '../../utils/AppError.js';
import { currentUser } from '../../middlewares/authMiddleware.js';

export class ReviewController {
    static list = asyncHandler(async (req: Request, res: Response) => {
        const result = await ReviewService.getProductReviews(
            req.params.productId as string,
            req.user?.id
        );
        res.json(result);
    });

    static save = asyncHandler(async (req: Request, res: Response) => {
        const result = await ReviewService.saveReview(
            req.params.productId as string,
            currentUser(req),
            req.body as ReviewInput
        );
        res.status(201).json(result);
    });

    static remove = asyncHandler(async (req: Request, res: Response) => {
        const result = await ReviewService.deleteReview(req.params.id as string, currentUser(req));
        res.json(result);
    });
}
