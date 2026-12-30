import type { Request, Response } from 'express';
import { OrderStatus } from '@prisma/client';
import { OrderService, type CreateOrderInput, type QuoteOrderInput } from './orderService.js';
import { asyncHandler } from '../../utils/AppError.js';
import { currentUser } from '../../middlewares/authMiddleware.js';
import { getPaginationParams } from '../../utils/pagination.js';

export class OrderController {
    static quote = asyncHandler(async (req: Request, res: Response) => {
        const quote = await OrderService.quoteOrder(currentUser(req), req.body as QuoteOrderInput);
        res.json(quote);
    });

    static create = asyncHandler(async (req: Request, res: Response) => {
        const order = await OrderService.createOrder(currentUser(req), req.body as CreateOrderInput);
        res.status(201).json(order);
    });

    static getCustomerOrders = asyncHandler(async (req: Request, res: Response) => {
        const orders = await OrderService.getCustomerOrders(currentUser(req).id);
        res.json(orders);
    });

    static getFarmerOrders = asyncHandler(async (req: Request, res: Response) => {
        const orders = await OrderService.getFarmerOrders(currentUser(req).id);
        res.json(orders);
    });

    static updateStatus = asyncHandler(async (req: Request, res: Response) => {
        const { status, logisticsPartner } = req.body as { status: OrderStatus; logisticsPartner?: string };
        const order = await OrderService.updateOrderStatus(req.params.id as string, status, currentUser(req), { logisticsPartner });
        res.json(order);
    });

    static getById = asyncHandler(async (req: Request, res: Response) => {
        const order = await OrderService.getOrderById(req.params.id as string, currentUser(req));
        res.json(order);
    });

    static cancel = asyncHandler(async (req: Request, res: Response) => {
        const order = await OrderService.cancelOrder(req.params.id as string, currentUser(req));
        res.json(order);
    });

    static getAll = asyncHandler(async (req: Request, res: Response) => {
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 20;
        const { page: validPage, limit: validLimit, skip } = getPaginationParams(page, limit);

        const { orders, total } = await OrderService.getAllOrders(skip, validLimit);

        res.json({
            success: true,
            data: orders,
            pagination: {
                page: validPage,
                limit: validLimit,
                total,
                totalPages: Math.ceil(total / validLimit),
            },
        });
    });
}
