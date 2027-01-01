import { Router } from 'express';
import { Role } from '@prisma/client';
import { ProductController } from './productController.js';
import { authenticate, requireRole } from '../../middlewares/authMiddleware.js';
import { uploadProductMedia } from '../../middlewares/uploadMiddleware.js';
import { strictLimiter } from '../../middlewares/rateLimitMiddleware.js';
import { validateBody, validateParams, validateQuery } from '../../middlewares/validationMiddleware.js';
import {
    createProductSchema,
    objectIdParamsSchema,
    productFilterSchema,
    updateProductSchema,
} from '../../utils/validators.js';

const router = Router();

// Public routes
router.get('/', validateQuery(productFilterSchema), ProductController.getAll);

// Static routes (must be declared before /:id to avoid shadowing)
router.get('/deals', ProductController.getDeals);

router.get(
    '/mine',
    authenticate,
    requireRole([Role.FARMER]),
    ProductController.getMine
);

router.post(
    '/',
    authenticate,
    requireRole([Role.FARMER]),
    strictLimiter,
    uploadProductMedia,
    validateBody(createProductSchema),
    ProductController.create
);

router.put(
    '/:id',
    authenticate,
    requireRole([Role.FARMER]),
    strictLimiter,
    uploadProductMedia,
    validateParams(objectIdParamsSchema),
    validateBody(updateProductSchema),
    ProductController.update
);

router.delete(
    '/:id',
    authenticate,
    requireRole([Role.FARMER]),
    validateParams(objectIdParamsSchema),
    ProductController.remove
);

// Public detail route (declared last so static paths win)
router.get('/:id', validateParams(objectIdParamsSchema), ProductController.getById);

export default router;
