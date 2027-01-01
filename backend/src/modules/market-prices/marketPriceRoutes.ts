import { Router } from 'express';
import { Role } from '@prisma/client';
import { MarketPriceController } from './marketPriceController.js';
import { authenticate, requireRole } from '../../middlewares/authMiddleware.js';
import { validateBody, validateParams } from '../../middlewares/validationMiddleware.js';
import { createMarketPriceSchema, objectIdParamsSchema } from '../../utils/validators.js';

const router = Router();

// Public read endpoints for price observations with location, unit & observationDate
router.get('/', MarketPriceController.list);
router.get('/:id', validateParams(objectIdParamsSchema), MarketPriceController.getById);

// Admin-only write endpoints for verified wholesale market observations
router.post(
    '/',
    authenticate,
    requireRole([Role.ADMIN]),
    validateBody(createMarketPriceSchema),
    MarketPriceController.create
);
router.delete(
    '/:id',
    authenticate,
    requireRole([Role.ADMIN]),
    validateParams(objectIdParamsSchema),
    MarketPriceController.remove
);

export default router;
