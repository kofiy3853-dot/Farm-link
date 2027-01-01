import { prisma } from "../../config/prisma.js";

const PRIVATE_PROFILE_SELECT = {
    id: true,
    name: true,
    email: true,
    role: true,
    phone: true,
    createdAt: true,
    isVerified: true,
    rating: true,
    totalSales: true,
    avatarUrl: true,
    farmName: true,
    farmType: true,
    farmSize: true,
    farmSizeUnit: true,
    experienceYears: true,
    certifications: true,
    primaryProducts: true,
    region: true,
    district: true,
    community: true,
    pickupLocation: true,
    bio: true,
    businessName: true,
    industryType: true,
    businessLicense: true,
    onTimePaymentRate: true,
    farmerRating: true,
    fleetSize: true,
    vehicleTypes: true,
    serviceRegions: true,
    cargoCategories: true,
    deliverySuccessRate: true,
    insuranceVerified: true,
    expertiseAreas: true,
    availabilityNote: true,
} as const;

export interface UpdateUserInput {
    name?: string;
    email?: string;
    phone?: string;
    avatarUrl?: string;
    farmName?: string;
    farmType?: string;
    farmSize?: number;
    farmSizeUnit?: string;
    experienceYears?: number;
    certifications?: unknown;
    primaryProducts?: unknown;
    region?: string;
    district?: string;
    community?: string;
    pickupLocation?: string;
    bio?: string;
    businessName?: string;
    industryType?: string;
    businessLicense?: string;
    fleetSize?: number;
    vehicleTypes?: unknown;
    serviceRegions?: unknown;
    cargoCategories?: unknown;
    expertiseAreas?: unknown;
    availabilityNote?: string;
}

export class UserService {
    static async getUserById(id: string) {
        return prisma.user.findUnique({
            where: { id },
            select: PRIVATE_PROFILE_SELECT,
        });
    }

    static async getUserByEmail(email: string) {
        return prisma.user.findUnique({ where: { email } });
    }

    static async updateUser(id: string, data: UpdateUserInput) {
        return prisma.user.update({
            where: { id },
            data: {
                ...(data.name !== undefined ? { name: data.name } : {}),
                ...(data.email !== undefined ? { email: data.email } : {}),
                ...(data.phone !== undefined ? { phone: data.phone } : {}),
                ...(data.avatarUrl !== undefined ? { avatarUrl: data.avatarUrl } : {}),
                ...(data.farmName !== undefined ? { farmName: data.farmName } : {}),
                ...(data.farmType !== undefined ? { farmType: data.farmType } : {}),
                ...(data.farmSize !== undefined ? { farmSize: data.farmSize } : {}),
                ...(data.farmSizeUnit !== undefined ? { farmSizeUnit: data.farmSizeUnit } : {}),
                ...(data.experienceYears !== undefined ? { experienceYears: data.experienceYears } : {}),
                ...(data.certifications !== undefined ? { certifications: data.certifications as never } : {}),
                ...(data.primaryProducts !== undefined ? { primaryProducts: data.primaryProducts as never } : {}),
                ...(data.region !== undefined ? { region: data.region } : {}),
                ...(data.district !== undefined ? { district: data.district } : {}),
                ...(data.community !== undefined ? { community: data.community } : {}),
                ...(data.pickupLocation !== undefined ? { pickupLocation: data.pickupLocation } : {}),
                ...(data.bio !== undefined ? { bio: data.bio } : {}),
                ...(data.businessName !== undefined ? { businessName: data.businessName } : {}),
                ...(data.industryType !== undefined ? { industryType: data.industryType } : {}),
                ...(data.businessLicense !== undefined ? { businessLicense: data.businessLicense } : {}),
                ...(data.fleetSize !== undefined ? { fleetSize: data.fleetSize } : {}),
                ...(data.vehicleTypes !== undefined ? { vehicleTypes: data.vehicleTypes as never } : {}),
                ...(data.serviceRegions !== undefined ? { serviceRegions: data.serviceRegions as never } : {}),
                ...(data.cargoCategories !== undefined ? { cargoCategories: data.cargoCategories as never } : {}),
                ...(data.expertiseAreas !== undefined ? { expertiseAreas: data.expertiseAreas as never } : {}),
                ...(data.availabilityNote !== undefined ? { availabilityNote: data.availabilityNote } : {}),
            },
            select: PRIVATE_PROFILE_SELECT,
        });
    }

