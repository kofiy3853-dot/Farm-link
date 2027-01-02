import type { Request, Response } from 'express';
import { prisma } from '../../config/prisma.js';
import { env } from '../../config/env.js';
import { asyncHandler, AppError, badRequest, notFound } from '../../utils/AppError.js';
import { getSetting } from '../../config/platformSettings.js';
import logger from '../../config/logger.js';
import { getWholesaleMarketFeed } from './wholesaleMarketService.js';
import {
    generateMarketOpportunityReport,
    formatOpportunityReportCsv,
} from './marketOpportunityService.js';

interface CropDemand {
    totalQty: number;
    totalValue: number;
    count: number;
}

interface ChatHistoryEntry {
    role: 'user' | 'assistant' | 'model' | 'nana';
    content: string;
}

interface ChatTurn {
    role: 'system' | 'user' | 'assistant';
    content: string;
}

interface OpenRouterResult {
    status: number;
    body: string;
    content: string;
}

const MARKETPLACE_SNAPSHOT_TTL_MS = 60_000;
let cachedSnapshot: { expiresAt: number; summary: string } | null = null;

async function getMarketplaceSnapshot(): Promise<string> {
    const now = Date.now();
    if (cachedSnapshot && cachedSnapshot.expiresAt > now) {
        return cachedSnapshot.summary;
    }

    try {
        const products = await prisma.product.findMany({
            where: { isSoldOut: false },
            select: {
                name: true,
                category: true,
                price: true,
                region: true,
                availableQuantity: true,
            },
            orderBy: { views: 'desc' },
            take: 25,
        });

        const summary =
            products.length === 0
                ? 'No active produce listings are currently in stock.'
                : products
                      .map(
                          (p) =>
                              `- ${p.name} (${p.category}): GHS ${p.price}/MT, ${p.availableQuantity} MT available in ${p.region}`
                      )
                      .join('\n');

        cachedSnapshot = {
            expiresAt: now + MARKETPLACE_SNAPSHOT_TTL_MS,
            summary,
        };
        return summary;
    } catch (error) {
        logger.warn(`Failed to load marketplace snapshot for AI chat: ${error}`);
        return 'Live marketplace listings are temporarily unavailable.';
    }
}

/**
 * Converts client chat history into valid OpenRouter chat turns.
 * Drops empty entries and any assistant greeting before the first user turn,
 * then keeps the most recent 10 entries to bound token usage.
 */
function normalizeChatHistory(rawHistory?: ChatHistoryEntry[]): { role: 'user' | 'assistant'; content: string }[] {
    if (!rawHistory || rawHistory.length === 0) return [];

    const normalized: { role: 'user' | 'assistant'; content: string }[] = [];
    for (const item of rawHistory) {
        const role: 'user' | 'assistant' = item.role === 'user' ? 'user' : 'assistant';
        const text = item.content.trim();
        if (!text) continue;

        // Skip leading greeting messages from the assistant before the first user turn.
        if (normalized.length === 0 && role !== 'user') continue;

        normalized.push({ role, content: text });
    }

    return normalized.slice(-10);
}

/**
 * Calls the OpenRouter chat completions endpoint.
 * The free models are often reasoning models: without a cap, the hidden
 * reasoning can consume the entire max_tokens budget and leave an empty
 * answer, so we cap reasoning separately when the provider accepts it.
 */
