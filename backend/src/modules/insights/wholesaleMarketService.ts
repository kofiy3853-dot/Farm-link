import { prisma } from '../../config/prisma.js';
import { env } from '../../config/env.js';
import logger from '../../config/logger.js';

export interface WholesalePriceRecord {
    id: string;
    commodity: string;
    category: string;
    market: string;
    region: string;
    unit: string;
    wholesalePrice: number;
    previousPrice: number | null;
    changePct: number | null;
    availableVolumeMT: number | null;
    currency: string;
    source: string;
    updatedAt: string;
}

export interface WholesaleFeedResult {
    sourceType: 'EXTERNAL' | 'FARMLINK_INTERNAL';
    feedStatus: 'CONNECTED' | 'UNCONFIGURED' | 'ERROR';
    feedName: string;
    updatedAt: string;
    message: string;
    records: WholesalePriceRecord[];
    regions: string[];
    markets: string[];
    categories: string[];
}

export interface WholesaleFeedQuery {
    region?: string;
    commodity?: string;
    category?: string;
}

const EXTERNAL_CACHE_TTL_MS = 5 * 60 * 1000;
let cachedExternal: { expiresAt: number; records: WholesalePriceRecord[]; updatedAt: string } | null = null;

function toFiniteNumber(val: unknown): number | null {
    if (typeof val === 'number' && Number.isFinite(val)) return val;
    if (typeof val === 'string' && val.trim() !== '') {
        const n = Number(val);
        if (Number.isFinite(n)) return n;
    }
    return null;
}

function normalizeExternalRecord(raw: Record<string, unknown>, idx: number, fallbackSource: string): WholesalePriceRecord | null {
    const commodity = String(raw.commodity ?? raw.crop ?? raw.name ?? '').trim();
    const wholesalePrice = toFiniteNumber(raw.wholesalePrice ?? raw.price ?? raw.averagePrice);
    if (!commodity || wholesalePrice === null || wholesalePrice <= 0) return null;

    const previousPrice = toFiniteNumber(raw.previousPrice ?? raw.prevPrice);
    let changePct = toFiniteNumber(raw.changePct ?? raw.priceChangePct);
    if (changePct === null && previousPrice !== null && previousPrice > 0) {
        changePct = Number((((wholesalePrice - previousPrice) / previousPrice) * 100).toFixed(2));
    }

    const region = String(raw.region ?? 'Ghana').trim() || 'Ghana';
    const market = String(raw.market ?? raw.marketName ?? region).trim() || region;

    return {
        id: String(raw.id ?? `ext-${idx}-${commodity.toLowerCase().replace(/\s+/g, '-')}`),
        commodity,
        category: String(raw.category ?? 'OTHER').trim().toUpperCase(),
        market,
        region,
        unit: String(raw.unit ?? 'MT').trim() || 'MT',
        wholesalePrice: Number(wholesalePrice.toFixed(2)),
        previousPrice: previousPrice !== null ? Number(previousPrice.toFixed(2)) : null,
        changePct,
        availableVolumeMT: toFiniteNumber(raw.availableVolumeMT ?? raw.volumeMT ?? raw.supply),
        currency: String(raw.currency ?? 'GHS').trim().toUpperCase() || 'GHS',
        source: String(raw.source ?? fallbackSource).trim() || fallbackSource,
        updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    };
}

