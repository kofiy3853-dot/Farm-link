import { Router } from 'express';
import { Role } from '@prisma/client';
import { LogisticsController } from './logisticsController.js';
import { MarketplaceController } from './marketplaceController.js';
import { authenticate, optionalAuthenticate, requireRole } from '../../middlewares/authMiddleware.js';
import { validateBody, validateParams, validateQuery } from '../../middlewares/validationMiddleware.js';
import {
    acceptRouteSchema,
    createTransportRequestSchema,
    objectIdParamsSchema,
    submitQuotationSchema,
    transporterApplicationSchema,
    transporterDirectoryQuerySchema,
    updateLocationSchema,
    updateRouteStatusSchema,
    updateTransportRequestStatusSchema,
} from '../../utils/validators.js';

const router = Router();

// ---------------------------------------------------------------------------
// Public logistics marketplace (transporter directory)
// ---------------------------------------------------------------------------

router.get(
    '/transporters',
    validateQuery(transporterDirectoryQuerySchema),
    MarketplaceController.listTransporters
);
router.get(
    '/transporters/:id',
    validateParams(objectIdParamsSchema),
    optionalAuthenticate,
    MarketplaceController.getTransporter
);

// ---------------------------------------------------------------------------
// Authenticated transport request workflow (farmers, buyers, operators, admins)
// ---------------------------------------------------------------------------

router.post(
    '/requests',
    authenticate,
    validateBody(createTransportRequestSchema),
    MarketplaceController.createRequest
);
router.get('/requests/mine', authenticate, MarketplaceController.getMyRequests);
router.get(
    '/requests/open',
    authenticate,
    requireRole([Role.LOGISTICS, Role.ADMIN]),
    MarketplaceController.getOpenRequests
);
router.get(
    '/requests/assigned',
    authenticate,
    requireRole([Role.LOGISTICS, Role.ADMIN]),
    MarketplaceController.getAssignedRequests
);
router.get(
    '/requests/completed',
    authenticate,
    requireRole([Role.LOGISTICS, Role.ADMIN]),
    MarketplaceController.getCompletedRequests
);
router.get(
    '/requests/:id',
    authenticate,
    validateParams(objectIdParamsSchema),
    MarketplaceController.getRequest
);
router.put(
    '/requests/:id/status',
    authenticate,
    validateParams(objectIdParamsSchema),
    validateBody(updateTransportRequestStatusSchema),
    MarketplaceController.updateStatus
);
router.post(
    '/requests/:id/confirm-receipt',
    authenticate,
    validateParams(objectIdParamsSchema),
    MarketplaceController.confirmReceipt
);

// ---------------------------------------------------------------------------
// Quotation workflow
// ---------------------------------------------------------------------------

router.get(
    '/quotations/mine',
    authenticate,
    requireRole([Role.LOGISTICS, Role.ADMIN]),
    MarketplaceController.getMyQuotations
);
router.post(
    '/requests/:id/quotations',
    authenticate,
    requireRole([Role.LOGISTICS, Role.ADMIN]),
    validateParams(objectIdParamsSchema),
    validateBody(submitQuotationSchema),
    MarketplaceController.submitQuotation
);
router.post(
    '/quotations/:id/accept',
    authenticate,
    validateParams(objectIdParamsSchema),
    MarketplaceController.acceptQuotation
);
router.post(
    '/quotations/:id/reject',
    authenticate,
    validateParams(objectIdParamsSchema),
    MarketplaceController.rejectQuotation
);

// ---------------------------------------------------------------------------
// Transporter onboarding applications
// ---------------------------------------------------------------------------

router.get('/transporter-applications/mine', authenticate, MarketplaceController.getMyApplication);
router.post(
    '/transporter-applications',
    authenticate,
    validateBody(transporterApplicationSchema),
    MarketplaceController.saveApplication
);

// ---------------------------------------------------------------------------
// Driver dispatch routes (order-linked DeliveryRoute records)
// ---------------------------------------------------------------------------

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
