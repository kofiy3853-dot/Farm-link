import type { Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import {
    asyncHandler,
    badRequest,
    conflict,
    forbidden,
    notFound,
} from '../../utils/AppError.js';
import { currentUser } from '../../middlewares/authMiddleware.js';
import { emitToUser } from '../../socket/index.js';

type DirectoryQuery = {
    search?: string;
    region?: string;
    vehicleType?: string;
    cargo?: string;
    minCapacity?: number;
    availability?: 'AVAILABLE' | 'BUSY' | 'OFFLINE';
    verification?: 'FULLY_VERIFIED' | 'IDENTITY_VERIFIED' | 'PENDING';
    sort?: 'verified_first' | 'capacity_desc' | 'deliveries_desc' | 'rating_desc';
};

type RequestBody = {
    sourceOrderRef?: string;
    targetTransporterId?: string;
    pickupRegion: string;
    pickupAddress: string;
    pickupContactPerson: string;
    pickupContactPhone: string;
    destinationRegion: string;
    destinationAddress: string;
    recipientName: string;
    recipientPhone: string;
    productName: string;
    cargoCategory: string;
    quantityMT: number;
    weightKg?: number;
    packagingType: string;
    dimensions?: string;
    specialHandling?: string;
    requiredVehicleType: string;
    preferredPickupDate: Date;
    preferredDeliveryDate: Date;
    instructions?: string;
};

type QuotationBody = {
    price: number;
    estimatedCollectionDate: Date;
    estimatedDuration: string;
    vehicleSummary: string;
    conditions?: string;
    validUntil: Date;
};

type StatusBody = {
    status: string;
    note?: string;
    locationLabel?: string;
    proofUrl?: string;
};

type ApplicationBody = {
    applicantName: string;
    businessName: string;
    email: string;
    phone: string;
    businessAddress: string;
    baseRegion: string;
    operatingRegions: string[];
    vehicleRegistrationNumber: string;
    vehicleType: string;
    carryingCapacityMT: number;
    cargoCategories: string[];
    vehiclePhotoLabels?: string[];
    identityDocumentName: string;
    businessDocumentName?: string;
    vehicleRegistrationDocName: string;
    insurancePermitDocName: string;
    reviewStatus?: 'DRAFT' | 'SUBMITTED';
};

function day(value: Date | null | undefined): string | undefined {
    return value ? value.toISOString().slice(0, 10) : undefined;
}

function maskPhone(phone: string | null): string {
    if (!phone) return 'Not provided';
    if (phone.length <= 6) return '***';
    return `${phone.slice(0, 8)}***${phone.slice(-4)}`;
}

function maskEmail(email: string | null): string {
    if (!email) return 'Not provided';
    const at = email.indexOf('@');
    if (at <= 1) return `***${email.slice(at)}`;
    return `${email.slice(0, 2)}***${email.slice(at)}`;
}

function initials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'FL';
    if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
    return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase();
}

function jsonStringArray(value: unknown): string[] {
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}

/** Display identity for timeline actors — the JWT payload carries ids/role only. */
async function viewerIdentity(id: string): Promise<{ name: string; businessName: string | null }> {
    const user = await prisma.user.findUnique({
        where: { id },
        select: { name: true, businessName: true },
    });
    return {
        name: user?.name ?? 'FarmLink user',
        businessName: user?.businessName ?? null,
    };
}

async function uniqueReference(prefix: string): Promise<string> {
    for (let attempt = 0; attempt < 5; attempt++) {
        const rand = Math.floor(1000 + Math.random() * 9000);
        const candidate = `${prefix}-${Date.now().toString().slice(-5)}${rand}`;
        const existing = await prisma.transportRequest.findUnique({
            where: { referenceNumber: candidate },
            select: { id: true },
        });
        if (!existing) return candidate;
    }
    throw conflict('Could not allocate a request reference. Please retry.');
}

function serializeEvent(ev: {
    id: string;
    status: string;
    title: string;
    note: string | null;
    actor: string;
    isManualUpdate: boolean;
    locationLabel: string | null;
    timestamp: Date;
}) {
    return {
        id: ev.id,
        status: ev.status,
        title: ev.title,
        note: ev.note ?? '',
        actor: ev.actor,
        timestamp: ev.timestamp.toISOString(),
        isManualUpdate: ev.isManualUpdate,
        locationLabel: ev.locationLabel ?? undefined,
    };
}

