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
    role: z.enum(['farmer', 'customer', 'logistics', 'FARMER', 'CUSTOMER', 'LOGISTICS']).optional(),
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
    role: z.enum(['FARMER', 'CUSTOMER', 'ADMIN', 'LOGISTICS']),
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
// Misc
// ---------------------------------------------------------------------------

export const objectIdParamsSchema = z.object({ id: objectIdSchema });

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
