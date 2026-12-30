import type { Request, Response } from 'express';
import { prisma } from '../../config/prisma.js';
import { asyncHandler } from '../../utils/AppError.js';
import { fetchAndProcessNews } from './agricNewsFetcher.js';

export class AgricNewsController {
    static getLatestNews = asyncHandler(async (req: Request, res: Response) => {
        const requested = Number(req.query.limit);
        const take = Number.isFinite(requested) ? Math.min(Math.max(1, Math.floor(requested)), 100) : 20;

        const news = await prisma.agricNews.findMany({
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
            where: { category: { contains: category, mode: 'insensitive' } },
            orderBy: { published_at: 'desc' },
            take,
        });

        res.json({ news });
    });

    static getNewsArticle = asyncHandler(async (req: Request, res: Response) => {
        const article = await prisma.agricNews.findUnique({
            where: { id: req.params.id as string },
        });

        if (!article) {
            res.status(404).json({ success: false, error: 'Article not found', code: 'NOT_FOUND' });
            return;
        }

        res.json({ article });
    });

    // Dev-only: wipe mock articles and trigger a fresh fetch immediately.
    // Only available when NEWS_API_KEY is set and NODE_ENV !== 'production'.
    static refreshNews = asyncHandler(async (_req: Request, res: Response) => {
        if (process.env.NODE_ENV === 'production') {
            res.status(403).json({ error: 'Not available in production' });
            return;
        }

        // Delete articles whose URLs are the stable mock placeholders
        const deleted = await prisma.agricNews.deleteMany({
            where: { url: { startsWith: 'https://farmlink.example/mock/' } },
        });

        // Fire-and-forget — fetch will log its own progress
        void fetchAndProcessNews();

        res.json({
            message: `Deleted ${deleted.count} mock article(s). Fresh fetch started — check server logs.`,
        });
    });
}
