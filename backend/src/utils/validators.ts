import { Category } from '@prisma/client';
import { z } from 'zod';
import { LOGISTICS_PARTNERS, ORDER_STATUSES, PAYMENT_METHODS } from '../domain/orders.js';

/** Prisma/MongoDB ObjectId (24 hex chars). Note: these are not UUIDs. */
export const objectIdSchema = z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, 'Invalid id format');

const numberish = z
    .union([z.number(), z.string().trim().regex(/^-?\d+(\.\d+)?$/, 'Must be a number')])
    .transform((value) => (typeof value === 'number' ? value : Number(value)));

const positiveNumberish = numberish.pipe(z.number().positive('Must be greater than zero'));

const positiveIntegerish = z
    .union([z.number(), z.string().trim().regex(/^\d+$/, 'Must be a whole number')])
    .transform((value) => (typeof value === 'number' ? value : Number(value)))
    .pipe(z.number().int('Must be a whole number').positive('Must be greater than zero'));

const booleanish = z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform((value) => value === true || value === 'true');

const optionalBooleanish = booleanish.optional();
const nonNegativeNumberish = numberish.pipe(z.number().min(0, 'Cannot be negative'));
const optionalString = (max: number) => z.string().max(max).optional();
const phoneSchema = z.string().trim().min(7, 'Phone number is too short').max(20, 'Phone number is too long').regex(/^[+0-9()\-\s]+$/, 'Invalid phone number');
const optionalPhoneSchema = z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : v), phoneSchema.optional());
const stringArraySchema = z.array(z.string().trim().min(1).max(60)).max(20);
const normalizeProducts = (v: unknown) => typeof v === 'string' ? v.split(',').map(s => s.trim()).filter(Boolean) : v;

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export const registerSchema = z.object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
    email: z.string().trim().toLowerCase().email('Invalid email address').max(200),
    password: z.string().min(8, 'Password must be at least 8 characters').max(128),
    role: z.enum(['farmer', 'customer', 'logistics', 'expert', 'FARMER', 'CUSTOMER', 'LOGISTICS', 'EXPERT']).optional(),
    phone: optionalPhoneSchema,
    termsAccepted: z.boolean().optional(),
    // Farmer
    farmName: optionalString(120),
    farmType: z.enum(['INDIVIDUAL', 'COOPERATIVE', 'AGRIBUSINESS']).optional(),
    farmSize: numberish.pipe(z.number().min(0)).optional(),
    farmSizeUnit: z.enum(['ACRES', 'HECTARES']).optional(),
    experienceYears: numberish.pipe(z.number().int().min(0).max(100)).optional(),
    primaryProducts: z.preprocess(normalizeProducts, z.union([stringArraySchema, z.undefined()])).optional(),
    region: optionalString(100),
    district: optionalString(120),
    community: optionalString(120),
    pickupLocation: optionalString(200),
    bio: optionalString(1000),
    // Buyer / Logistics
    businessName: optionalString(120),
    industryType: optionalString(120),
    businessLicense: z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : v), z.string().url('Must be a valid URL').max(500).optional()),
    fleetSize: numberish.pipe(z.number().int().min(0).max(10000)).optional(),
    vehicleTypes: z.preprocess(normalizeProducts, z.union([stringArraySchema, z.undefined()])).optional(),
    serviceRegions: z.preprocess(normalizeProducts, z.union([stringArraySchema, z.undefined()])).optional(),
    // Expert
    expertiseAreas: z.preprocess(normalizeProducts, z.union([stringArraySchema, z.undefined()])).optional(),
    availabilityNote: optionalString(300),
}).superRefine((data, ctx) => {
    const role = (data.role ?? 'CUSTOMER').toUpperCase();
    if (!data.phone) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['phone'], message: 'Phone number is required' });
    if (data.termsAccepted !== true) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['termsAccepted'], message: 'You must accept the terms to create an account' });

    if (role === 'FARMER') {
        if (!data.farmName || data.farmName.trim().length < 2) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['farmName'], message: 'Farm name is required' });
        if (!data.region || data.region.trim().length < 2) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['region'], message: 'Region is required' });
        if (!data.district || data.district.trim().length < 2) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['district'], message: 'District/town is required' });
        if (!data.primaryProducts || data.primaryProducts.length === 0) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['primaryProducts'], message: 'Select at least one product you grow/sell' });
    }

    if (role === 'CUSTOMER') {
        if (!data.businessName || data.businessName.trim().length < 2) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['businessName'], message: 'Business or buyer name is required' });
        if (!data.industryType || data.industryType.trim().length < 2) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['industryType'], message: 'Buyer type is required' });
        if (!data.region || data.region.trim().length < 2) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['region'], message: 'Region is required' });
        if (!data.district || data.district.trim().length < 2) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['district'], message: 'District/town is required' });
    }

    if (role === 'LOGISTICS') {
        if (!data.businessName || data.businessName.trim().length < 2) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['businessName'], message: 'Company or operator name is required' });
        if (!data.region || data.region.trim().length < 2) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['region'], message: 'Base region is required' });
        if (!data.district || data.district.trim().length < 2) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['district'], message: 'Base district/town is required' });
        if (!data.vehicleTypes || data.vehicleTypes.length === 0) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['vehicleTypes'], message: 'Select at least one vehicle type' });
        if (!data.serviceRegions || data.serviceRegions.length === 0) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['serviceRegions'], message: 'Select at least one service region' });
    }

    if (role === 'EXPERT') {
        if (!data.region || data.region.trim().length < 2) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['region'], message: 'Region is required' });
        if (!data.district || data.district.trim().length < 2) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['district'], message: 'District/town is required' });
        if (!data.expertiseAreas || data.expertiseAreas.length === 0) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['expertiseAreas'], message: 'Select at least one area of expertise' });
        if (!data.bio || data.bio.trim().length < 10) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['bio'], message: 'Add a short professional bio (at least 10 characters)' });
    }
});

