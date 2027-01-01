import { Router } from 'express';
import { Role } from '@prisma/client';
import { UserController } from './userController.js';
import { authenticate, requireRole } from '../../middlewares/authMiddleware.js';
import { validateBody, validateParams } from '../../middlewares/validationMiddleware.js';
import { objectIdParamsSchema, updateProfileSchema } from '../../utils/validators.js';
import { uploadAvatar } from '../../middlewares/uploadMiddleware.js';

const router = Router();

// Authenticated profile routes
router.get('/profile', authenticate, UserController.getProfile);
router.put('/profile', authenticate, validateBody(updateProfileSchema), UserController.updateProfile);
router.put('/profile/logistics', authenticate, validateBody(updateProfileSchema), UserController.updateProfile);

// Avatar upload — image only, single file
router.post(
    '/profile/avatar',
    authenticate,
    uploadAvatar,
    UserController.uploadAvatar
);

router.get('/analytics/farmer', authenticate, requireRole([Role.FARMER]), UserController.getFarmerAnalytics);
router.get('/analytics/buyer', authenticate, requireRole([Role.CUSTOMER]), UserController.getBuyerAnalytics);

// Public directory
router.get('/farmers', UserController.getFarmers);
router.get('/experts', UserController.getExperts);

// Public profile by id (declared last)
router.get('/:id', validateParams(objectIdParamsSchema), UserController.getUserById);

export default router;
