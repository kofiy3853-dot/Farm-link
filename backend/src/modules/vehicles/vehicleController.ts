import type { Request, Response } from 'express';
import { prisma } from '../../config/prisma.js';
import { asyncHandler, badRequest, forbidden, notFound } from '../../utils/AppError.js';
import { currentUser } from '../../middlewares/authMiddleware.js';
import { cleanupFiles } from '../../middlewares/uploadMiddleware.js';

export class VehicleController {
    static createVehicle = asyncHandler(async (req: Request, res: Response) => {
        const ownerId = currentUser(req).id;
        const { licensePlate, vehicleType, capacityMT, isColdStorage, insuranceExpiry } = req.body as {
            licensePlate: string;
            vehicleType: string;
            capacityMT: number;
            isColdStorage?: boolean;
            insuranceExpiry?: Date;
        };

        const vehicle = await prisma.vehicle.create({
            data: {
                ownerId,
                licensePlate: licensePlate.toUpperCase(),
                vehicleType,
                capacityMT,
                ...(isColdStorage !== undefined ? { isColdStorage } : {}),
                ...(insuranceExpiry ? { insuranceExpiry } : {}),
            },
        });

        res.status(201).json(vehicle);
    });

    static getMyVehicles = asyncHandler(async (req: Request, res: Response) => {
        const vehicles = await prisma.vehicle.findMany({
            where: { ownerId: currentUser(req).id },
            orderBy: { createdAt: 'desc' },
            take: 200,
        });
        res.json(vehicles);
    });

    static updateVehicle = asyncHandler(async (req: Request, res: Response) => {
        const ownerId = currentUser(req).id;
        const id = req.params.id as string;
        const { vehicleType, capacityMT, isColdStorage, insuranceExpiry, status } = req.body as {
            vehicleType?: string;
            capacityMT?: number;
            isColdStorage?: boolean;
            insuranceExpiry?: Date;
            status?: 'AVAILABLE' | 'IN_TRANSIT' | 'MAINTENANCE';
        };

        const existing = await prisma.vehicle.findUnique({ where: { id } });
        if (!existing) throw notFound('Vehicle not found');
        if (existing.ownerId !== ownerId) throw forbidden('You do not own this vehicle');

        const vehicle = await prisma.vehicle.update({
            where: { id },
            data: {
                ...(vehicleType !== undefined ? { vehicleType } : {}),
                ...(capacityMT !== undefined ? { capacityMT } : {}),
                ...(isColdStorage !== undefined ? { isColdStorage } : {}),
                ...(insuranceExpiry ? { insuranceExpiry } : {}),
                ...(status !== undefined ? { status } : {}),
            },
        });

        res.json(vehicle);
    });

    static uploadVehicleImage = asyncHandler(async (req: Request, res: Response) => {
        const ownerId = currentUser(req).id;
        const id = req.params.id as string;
        const file = (req as any).file as Express.Multer.File | undefined;
        if (!file) throw badRequest('No image file provided');

        const existing = await prisma.vehicle.findUnique({ where: { id } });
        if (!existing) {
            await cleanupFiles([file.path]);
            throw notFound('Vehicle not found');
        }
        if (existing.ownerId !== ownerId) {
            await cleanupFiles([file.path]);
            throw forbidden('You do not own this vehicle');
        }

        try {
            const cloudinary = (await import('../../config/cloudinary.js')).default;
            const result = await cloudinary.uploader.upload(file.path, {
                folder: 'farmlink/vehicles',
                resource_type: 'image',
            });
            const vehicle = await prisma.vehicle.update({
                where: { id },
                data: { imageUrl: result.secure_url },
            });
            res.json(vehicle);
        } finally {
            await cleanupFiles([file.path]);
        }
    });

    static deleteVehicle = asyncHandler(async (req: Request, res: Response) => {
        const ownerId = currentUser(req).id;
        const id = req.params.id as string;

        const existing = await prisma.vehicle.findUnique({ where: { id } });
        if (!existing) throw notFound('Vehicle not found');
        if (existing.ownerId !== ownerId) throw forbidden('You do not own this vehicle');

        await prisma.vehicle.delete({ where: { id } });
        res.json({ message: 'Vehicle deleted successfully' });
    });
}