export const loginSchema = z.object({
    email: z.string().trim().toLowerCase().email('Invalid email address'),
    password: z.string().min(1, 'Password is required').max(128),
});

export const updateProfileSchema = z.object({
    name: z.string().trim().min(2).max(100).optional(),
    email: z.string().trim().toLowerCase().email().max(200).optional(),
    phone: optionalPhoneSchema,
    farmName: optionalString(120),
    farmType: z.enum(['INDIVIDUAL', 'COOPERATIVE', 'AGRIBUSINESS']).optional(),
    farmSize: numberish.pipe(z.number().min(0)).optional(),
    farmSizeUnit: z.enum(['ACRES', 'HECTARES']).optional(),
    experienceYears: numberish.pipe(z.number().int().min(0).max(100)).optional(),
    certifications: z.unknown().optional(),
    primaryProducts: z.preprocess(normalizeProducts, z.union([stringArraySchema, z.undefined()])).optional(),
    region: optionalString(100),
    district: optionalString(120),
    community: optionalString(120),
    pickupLocation: optionalString(200),
    bio: optionalString(1000),
    businessName: optionalString(120),
    industryType: optionalString(120),
    businessLicense: z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : v), z.string().url('Must be a valid URL').max(500).optional()),
    fleetSize: numberish.pipe(z.number().int().min(0).max(10000)).optional(),
    vehicleTypes: z.preprocess(normalizeProducts, z.union([stringArraySchema, z.undefined()])).optional(),
    serviceRegions: z.preprocess(normalizeProducts, z.union([stringArraySchema, z.undefined()])).optional(),
    cargoCategories: z.preprocess(normalizeProducts, z.union([stringArraySchema, z.undefined()])).optional(),
    expertiseAreas: z.preprocess(normalizeProducts, z.union([stringArraySchema, z.undefined()])).optional(),
    availabilityNote: optionalString(300),
});

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------

const PRODUCT_CATEGORIES = Object.values(Category) as [Category, ...Category[]];

export const createProductSchema = z.object({
    name: z.string().trim().min(2, 'Product name must be at least 2 characters').max(200),
    price: positiveNumberish,
    description: optionalString(2000),
    category: z.enum(PRODUCT_CATEGORIES).optional(),
    region: optionalString(100),
    availableQuantity: positiveIntegerish.optional(),
    minOrderQuantity: positiveIntegerish.optional(),
    qualityGrade: optionalString(50),
    isOrganic: optionalBooleanish,
    harvestDate: z.coerce.date().optional(),
    isSoldOut: optionalBooleanish,
});

export const updateProductSchema = z.object({
    name: z.string().trim().min(2).max(200).optional(),
    price: positiveNumberish.optional(),
    description: optionalString(2000),
    category: z.enum(PRODUCT_CATEGORIES).optional(),
    region: optionalString(100),
    availableQuantity: numberish.pipe(z.number().int().min(0)).optional(),
    minOrderQuantity: positiveIntegerish.optional(),
    qualityGrade: optionalString(50),
    isOrganic: optionalBooleanish,
    harvestDate: z.coerce.date().optional(),
    isSoldOut: optionalBooleanish,
    imageOrder: z.string().optional(),
});