    static async getAllUsers() {
        return prisma.user.findMany({
            select: { id: true, name: true, email: true, role: true, createdAt: true },
            orderBy: { createdAt: 'desc' },
            take: 500,
        });
    }

    static async getFarmers() {
        return prisma.user.findMany({
            where: { role: 'FARMER' },
            select: {
                id: true,
                name: true,
                email: true,
                createdAt: true,
                isVerified: true,
                rating: true,
                totalSales: true,
                avatarUrl: true,
                farmName: true,
                farmType: true,
                farmSize: true,
                farmSizeUnit: true,
                experienceYears: true,
                certifications: true,
                primaryProducts: true,
                region: true,
                district: true,
                community: true,
                bio: true,
            },
            orderBy: { createdAt: 'desc' },
            take: 200,
        });
    }

    static async getExperts() {
        return prisma.user.findMany({
            where: { role: 'EXPERT' },
            select: {
                id: true,
                name: true,
                createdAt: true,
                isVerified: true,
                avatarUrl: true,
                region: true,
                district: true,
                community: true,
                bio: true,
                expertiseAreas: true,
                availabilityNote: true,
            },
            orderBy: { createdAt: 'desc' },
            take: 200,
        });
    }

    static async getFarmerAnalytics(farmerId: string) {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const orders = await prisma.order.findMany({
            where: { product: { farmerId }, createdAt: { gte: thirtyDaysAgo } },
            include: { product: true },
        });

        return UserService.buildAnalytics(orders, 'revenue');
    }

    static async getBuyerAnalytics(buyerId: string) {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const orders = await prisma.order.findMany({
            where: { customerId: buyerId, createdAt: { gte: thirtyDaysAgo } },
            include: { product: { include: { farmer: { select: { name: true } } } } },
        });

        return UserService.buildAnalytics(orders, 'spent');
    }

    private static buildAnalytics(
        orders: Array<{
            status: string;
            totalprice: number;
            quantity: number;
            createdAt: Date;
            deliveryRegion: string | null;
            product: { name: string } | null;
        }>,
        valueKey: 'revenue' | 'spent'
    ) {
        const trend: Record<string, number> = {};
        let totalValue = 0;
        let pendingOrders = 0;
        let activeOrders = 0;
        let completedOrders = 0;
        const breakdown: Record<string, number> = {};

        for (const order of orders) {
            if (order.status !== 'cancelled') {
                const dateKey = order.createdAt.toISOString().split('T')[0] as string;
                trend[dateKey] = (trend[dateKey] || 0) + order.totalprice;
                totalValue += order.totalprice;

                const label = valueKey === 'revenue'
                    ? (order.deliveryRegion || 'Unknown')
                    : (order.product?.name || 'Unknown');
                breakdown[label] = (breakdown[label] || 0) + 1;
            }

            if (order.status === 'pending') pendingOrders++;
            else if (['processing', 'packed', 'shipped'].includes(order.status)) activeOrders++;
            else if (['delivered', 'completed'].includes(order.status)) completedOrders++;
        }

        const trendData = [];
        for (let i = 29; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const dateStr = date.toISOString().split('T')[0] as string;
            trendData.push({
                date: dateStr,
                ...(valueKey === 'revenue'
                    ? { revenue: trend[dateStr] || 0 }
                    : { spent: trend[dateStr] || 0 }),
            });
        }

        const topBreakdown = Object.entries(breakdown)
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value)
            .slice(0, 5);

        return {
            ...(valueKey === 'revenue'
                ? { totalRevenue: totalValue, revenueTrend: trendData, topRegions: topBreakdown }
                : { totalSpent: totalValue, spendingTrend: trendData, topCrops: topBreakdown }),
            pendingOrders,
            activeOrders,
            completedOrders,
        };
    }
}
