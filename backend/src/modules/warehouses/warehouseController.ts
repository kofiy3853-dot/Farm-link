import type { Request, Response } from 'express';
import { prisma } from '../../config/prisma.js';
import { asyncHandler, conflict, forbidden, notFound } from '../../utils/AppError.js';
import { currentUser } from '../../middlewares/authMiddleware.js';

export class WarehouseController {
    static createWarehouse = asyncHandler(async (req: Request, res: Response) => {
        const managerId = currentUser(req).id;
        const { name, location, totalCapacityMT, hasColdStorage, operatingHours, pricingPerMT } =
            req.body as {
                name: string;
                location: string;
                totalCapacityMT: number;
                hasColdStorage?: boolean;
                operatingHours?: string;
                pricingPerMT?: number;
            };

        const warehouse = await prisma.warehouse.create({
            data: {
                managerId,
                name,
                location,
                totalCapacityMT,
                ...(hasColdStorage !== undefined ? { hasColdStorage } : {}),
                ...(operatingHours !== undefined ? { operatingHours } : {}),
                ...(pricingPerMT !== undefined ? { pricingPerMT } : {}),
            },
        });

        res.status(201).json(warehouse);
    });

    static getMyWarehouses = asyncHandler(async (req: Request, res: Response) => {
        const warehouses = await prisma.warehouse.findMany({
            where: { managerId: currentUser(req).id },
            include: {
                inventories: {
                    include: {
                        owner: { select: { id: true, name: true, email: true } },
                    },
                    orderBy: { storedAt: 'desc' },
                },
            },
            orderBy: { createdAt: 'desc' },
            take: 100,
        });
        res.json(warehouses);
    });

    static updateWarehouse = asyncHandler(async (req: Request, res: Response) => {
        const managerId = currentUser(req).id;
        const id = req.params.id as string;
        const { name, location, totalCapacityMT, hasColdStorage, operatingHours, pricingPerMT } =
            req.body as {
                name?: string;
                location?: string;
                totalCapacityMT?: number;
                hasColdStorage?: boolean;
                operatingHours?: string;
                pricingPerMT?: number;
            };

        const existing = await prisma.warehouse.findUnique({ where: { id } });
        if (!existing) throw notFound('Warehouse not found');
        if (existing.managerId !== managerId) throw forbidden('You do not manage this warehouse');

        if (totalCapacityMT !== undefined && totalCapacityMT < existing.usedCapacityMT) {
            throw conflict('Capacity cannot be lower than the quantity currently stored');
        }

        const warehouse = await prisma.warehouse.update({
            where: { id },
            data: {
                ...(name !== undefined ? { name } : {}),
                ...(location !== undefined ? { location } : {}),
                ...(totalCapacityMT !== undefined ? { totalCapacityMT } : {}),
                ...(hasColdStorage !== undefined ? { hasColdStorage } : {}),
                ...(operatingHours !== undefined ? { operatingHours } : {}),
                ...(pricingPerMT !== undefined ? { pricingPerMT } : {}),
            },
        });

        res.json(warehouse);
    });

    static addInventory = asyncHandler(async (req: Request, res: Response) => {
        const managerId = currentUser(req).id;
        const warehouseId = req.params.warehouseId as string;
        const { ownerId, ownerEmail, productName, quantityMT, expiryDate } = req.body as {
            ownerId?: string;
            ownerEmail?: string;
            productName: string;
            quantityMT: number;
            expiryDate?: Date;
        };

        let resolvedOwnerId = managerId;
        if (ownerId) {
            const owner = await prisma.user.findUnique({ where: { id: ownerId }, select: { id: true } });
            if (!owner) throw notFound('Inventory owner user not found');
            resolvedOwnerId = owner.id;
        } else if (ownerEmail) {
            const owner = await prisma.user.findUnique({ where: { email: ownerEmail }, select: { id: true } });
            if (!owner) throw notFound(`No user found with email ${ownerEmail}`);
            resolvedOwnerId = owner.id;
        }

        const inventory = await prisma.$transaction(async (tx) => {
            const warehouse = await tx.warehouse.findUnique({ where: { id: warehouseId } });
            if (!warehouse) throw notFound('Warehouse not found');
            if (warehouse.managerId !== managerId) {
                throw forbidden('You do not manage this warehouse');
            }
            if (warehouse.usedCapacityMT + quantityMT > warehouse.totalCapacityMT) {
                throw conflict('Not enough warehouse capacity');
            }

            // Conditional update keeps capacity consistent under concurrent writes.
            const updated = await tx.warehouse.updateMany({
                where: {
                    id: warehouseId,
                    usedCapacityMT: { lte: warehouse.totalCapacityMT - quantityMT },
                },
                data: { usedCapacityMT: { increment: quantityMT } },
            });
            if (updated.count !== 1) throw conflict('Not enough warehouse capacity');

            return tx.warehouseInventory.create({
                data: {
                    warehouseId,
                    ownerId: resolvedOwnerId,
                    productName,
                    quantityMT,
                    ...(expiryDate ? { expiryDate } : {}),
                },
                include: {
                    owner: { select: { id: true, name: true, email: true } },
                },
            });
        });

        res.status(201).json(inventory);
    });

    static dispatchInventory = asyncHandler(async (req: Request, res: Response) => {
        const managerId = currentUser(req).id;
        const warehouseId = req.params.warehouseId as string;
        const inventoryId = req.params.inventoryId as string;

        const inventory = await prisma.$transaction(async (tx) => {
            const warehouse = await tx.warehouse.findUnique({ where: { id: warehouseId } });
            if (!warehouse) throw notFound('Warehouse not found');
            if (warehouse.managerId !== managerId) {
                throw forbidden('You do not manage this warehouse');
            }

            const record = await tx.warehouseInventory.findUnique({ where: { id: inventoryId } });
            if (!record || record.warehouseId !== warehouseId || record.status === 'DISPATCHED') {
                throw notFound('Active inventory record not found');
            }

            const dispatched = await tx.warehouseInventory.updateMany({
                where: { id: inventoryId, status: { not: 'DISPATCHED' } },
                data: { status: 'DISPATCHED' },
            });
            if (dispatched.count !== 1) throw conflict('Inventory was already dispatched');

            const nextUsed = Math.max(0, Number((warehouse.usedCapacityMT - record.quantityMT).toFixed(4)));
            await tx.warehouse.update({
                where: { id: warehouseId },
                data: { usedCapacityMT: nextUsed },
            });

            return tx.warehouseInventory.findUnique({ where: { id: inventoryId } });
        });

        res.json(inventory);
    });
}
