import { Router } from 'express';
import { Role } from '@prisma/client';
import { DisputeController } from './disputeController.js';
import { authenticate, requireRole } from '../../middlewares/authMiddleware.js';
import { validateBody, validateParams } from '../../middlewares/validationMiddleware.js';
import {
    objectIdParamsSchema,
    raiseDisputeSchema,
    resolveDisputeSchema,
} from '../../utils/validators.js';

const router = Router();

// Buyer / farmer routes
router.post('/', authenticate, validateBody(raiseDisputeSchema), DisputeController.raiseDispute);
router.get('/', authenticate, DisputeController.getUserDisputes);
router.get('/:id', authenticate, validateParams(objectIdParamsSchema), DisputeController.getDisputeById);

// Admin routes
router.get(
    '/admin/all',
    authenticate,
    requireRole([Role.ADMIN]),
    DisputeController.getAllDisputes
);

router.post(
    '/:id/resolve',
    authenticate,
    requireRole([Role.ADMIN]),
    validateParams(objectIdParamsSchema),
    validateBody(resolveDisputeSchema),
    DisputeController.resolveDispute
);

export default router;