function serializeQuotation(q: {
    id: string;
    requestId: string;
    transporterId: string;
    price: number;
    currency: string;
    estimatedCollectionDate: Date | null;
    estimatedDuration: string;
    vehicleSummary: string;
    conditions: string | null;
    validUntil: Date | null;
    status: string;
    createdAt: Date;
    transporter?: { name: string; businessName: string | null; isVerified: boolean; insuranceVerified: boolean; rating: number } | null;
}) {
    return {
        id: q.id,
        deliveryRequestId: q.requestId,
        transporterId: q.transporterId,
        transporterName: q.transporter?.businessName ?? q.transporter?.name ?? 'Independent Carrier',
        transporterIdentityVerified: q.transporter?.isVerified ?? false,
        transporterVehicleVerified: q.transporter?.insuranceVerified ?? false,
        transporterRating: q.transporter && q.transporter.rating > 0 ? q.transporter.rating : null,
        price: q.price,
        currency: q.currency,
        estimatedCollectionDate: day(q.estimatedCollectionDate) ?? '',
        estimatedDuration: q.estimatedDuration,
        vehicleSummary: q.vehicleSummary,
        conditions: q.conditions ?? undefined,
        validUntil: day(q.validUntil) ?? '',
        status: q.status,
        createdAt: q.createdAt.toISOString(),
    };
}

function serializeRequest(req: {
    id: string;
    referenceNumber: string;
    sourceOrderRef: string | null;
    requesterId: string;
    requesterRole: string;
    requesterName: string;
    targetTransporterId: string | null;
    assignedTransporterId: string | null;
    pickupRegion: string;
    pickupAddress: string;
    pickupContactPerson: string;
    pickupContactPhone: string;
    destinationRegion: string;
    destinationAddress: string;
    recipientName: string;
    recipientPhone: string;
    productName: string;
    cargoCategory: string;
    quantityMT: number;
    weightKg: number | null;
    packagingType: string;
    cargoDimensions: string | null;
    specialHandling: string | null;
    requiredVehicleType: string;
    preferredPickupDate: Date | null;
    preferredDeliveryDate: Date | null;
    instructions: string | null;
    status: string;
    selectedQuotationId: string | null;
    proofOfDeliveryUrl: string | null;
    proofOfDeliveryNote: string | null;
    buyerConfirmedReceipt: boolean;
    createdAt: Date;
    updatedAt: Date;
    events?: Array<Parameters<typeof serializeEvent>[0]>;
    assignedTransporter?: { id: string; businessName: string | null; name: string } | null;
}) {
    return {
        id: req.id,
        referenceNumber: req.referenceNumber,
        sourceOrderRef: req.sourceOrderRef ?? undefined,
        requesterId: req.requesterId,
        requesterRole: req.requesterRole,
        requesterName: req.requesterName,
        targetTransporterId: req.targetTransporterId ?? undefined,
        pickup: {
            region: req.pickupRegion,
            address: req.pickupAddress,
            contactPerson: req.pickupContactPerson,
            contactPhone: req.pickupContactPhone,
        },
        destination: {
            region: req.destinationRegion,
            address: req.destinationAddress,
            recipientName: req.recipientName,
            recipientPhone: req.recipientPhone,
        },
        cargo: {
            productName: req.productName,
            category: req.cargoCategory,
            quantityMT: req.quantityMT,
            weightKg: req.weightKg ?? undefined,
            packagingType: req.packagingType,
            dimensions: req.cargoDimensions ?? undefined,
            specialHandling: req.specialHandling ?? undefined,
        },
        transport: {
            requiredVehicleType: req.requiredVehicleType,
            preferredPickupDate: day(req.preferredPickupDate) ?? '',
            preferredDeliveryDate: day(req.preferredDeliveryDate) ?? '',
            instructions: req.instructions ?? undefined,
        },
        status: req.status,
        assignedTransporterId: req.assignedTransporterId ?? undefined,
        assignedTransporterName:
            req.assignedTransporter?.businessName ?? req.assignedTransporter?.name ?? undefined,
        selectedQuotationId: req.selectedQuotationId ?? undefined,
        proofOfDeliveryUrl: req.proofOfDeliveryUrl ?? undefined,
        proofOfDeliveryNote: req.proofOfDeliveryNote ?? undefined,
        buyerConfirmedReceipt: req.buyerConfirmedReceipt,
        timeline: (req.events ?? []).map(serializeEvent),
        createdAt: req.createdAt.toISOString(),
        updatedAt: req.updatedAt.toISOString(),
    };
}

const REQUEST_INCLUDE = {
    events: { orderBy: { timestamp: 'asc' } },
    assignedTransporter: { select: { id: true, name: true, businessName: true } },
} as const;

const QUOTATION_INCLUDE = {
    transporter: { select: { name: true, businessName: true, isVerified: true, insuranceVerified: true, rating: true } },
    request: { select: { referenceNumber: true, productName: true, quantityMT: true, pickupRegion: true, destinationRegion: true } },
} as const;

