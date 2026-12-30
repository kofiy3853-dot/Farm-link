import { Router } from 'express';
import { Role } from '@prisma/client';
import { LogisticsController } from './logisticsController.js';
import { authenticate, requireRole } from '../../middlewares/authMiddleware.js';
import { validateBody, validateParams } from '../../middlewares/validationMiddleware.js';
import {
    acceptRouteSchema,
    objectIdParamsSchema,
    updateLocationSchema,
    updateRouteStatusSchema,
} from '../../utils/validators.js';

const router = Router();

router.use(authenticate, requireRole([Role.LOGISTICS]));

router.get('/available', LogisticsController.getAvailableRoutes);
router.get('/me', LogisticsController.getMyRoutes);
router.post(
    '/:id/accept',
    validateParams(objectIdParamsSchema),
    validateBody(acceptRouteSchema),
    LogisticsController.acceptRoute
);
router.put(
    '/:id/status',
    validateParams(objectIdParamsSchema),
    validateBody(updateRouteStatusSchema),
    LogisticsController.updateRouteStatus
);
router.put(
    '/:id/location',
    validateParams(objectIdParamsSchema),
    validateBody(updateLocationSchema),
    LogisticsController.updateLocation
);

export default router;