async function callOpenRouter(
    apiKey: string,
    model: string,
    messages: ChatTurn[],
    maxTokens: number,
    withTunings: boolean
): Promise<OpenRouterResult> {
    const payload: Record<string, unknown> = {
        model,
        max_tokens: maxTokens,
        temperature: 0.6,
        messages,
    };
    if (withTunings) {
        // Prefer the fastest serving provider — free-tier queues get long.
        // Reasoning is capped so it cannot eat the whole answer budget.
        payload.provider = { sort: 'throughput' };
        payload.reasoning = { max_tokens: 400 };
    }

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://farmlink.app',
            'X-Title': 'FarmLink ASK FARM AI',
        },
        body: JSON.stringify(payload),
        // Free models can take 20-60s on longer prompts; a short timeout
        // aborts the body mid-read and yields an empty reply.
        signal: AbortSignal.timeout(90_000),
    });

    let body: string;
    try {
        body = await response.text();
    } catch (error) {
        logger.warn(`ASK FARM AI OpenRouter body read failed: model=${model} maxTokens=${maxTokens} cap=${withTunings} error=${error}`);
        return { status: 0, body: '', content: '' };
    }

    if (!response.ok) {
        logger.warn(`ASK FARM AI OpenRouter error: model=${model} maxTokens=${maxTokens} cap=${withTunings} status=${response.status} body=${body.slice(0, 300)}`);
        return { status: response.status, body, content: '' };
    }

    try {
        const data = JSON.parse(body) as {
            choices?: { message?: { content?: string | null }; finish_reason?: string | null }[];
        };
        const choice = data.choices?.[0];
        const content = (choice?.message?.content ?? '').trim();
        logger.info(`ASK FARM AI OpenRouter ok: model=${model} maxTokens=${maxTokens} cap=${withTunings} finish=${choice?.finish_reason} contentLen=${content.length}`);
        return { status: 200, body: '', content };
    } catch (error) {
        logger.warn(`ASK FARM AI OpenRouter unparseable response: ${error}`);
        return { status: 200, body: '', content: '' };
    }
}

function buildSystemInstruction(
    roleLabel: string,
    pagePath: string | undefined,
    marketplaceSnapshot: string
): string {
    return `You are ASK FARM AI, a concise, practical agricultural and marketplace assistant for FarmLink in Ghana.
Current user role: ${roleLabel}${pagePath ? ` (viewing ${pagePath})` : ''}.

App navigation routes you can reference accurately:
- /marketplace — browse, filter, and search all produce listings
- /dashboard — farmer dashboard (inventory, sales analytics, finance, AI advisory)
- /buyer-dashboard — buyer procurement dashboard
- /logistics-dashboard — logistics provider routes, vehicles, and deliveries
- /orders — track orders, delivery maps, and disputes
- /tools/profit-estimator — crop profit and price estimator
- /agric-news — Ghana & West Africa agricultural news
- /messages — buyer-farmer negotiations and contracts

Supported base product categories: Vegetables, Fruits, Grains, Tubers & Roots, Legumes & Pulses, Spices & Herbs, Nuts & Seeds, Cash Crops, Dairy, Meat, Poultry & Eggs, Fish & Seafood, Livestock, Processed & Oils, Seeds & Inputs, Other.

Live FarmLink active listings snapshot (prices in GHS per metric tonne):
${marketplaceSnapshot}

Guidelines:
- Keep answers concise, actionable, and grounded in Ghanaian agriculture and the live FarmLink data above.
- Never invent listing prices or stock that are not in the snapshot; if a commodity is not listed above, say you don't see an active listing in the snapshot and suggest checking /marketplace.
- If asked something unrelated to agriculture, agribusiness, logistics, or using FarmLink, politely steer the conversation back.`;
}

export class InsightsController {
    // 1. Market intelligence (price trends, supply vs demand)
    static getMarketIntelligence = asyncHandler(async (_req: Request, res: Response) => {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const [recentOrders, availableProducts] = await Promise.all([
            prisma.order.findMany({
                where: {
                    createdAt: { gte: thirtyDaysAgo },
                    status: { notIn: ['cancelled'] },
                },
                include: { product: { select: { name: true, price: true } } },
            }),
            prisma.product.findMany({
                where: { isSoldOut: false },
                select: { availableQuantity: true },
            }),
        ]);

        const demandByCrop = new Map<string, CropDemand>();

        for (const order of recentOrders) {
            if (!order.product || order.quantity <= 0) continue;
            const cropName = order.product.name.split(' - ')[0] ?? 'Unknown';
            const entry = demandByCrop.get(cropName) ?? { totalQty: 0, totalValue: 0, count: 0 };
            entry.totalQty += order.quantity;
            // Use the recorded order total per unit as a proxy for the traded price.
            entry.totalValue += order.totalprice / order.quantity;
            entry.count += 1;
            demandByCrop.set(cropName, entry);
        }

        const marketTrends = Array.from(demandByCrop.entries()).map(([crop, data]) => ({
            crop,
            totalDemand: data.totalQty,
            averagePrice: Number((data.totalValue / data.count).toFixed(2)),
            // Honest demand signal (not a price forecast). No historical prices exist for real trend.
            demandSignal: data.totalQty > 100 ? 'HIGH' : data.totalQty < 20 ? 'LOW' : 'STEADY',
        }));

        const totalSupply = availableProducts.reduce((sum, p) => sum + (p.availableQuantity || 0), 0);
        const totalDemand = marketTrends.reduce((sum, m) => sum + m.totalDemand, 0);

        res.json({
            marketTrends,
            overallSupplyVsDemand: {
                supply: totalSupply,
                demand: totalDemand,
                status: totalDemand > totalSupply ? 'DEFICIT' : 'SURPLUS',
            },
        });
    });