function serializeTransporterProfile(user: {
    id: string;
    name: string;
    role: string;
    phone: string | null;
    email: string;
    isVerified: boolean;
    insuranceVerified: boolean;
    rating: number;
    bio: string | null;
    region: string | null;
    district: string | null;
    businessName: string | null;
    serviceRegions: unknown;
    vehicleTypes: unknown;
    cargoCategories: unknown;
    fleetSize: number;
    avatarUrl?: string | null;
    vehicles: Array<{
        id: string;
        licensePlate: string;
        vehicleType: string;
        capacityMT: number;
        isColdStorage: boolean;
        insuranceExpiry: Date | null;
        imageUrl: string | null;
        status: string;
    }>;
}, completedDeliveries: number, privatePhone?: string) {
    const vehicles = user.vehicles ?? [];
    const maxCapacityMT = vehicles.reduce((max, v) => Math.max(max, v.capacityMT), 0);
    const availability: 'AVAILABLE' | 'BUSY' | 'OFFLINE' =
        vehicles.length === 0
            ? 'OFFLINE'
            : vehicles.some((v) => v.status === 'AVAILABLE')
                ? 'AVAILABLE'
                : vehicles.some((v) => v.status === 'IN_TRANSIT')
                    ? 'BUSY'
                    : 'OFFLINE';

    return {
        id: user.id,
        userId: user.id,
        businessName: user.businessName || user.name,
        operatorName: user.name,
        tagline:
            user.bio ??
            `${user.businessName ?? user.name}, based in ${user.district ?? user.region ?? 'Ghana'}.`,
        avatarInitials: initials(user.businessName || user.name),
        logoUrl: user.avatarUrl ?? undefined,
        baseRegion: user.region ?? 'Ghana',
        baseDistrict: user.district ?? user.region ?? 'Ghana',
        serviceRegions: jsonStringArray(user.serviceRegions),
        vehicleTypes: jsonStringArray(user.vehicleTypes),
        maxCapacityMT,
        availability,
        cargoCategories: jsonStringArray(user.cargoCategories),
        identityVerified: user.isVerified,
        vehicleDocsVerified: user.insuranceVerified && vehicles.some((v) => v.insuranceExpiry !== null),
        rating: user.rating > 0 ? user.rating : null,
        reviewCount: 0,
        completedDeliveriesCount: completedDeliveries,
        contactPhoneMasked: maskPhone(user.phone),
        contactEmailMasked: maskEmail(user.email),
        contactPhonePrivate: privatePhone,
        vehicles: vehicles.map((v) => ({
            id: v.id,
            registrationNumber: v.licensePlate,
            vehicleType: v.vehicleType,
            capacityMT: v.capacityMT,
            isColdStorage: v.isColdStorage,
            insuranceVerified: v.insuranceExpiry !== null,
            roadworthyVerified: v.insuranceExpiry !== null,
            cargoCategories: jsonStringArray(user.cargoCategories),
            photoUrls: v.imageUrl ? [v.imageUrl] : [],
            status: v.status,
        })),
        reviews: [] as Array<{
            id: string;
            authorName: string;
            authorRole: string;
            rating: number;
            comment: string;
            routeSummary: string;
            createdAt: string;
        }>,
        recentDeliveries: [] as Array<{
            id: string;
            reference: string;
            routeSummary: string;
            cargoSummary: string;
            completedAt: string;
            status: 'DELIVERED' | 'IN_TRANSIT';
        }>,
    };
}

async function deliveredCounts(transporterIds: string[]): Promise<Map<string, number>> {
    const counts = new Map<string, number>();
    if (transporterIds.length === 0) return counts;
    const grouped = await prisma.transportRequest.groupBy({
        by: ['assignedTransporterId'],
        where: {
            status: 'DELIVERED',
            assignedTransporterId: { in: transporterIds },
        },
        _count: { _all: true },
    });
    for (const row of grouped) {
        if (row.assignedTransporterId) counts.set(row.assignedTransporterId, row._count._all);
    }
    return counts;
}

export class MarketplaceController {
    // ------------------------------------------------------------------
    // Public transporter directory
    // ------------------------------------------------------------------