export const productFilterSchema = z.object({
    // Accept any string — the service ignores values that are not valid DB enum
    // members, so extended frontend categories (TUBERS, LEGUMES, etc.) fall
    // through cleanly instead of returning a 400.
    category: z.string().max(60).optional(),
    region: z.string().max(100).optional(),
    qualityGrade: z.string().max(50).optional(),
    farmerId: objectIdSchema.optional(),
    isOrganic: z.enum(['true', 'false']).optional(),
    minPrice: numberish.optional(),
    maxPrice: numberish.optional(),
    minBulkQuantity: numberish.optional(),
    search: z.string().max(200).optional(),
    sort: z.enum(['latest', 'lowest_price', 'highest_qty', 'most_trusted']).optional(),
    limit: numberish.optional(),
    skip: numberish.optional(),
});

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------

export const createOrderSchema = z.object({
    productId: objectIdSchema,
    quantity: positiveIntegerish,
    paymentMethod: z.enum(['ESCROW', 'ESCROW_BANK', 'MOMO', 'MOMO_PAY']),
    logisticsPartner: z.enum(LOGISTICS_PARTNERS),
    deliveryRegion: z.string().trim().min(2, 'Delivery region is required').max(100),
    isRecurring: optionalBooleanish,
    recurringInterval: z.enum(['WEEKLY', 'MONTHLY']).optional(),
});

// Delivery/total pricing is always computed on the server; this schema only
// accepts the buyer's choices.
export const quoteOrderSchema = z.object({
    productId: objectIdSchema,
    quantity: positiveIntegerish,
    logisticsPartner: z.enum(LOGISTICS_PARTNERS),
    deliveryRegion: z.string().trim().min(2, 'Delivery region is required').max(100),
});

export const updateOrderStatusSchema = z.object({
    status: z.enum(ORDER_STATUSES),
    // Optional: the partner the farmer selects when dispatching. Persisted so
    // the "In Transit via …" label reflects what was actually saved.
    logisticsPartner: z.enum(LOGISTICS_PARTNERS).optional(),
});

export const paymentMethodSchema = z.enum(PAYMENT_METHODS);

// ---------------------------------------------------------------------------
// Chat
// ---------------------------------------------------------------------------

export const createChatSchema = z.object({
    productId: objectIdSchema,
});

export const sendMessageSchema = z.object({
    content: z.string().trim().min(1, 'Message cannot be empty').max(5000),
    type: z.enum(['TEXT', 'OFFER', 'CONTRACT']).optional(),
    offerPrice: positiveNumberish.optional(),
    offerQuantity: positiveIntegerish.optional(),
});

// ---------------------------------------------------------------------------
// Disputes
// ---------------------------------------------------------------------------

export const raiseDisputeSchema = z.object({
    orderId: objectIdSchema,
    reason: z.string().trim().min(10, 'Please describe the issue (min 10 characters)').max(2000),
    evidenceUrl: z.string().url('Must be a valid URL').max(1000).optional(),
});

export const resolveDisputeSchema = z.object({
    resolution: z.enum(['RESOLVED_REFUND', 'RESOLVED_RELEASE']),
    adminNotes: optionalString(2000),
});

// ---------------------------------------------------------------------------
// Wallet
// ---------------------------------------------------------------------------

export const simulateWalletSchema = z.object({
    amount: positiveNumberish.pipe(z.number().max(1_000_000, 'Amount is too large')),
    reference: optionalString(120),
});

export const withdrawWalletSchema = z.object({
    amount: positiveNumberish.pipe(z.number().max(1_000_000, 'Amount is too large')),
    reference: optionalString(120),
});

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------

export const updateUserRoleSchema = z.object({
    role: z.enum(['FARMER', 'CUSTOMER', 'ADMIN', 'LOGISTICS', 'EXPERT']),
});

export const announcementSchema = z.object({
    message: z.string().trim().min(1, 'Message is required').max(500),
});

// ---------------------------------------------------------------------------
// Logistics / fleet / warehouses
// ---------------------------------------------------------------------------

export const createVehicleSchema = z.object({
    licensePlate: z.string().trim().min(2).max(20),
    vehicleType: z.string().trim().min(2).max(80),
    capacityMT: positiveNumberish,
    isColdStorage: optionalBooleanish,
    insuranceExpiry: z.coerce.date().optional(),
});

