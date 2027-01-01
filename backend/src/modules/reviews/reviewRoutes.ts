import { Router } from 'express';
import { Role } from '@prisma/client';
import { ReviewController } from './reviewController.js';
import { authenticate, optionalAuthenticate, requireRole } from '../../middlewares/authMiddleware.js';
import { strictLimiter } from '../../middlewares/rateLimitMiddleware.js';
import { validateBody, validateParams } from '../../middlewares/validationMiddleware.js';
import {
    objectIdParamsSchema,
    reviewBodySchema,
    reviewParamsSchema,
} from '../../utils/validators.js';

const router = Router();

// Public: anyone can read real reviews for a product; authentication is optional
// so the signed-in buyer's own review can be flagged.
router.get(
    '/products/:productId',
    optionalAuthenticate,
    validateParams(reviewParamsSchema),
    ReviewController.list
);

router.post(
    '/products/:productId',
    authenticate,
    requireRole([Role.CUSTOMER]),
    strictLimiter,
    validateParams(reviewParamsSchema),
    validateBody(reviewBodySchema),
    ReviewController.save
);

router.delete(
    '/:id',
    authenticate,
    strictLimiter,
    validateParams(objectIdParamsSchema),
    ReviewController.remove
);

export default router;