    static listTransporters = asyncHandler(async (req: Request, res: Response) => {
        const query = (req.query ?? {}) as DirectoryQuery;

        const users = await prisma.user.findMany({
            where: { role: 'LOGISTICS' },
            select: {
                id: true,
                name: true,
                role: true,
                phone: true,
                email: true,
                isVerified: true,
                insuranceVerified: true,
                rating: true,
                bio: true,
                region: true,
                district: true,
                businessName: true,
                serviceRegions: true,
                vehicleTypes: true,
                cargoCategories: true,
                fleetSize: true,
                avatarUrl: true,
                vehicles: {
                    select: {
                        id: true,
                        licensePlate: true,
                        vehicleType: true,
                        capacityMT: true,
                        isColdStorage: true,
                        insuranceExpiry: true,
                        imageUrl: true,
                        status: true,
                    },
                },
            },
            take: 200,
        });

        const counts = await deliveredCounts(users.map((u) => u.id));

        let profiles = users.map((u) => serializeTransporterProfile(u, counts.get(u.id) ?? 0));

        // Exclude demo or misconfigured profiles that have no vehicle with a
        // positive capacity — they would show "0 MT" and mislead requesters.
        profiles = profiles.filter((p) => p.maxCapacityMT > 0);

        if (query.search) {
            const q = query.search.toLowerCase();
            profiles = profiles.filter((p) =>
                `${p.businessName} ${p.operatorName} ${p.baseRegion} ${p.baseDistrict} ${p.vehicleTypes.join(' ')} ${p.cargoCategories.join(' ')}`
                    .toLowerCase()
                    .includes(q)
            );
        }
        if (query.region) {
            profiles = profiles.filter((p) => p.serviceRegions.includes(query.region!));
        }
        if (query.vehicleType) {
            profiles = profiles.filter(
                (p) => p.vehicleTypes.includes(query.vehicleType!) || p.vehicles.some((v) => v.vehicleType === query.vehicleType)
            );
        }
        if (query.cargo) {
            profiles = profiles.filter((p) => p.cargoCategories.includes(query.cargo!));
        }
        if (query.minCapacity && query.minCapacity > 0) {
            profiles = profiles.filter((p) => p.maxCapacityMT >= query.minCapacity!);
        }
        if (query.availability) {
            profiles = profiles.filter((p) => p.availability === query.availability);
        }
        if (query.verification === 'FULLY_VERIFIED') {
            profiles = profiles.filter((p) => p.identityVerified && p.vehicleDocsVerified);
        } else if (query.verification === 'IDENTITY_VERIFIED') {
            profiles = profiles.filter((p) => p.identityVerified);
        } else if (query.verification === 'PENDING') {
            profiles = profiles.filter((p) => !(p.identityVerified && p.vehicleDocsVerified));
        }

        const sort = query.sort ?? 'verified_first';
        profiles.sort((a, b) => {
            if (sort === 'capacity_desc') return b.maxCapacityMT - a.maxCapacityMT;
            if (sort === 'deliveries_desc') return b.completedDeliveriesCount - a.completedDeliveriesCount;
            if (sort === 'rating_desc') return (b.rating ?? -1) - (a.rating ?? -1);
            const score = (p: typeof a) =>
                (p.identityVerified ? 2 : 0) + (p.vehicleDocsVerified ? 2 : 0) + (p.availability === 'AVAILABLE' ? 1 : 0);
            if (score(b) !== score(a)) return score(b) - score(a);
            return b.completedDeliveriesCount - a.completedDeliveriesCount;
        });

        res.json(profiles);
    });

    static getTransporter = asyncHandler(async (req: Request, res: Response) => {
        const id = req.params.id as string;
        const user = await prisma.user.findFirst({
            where: { id, role: 'LOGISTICS' },
            select: {
                id: true,
                name: true,
                role: true,
                phone: true,
                email: true,
                isVerified: true,
                insuranceVerified: true,
                rating: true,
                bio: true,
                region: true,
                district: true,
                businessName: true,
                serviceRegions: true,
                vehicleTypes: true,
                cargoCategories: true,
                fleetSize: true,
                avatarUrl: true,
                vehicles: {
                    select: {
                        id: true,
                        licensePlate: true,
                        vehicleType: true,
                        capacityMT: true,
                        isColdStorage: true,
                        insuranceExpiry: true,
                        imageUrl: true,
                        status: true,
                    },
                },
            },
        });
        if (!user) throw notFound('Transporter profile not found');

        const counts = await deliveredCounts([user.id]);
        const profile: ReturnType<typeof serializeTransporterProfile> = serializeTransporterProfile(
            user,
            counts.get(user.id) ?? 0
        );

        // Recent permitted delivery history: completed marketplace deliveries only.
        const deliveredRequests = await prisma.transportRequest.findMany({
            where: { assignedTransporterId: user.id, status: 'DELIVERED' },
            orderBy: { updatedAt: 'desc' },
            take: 5,
            select: {
                id: true,
                referenceNumber: true,
                pickupRegion: true,
                destinationRegion: true,
                productName: true,
                quantityMT: true,
                packagingType: true,
                updatedAt: true,
                status: true,
            },
        });
        profile.recentDeliveries = deliveredRequests.map((r) => ({
            id: r.id,
            reference: r.referenceNumber,
            routeSummary: `${r.pickupRegion} -> ${r.destinationRegion}`,
            cargoSummary: `${r.quantityMT} MT ${r.productName} (${r.packagingType})`,
            completedAt: r.updatedAt.toISOString(),
            status: 'DELIVERED' as const,
        }));

        // Private contact is only revealed to an authenticated requester with a
        // live or past engagement with this transporter.
        let contactPhonePrivate: string | undefined;
        const viewer = req.user;
        if (viewer) {
            const engagement = await prisma.transportRequest.findFirst({
                where: {
                    requesterId: viewer.id,
                    OR: [
                        { assignedTransporterId: user.id },
                        { targetTransporterId: user.id },
                    ],
                },
                select: { id: true },
            });
            if (engagement) contactPhonePrivate = user.phone ?? undefined;
        }
        profile.contactPhonePrivate = contactPhonePrivate;

        res.json(profile);
    });

