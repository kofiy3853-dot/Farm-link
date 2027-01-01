import { prisma } from '../../config/prisma.js';

export type OpportunityLevel = 'HIGH' | 'MODERATE' | 'LOW';

export interface OpportunityRow {
    commodity: string;
    category: string;
    region: string;
    supplyMT: number;
    demand30dMT: number;
    supplyGapMT: number;
    avgListingPrice: number | null;
    avgTradedPrice: number | null;
    opportunityLevel: OpportunityLevel;
    recommendation: string;
}

export interface RegionalGapRow {
    region: string;
    activeListings: number;
    supplyMT: number;
    demand30dMT: number;
    netBalanceMT: number;
    status: 'DEFICIT' | 'BALANCED' | 'SURPLUS';
}

export interface MarketOpportunityReport {
    generatedAt: string;
    windowDays: number;
    currency: 'GHS';
    dataSource: 'FarmLink Live Marketplace Database';
    summary: {
        totalListings: number;
        totalSupplyMT: number;
        totalDemand30dMT: number;
        regionsCovered: number;
        highOpportunityCount: number;
        deficitRegionsCount: number;
    };
    opportunities: OpportunityRow[];
    regionalGaps: RegionalGapRow[];
}

function normalizeCommodityName(name: string): string {
    return name.split(' - ')[0]?.trim() || name.trim() || 'Unknown';
}

