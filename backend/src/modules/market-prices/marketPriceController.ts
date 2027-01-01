import type { Request, Response } from 'express';
import { Category } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { asyncHandler, notFound } from '../../utils/AppError.js';
import { currentUser } from '../../middlewares/authMiddleware.js';

export class MarketPriceController {
    static list = asyncHandler(async (req: Request, res: Response) => {
        const commodity = typeof req.query.commodity === 'string' ? req.query.commodity.trim() : '';
        const location = typeof req.query.location === 'string' ? req.query.location.trim() : '';
        const region = typeof req.query.region === 'string' ? req.query.region.trim() : '';
        const unit = typeof req.query.unit === 'string' ? req.query.unit.trim() : '';
        const categoryParam = typeof req.query.category === 'string' ? req.query.category.trim().toUpperCase() : '';
        const fromDate = typeof req.query.fromDate === 'string' ? new Date(req.query.fromDate) : null;
        const toDate = typeof req.query.toDate === 'string' ? new Date(req.query.toDate) : null;
        const rawLimit = Number(req.query.limit ?? 200);
        const take = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), 500) : 200;

        const where: Record<string, unknown> = {};
        if (commodity) where.commodity = { contains: commodity, mode: 'insensitive' };
        if (location) where.location = { contains: location, mode: 'insensitive' };
        if (region && region.toUpperCase() !== 'ALL') where.region = region;
        if (unit) where.unit = { equals: unit, mode: 'insensitive' };
        if (categoryParam && categoryParam !== 'ALL' && categoryParam in Category) {
            where.category = categoryParam as Category;
        }
        if ((fromDate && !Number.isNaN(fromDate.getTime())) || (toDate && !Number.isNaN(toDate.getTime()))) {
            const dateFilter: Record<string, Date> = {};
            if (fromDate && !Number.isNaN(fromDate.getTime())) dateFilter.gte = fromDate;
            if (toDate && !Number.isNaN(toDate.getTime())) dateFilter.lte = toDate;
            where.observationDate = dateFilter;
        }

        const observations = await prisma.marketPrice.findMany({
            where: where as any,
            orderBy: [{ observationDate: 'desc' }, { createdAt: 'desc' }],
            take,
        });

        res.json({
            count: observations.length,
            observations,
        });
    });

    static getById = asyncHandler(async (req: Request, res: Response) => {
        const observation = await prisma.marketPrice.findUnique({
            where: { id: req.params.id as string },
        });
        if (!observation) throw notFound('Market price observation not found');
        res.json(observation);
    });

    static create = asyncHandler(async (req: Request, res: Response) => {
        const actor = currentUser(req);
        const body = req.body as {
            commodity: string;
            category?: Category;
            location: string;
            region: string;
            unit: string;
            price: number;
            currency?: string;
            observationDate: Date;
            source?: string;
            notes?: string;
        };

        const observation = await prisma.marketPrice.create({
            data: {
                commodity: body.commodity,
                category: body.category ?? Category.OTHER,
                location: body.location,
                region: body.region,
                unit: body.unit,
                price: Number(body.price.toFixed(2)),
                currency: (body.currency ?? 'GHS').toUpperCase(),
                observationDate: body.observationDate,
                source: body.source?.trim() || 'FarmLink Field Survey',
                notes: body.notes?.trim() || null,
                recordedById: actor.id,
            },
        });

        res.status(201).json(observation);
    });

    static remove = asyncHandler(async (req: Request, res: Response) => {
        const id = req.params.id as string;
        const existing = await prisma.marketPrice.findUnique({ where: { id } });
        if (!existing) throw notFound('Market price observation not found');
        await prisma.marketPrice.delete({ where: { id } });
        res.json({ message: 'Market price observation deleted' });
    });
}