    // ------------------------------------------------------------------
    // Transport requests
    // ------------------------------------------------------------------

    static createRequest = asyncHandler(async (req: Request, res: Response) => {
        const viewer = currentUser(req);
        const body = req.body as RequestBody;

        if (body.targetTransporterId) {
            const target = await prisma.user.findFirst({
                where: { id: body.targetTransporterId, role: 'LOGISTICS' },
                select: { id: true },
            });
            if (!target) throw badRequest('Preferred transporter is not an active operator');
        }

        const referenceNumber = await uniqueReference('REQ-GH');
        const identity = await viewerIdentity(viewer.id);
        const created = await prisma.transportRequest.create({
            data: {
                referenceNumber,
                requesterId: viewer.id,
                requesterRole: viewer.role,
                requesterName: identity.name,
                sourceOrderRef: body.sourceOrderRef ?? null,
                targetTransporterId: body.targetTransporterId ?? null,
                pickupRegion: body.pickupRegion,
                pickupAddress: body.pickupAddress,
                pickupContactPerson: body.pickupContactPerson,
                pickupContactPhone: body.pickupContactPhone,
                destinationRegion: body.destinationRegion,
                destinationAddress: body.destinationAddress,
                recipientName: body.recipientName,
                recipientPhone: body.recipientPhone,
                productName: body.productName,
                cargoCategory: body.cargoCategory,
                quantityMT: body.quantityMT,
                weightKg: body.weightKg ?? null,
                packagingType: body.packagingType,
                cargoDimensions: body.dimensions ?? null,
                specialHandling: body.specialHandling ?? null,
                requiredVehicleType: body.requiredVehicleType,
                preferredPickupDate: body.preferredPickupDate,
                preferredDeliveryDate: body.preferredDeliveryDate,
                instructions: body.instructions ?? null,
                status: 'PENDING',
                events: {
                    create: {
                        status: 'PENDING',
                        title: 'Transport request submitted',
                        note: `${body.quantityMT} MT ${body.productName} posted${body.targetTransporterId ? ' with preferred transporter' : ' for open quotations'}.`,
                        actor: identity.name,
                        locationLabel: body.pickupRegion,
                    },
                },
            },
            include: REQUEST_INCLUDE,
        });

        res.status(201).json(serializeRequest(created));
    });

    static getMyRequests = asyncHandler(async (req: Request, res: Response) => {
        const viewer = currentUser(req);

        const requests = await prisma.transportRequest.findMany({
            where: { OR: [{ requesterId: viewer.id }, { assignedTransporterId: viewer.id }] },
            include: REQUEST_INCLUDE,
            orderBy: { updatedAt: 'desc' },
            take: 200,
        });
        const quotations = await prisma.deliveryQuotation.findMany({
            where: { request: { requesterId: viewer.id } },
            include: QUOTATION_INCLUDE,
            orderBy: { createdAt: 'desc' },
            take: 200,
        });

        res.json({
            requests: requests.map(serializeRequest),
            quotations: quotations.map(serializeQuotation),
        });
    });

    static getOpenRequests = asyncHandler(async (req: Request, res: Response) => {
        const viewer = currentUser(req);
        const requests = await prisma.transportRequest.findMany({
            where: { status: { in: ['PENDING', 'QUOTATION_RECEIVED'] } },
            include: REQUEST_INCLUDE,
            orderBy: { createdAt: 'desc' },
            take: 200,
        });
        const mine = await prisma.deliveryQuotation.findMany({
            where: { transporterId: viewer.id },
            select: { requestId: true },
        });
        const quotedRequestIds = new Set(mine.map((q) => q.requestId));

        res.json(
            requests
                .filter((r) => r.requesterId !== viewer.id)
                .map((r) => ({
                    ...serializeRequest(r),
                    hasMyQuotation: quotedRequestIds.has(r.id),
                }))
        );
    });

    static getAssignedRequests = asyncHandler(async (req: Request, res: Response) => {
        const viewer = currentUser(req);
        const requests = await prisma.transportRequest.findMany({
            where: {
                assignedTransporterId: viewer.id,
                status: { in: ['TRANSPORTER_ASSIGNED', 'PICKUP_CONFIRMED', 'IN_TRANSIT'] },
            },
            include: REQUEST_INCLUDE,
            orderBy: { updatedAt: 'desc' },
            take: 100,
        });
        res.json(requests.map(serializeRequest));
    });