export const updateVehicleSchema = z.object({
    vehicleType: z.string().trim().min(2).max(80).optional(),
    capacityMT: positiveNumberish.optional(),
    isColdStorage: optionalBooleanish,
    insuranceExpiry: z.coerce.date().optional(),
    status: z.enum(['AVAILABLE', 'IN_TRANSIT', 'MAINTENANCE']).optional(),
});

export const createWarehouseSchema = z.object({
    name: z.string().trim().min(2).max(120),
    location: z.string().trim().min(2).max(200),
    totalCapacityMT: positiveNumberish,
    hasColdStorage: optionalBooleanish,
    operatingHours: optionalString(100),
    pricingPerMT: nonNegativeNumberish.optional(),
});

export const updateWarehouseSchema = createWarehouseSchema.partial();

export const addInventorySchema = z.object({
    ownerId: objectIdSchema.optional(),
    ownerEmail: z.string().trim().toLowerCase().email('Invalid owner email').max(200).optional(),
    productName: z.string().trim().min(2).max(200),
    quantityMT: positiveNumberish,
    expiryDate: z.coerce.date().optional(),
});

export const acceptRouteSchema = z.object({
    vehicleId: objectIdSchema.optional(),
});

export const updateRouteStatusSchema = z.object({
    routeStatus: z.enum(['AT_PICKUP', 'IN_TRANSIT', 'DELIVERED']),
    driverNotes: optionalString(1000),
    proofOfDeliveryUrl: z.string().url().max(1000).optional(),
});

export const updateLocationSchema = z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
});

// ---------------------------------------------------------------------------
// Logistics marketplace (transporter directory, requests, quotations)
// ---------------------------------------------------------------------------

const CARGO_CATEGORY_ENUM = z.enum([
    'General Cargo',
    'Bulk Agricultural Produce',
    'Grain Transportation',
    'Fresh Produce Transportation',
    'Refrigerated Transportation',
    'Livestock Transportation',
]);

const deliveryRefSchema = z.string().trim().min(2).max(200);

export const transporterDirectoryQuerySchema = z.object({
    search: z.string().max(200).optional(),
    region: z.string().max(100).optional(),
    vehicleType: z.string().max(80).optional(),
    cargo: z.string().max(80).optional(),
    minCapacity: numberish.optional(),
    availability: z.enum(['AVAILABLE', 'BUSY', 'OFFLINE']).optional(),
    verification: z.enum(['FULLY_VERIFIED', 'IDENTITY_VERIFIED', 'PENDING']).optional(),
    sort: z.enum(['verified_first', 'capacity_desc', 'deliveries_desc', 'rating_desc']).optional(),
});

export const createTransportRequestSchema = z.object({
    sourceOrderRef: z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : v), deliveryRefSchema.optional()),
    targetTransporterId: objectIdSchema.optional(),
    pickupRegion: z.string().trim().min(2, 'Pickup region is required').max(100),
    pickupAddress: z.string().trim().min(4, 'Pickup address is required').max(300),
    pickupContactPerson: z.string().trim().min(2).max(120),
    pickupContactPhone: phoneSchema,
    destinationRegion: z.string().trim().min(2, 'Destination region is required').max(100),
    destinationAddress: z.string().trim().min(4, 'Destination address is required').max(300),
    recipientName: z.string().trim().min(2).max(120),
    recipientPhone: phoneSchema,
    productName: z.string().trim().min(2).max(200),
    cargoCategory: CARGO_CATEGORY_ENUM,
    quantityMT: positiveNumberish,
    weightKg: numberish.pipe(z.number().min(0)).optional(),
    packagingType: z.string().trim().min(2).max(120),
    dimensions: optionalString(200),
    specialHandling: optionalString(500),
    requiredVehicleType: z.string().trim().min(2).max(80),
    preferredPickupDate: z.coerce.date(),
    preferredDeliveryDate: z.coerce.date(),
    instructions: optionalString(1000),
});

export const submitQuotationSchema = z.object({
    price: positiveNumberish,
    estimatedCollectionDate: z.coerce.date(),
    estimatedDuration: z.string().trim().min(2).max(120),
    vehicleSummary: z.string().trim().min(3).max(200),
    conditions: optionalString(500),
    validUntil: z.coerce.date(),
});