function csvCell(value: unknown): string {
    const str = String(value ?? '');
    if (/[",\r\n]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

export async function generateMarketOpportunityReport(windowDays = 30): Promise<MarketOpportunityReport> {
    const since = new Date();
    since.setDate(since.getDate() - windowDays);

    const [products, orders] = await Promise.all([
        prisma.product.findMany({
            where: { isSoldOut: false },
            select: {
                name: true,
                category: true,
                region: true,
                price: true,
                availableQuantity: true,
            },
            take: 1000,
        }),
        prisma.order.findMany({
            where: {
                createdAt: { gte: since },
                status: { notIn: ['cancelled'] },
            },
            select: {
                quantity: true,
                totalprice: true,
                deliveryRegion: true,
                product: { select: { name: true, category: true, region: true } },
            },
            take: 1000,
        }),
    ]);

    type Agg = {
        commodity: string;
        category: string;
        region: string;
        listings: number;
        supplyMT: number;
        sumListingPrice: number;
        demand30dMT: number;
        orderCount: number;
        sumTradedUnitPrice: number;
    };

    const byKey = new Map<string, Agg>();
    const regionMap = new Map<string, { listings: number; supplyMT: number; demand30dMT: number }>();

    for (const p of products) {
        const commodity = normalizeCommodityName(p.name);
        const region = p.region?.trim() || 'Ghana';
        const key = `${commodity.toLowerCase()}::${region.toLowerCase()}`;

        const entry = byKey.get(key) ?? {
            commodity,
            category: p.category || 'OTHER',
            region,
            listings: 0,
            supplyMT: 0,
            sumListingPrice: 0,
            demand30dMT: 0,
            orderCount: 0,
            sumTradedUnitPrice: 0,
        };
        entry.listings += 1;
        entry.supplyMT += p.availableQuantity || 0;
        entry.sumListingPrice += p.price || 0;
        byKey.set(key, entry);

        const reg = regionMap.get(region) ?? { listings: 0, supplyMT: 0, demand30dMT: 0 };
        reg.listings += 1;
        reg.supplyMT += p.availableQuantity || 0;
        regionMap.set(region, reg);
    }

    for (const o of orders) {
        if (!o.product || o.quantity <= 0) continue;
        const commodity = normalizeCommodityName(o.product.name);
        const region = o.deliveryRegion?.trim() || o.product.region?.trim() || 'Ghana';
        const key = `${commodity.toLowerCase()}::${region.toLowerCase()}`;

        const entry = byKey.get(key) ?? {
            commodity,
            category: o.product.category || 'OTHER',
            region,
            listings: 0,
            supplyMT: 0,
            sumListingPrice: 0,
            demand30dMT: 0,
            orderCount: 0,
            sumTradedUnitPrice: 0,
        };
        entry.demand30dMT += o.quantity;
        entry.orderCount += 1;
        entry.sumTradedUnitPrice += o.totalprice / o.quantity;
        byKey.set(key, entry);

        const reg = regionMap.get(region) ?? { listings: 0, supplyMT: 0, demand30dMT: 0 };
        reg.demand30dMT += o.quantity;
        regionMap.set(region, reg);
    }

    const opportunities: OpportunityRow[] = Array.from(byKey.values())
        .map((g) => {
            const supplyGapMT = Number((g.demand30dMT - g.supplyMT).toFixed(2));
            const avgListingPrice = g.listings > 0 ? Number((g.sumListingPrice / g.listings).toFixed(2)) : null;
            const avgTradedPrice = g.orderCount > 0 ? Number((g.sumTradedUnitPrice / g.orderCount).toFixed(2)) : null;

            let opportunityLevel: OpportunityLevel = 'LOW';
            let recommendation = 'Adequate supply on FarmLink relative to recent 30-day orders.';

            if (g.demand30dMT > 0 && g.supplyMT === 0) {
                opportunityLevel = 'HIGH';
                recommendation = 'Unmet regional demand with zero active stock — strong listing opportunity for suppliers.';
            } else if (supplyGapMT > 0) {
                opportunityLevel = 'HIGH';
                recommendation = `Demand exceeds active stock by ${supplyGapMT} MT — consider increasing listings or cross-region dispatch.`;
            } else if (g.supplyMT > 0 && g.demand30dMT / g.supplyMT >= 0.4) {
                opportunityLevel = 'MODERATE';
                recommendation = 'Healthy turnover against available stock; monitor restocking schedules.';
            }

            return {
                commodity: g.commodity,
                category: g.category,
                region: g.region,
                supplyMT: Number(g.supplyMT.toFixed(2)),
                demand30dMT: Number(g.demand30dMT.toFixed(2)),
                supplyGapMT,
                avgListingPrice,
                avgTradedPrice,
                opportunityLevel,
                recommendation,
            };
        })
        .sort((a, b) => {
            const rank: Record<OpportunityLevel, number> = { HIGH: 0, MODERATE: 1, LOW: 2 };
            if (rank[a.opportunityLevel] !== rank[b.opportunityLevel]) {
                return rank[a.opportunityLevel] - rank[b.opportunityLevel];
            }
            return b.supplyGapMT - a.supplyGapMT;
        });

    const regionalGaps: RegionalGapRow[] = Array.from(regionMap.entries())
        .map(([region, r]) => {
            const netBalanceMT = Number((r.supplyMT - r.demand30dMT).toFixed(2));
            const status: RegionalGapRow['status'] =
                netBalanceMT < 0 ? 'DEFICIT' : netBalanceMT === 0 ? 'BALANCED' : 'SURPLUS';
            return {
                region,
                activeListings: r.listings,
                supplyMT: Number(r.supplyMT.toFixed(2)),
                demand30dMT: Number(r.demand30dMT.toFixed(2)),
                netBalanceMT,
                status,
            };
        })
        .sort((a, b) => a.netBalanceMT - b.netBalanceMT);

    return {
        generatedAt: new Date().toISOString(),
        windowDays,
        currency: 'GHS',
        dataSource: 'FarmLink Live Marketplace Database',
        summary: {
            totalListings: products.length,
            totalSupplyMT: Number(products.reduce((sum, p) => sum + (p.availableQuantity || 0), 0).toFixed(2)),
            totalDemand30dMT: Number(opportunities.reduce((sum, o) => sum + o.demand30dMT, 0).toFixed(2)),
            regionsCovered: regionalGaps.length,
            highOpportunityCount: opportunities.filter((o) => o.opportunityLevel === 'HIGH').length,
            deficitRegionsCount: regionalGaps.filter((r) => r.status === 'DEFICIT').length,
        },
        opportunities,
        regionalGaps,
    };
}

export function formatOpportunityReportCsv(report: MarketOpportunityReport): string {
    const header = [
        'Commodity',
        'Category',
        'Region',
        'Active Supply (MT)',
        `Demand ${report.windowDays}d (MT)`,
        'Supply Gap (MT)',
        `Avg Listing Price (${report.currency}/MT)`,
        `Avg Traded Price (${report.currency}/MT)`,
        'Opportunity Level',
        'Recommendation',
    ].map(csvCell).join(',');

    const lines = report.opportunities.map((row) =>
        [
            row.commodity,
            row.category,
            row.region,
            row.supplyMT,
            row.demand30dMT,
            row.supplyGapMT,
            row.avgListingPrice ?? '',
            row.avgTradedPrice ?? '',
            row.opportunityLevel,
            row.recommendation,
        ].map(csvCell).join(',')
    );

    return [header, ...lines].join('\r\n');
}
