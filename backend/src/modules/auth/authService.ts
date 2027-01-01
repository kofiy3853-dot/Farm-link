import { Role } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { comparepassword, hashpassword } from '../../utils/password.js';
import { generateToken } from '../../utils/jwt.js';
import { conflict, notFound, unauthorized } from '../../utils/AppError.js';

const SELF_REGISTER_ROLES: Record<string, Role> = {
    FARMER: Role.FARMER,
    CUSTOMER: Role.CUSTOMER,
    LOGISTICS: Role.LOGISTICS,
    EXPERT: Role.EXPERT,
};

export interface PublicUser {
    id: string;
    name: string;
    email: string;
    role: Role;
    phone?: string | null;
    isVerified: boolean;
    avatarUrl?: string | null;
    farmName?: string | null;
    farmType?: string | null;
    farmSize?: number | null;
    farmSizeUnit?: string | null;
    experienceYears?: number | null;
    primaryProducts?: unknown;
    region?: string | null;
    district?: string | null;
    community?: string | null;
    pickupLocation?: string | null;
    bio?: string | null;
    businessName?: string | null;
    industryType?: string | null;
    businessLicense?: string | null;
    onTimePaymentRate?: number | null;
    fleetSize?: number | null;
    vehicleTypes?: unknown;
    serviceRegions?: unknown;
    cargoCategories?: unknown;
    deliverySuccessRate?: number | null;
    expertiseAreas?: unknown;
    availabilityNote?: string | null;
}

const PUBLIC_USER_SELECT = {
    id: true,
    name: true,
    email: true,
    role: true,
    phone: true,
    isVerified: true,
    avatarUrl: true,
    farmName: true,
    farmType: true,
    farmSize: true,
    farmSizeUnit: true,
    experienceYears: true,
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
    fleetSize: true,
    vehicleTypes: true,
    serviceRegions: true,
    cargoCategories: true,
    deliverySuccessRate: true,
    expertiseAreas: true,
    availabilityNote: true,
} as const;

function toPublicUser(user: any): PublicUser {
    return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone ?? null,
        isVerified: user.isVerified,
        avatarUrl: user.avatarUrl ?? null,
        farmName: user.farmName ?? null,
        farmType: user.farmType ?? null,
        farmSize: user.farmSize ?? null,
        farmSizeUnit: user.farmSizeUnit ?? null,
        experienceYears: user.experienceYears ?? null,
        primaryProducts: user.primaryProducts ?? null,
        region: user.region ?? null,
        district: user.district ?? null,
        community: user.community ?? null,
        pickupLocation: user.pickupLocation ?? null,
        bio: user.bio ?? null,
        businessName: user.businessName ?? null,
        industryType: user.industryType ?? null,
        businessLicense: user.businessLicense ?? null,
        onTimePaymentRate: user.onTimePaymentRate ?? null,
        fleetSize: user.fleetSize ?? null,
        vehicleTypes: user.vehicleTypes ?? null,
        serviceRegions: user.serviceRegions ?? null,
        cargoCategories: user.cargoCategories ?? null,
        deliverySuccessRate: user.deliverySuccessRate ?? null,
        expertiseAreas: user.expertiseAreas ?? null,
        availabilityNote: user.availabilityNote ?? null,
    };
}

export interface RegisterInput {
    name: string;
    password: string;
    email: string;
    role?: string;
    phone?: string;
    termsAccepted?: boolean;
    farmName?: string;
    farmType?: 'INDIVIDUAL' | 'COOPERATIVE' | 'AGRIBUSINESS';
    farmSize?: number;
    farmSizeUnit?: 'ACRES' | 'HECTARES';
    experienceYears?: number;
    primaryProducts?: string[];
    region?: string;
    district?: string;
    community?: string;
    pickupLocation?: string;
    bio?: string;
    businessName?: string;
    industryType?: string;
    businessLicense?: string;
    fleetSize?: number;
    vehicleTypes?: string[];
    serviceRegions?: string[];
    expertiseAreas?: string[];
    availabilityNote?: string;
}

