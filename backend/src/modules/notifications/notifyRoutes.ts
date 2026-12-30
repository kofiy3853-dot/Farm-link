import { Router } from 'express';
import { NotificationController } from './notifyController.js';
import { authenticate } from '../../middlewares/authMiddleware.js';
import { validateParams } from '../../middlewares/validationMiddleware.js';
import { objectIdParamsSchema } from '../../utils/validators.js';

const router = Router();

router.use(authenticate);

router.get('/', NotificationController.getNotifications);
router.put('/:id/read', validateParams(objectIdParamsSchema), NotificationController.markAsRead);
router.delete('/:id', validateParams(objectIdParamsSchema), NotificationController.deleteNotification);

export default router;
