import { Router } from 'express';
import { Role } from '@prisma/client';
import { VehicleController } from './vehicleController.js';
import { authenticate, requireRole } from '../../middlewares/authMiddleware.js';
import { validateBody, validateParams } from '../../middlewares/validationMiddleware.js';
import {
    createVehicleSchema,
    objectIdParamsSchema,
    updateVehicleSchema,
} from '../../utils/validators.js';
import { uploadVehicleImage } from '../../middlewares/uploadMiddleware.js';

const router = Router();

router.use(authenticate, requireRole([Role.LOGISTICS]));

router.post('/', validateBody(createVehicleSchema), VehicleController.createVehicle);
router.get('/me', VehicleController.getMyVehicles);
router.put(
    '/:id',
    validateParams(objectIdParamsSchema),
    validateBody(updateVehicleSchema),
    VehicleController.updateVehicle
);
router.post('/:id/image', validateParams(objectIdParamsSchema), uploadVehicleImage, VehicleController.uploadVehicleImage);
router.delete('/:id', validateParams(objectIdParamsSchema), VehicleController.deleteVehicle);

export default router;