    // 1.1 Wholesale market information (external JSON feed adapter + FarmLink internal benchmark fallback)
    static getWholesaleMarket = asyncHandler(async (req: Request, res: Response) => {
        const region = typeof req.query.region === 'string' ? req.query.region : undefined;
        const commodity = typeof req.query.commodity === 'string' ? req.query.commodity : undefined;
        const category = typeof req.query.category === 'string' ? req.query.category : undefined;

        const feed = await getWholesaleMarketFeed({
            ...(region ? { region } : {}),
            ...(commodity ? { commodity } : {}),
            ...(category ? { category } : {}),
        });
        res.json(feed);
    });

    // 1.2 Market opportunity reports (JSON view + downloadable CSV/JSON)
    static getOpportunityReports = asyncHandler(async (_req: Request, res: Response) => {
        const report = await generateMarketOpportunityReport(30);
        res.json(report);
    });

    static downloadOpportunityReport = asyncHandler(async (req: Request, res: Response) => {
        const format = String(req.query.format ?? 'csv').toLowerCase();
        const report = await generateMarketOpportunityReport(30);
        const dateTag = report.generatedAt.slice(0, 10);

        if (format === 'json') {
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Content-Disposition', `attachment; filename="farmlink-market-opportunity-report-${dateTag}.json"`);
            res.send(JSON.stringify(report, null, 2));
            return;
        }

        const csv = formatOpportunityReportCsv(report);
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="farmlink-market-opportunity-report-${dateTag}.csv"`);
        res.send(csv);
    });

    // 1.5 Public homepage stats (real data only)
    static getHomepageStats = asyncHandler(async (_req: Request, res: Response) => {
        const [totalListings, activeFarmers, ordersInTransit, regionGroups] = await Promise.all([
            prisma.product.count({ where: { isSoldOut: false } }),
            prisma.user.count({ where: { role: 'FARMER', products: { some: { isSoldOut: false } } } }),
            prisma.order.count({ where: { status: { in: ['processing', 'packed', 'shipped'] } } }),
            prisma.product.groupBy({
                by: ['region'],
                where: { region: { not: '' } },
            }),
        ]);

        const regionsCovered = regionGroups.filter((row) => Boolean(row.region)).length;

        res.json({
            totalListings,
            activeFarmers,
            ordersInTransit,
            regionsCovered,
        });
    });

    // 2. Regional supply heatmap
    static getRegionalHeatmap = asyncHandler(async (_req: Request, res: Response) => {
        const products = await prisma.product.findMany({
            where: { isSoldOut: false },
            select: { region: true, availableQuantity: true, category: true },
        });

        const regionalSupply = new Map<string, number>();
        for (const product of products) {
            const region = product.region || 'Unknown';
            regionalSupply.set(region, (regionalSupply.get(region) ?? 0) + product.availableQuantity);
        }

        const heatmap = Array.from(regionalSupply.entries()).map(([region, supplyVolume]) => ({
            region,
            supplyVolume,
            alertLevel: supplyVolume < 200 ? 'LOW_SUPPLY_WARNING' : 'HEALTHY',
        }));

        res.json({ heatmap });
    });

    // 2.5 Current average price for the profit estimator (not a forecast)
    static getPriceForecast = asyncHandler(async (req: Request, res: Response) => {
        const crop = String(req.query.crop ?? '').trim();
        if (!crop) throw badRequest('A crop name is required');

        const products = await prisma.product.findMany({
            where: {
                isSoldOut: false,
                name: { contains: crop, mode: 'insensitive' },
            },
            select: { price: true },
            take: 100,
        });

        if (products.length === 0) {
            throw notFound(`No active market listings found for "${crop}"`);
        }

        const averagePerMT =
            products.reduce((sum, product) => sum + product.price, 0) / products.length;
        // Products are priced per metric tonne; the estimator works in kilograms.
        const currentAvgPerKg = Number((averagePerMT / 1000).toFixed(2));

        // Return the current average with an honest label.
        // No historical price data exists to build a real forecast.
        res.json({
            crop,
            currentAvgPerKg,
            sampleSize: products.length,
            note: `Average of ${products.length} active ${crop} listing(s) at ${averagePerMT.toFixed(2)} GHS/MT. This is the current market average, not a forecast.`,
        });
    });

    // 3. Admin ecosystem dashboard
    static getAdminEcosystemStatus = asyncHandler(async (_req: Request, res: Response) => {        const [userCount, orderCount, revenue] = await Promise.all([
            prisma.user.count(),
            prisma.order.count(),
            prisma.order.aggregate({
                _sum: { totalprice: true },
                where: { status: 'completed' },
            }),
        ]);

        res.json({
            userCount,
            orderCount,
            totalRevenue: revenue._sum.totalprice ?? 0,
            growthForecast: null,
        });
    });

    // 4. ASK FARM AI chat (OpenRouter)
    static chatWithNana = asyncHandler(async (req: Request, res: Response) => {
        // Admin switch: when AI is disabled the endpoint reports it honestly
        // instead of continuing to answer as if nothing had changed.
        if (!getSetting('enableAI')) {
            throw new AppError(
                503,
                'The AI assistant is currently disabled by an administrator.',
                'AI_DISABLED'
            );
        }

        if (!env.openrouterApiKey) {
            throw new AppError(
                503,
                'The AI assistant is not configured on this server (missing OPENROUTER_API_KEY).',
                'AI_NOT_CONFIGURED'
            );
        }

        const { message, history, context } = req.body as {
            message: string;
            history?: ChatHistoryEntry[];
            context?: { page?: string };
        };

        try {
            const marketplaceSnapshot = await getMarketplaceSnapshot();
            const roleLabel = req.user?.role ?? 'Guest';
            const systemInstruction = buildSystemInstruction(
                roleLabel,
                context?.page,
                marketplaceSnapshot
            );

            const messages: ChatTurn[] = [
                { role: 'system', content: systemInstruction },
                ...normalizeChatHistory(history),
                { role: 'user', content: message },
            ];

            const apiKey = env.openrouterApiKey;
            const model = env.openrouterModel;

            // 1) Normal call with a capped reasoning budget.
            let result = await callOpenRouter(apiKey, model, messages, 1000, true);
            // 2) Some models reject the reasoning param — retry without it.
            if (result.status === 400) {
                result = await callOpenRouter(apiKey, model, messages, 1000, false);
            }
            // 3) Reasoning can still burn the whole budget — retry with a larger one.
            if (result.status === 200 && !result.content) {
                result = await callOpenRouter(apiKey, model, messages, 4000, true);
            }

            if (result.status !== 200) {
                throw new Error(
                    `OpenRouter responded ${result.status}: ${result.body.slice(0, 300)}`
                );
            }
            if (!result.content) {
                throw new Error('OpenRouter returned an empty reply');
            }

            res.json({ reply: result.content });
        } catch (error) {
            logger.error(`ASK FARM AI chat failed: ${error}`);
            throw new AppError(502, 'Failed to process message with ASK FARM AI.', 'AI_UPSTREAM_ERROR');
        }
    });
}
