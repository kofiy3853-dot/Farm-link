import { Router } from 'express';
import { Role } from '@prisma/client';
import { WarehouseController } from './warehouseController.js';
import { authenticate, requireRole } from '../../middlewares/authMiddleware.js';
import { validateBody, validateParams } from '../../middlewares/validationMiddleware.js';
import {
    addInventorySchema,
    createWarehouseSchema,
    objectIdParamsSchema,
    updateWarehouseSchema,
} from '../../utils/validators.js';
import { z } from 'zod';

const router = Router();

const warehouseParamsSchema = z.object({
    warehouseId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id format'),
});

const inventoryParamsSchema = warehouseParamsSchema.extend({
    inventoryId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id format'),
});

router.use(authenticate, requireRole([Role.LOGISTICS]));

router.post('/', validateBody(createWarehouseSchema), WarehouseController.createWarehouse);
router.get('/me', WarehouseController.getMyWarehouses);
router.put(
    '/:id',
    validateParams(objectIdParamsSchema),
    validateBody(updateWarehouseSchema),
    WarehouseController.updateWarehouse
);
router.post(
    '/:warehouseId/inventory',
    validateParams(warehouseParamsSchema),
    validateBody(addInventorySchema),
    WarehouseController.addInventory
);
router.put(
    '/:warehouseId/inventory/:inventoryId/dispatch',
    validateParams(inventoryParamsSchema),
    WarehouseController.dispatchInventory
);

export default router;
