import { Router } from 'express';
import { WishlistController } from './wishlistController.js';
import { authenticate } from '../../middlewares/authMiddleware.js';
import { validateBody, validateParams } from '../../middlewares/validationMiddleware.js';
import {
    wishlistBodySchema,
    wishlistProductParamsSchema,
    wishlistSyncSchema,
} from '../../utils/validators.js';

const router = Router();

router.use(authenticate);

router.get('/', WishlistController.list);
router.post('/', validateBody(wishlistBodySchema), WishlistController.add);
router.post('/sync', validateBody(wishlistSyncSchema), WishlistController.sync);
router.delete('/:productId', validateParams(wishlistProductParamsSchema), WishlistController.remove);

export default router;