    static getCompletedRequests = asyncHandler(async (req: Request, res: Response) => {
        const viewer = currentUser(req);
        const requests = await prisma.transportRequest.findMany({
            where: { assignedTransporterId: viewer.id, status: 'DELIVERED' },
            include: REQUEST_INCLUDE,
            orderBy: { updatedAt: 'desc' },
            take: 100,
        });
        res.json(requests.map(serializeRequest));
    });

    static getRequest = asyncHandler(async (req: Request, res: Response) => {
        const viewer = currentUser(req);
        const id = req.params.id as string;

        const request = await prisma.transportRequest.findUnique({
            where: { id },
            include: REQUEST_INCLUDE,
        });
        if (!request) throw notFound('Delivery record not found');

        const isRequester = request.requesterId === viewer.id;
        const isAssigned = request.assignedTransporterId === viewer.id;
        const isAdmin = viewer.role === 'ADMIN';
        const isCandidateOperator =
            viewer.role === 'LOGISTICS' && ['PENDING', 'QUOTATION_RECEIVED'].includes(request.status);
        if (!isRequester && !isAssigned && !isAdmin && !isCandidateOperator) {
            throw forbidden('You are not a participant in this delivery');
        }

        const quotations = await prisma.deliveryQuotation.findMany({
            where: { requestId: id },
            include: QUOTATION_INCLUDE,
            orderBy: { price: 'asc' },
        });

        res.json({
            ...serializeRequest(request),
            quotations: quotations.map(serializeQuotation),
            viewerPermissions: {
                canDecide: isRequester || isAdmin,
                canQuote: (isCandidateOperator || isAdmin) && !isRequester,
                canUpdateStatus:
                    isAssigned || isAdmin || (isRequester && ['CANCELLED', 'DISPUTED'].includes(request.status)),
            },
        });
    });

    static updateStatus = asyncHandler(async (req: Request, res: Response) => {
        const viewer = currentUser(req);
        const id = req.params.id as string;
        const body = req.body as StatusBody;

        const request = await prisma.transportRequest.findUnique({ where: { id } });
        if (!request) throw notFound('Delivery record not found');

        const isRequester = request.requesterId === viewer.id;
        const isAssigned = request.assignedTransporterId === viewer.id;
        const isAdmin = viewer.role === 'ADMIN';

        const requesterAllowed = ['CANCELLED', 'DISPUTED'];
        const transporterAllowed = [
            'PICKUP_CONFIRMED',
            'IN_TRANSIT',
            'DELIVERED',
            'DELIVERY_FAILED',
        ];
        if (isAdmin) {
            // admins may apply any transition
        } else if (isAssigned && transporterAllowed.includes(body.status)) {
            // transporter transition
        } else if (isRequester && requesterAllowed.includes(body.status)) {
            // requester transition
        } else {
            throw forbidden('You cannot apply this status to the delivery');
        }

        const actorName = (await viewerIdentity(viewer.id)).name;

        const titles: Record<string, string> = {
            PENDING: 'Request pending',
            QUOTATION_RECEIVED: 'Quotation received',
            TRANSPORTER_ASSIGNED: 'Transporter assigned',
            PICKUP_CONFIRMED: 'Pickup confirmed',
            IN_TRANSIT: 'In transit',
            DELIVERED: 'Delivered to destination',
            CANCELLED: 'Delivery cancelled',
            DELIVERY_FAILED: 'Delivery exception reported',
            DISPUTED: 'Delivery disputed',
        };

        const updated = await prisma.transportRequest.update({
            where: { id },
            data: {
                status: body.status,
                proofOfDeliveryUrl: body.proofUrl ?? request.proofOfDeliveryUrl,
                proofOfDeliveryNote: body.note ?? request.proofOfDeliveryNote,
                events: {
                    create: {
                        status: body.status,
                        title: titles[body.status] ?? body.status,
                        note: body.note ?? null,
                        actor: actorName,
                        locationLabel: body.locationLabel ?? null,
                    },
                },
            },
            include: REQUEST_INCLUDE,
        });

        if (isAssigned || isAdmin) {
            emitToUser(request.requesterId, 'notification', {
                type: 'logistics',
                message: `Delivery ${request.referenceNumber} is now ${body.status.replace(/_/g, ' ').toLowerCase()}.`,
            });
        }

        res.json(serializeRequest(updated));
    });

