import type { Request, Response } from 'express';
import { prisma } from '../../config/prisma.js';
import { asyncHandler, badRequest, conflict, forbidden, notFound } from '../../utils/AppError.js';
import { currentUser } from '../../middlewares/authMiddleware.js';
import { emitToOrder, emitToUser } from '../../socket/index.js';

export class LogisticsController {
    // 1. Open delivery requests
    static getAvailableRoutes = asyncHandler(async (_req: Request, res: Response) => {
        const routes = await prisma.deliveryRoute.findMany({
            where: { routeStatus: 'PENDING' },
            include: {
                order: {
                    include: {
                        product: { select: { name: true, imageUrls: true, region: true } },
                        customer: { select: { name: true } },
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
            take: 200,
        });
        res.json(routes);
    });

    // 2. Routes assigned to the authenticated driver
    static getMyRoutes = asyncHandler(async (req: Request, res: Response) => {
        const routes = await prisma.deliveryRoute.findMany({
            where: { driverId: currentUser(req).id },
            include: {
                order: {
                    include: { product: { select: { name: true, imageUrls: true } } },
                },
            },
            orderBy: { updatedAt: 'desc' },
            take: 200,
        });
        res.json(routes);
    });

    // 3. Accept a route (atomic: only one driver can win the race)
    static acceptRoute = asyncHandler(async (req: Request, res: Response) => {
        const driverId = currentUser(req).id;
        const routeId = req.params.id as string;
        const { vehicleId } = req.body as { vehicleId?: string };

        const existing = await prisma.deliveryRoute.findUnique({ where: { id: routeId } });
        if (!existing) throw notFound('Route not found');

        if (vehicleId) {
            const vehicle = await prisma.vehicle.findUnique({
                where: { id: vehicleId },
                select: { ownerId: true },
            });
            if (!vehicle || vehicle.ownerId !== driverId) {
                throw forbidden('You can only assign your own vehicle');
            }
        }

        const claimed = await prisma.deliveryRoute.updateMany({
            where: { id: routeId, routeStatus: 'PENDING' },
            data: {
                driverId,
                routeStatus: 'ACCEPTED',
                ...(vehicleId ? { vehicleId } : {}),
            },
        });
        if (claimed.count !== 1) {
            throw conflict('Route unavailable or already assigned.');
        }

        const route = await prisma.deliveryRoute.findUnique({ where: { id: routeId } });
        const order = await prisma.order.findUnique({
            where: { id: existing.orderId },
            include: { product: { select: { farmerId: true } } },
        });

        if (order) {
            emitToUser(
                order.customerId,
                'notification',
                {
                    type: 'logistics',
                    message: `A truck has been assigned to Order #${order.id.slice(0, 8)}`,
                }
            );
            emitToUser(
                order.product.farmerId,
                'notification',
                {
                    type: 'logistics',
                    message: `A truck is en-route for pickup for Order #${order.id.slice(0, 8)}`,
                }
            );
        }

        res.json(route);
    });

    // 4. Update route status
    static updateRouteStatus = asyncHandler(async (req: Request, res: Response) => {
        const driverId = currentUser(req).id;
        const routeId = req.params.id as string;
        const { routeStatus, driverNotes, proofOfDeliveryUrl } = req.body as {
            routeStatus: 'AT_PICKUP' | 'IN_TRANSIT' | 'DELIVERED';
            driverNotes?: string;
            proofOfDeliveryUrl?: string;
        };

        const existing = await prisma.deliveryRoute.findUnique({ where: { id: routeId } });
        if (!existing) throw notFound('Route not found');
        if (existing.driverId !== driverId) throw forbidden('This route is not assigned to you');

        const route = await prisma.$transaction(async (tx) => {
            const updated = await tx.deliveryRoute.update({
                where: { id: routeId },
                data: {
                    routeStatus,
                    ...(driverNotes ? { driverNotes } : {}),
                    ...(proofOfDeliveryUrl ? { proofOfDeliveryUrl } : {}),
                    ...(routeStatus === 'DELIVERED' ? { actualDelivery: new Date() } : {}),
                },
            });

            if (routeStatus === 'DELIVERED') {
                // Only advance orders that are actually in transit; never resurrect
                // cancelled/completed orders.
                await tx.order.updateMany({
                    where: {
                        id: updated.orderId,
                        status: { in: ['processing', 'packed', 'shipped'] },
                    },
                    data: { status: 'delivered' },
                });
            }

            return updated;
        });

        res.json(route);
    });

    // 5. Live tracking ping
    static updateLocation = asyncHandler(async (req: Request, res: Response) => {
        const driverId = currentUser(req).id;
        const routeId = req.params.id as string;
        const { lat, lng } = req.body as { lat: number; lng: number };

        const existing = await prisma.deliveryRoute.findUnique({ where: { id: routeId } });
        if (!existing) throw notFound('Route not found');
        if (existing.driverId !== driverId) throw forbidden('This route is not assigned to you');
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
            throw badRequest('Invalid coordinates');
        }

        const route = await prisma.deliveryRoute.update({
            where: { id: routeId },
            data: { currentLat: lat, currentLng: lng },
        });

        emitToOrder(route.orderId, 'truck_location', {
            lat,
            lng,
            routeId: route.id,
        });

        res.json({ success: true });
    });
}