export const updateTransportRequestStatusSchema = z.object({
    status: z.enum([
        'PENDING',
        'QUOTATION_RECEIVED',
        'TRANSPORTER_ASSIGNED',
        'PICKUP_CONFIRMED',
        'IN_TRANSIT',
        'DELIVERED',
        'CANCELLED',
        'DELIVERY_FAILED',
        'DISPUTED',
    ]),
    note: optionalString(1000),
    locationLabel: optionalString(200),
    proofUrl: optionalString(500),
});

export const transporterApplicationSchema = z.object({
    applicantName: z.string().trim().min(2).max(120),
    businessName: z.string().trim().min(2).max(120),
    email: z.string().trim().toLowerCase().email().max(200),
    phone: phoneSchema,
    businessAddress: z.string().trim().min(4).max(300),
    baseRegion: z.string().trim().min(2).max(100),
    operatingRegions: z.preprocess(normalizeProducts, stringArraySchema),
    vehicleRegistrationNumber: z.string().trim().min(4).max(20),
    vehicleType: z.string().trim().min(2).max(80),
    carryingCapacityMT: positiveNumberish,
    cargoCategories: z.preprocess(normalizeProducts, stringArraySchema),
    vehiclePhotoLabels: z.array(z.string().trim().min(1).max(200)).max(6).optional(),
    identityDocumentName: z.string().trim().min(2).max(200),
    businessDocumentName: optionalString(200),
    vehicleRegistrationDocName: z.string().trim().min(2).max(200),
    insurancePermitDocName: z.string().trim().min(2).max(200),
    reviewStatus: z.enum(['DRAFT', 'SUBMITTED']).optional(),
});

export const reviewTransporterApplicationSchema = z.object({
    decision: z.enum(['APPROVED', 'REJECTED', 'UNDER_REVIEW']),
    note: optionalString(1000),
});

// ---------------------------------------------------------------------------
// Misc
// ---------------------------------------------------------------------------

export const objectIdParamsSchema = z.object({ id: objectIdSchema });
export const wishlistProductParamsSchema = z.object({ productId: objectIdSchema });

export const wishlistBodySchema = z.object({
    productId: objectIdSchema,
});

export const wishlistSyncSchema = z.object({
    productIds: z.array(objectIdSchema).max(200),
});

export const createMarketPriceSchema = z.object({
    commodity: z.string().trim().min(2, 'Commodity is required').max(120),
    category: z.enum(PRODUCT_CATEGORIES).optional(),
    location: z.string().trim().min(2, 'Market location is required').max(160),
    region: z.string().trim().min(2, 'Region is required').max(100),
    unit: z.string().trim().min(1, 'Unit is required').max(40),
    price: positiveNumberish,
    currency: z.string().trim().min(3).max(6).optional(),
    observationDate: z.coerce.date(),
    source: optionalString(160),
    notes: optionalString(500),
});

// ---------------------------------------------------------------------------
// Product reviews
// ---------------------------------------------------------------------------

export const reviewParamsSchema = z.object({
    productId: objectIdSchema,
});

export const reviewBodySchema = z.object({
    rating: numberish.pipe(z.number().int('Rating must be a whole number').min(1, 'Rating must be between 1 and 5').max(5, 'Rating must be between 1 and 5')),
    comment: z.preprocess(
        (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
        z.string().trim().min(5, 'Comment must be at least 5 characters').max(1000, 'Comment is too long').optional()
    ),
});

// ---------------------------------------------------------------------------
// Advice marketplace (experts)
// ---------------------------------------------------------------------------

export const createAdviceRequestSchema = z.object({
    expertId: objectIdSchema,
    subject: z.string().trim().min(5, 'Subject must be at least 5 characters').max(120),
    message: z.string().trim().min(10, 'Please describe what you need help with (at least 10 characters)').max(2000),
});

export const updateAdviceRequestStatusSchema = z.object({
    status: z.enum(['ACCEPTED', 'DECLINED', 'COMPLETED', 'CANCELLED']),
    responseNote: z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : v), z.string().trim().min(2).max(1000).optional()),
});


const chatHistoryItemSchema = z.object({
    role: z.enum(['user', 'assistant', 'model', 'nana']),
    content: z.string().trim().min(1).max(2000),
});

export const chatWithNanaSchema = z.object({
    message: z.string().trim().min(1, 'Message is required').max(2000),
    history: z.array(chatHistoryItemSchema).max(20).optional(),
    context: z
        .object({
            page: z.string().trim().max(100).optional(),
        })
        .optional(),
});

export const paginationSchema = z.object({
    limit: numberish.optional(),
    skip: numberish.optional(),
});
