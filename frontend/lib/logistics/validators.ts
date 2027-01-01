import type { CargoCategory } from './types';

export interface RequestFormValues {
  pickupRegion: string;
  pickupAddress: string;
  pickupContactPerson: string;
  pickupContactPhone: string;
  destinationRegion: string;
  destinationAddress: string;
  recipientName: string;
  recipientPhone: string;
  productName: string;
  cargoCategory: CargoCategory | '';
  quantityMT: string;
  weightKg: string;
  packagingType: string;
  dimensions: string;
  specialHandling: string;
  requiredVehicleType: string;
  preferredPickupDate: string;
  preferredDeliveryDate: string;
  instructions: string;
}

export interface QuotationFormValues {
  price: string;
  estimatedCollectionDate: string;
  estimatedDuration: string;
  vehicleSummary: string;
  validUntil: string;
  conditions: string;
}

export interface TransporterOnboardingValues {
  applicantName: string;
  businessName: string;
  email: string;
  phone: string;
  businessAddress: string;
  baseRegion: string;
  operatingRegions: string[];
  vehicleRegistrationNumber: string;
  vehicleType: string;
  carryingCapacityMT: string;
  cargoCategories: CargoCategory[];
  vehiclePhotoLabels: string[];
  identityDocumentName: string;
  businessDocumentName: string;
  vehicleRegistrationDocName: string;
  insurancePermitDocName: string;
}

const PHONE_REGEX = /^[+0-9()\-\s]{7,20}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Validates Ghana/international telephone inputs without hardcoding carrier prefixes. */
export function isValidPhone(value: string): boolean {
  return PHONE_REGEX.test(value.trim());
}

/** Validates the structured 4-part transportation request form. */
export function validateDeliveryRequest(values: RequestFormValues): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!values.pickupRegion.trim()) errors.pickupRegion = 'Select a pickup region.';
  if (values.pickupAddress.trim().length < 4) errors.pickupAddress = 'Enter a pickup address or landmark.';
  if (values.pickupContactPerson.trim().length < 2) errors.pickupContactPerson = 'Enter a pickup contact person.';
  if (!isValidPhone(values.pickupContactPhone)) errors.pickupContactPhone = 'Enter a valid pickup phone number.';

  if (!values.destinationRegion.trim()) errors.destinationRegion = 'Select a delivery region.';
  if (values.destinationAddress.trim().length < 4) errors.destinationAddress = 'Enter a delivery address or market destination.';
  if (values.recipientName.trim().length < 2) errors.recipientName = 'Enter the recipient name.';
  if (!isValidPhone(values.recipientPhone)) errors.recipientPhone = 'Enter a valid recipient phone number.';

  if (values.productName.trim().length < 2) errors.productName = 'Specify the agricultural product.';
  if (!values.cargoCategory) errors.cargoCategory = 'Select a cargo service category.';
  const qty = Number(values.quantityMT);
  if (!Number.isFinite(qty) || qty <= 0) errors.quantityMT = 'Quantity (MT) must be greater than zero.';
  if (values.weightKg.trim()) {
    const kg = Number(values.weightKg);
    if (!Number.isFinite(kg) || kg <= 0) errors.weightKg = 'Weight (kg) must be greater than zero if entered.';
  }
  if (!values.packagingType.trim()) errors.packagingType = 'Specify how the cargo is packaged.';

  if (!values.requiredVehicleType.trim()) errors.requiredVehicleType = 'Select a required vehicle type.';
  if (!values.preferredPickupDate) errors.preferredPickupDate = 'Choose a preferred pickup date.';
  if (!values.preferredDeliveryDate) {
    errors.preferredDeliveryDate = 'Choose a preferred delivery date.';
  } else if (values.preferredPickupDate && values.preferredDeliveryDate < values.preferredPickupDate) {
    errors.preferredDeliveryDate = 'Delivery date cannot be earlier than the pickup date.';
  }

  return errors;
}

/** Validates transporter quotation submissions. */
export function validateQuotation(values: QuotationFormValues): Record<string, string> {
  const errors: Record<string, string> = {};
  const price = Number(values.price);
  if (!Number.isFinite(price) || price <= 0) errors.price = 'Enter a valid transport price in GHS.';
  if (!values.estimatedCollectionDate) errors.estimatedCollectionDate = 'Provide an estimated collection date.';
  if (values.estimatedDuration.trim().length < 2) errors.estimatedDuration = 'Specify estimated delivery duration (e.g. 8–10 hours).';
  if (values.vehicleSummary.trim().length < 3) errors.vehicleSummary = 'Provide vehicle type & capacity details.';
  if (!values.validUntil) errors.validUntil = 'Specify quotation validity date.';
  return errors;
}

/** Validates the multi-section Become a Transporter registration workflow. */
export function validateTransporterApplication(values: TransporterOnboardingValues): Record<string, string> {
  const errors: Record<string, string> = {};

  if (values.applicantName.trim().length < 2) errors.applicantName = 'Enter the primary operator name.';
  if (values.businessName.trim().length < 2) errors.businessName = 'Enter your personal or registered business name.';
  if (!EMAIL_REGEX.test(values.email.trim())) errors.email = 'Enter a valid email address.';
  if (!isValidPhone(values.phone)) errors.phone = 'Enter a valid phone number.';
  if (values.businessAddress.trim().length < 4) errors.businessAddress = 'Enter your business or yard address.';
  if (!values.baseRegion.trim()) errors.baseRegion = 'Select your primary base region.';
  if (values.operatingRegions.length === 0) errors.operatingRegions = 'Select at least one operating region.';

  if (values.vehicleRegistrationNumber.trim().length < 4) errors.vehicleRegistrationNumber = 'Enter the vehicle registration number.';
  if (!values.vehicleType.trim()) errors.vehicleType = 'Select your vehicle type.';
  const cap = Number(values.carryingCapacityMT);
  if (!Number.isFinite(cap) || cap <= 0) errors.carryingCapacityMT = 'Enter a valid carrying capacity in metric tons.';
  if (values.cargoCategories.length === 0) errors.cargoCategories = 'Select at least one cargo category.';
  if (values.vehiclePhotoLabels.length === 0) errors.vehiclePhotoLabels = 'Attach at least one vehicle photo reference.';

  if (!values.identityDocumentName.trim()) errors.identityDocumentName = 'Identity document reference is required.';
  if (!values.vehicleRegistrationDocName.trim()) errors.vehicleRegistrationDocName = 'Vehicle registration document is required.';
  if (!values.insurancePermitDocName.trim()) errors.insurancePermitDocName = 'Insurance/permit document reference is required.';

  return errors;
}
