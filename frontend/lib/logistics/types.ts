export type CargoCategory =
  | 'General Cargo'
  | 'Bulk Agricultural Produce'
  | 'Grain Transportation'
  | 'Fresh Produce Transportation'
  | 'Refrigerated Transportation'
  | 'Livestock Transportation';

export type DeliveryStatus =
  | 'PENDING'
  | 'QUOTATION_RECEIVED'
  | 'TRANSPORTER_ASSIGNED'
  | 'PICKUP_CONFIRMED'
  | 'IN_TRANSIT'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'DELIVERY_FAILED'
  | 'DISPUTED';

export type QuotationStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED';

export type TransporterRegistrationStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED';

export type TransporterAvailability = 'AVAILABLE' | 'BUSY' | 'OFFLINE';

export interface TransporterVehicleSpec {
  id: string;
  registrationNumber: string;
  vehicleType: string;
  capacityMT: number;
  isColdStorage: boolean;
  insuranceVerified: boolean;
  roadworthyVerified: boolean;
  cargoCategories: CargoCategory[];
  photoUrls: string[];
  status: 'AVAILABLE' | 'IN_TRANSIT' | 'MAINTENANCE';
}

export interface TransporterReview {
  id: string;
  authorName: string;
  authorRole: 'Buyer' | 'Farmer';
  rating: number;
  comment: string;
  routeSummary: string;
  createdAt: string;
}

export interface TransporterDeliveryRecord {
  id: string;
  reference: string;
  routeSummary: string;
  cargoSummary: string;
  completedAt: string;
  status: 'DELIVERED' | 'IN_TRANSIT';
}

export interface TransporterProfile {
  id: string;
  userId?: string;
  businessName: string;
  operatorName: string;
  tagline: string;
  avatarInitials: string;
  logoUrl?: string;
  baseRegion: string;
  baseDistrict: string;
  serviceRegions: string[];
  vehicleTypes: string[];
  maxCapacityMT: number;
  availability: TransporterAvailability;
  cargoCategories: CargoCategory[];
  /** Identity verification is tracked separately from vehicle documentation. */
  identityVerified: boolean;
  vehicleDocsVerified: boolean;
  rating: number | null;
  reviewCount: number;
  completedDeliveriesCount: number;
  contactPhoneMasked: string;
  contactEmailMasked: string;
  /** Only revealed on the client when an authorized relationship exists. */
  contactPhonePrivate?: string;
  vehicles: TransporterVehicleSpec[];
  reviews: TransporterReview[];
  recentDeliveries: TransporterDeliveryRecord[];
  isDemoData: boolean;
}

export interface DeliveryTimelineEvent {
  id: string;
  status: DeliveryStatus;
  title: string;
  note: string;
  actor: string;
  timestamp: string;
  isManualUpdate: boolean;
  locationLabel?: string;
}

export interface DeliveryRequest {
  id: string;
  referenceNumber: string;
  sourceOrderRef?: string;
  requesterId: string;
  requesterRole: 'FARMER' | 'CUSTOMER' | 'LOGISTICS' | 'ADMIN';
  requesterName: string;
  targetTransporterId?: string;
  pickup: {
    region: string;
    address: string;
    contactPerson: string;
    contactPhone: string;
  };
  destination: {
    region: string;
    address: string;
    recipientName: string;
    recipientPhone: string;
  };
  cargo: {
    productName: string;
    category: CargoCategory;
    quantityMT: number;
    weightKg?: number;
    packagingType: string;
    dimensions?: string;
    specialHandling?: string;
  };
  transport: {
    requiredVehicleType: string;
    preferredPickupDate: string;
    preferredDeliveryDate: string;
    instructions?: string;
  };
  status: DeliveryStatus;
  assignedTransporterId?: string;
  assignedTransporterName?: string;
  selectedQuotationId?: string;
  proofOfDeliveryNote?: string;
  proofOfDeliveryUrl?: string;
  buyerConfirmedReceipt?: boolean;
  timeline: DeliveryTimelineEvent[];
  createdAt: string;
  updatedAt: string;
  isDemoData: boolean;
}

export interface DeliveryQuotation {
  id: string;
  deliveryRequestId: string;
  transporterId: string;
  transporterName: string;
  transporterIdentityVerified: boolean;
  transporterVehicleVerified: boolean;
  transporterRating: number | null;
  price: number;
  currency: 'GHS';
  estimatedCollectionDate: string;
  estimatedDuration: string;
  vehicleSummary: string;
  conditions?: string;
  validUntil: string;
  status: QuotationStatus;
  createdAt: string;
  isDemoData: boolean;
}

export interface TransporterApplication {
  id: string;
  applicantUserId?: string;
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
  cargoCategories: CargoCategory[];
  vehiclePhotoLabels: string[];
  documents: {
    identityDocumentName: string;
    businessDocumentName?: string;
    vehicleRegistrationDocName: string;
    insurancePermitDocName: string;
  };
  reviewStatus: TransporterRegistrationStatus;
  reviewNote?: string;
  updatedAt: string;
  submittedAt?: string;
}