async function fetchExternalWholesaleFeed(): Promise<{
    records: WholesalePriceRecord[];
    updatedAt: string;
}> {
    const now = Date.now();
    if (cachedExternal && cachedExternal.expiresAt > now) {
        return { records: cachedExternal.records, updatedAt: cachedExternal.updatedAt };
    }

    const url = env.wholesaleFeedUrl;
    if (!url) {
        throw new Error('WHOLESALE_MARKET_FEED_URL is not configured');
    }

    const headers: Record<string, string> = { Accept: 'application/json' };
    if (env.wholesaleFeedApiKey) {
        headers.Authorization = `Bearer ${env.wholesaleFeedApiKey}`;
    }

    const res = await fetch(url, {
        method: 'GET',
        headers,
        signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
        throw new Error(`External wholesale feed responded with HTTP ${res.status}`);
    }

    const payload = (await res.json()) as unknown;
    const rawList: unknown[] = Array.isArray(payload)
        ? payload
        : payload && typeof payload === 'object' && Array.isArray((payload as { records?: unknown[] }).records)
            ? (payload as { records: unknown[] }).records
            : payload && typeof payload === 'object' && Array.isArray((payload as { data?: unknown[] }).data)
                ? (payload as { data: unknown[] }).data
                : [];

    const records = rawList
        .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
        .map((item, idx) => normalizeExternalRecord(item, idx, env.wholesaleFeedName))
        .filter((item): item is WholesalePriceRecord => item !== null);

    const updatedAt = new Date().toISOString();
    cachedExternal = { expiresAt: now + EXTERNAL_CACHE_TTL_MS, records, updatedAt };
    return { records, updatedAt };
}

/**
 * Computes honest internal wholesale benchmarks from dedicated MarketPrice
 * observations (location + unit + observationDate) plus active FarmLink
 * listings and non-cancelled orders when no external market feed is configured.
 */
async function buildInternalBenchmarks(): Promise<{
    records: WholesalePriceRecord[];
    updatedAt: string;
}> {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [savedObservations, products, orders] = await Promise.all([
        prisma.marketPrice.findMany({
            orderBy: [{ observationDate: 'desc' }, { createdAt: 'desc' }],
            take: 300,
        }),
        prisma.product.findMany({
            where: { isSoldOut: false },
            select: {
                name: true,
                category: true,
                region: true,
                price: true,
                availableQuantity: true,
                harvestDate: true,
            },
            take: 500,
        }),
        prisma.order.findMany({
            where: {
                createdAt: { gte: thirtyDaysAgo },
                status: { notIn: ['cancelled'] },
            },
            select: {
                quantity: true,
                totalprice: true,
                product: { select: { name: true, region: true } },
            },
            take: 500,
        }),
    ]);

    const observationRecords: WholesalePriceRecord[] = savedObservations.map((obs) => ({
        id: obs.id,
        commodity: obs.commodity,
        category: obs.category,
        market: obs.location,
        region: obs.region,
        unit: obs.unit,
        wholesalePrice: obs.price,
        previousPrice: null,
        changePct: null,
        availableVolumeMT: null,
        currency: obs.currency,
        source: obs.source,
        updatedAt: obs.observationDate.toISOString(),
    }));

    const tradedByKey = new Map<string, { sumUnit: number; count: number }>();
    for (const order of orders) {
        if (!order.product || order.quantity <= 0) continue;
        const commodity = order.product.name.split(' - ')[0]?.trim() || order.product.name;
        const region = order.product.region || 'Ghana';
        const key = `${commodity.toLowerCase()}::${region.toLowerCase()}`;
        const cur = tradedByKey.get(key) ?? { sumUnit: 0, count: 0 };
        cur.sumUnit += order.totalprice / order.quantity;
        cur.count += 1;
        tradedByKey.set(key, cur);
    }

    const groups = new Map<
        string,
        {
            commodity: string;
            category: string;
            region: string;
            sumPrice: number;
            count: number;
            volumeMT: number;
            latestAt: number;
        }
    >();

    for (const p of products) {
        const commodity = p.name.split(' - ')[0]?.trim() || p.name;
        const region = p.region || 'Ghana';
        const key = `${commodity.toLowerCase()}::${region.toLowerCase()}`;
        const cur = groups.get(key) ?? {
            commodity,
            category: p.category || 'OTHER',
            region,
            sumPrice: 0,
            count: 0,
            volumeMT: 0,
            latestAt: 0,
        };
        cur.sumPrice += p.price;
        cur.count += 1;
        cur.volumeMT += p.availableQuantity || 0;
        const ts = p.harvestDate ? new Date(p.harvestDate).getTime() : 0;
        if (ts > cur.latestAt) cur.latestAt = ts;
        groups.set(key, cur);
    }

    const listingRecords: WholesalePriceRecord[] = Array.from(groups.entries()).map(([key, g], idx) => {
        const avgListingPrice = Number((g.sumPrice / g.count).toFixed(2));
        const traded = tradedByKey.get(key);
        const avgTraded = traded ? Number((traded.sumUnit / traded.count).toFixed(2)) : null;
        const changePct =
            avgTraded !== null && avgTraded > 0
                ? Number((((avgListingPrice - avgTraded) / avgTraded) * 100).toFixed(2))
                : null;

        return {
            id: `internal-${idx}-${key}`,
            commodity: g.commodity,
            category: g.category,
            market: `${g.region} Listings`,
            region: g.region,
            unit: 'MT',
            wholesalePrice: avgListingPrice,
            previousPrice: avgTraded,
            changePct,
            availableVolumeMT: g.volumeMT,
            currency: 'GHS',
            source: 'FarmLink Internal Listings',
            updatedAt: g.latestAt > 0 ? new Date(g.latestAt).toISOString() : new Date().toISOString(),
        };
    });

    const records = [...observationRecords, ...listingRecords];
    const updatedAt = observationRecords[0]?.updatedAt ?? new Date().toISOString();
    return { records, updatedAt };
}

function applyFilters(records: WholesalePriceRecord[], query: WholesaleFeedQuery): WholesalePriceRecord[] {
    const region = query.region?.trim().toLowerCase();
    const category = query.category?.trim().toUpperCase();
    const commodity = query.commodity?.trim().toLowerCase();

    return records.filter((rec) => {
        if (region && region !== 'all' && rec.region.toLowerCase() !== region) return false;
        if (category && category !== 'ALL' && rec.category.toUpperCase() !== category) return false;
        if (commodity) {
            const hay = `${rec.commodity} ${rec.market} ${rec.region}`.toLowerCase();
            if (!hay.includes(commodity)) return false;
        }
        return true;
    });
}

export async function getWholesaleMarketFeed(query: WholesaleFeedQuery): Promise<WholesaleFeedResult> {
    let sourceType: WholesaleFeedResult['sourceType'] = 'FARMLINK_INTERNAL';
    let feedStatus: WholesaleFeedResult['feedStatus'] = 'UNCONFIGURED';
    let feedName = 'FarmLink Internal Wholesale Benchmarks';
    let message =
        'No external wholesale market feed is configured (set WHOLESALE_MARKET_FEED_URL on the backend). Showing real average prices from active FarmLink listings and recent orders.';
    let allRecords: WholesalePriceRecord[] = [];
    let updatedAt = new Date().toISOString();

    if (env.wholesaleFeedUrl) {
        try {
            const ext = await fetchExternalWholesaleFeed();
            sourceType = 'EXTERNAL';
            feedStatus = 'CONNECTED';
            feedName = env.wholesaleFeedName;
            message = `Live wholesale market records loaded from ${env.wholesaleFeedName}.`;
            allRecords = ext.records;
            updatedAt = ext.updatedAt;
        } catch (error) {
            logger.warn(`External wholesale market feed failed, falling back to internal benchmarks: ${error}`);
            const fallback = await buildInternalBenchmarks();
            sourceType = 'FARMLINK_INTERNAL';
            feedStatus = 'ERROR';
            message = `External feed (${env.wholesaleFeedName}) is currently unreachable. Showing FarmLink internal listing benchmarks instead.`;
            allRecords = fallback.records;
            updatedAt = fallback.updatedAt;
        }
    } else {
        const internal = await buildInternalBenchmarks();
        allRecords = internal.records;
        updatedAt = internal.updatedAt;
    }

    const regions = Array.from(new Set(allRecords.map((r) => r.region))).sort();
    const markets = Array.from(new Set(allRecords.map((r) => r.market))).sort();
    const categories = Array.from(new Set(allRecords.map((r) => r.category))).sort();

    return {
        sourceType,
        feedStatus,
        feedName,
        updatedAt,
        message,
        records: applyFilters(allRecords, query),
        regions,
        markets,
        categories,
    };
}
