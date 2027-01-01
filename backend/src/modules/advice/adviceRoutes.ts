import { Router } from 'express';
import { AdviceController } from './adviceController.js';
import { authenticate } from '../../middlewares/authMiddleware.js';
import { validateBody, validateParams } from '../../middlewares/validationMiddleware.js';
import { createAdviceRequestSchema, objectIdParamsSchema, updateAdviceRequestStatusSchema } from '../../utils/validators.js';

const router = Router();

router.post('/', authenticate, validateBody(createAdviceRequestSchema), AdviceController.create);
router.get('/mine', authenticate, AdviceController.mine);
router.patch('/:id/status', authenticate, validateParams(objectIdParamsSchema), validateBody(updateAdviceRequestStatusSchema), AdviceController.updateStatus);

export default router;