    static confirmReceipt = asyncHandler(async (req: Request, res: Response) => {
        const viewer = currentUser(req);
        const id = req.params.id as string;

        const request = await prisma.transportRequest.findUnique({ where: { id } });
        if (!request) throw notFound('Delivery record not found');
        if (request.requesterId !== viewer.id && viewer.role !== 'ADMIN') {
            throw forbidden('Only the requester can confirm receipt');
        }
        if (request.status !== 'DELIVERED') {
            throw badRequest('Receipt can only be confirmed after the transporter marks the delivery complete');
        }
        const actorName = (await viewerIdentity(viewer.id)).name;

        const updated = await prisma.transportRequest.update({
            where: { id },
            data: {
                buyerConfirmedReceipt: true,
                events: {
                    create: {
                        status: 'DELIVERED',
                        title: 'Receipt confirmed by recipient/buyer',
                        note: 'Buyer confirmed cargo arrived at destination.',
                        actor: actorName,
                    },
                },
            },
            include: REQUEST_INCLUDE,
        });

        if (request.assignedTransporterId) {
            emitToUser(request.assignedTransporterId, 'notification', {
                type: 'logistics',
                message: `Receipt confirmed for delivery ${request.referenceNumber}.`,
            });
        }

        res.json(serializeRequest(updated));
    });

    // ------------------------------------------------------------------
    // Quotations
    // ------------------------------------------------------------------

    static submitQuotation = asyncHandler(async (req: Request, res: Response) => {
        const viewer = currentUser(req);
        const requestId = req.params.id as string;
        const body = req.body as QuotationBody;

        const request = await prisma.transportRequest.findUnique({ where: { id: requestId } });
        if (!request) throw notFound('Delivery record not found');
        if (request.requesterId === viewer.id) throw forbidden('You cannot quote your own transport request');
        if (!['PENDING', 'QUOTATION_RECEIVED'].includes(request.status)) {
            throw conflict('This request is closed for quotations');
        }

        const existing = await prisma.deliveryQuotation.findFirst({
            where: { requestId, transporterId: viewer.id },
            select: { id: true },
        });
        if (existing) throw conflict('You already submitted a quotation for this request');

        const identity = await viewerIdentity(viewer.id);
        const quotation = await prisma.deliveryQuotation.create({
            data: {
                requestId,
                transporterId: viewer.id,
                price: body.price,
                estimatedCollectionDate: body.estimatedCollectionDate,
                estimatedDuration: body.estimatedDuration,
                vehicleSummary: body.vehicleSummary,
                conditions: body.conditions ?? null,
                validUntil: body.validUntil,
            },
            include: QUOTATION_INCLUDE,
        });

        await prisma.transportRequest.update({
            where: { id: requestId },
            data: {
                status: 'QUOTATION_RECEIVED',
                events: {
                    create: {
                        status: 'QUOTATION_RECEIVED',
                        title: `Quotation submitted by ${identity.businessName ?? identity.name}`,
                        note: `GHS ${body.price.toLocaleString()} · ${body.vehicleSummary}`,
                        actor: identity.name,
                    },
                },
            },
        });

        emitToUser(request.requesterId, 'notification', {
            type: 'logistics',
            message: `A new quotation was received for ${request.referenceNumber}.`,
        });

        res.status(201).json(serializeQuotation(quotation));
    });

    static getMyQuotations = asyncHandler(async (req: Request, res: Response) => {
        const viewer = currentUser(req);
        const quotations = await prisma.deliveryQuotation.findMany({
            where: { transporterId: viewer.id },
            include: QUOTATION_INCLUDE,
            orderBy: { createdAt: 'desc' },
            take: 200,
        });
        res.json(quotations.map(serializeQuotation));
    });

    static acceptQuotation = asyncHandler(async (req: Request, res: Response) => {
        const viewer = currentUser(req);
        const id = req.params.id as string;

        const quotation = await prisma.deliveryQuotation.findUnique({
            where: { id },
            include: { request: true },
        });
        if (!quotation) throw notFound('Quotation not found');

        const request = quotation.request;
        if (request.requesterId !== viewer.id && viewer.role !== 'ADMIN') {
            throw forbidden('Only the requester can select a quotation');
        }
        if (quotation.status !== 'PENDING') throw conflict('This quotation has already been decided');
        if (!['PENDING', 'QUOTATION_RECEIVED'].includes(request.status)) {
            throw conflict('This request already has an assigned transporter');
        }

        const transporter = await prisma.user.findUnique({
            where: { id: quotation.transporterId },
            select: { name: true, businessName: true },
        });

        const updated = await prisma.$transaction(async (tx) => {
            await tx.deliveryQuotation.updateMany({
                where: { requestId: request.id, status: 'PENDING' },
                data: { status: 'REJECTED' },
            });
            await tx.deliveryQuotation.update({
                where: { id: quotation.id },
                data: { status: 'ACCEPTED' },
            });
            return tx.transportRequest.update({
                where: { id: request.id },
                data: {
                    status: 'TRANSPORTER_ASSIGNED',
                    assignedTransporterId: quotation.transporterId,
                    selectedQuotationId: quotation.id,
                    events: {
                        create: {
                            status: 'TRANSPORTER_ASSIGNED',
                            title: `Selected quotation from ${transporter?.businessName ?? transporter?.name ?? 'carrier'}`,
                            note: `Agreed rate GHS ${quotation.price.toLocaleString()}. Awaiting pickup confirmation.`,
                            actor: (await viewerIdentity(viewer.id)).name,
                        },
                    },
                },
                include: REQUEST_INCLUDE,
            });
        });

        emitToUser(quotation.transporterId, 'notification', {
            type: 'logistics',
            message: `Your quotation for ${request.referenceNumber} was accepted.`,
        });

        res.json(serializeRequest(updated));
    });

