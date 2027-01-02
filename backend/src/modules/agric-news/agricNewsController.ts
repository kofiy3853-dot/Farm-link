import type { Request, Response } from 'express';
import { prisma } from '../../config/prisma.js';
import { asyncHandler } from '../../utils/AppError.js';
import { fetchAndProcessNews } from './agricNewsFetcher.js';

export class AgricNewsController {
    static getLatestNews = asyncHandler(async (req: Request, res: Response) => {
        const requested = Number(req.query.limit);
        const take = Number.isFinite(requested) ? Math.min(Math.max(1, Math.floor(requested)), 100) : 20;

        const news = await prisma.agricNews.findMany({
            where: { url: { not: { startsWith: 'https://farmlink.example/mock/' } } },
            orderBy: { published_at: 'desc' },
            take,
        });

        res.json({ news });
    });

    static getNewsByCategory = asyncHandler(async (req: Request, res: Response) => {
        const category = String(req.params.category ?? '').trim();
        const requested = Number(req.query.limit);
        const take = Number.isFinite(requested) ? Math.min(Math.max(1, Math.floor(requested)), 100) : 20;

        const news = await prisma.agricNews.findMany({
            where: {
                category: { contains: category, mode: 'insensitive' },
                url: { not: { startsWith: 'https://farmlink.example/mock/' } },
            },
            orderBy: { published_at: 'desc' },
            take,
        });

        res.json({ news });
    });

    static getNewsArticle = asyncHandler(async (req: Request, res: Response) => {
        const article = await prisma.agricNews.findFirst({
            where: {
                id: req.params.id as string,
                url: { not: { startsWith: 'https://farmlink.example/mock/' } },
            },
        });

        if (!article) {
            res.status(404).json({ success: false, error: 'Article not found', code: 'NOT_FOUND' });
            return;
        }

        res.json({ article });
    });

    // Dev-only: trigger a fresh fetch from the configured news API.
    static refreshNews = asyncHandler(async (_req: Request, res: Response) => {
        if (process.env.NODE_ENV === 'production') {
            res.status(403).json({ error: 'Not available in production' });
            return;
        }

        // Fire-and-forget — fetch will log its own progress
        void fetchAndProcessNews();

        res.json({ message: 'Fresh news fetch started — check server logs.' });
    });
}
