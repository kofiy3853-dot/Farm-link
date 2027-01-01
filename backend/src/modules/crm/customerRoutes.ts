import { Router } from 'express';
import { Role } from '@prisma/client';
import { z } from 'zod';
import { CustomerController } from './customerController.js';
import { authenticate, requireRole } from '../../middlewares/authMiddleware.js';
import { validateQuery } from '../../middlewares/validationMiddleware.js';

const router = Router();

const crmQuerySchema = z.object({
    q: z.string().trim().max(100, 'Search is too long').optional(),
});

router.use(authenticate, requireRole([Role.FARMER]));

router.get('/customers', validateQuery(crmQuerySchema), CustomerController.list);

export default router;
