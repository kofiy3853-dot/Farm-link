import { Router } from 'express';
import { AuthController } from './authController.js';
import { authLimiter } from '../../middlewares/rateLimitMiddleware.js';
import { authenticate } from '../../middlewares/authMiddleware.js';
import { validateBody } from '../../middlewares/validationMiddleware.js';
import { loginSchema, registerSchema } from '../../utils/validators.js';

const router = Router();

router.post('/register', authLimiter, validateBody(registerSchema), AuthController.register);
router.post('/login', authLimiter, validateBody(loginSchema), AuthController.login);
router.get('/me', authenticate, AuthController.me);

export default router;