export class authservice {
    static async register(input: RegisterInput) {
        const { name, password, email, role } = input;
        const existing = await prisma.user.findUnique({ where: { email } });
        if (existing) {
            throw conflict('An account with this email already exists');
        }

        // ADMIN is intentionally not self-assignable.
        const requestedRole = (role ?? 'CUSTOMER').toUpperCase();
        const dbRole = SELF_REGISTER_ROLES[requestedRole] ?? Role.CUSTOMER;

        const hashedPassword = await hashpassword(password);

        const profileData: Record<string, unknown> = {};
        if (input.phone) profileData.phone = input.phone;
        if (input.termsAccepted) profileData.termsAcceptedAt = new Date();

        if (dbRole === Role.FARMER) {
            if (input.farmName) profileData.farmName = input.farmName;
            if (input.farmType) profileData.farmType = input.farmType;
            if (typeof input.farmSize === 'number') profileData.farmSize = input.farmSize;
            if (input.farmSizeUnit) profileData.farmSizeUnit = input.farmSizeUnit;
            if (typeof input.experienceYears === 'number') profileData.experienceYears = input.experienceYears;
            if (Array.isArray(input.primaryProducts)) profileData.primaryProducts = input.primaryProducts;
            if (input.region) profileData.region = input.region;
            if (input.district) profileData.district = input.district;
            if (input.community) profileData.community = input.community;
            if (input.pickupLocation) profileData.pickupLocation = input.pickupLocation;
            if (input.bio) profileData.bio = input.bio;
        }

        if (dbRole === Role.CUSTOMER) {
            if (input.businessName) profileData.businessName = input.businessName;
            if (input.industryType) profileData.industryType = input.industryType;
            if (input.businessLicense) profileData.businessLicense = input.businessLicense;
            if (input.region) profileData.region = input.region;
            if (input.district) profileData.district = input.district;
            if (input.community) profileData.community = input.community;
        }

        if (dbRole === Role.LOGISTICS) {
            if (input.businessName) profileData.businessName = input.businessName;
            if (typeof input.fleetSize === 'number') profileData.fleetSize = input.fleetSize;
            if (Array.isArray(input.vehicleTypes)) profileData.vehicleTypes = input.vehicleTypes;
            if (Array.isArray(input.serviceRegions)) profileData.serviceRegions = input.serviceRegions;
            if (input.region) profileData.region = input.region;
            if (input.district) profileData.district = input.district;
            if (input.community) profileData.community = input.community;
        }

        if (dbRole === Role.EXPERT) {
            if (Array.isArray(input.expertiseAreas)) profileData.expertiseAreas = input.expertiseAreas;
            if (input.availabilityNote) profileData.availabilityNote = input.availabilityNote;
            if (input.region) profileData.region = input.region;
            if (input.district) profileData.district = input.district;
            if (input.community) profileData.community = input.community;
            if (input.bio) profileData.bio = input.bio;
        }

        const { user, wallet } = await prisma.$transaction(async (tx) => {
            const createdUser = await tx.user.create({
                data: { name, email, password: hashedPassword, role: dbRole, ...(profileData as any) },
                select: PUBLIC_USER_SELECT,
            });

            const createdWallet = await tx.wallet.upsert({
                where: { userId: createdUser.id },
                create: { userId: createdUser.id, balance: 0, escrowBalance: 0 },
                update: {},
                select: { id: true },
            });

            return { user: createdUser, wallet: createdWallet };
        });

        const token = generateToken({ id: user.id, role: user.role });
        return { token, user: toPublicUser(user), walletId: wallet.id };
    }

    static async login(email: string, password: string) {
        const user = await prisma.user.findUnique({ where: { email }, select: { ...PUBLIC_USER_SELECT, password: true } as any });

        // Same message for unknown email and wrong password to avoid enumeration.
        const invalid = unauthorized('Invalid email or password');
        if (!user) throw invalid;

        const passwordMatches = await comparepassword(password, (user as any).password);
        if (!passwordMatches) throw invalid;

        // Ensure pre-existing accounts (or previously failed wallet creation) still have a wallet.
        const wallet = await prisma.wallet.upsert({
            where: { userId: (user as any).id },
            create: { userId: (user as any).id, balance: 0, escrowBalance: 0 },
            update: {},
            select: { id: true },
        });

        const { password: _password, ...safeUser } = user as any;
        const token = generateToken({ id: safeUser.id, role: safeUser.role });
        return { token, user: toPublicUser(safeUser), walletId: wallet.id };
    }

    static async getCurrentUser(userId: string) {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: PUBLIC_USER_SELECT,
        });
        if (!user) throw notFound('User not found');
        return toPublicUser(user);
    }
}
