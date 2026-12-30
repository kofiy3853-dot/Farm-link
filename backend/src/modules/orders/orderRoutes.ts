import { Router } from 'express';
import { Role } from '@prisma/client';
import { OrderController } from './orderController.js';
import { authenticate, requireRole } from '../../middlewares/authMiddleware.js';
import { validateBody, validateParams } from '../../middlewares/validationMiddleware.js';
import {
    createOrderSchema,
    objectIdParamsSchema,
    quoteOrderSchema,
    updateOrderStatusSchema,
} from '../../utils/validators.js';

const router = Router();

// Customer routes
router.post(
    '/quote',
    authenticate,
    requireRole([Role.CUSTOMER]),
    validateBody(quoteOrderSchema),
    OrderController.quote
);
router.post(
    '/',
    authenticate,
    requireRole([Role.CUSTOMER]),
    validateBody(createOrderSchema),
    OrderController.create
);
router.get('/customer', authenticate, requireRole([Role.CUSTOMER]), OrderController.getCustomerOrders);

// Farmer routes
router.get('/farmer', authenticate, requireRole([Role.FARMER]), OrderController.getFarmerOrders);

// Shared routes (ownership enforced in the service)
router.patch(
    '/:id/status',
    authenticate,
    validateParams(objectIdParamsSchema),
    validateBody(updateOrderStatusSchema),
    OrderController.updateStatus
);
router.get('/:id', authenticate, validateParams(objectIdParamsSchema), OrderController.getById);
router.delete('/:id', authenticate, validateParams(objectIdParamsSchema), OrderController.cancel);

// Admin-only listing of every order
router.get('/', authenticate, requireRole([Role.ADMIN]), OrderController.getAll);

export default router;
