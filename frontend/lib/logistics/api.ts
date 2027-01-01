import api from '@/lib/api';
import type {
  CargoCategory,
  DeliveryQuotation,
  DeliveryRequest,
  DeliveryStatus,
  QuotationStatus,
  TransporterApplication,
  TransporterProfile,
} from './types';

export interface CreateTransportRequestInput {
  sourceOrderRef?: string;
  targetTransporterId?: string;
  pickup: DeliveryRequest['pickup'];
  destination: DeliveryRequest['destination'];
  cargo: DeliveryRequest['cargo'];
  transport: DeliveryRequest['transport'];
}

export interface QuotationInput {
  price: number;
  estimatedCollectionDate: string;
  estimatedDuration: string;
  vehicleSummary: string;
  conditions?: string;
  validUntil: string;
}

export interface TransporterApplicationInput {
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
  vehiclePhotoLabels: string[];
  identityDocumentName: string;
  businessDocumentName?: string;
  vehicleRegistrationDocName: string;
  insurancePermitDocName: string;
  reviewStatus?: 'DRAFT' | 'SUBMITTED';
}

export interface DeliveryRequestPermissions {
  canDecide: boolean;
  canQuote: boolean;
  canUpdateStatus: boolean;
}

export interface DeliveryRequestDetail extends DeliveryRequest {
  quotations: DeliveryQuotation[];
  viewerPermissions: DeliveryRequestPermissions;
}

export interface OpenTransportRequest extends DeliveryRequest {
  hasMyQuotation: boolean;
}

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function extractApiMessage(error: unknown): string {
  const axiosLike = error as { response?: { data?: { error?: string; details?: Array<{ message?: string }> } } };
  const data = axiosLike?.response?.data;
  if (data?.details && data.details.length > 0 && data.details[0]?.message) {
    return data.details[0].message as string;
  }
  return data?.error ?? 'Request failed. Please try again.';
}

export async function explainApiError(error: unknown): Promise<string> {
  return extractApiMessage(error);
}

export async function fetchTransporters(params?: {
  search?: string;
  region?: string;
  vehicleType?: string;
  cargo?: string;
  minCapacity?: number;
}): Promise<TransporterProfile[]> {
  const res = await api.get('/logistics/transporters', { params });
  return asArray<TransporterProfile>(res.data);
}

export async function fetchTransporter(id: string): Promise<TransporterProfile | null> {
  try {
    const res = await api.get(`/logistics/transporters/${id}`);
    return res.data as TransporterProfile;
  } catch (error) {
    const status = (error as { response?: { status?: number } })?.response?.status;
    if (status === 404) return null;
    throw error;
  }
}

export async function createTransportRequest(
  input: CreateTransportRequestInput
): Promise<DeliveryRequest> {
  const res = await api.post('/logistics/requests', input);
  return res.data as DeliveryRequest;
}

export async function fetchMyDeliveries(): Promise<{
  requests: DeliveryRequest[];
  quotations: DeliveryQuotation[];
}> {
  const res = await api.get('/logistics/requests/mine');
  const data = res.data as { requests?: unknown; quotations?: unknown };
  return {
    requests: asArray<DeliveryRequest>(data.requests),
    quotations: asArray<DeliveryQuotation>(data.quotations),
  };
}

export async function fetchOpenTransportRequests(): Promise<OpenTransportRequest[]> {
  const res = await api.get('/logistics/requests/open');
  return asArray<OpenTransportRequest>(res.data);
}

export async function fetchAssignedTransportRequests(): Promise<DeliveryRequest[]> {
  const res = await api.get('/logistics/requests/assigned');
  return asArray<DeliveryRequest>(res.data);
}

export async function fetchCompletedTransportRequests(): Promise<DeliveryRequest[]> {
  const res = await api.get('/logistics/requests/completed');
  return asArray<DeliveryRequest>(res.data);
}

export async function fetchDeliveryRequest(id: string): Promise<DeliveryRequestDetail | null> {
  try {
    const res = await api.get(`/logistics/requests/${id}`);
    return res.data as DeliveryRequestDetail;
  } catch (error) {
    const status = (error as { response?: { status?: number } })?.response?.status;
    if (status === 404) return null;
    throw error;
  }
}

