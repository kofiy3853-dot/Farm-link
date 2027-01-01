import { Router } from 'express';
import { AdminController } from './adminController.js';
import { authenticate, isAdmin } from '../../middlewares/authMiddleware.js';
import { validateBody, validateParams } from '../../middlewares/validationMiddleware.js';
import {
    announcementSchema,
    objectIdParamsSchema,
    reviewTransporterApplicationSchema,
    updateUserRoleSchema,
} from '../../utils/validators.js';

const router = Router();

// Every route below requires an authenticated administrator.
router.use(authenticate, isAdmin);

router.get('/stats', AdminController.getDashboardStats);

router.get('/users', AdminController.getAllUsers);
router.put(
    '/users/:id/role',
    validateParams(objectIdParamsSchema),
    validateBody(updateUserRoleSchema),
    AdminController.updateUserRole
);
router.delete('/users/:id', validateParams(objectIdParamsSchema), AdminController.deleteUser);

router.get('/products', AdminController.getAllProducts);
router.delete('/products/:id', validateParams(objectIdParamsSchema), AdminController.deleteProduct);

router.get('/finance', AdminController.getFinanceStats);
router.get('/logistics', AdminController.getLogisticsStats);
router.get('/transporter-applications', AdminController.listTransporterApplications);
router.put(
    '/transporter-applications/:id/review',
    validateParams(objectIdParamsSchema),
    validateBody(reviewTransporterApplicationSchema),
    AdminController.reviewTransporterApplication
);
router.get('/compliance', AdminController.getComplianceStats);
router.get('/analytics', AdminController.getAnalytics);
router.get('/communications', AdminController.getCommunications);
router.post(
    '/communications/announce',
    validateBody(announcementSchema),
    AdminController.sendGlobalAnnouncement
);

router.get('/settings', AdminController.getSettings);
router.put('/settings', AdminController.updateSettings);

export default router;