    static rejectQuotation = asyncHandler(async (req: Request, res: Response) => {
        const viewer = currentUser(req);
        const id = req.params.id as string;

        const quotation = await prisma.deliveryQuotation.findUnique({
            where: { id },
            include: { request: true },
        });
        if (!quotation) throw notFound('Quotation not found');
        if (quotation.request.requesterId !== viewer.id && viewer.role !== 'ADMIN') {
            throw forbidden('Only the requester can decline a quotation');
        }
        if (quotation.status !== 'PENDING') throw conflict('This quotation has already been decided');

        const updated = await prisma.deliveryQuotation.update({
            where: { id },
            data: { status: 'REJECTED' },
        });
        res.json(updated);
    });

    // ------------------------------------------------------------------
    // Transporter onboarding applications
    // ------------------------------------------------------------------

    static getMyApplication = asyncHandler(async (req: Request, res: Response) => {
        const viewer = currentUser(req);
        const application = await prisma.transporterApplication.findFirst({
            where: { applicantId: viewer.id },
            orderBy: { updatedAt: 'desc' },
        });
        res.json(application ?? null);
    });

    static saveApplication = asyncHandler(async (req: Request, res: Response) => {
        const viewer = currentUser(req);
        const body = req.body as ApplicationBody;
        const submitting = (body.reviewStatus ?? 'SUBMITTED') === 'SUBMITTED';

        const existing = await prisma.transporterApplication.findFirst({
            where: { applicantId: viewer.id },
            orderBy: { updatedAt: 'desc' },
        });

        const now = new Date();
        const shared = {
            applicantName: body.applicantName,
            businessName: body.businessName,
            email: body.email,
            phone: body.phone,
            businessAddress: body.businessAddress,
            baseRegion: body.baseRegion,
            operatingRegions: body.operatingRegions,
            vehicleRegistrationNumber: body.vehicleRegistrationNumber.toUpperCase(),
            vehicleType: body.vehicleType,
            carryingCapacityMT: body.carryingCapacityMT,
            cargoCategories: body.cargoCategories,
            vehiclePhotoLabels: body.vehiclePhotoLabels ?? [],
            identityDocumentName: body.identityDocumentName,
            businessDocumentName: body.businessDocumentName ?? null,
            vehicleRegistrationDocName: body.vehicleRegistrationDocName,
            insurancePermitDocName: body.insurancePermitDocName,
            reviewNote: submitting
                ? 'Application queued for manual identity & vehicle compliance verification. New operators are never auto-verified.'
                : 'Saved as a draft. Complete verification documents and submit for review.',
            submittedAt: submitting ? (existing?.submittedAt ?? now) : (existing?.submittedAt ?? null),
        };

        const application = existing
            ? await prisma.transporterApplication.update({
                  where: { id: existing.id },
                  data: {
                      ...shared,
                      reviewStatus: submitting
                          ? 'SUBMITTED'
                          : existing.reviewStatus === 'APPROVED'
                              ? 'APPROVED'
                              : 'DRAFT',
                  },
              })
            : await prisma.transporterApplication.create({
                  data: {
                      ...shared,
                      applicantId: viewer.id,
                      reviewStatus: submitting ? 'SUBMITTED' : 'DRAFT',
                  },
              });

        // Keep the operator's directory-visible profile fields in sync so the
        // listing reflects what they declared during onboarding.
        await prisma.user.update({
            where: { id: viewer.id },
            data: {
                name: body.applicantName,
                businessName: body.businessName,
                phone: body.phone,
                region: body.baseRegion,
                district: body.businessAddress.slice(0, 120),
                bio: body.businessName ? `${body.businessName}, based in ${body.baseRegion}.` : `Transport operator based in ${body.baseRegion}.`,
                serviceRegions: body.operatingRegions,
                vehicleTypes: [body.vehicleType],
                cargoCategories: body.cargoCategories,
                fleetSize: 1,
            },
        });

        // Register the declared vehicle unless the plate already exists.
        try {
            await prisma.vehicle.create({
                data: {
                    ownerId: viewer.id,
                    licensePlate: body.vehicleRegistrationNumber.toUpperCase(),
                    vehicleType: body.vehicleType,
                    capacityMT: body.carryingCapacityMT,
                },
            });
        } catch (error) {
            const isDuplicate =
                error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
            if (!isDuplicate) throw error;
        }

        res.status(existing ? 200 : 201).json(application);
    });
}