export async function submitTransporterQuotation(
  requestId: string,
  input: QuotationInput
): Promise<DeliveryQuotation> {
  const res = await api.post(`/logistics/requests/${requestId}/quotations`, input);
  return res.data as DeliveryQuotation;
}

export async function fetchMyQuotations(): Promise<DeliveryQuotation[]> {
  const res = await api.get('/logistics/quotations/mine');
  return asArray<DeliveryQuotation>(res.data);
}

export async function acceptDeliveryQuotation(quotationId: string): Promise<DeliveryRequest> {
  const res = await api.post(`/logistics/quotations/${quotationId}/accept`);
  return res.data as DeliveryRequest;
}

export async function rejectDeliveryQuotation(quotationId: string): Promise<void> {
  await api.post(`/logistics/quotations/${quotationId}/reject`);
}

export async function updateDeliveryStatus(
  requestId: string,
  input: { status: DeliveryStatus; note?: string; locationLabel?: string; proofUrl?: string }
): Promise<DeliveryRequest> {
  const res = await api.put(`/logistics/requests/${requestId}/status`, input);
  return res.data as DeliveryRequest;
}

export async function confirmDeliveryReceipt(requestId: string): Promise<DeliveryRequest> {
  const res = await api.post(`/logistics/requests/${requestId}/confirm-receipt`);
  return res.data as DeliveryRequest;
}

interface RawApplication {
  id: string;
  applicantUserId?: string | null;
  applicantId?: string | null;
  applicantName: string;
  businessName: string;
  email: string;
  phone: string;
  businessAddress: string;
  baseRegion: string;
  operatingRegions?: unknown;
  vehicleRegistrationNumber: string;
  vehicleType: string;
  carryingCapacityMT: number;
  cargoCategories?: unknown;
  vehiclePhotoLabels?: unknown;
  identityDocumentName: string;
  businessDocumentName?: string | null;
  vehicleRegistrationDocName: string;
  insurancePermitDocName: string;
  reviewStatus: string;
  reviewNote?: string | null;
  submittedAt?: string | null;
  updatedAt: string;
}

function mapApplication(raw: RawApplication): TransporterApplication {
  return {
    id: raw.id,
    applicantUserId: raw.applicantId ?? raw.applicantUserId ?? undefined,
    applicantName: raw.applicantName,
    businessName: raw.businessName,
    email: raw.email,
    phone: raw.phone,
    businessAddress: raw.businessAddress,
    baseRegion: raw.baseRegion,
    operatingRegions: asArray<string>(raw.operatingRegions),
    vehicleRegistrationNumber: raw.vehicleRegistrationNumber,
    vehicleType: raw.vehicleType,
    carryingCapacityMT: Number(raw.carryingCapacityMT) || 0,
    cargoCategories: asArray<CargoCategory>(raw.cargoCategories),
    vehiclePhotoLabels: asArray<string>(raw.vehiclePhotoLabels),
    documents: {
      identityDocumentName: raw.identityDocumentName,
      businessDocumentName: raw.businessDocumentName ?? undefined,
      vehicleRegistrationDocName: raw.vehicleRegistrationDocName,
      insurancePermitDocName: raw.insurancePermitDocName,
    },
    reviewStatus: (raw.reviewStatus as TransporterApplication['reviewStatus']) ?? 'DRAFT',
    reviewNote: raw.reviewNote ?? undefined,
    updatedAt: raw.updatedAt,
    submittedAt: raw.submittedAt ?? undefined,
  };
}

export async function fetchMyTransporterApplication(): Promise<TransporterApplication | null> {
  const res = await api.get('/logistics/transporter-applications/mine');
  return res.data ? mapApplication(res.data as RawApplication) : null;
}

export async function saveTransporterApplication(
  input: TransporterApplicationInput
): Promise<TransporterApplication> {
  const res = await api.post('/logistics/transporter-applications', input);
  return mapApplication(res.data as RawApplication);
}

export type { QuotationStatus };
