'use client';

import type {
  DeliveryStatus,
  QuotationStatus,
  TransporterAvailability,
  TransporterRegistrationStatus,
} from '@/lib/logistics/types';

const DELIVERY_STATUS_CONFIG: Record<
  DeliveryStatus,
  { label: string; color: string; bg: string; border: string }
> = {
  PENDING: {
    label: 'Pending Request',
    color: '#fbbf24',
    bg: 'rgba(245, 158, 11, 0.12)',
    border: 'rgba(245, 158, 11, 0.3)',
  },
  QUOTATION_RECEIVED: {
    label: 'Quotation Received',
    color: '#60a5fa',
    bg: 'rgba(59, 130, 246, 0.12)',
    border: 'rgba(59, 130, 246, 0.3)',
  },
  TRANSPORTER_ASSIGNED: {
    label: 'Transporter Assigned',
    color: '#34d399',
    bg: 'rgba(16, 185, 129, 0.12)',
    border: 'rgba(16, 185, 129, 0.3)',
  },
  PICKUP_CONFIRMED: {
    label: 'Pickup Confirmed',
    color: '#38bdf8',
    bg: 'rgba(14, 165, 233, 0.12)',
    border: 'rgba(14, 165, 233, 0.3)',
  },
  IN_TRANSIT: {
    label: 'In Transit',
    color: '#a7f3d0',
    bg: 'rgba(16, 185, 129, 0.16)',
    border: 'rgba(16, 185, 129, 0.4)',
  },
  DELIVERED: {
    label: 'Delivered',
    color: '#10b981',
    bg: 'rgba(16, 185, 129, 0.18)',
    border: 'rgba(16, 185, 129, 0.45)',
  },
  CANCELLED: {
    label: 'Cancelled',
    color: '#f87171',
    bg: 'rgba(239, 68, 68, 0.12)',
    border: 'rgba(239, 68, 68, 0.3)',
  },
  DELIVERY_FAILED: {
    label: 'Delivery Failed',
    color: '#fb7185',
    bg: 'rgba(244, 63, 94, 0.12)',
    border: 'rgba(244, 63, 94, 0.3)',
  },
  DISPUTED: {
    label: 'Disputed',
    color: '#fb923c',
    bg: 'rgba(249, 115, 22, 0.12)',
    border: 'rgba(249, 115, 22, 0.3)',
  },
};

const QUOTATION_STATUS_CONFIG: Record<
  QuotationStatus,
  { label: string; color: string; bg: string; border: string }
> = {
  PENDING: {
    label: 'Awaiting Decision',
    color: '#fbbf24',
    bg: 'rgba(245, 158, 11, 0.12)',
    border: 'rgba(245, 158, 11, 0.3)',
  },
  ACCEPTED: {
    label: 'Selected',
    color: '#10b981',
    bg: 'rgba(16, 185, 129, 0.16)',
    border: 'rgba(16, 185, 129, 0.4)',
  },
  REJECTED: {
    label: 'Declined',
    color: '#94a3b8',
    bg: 'rgba(148, 163, 184, 0.1)',
    border: 'rgba(148, 163, 184, 0.25)',
  },
  EXPIRED: {
    label: 'Expired',
    color: '#f87171',
    bg: 'rgba(239, 68, 68, 0.12)',
    border: 'rgba(239, 68, 68, 0.3)',
  },
};

const REGISTRATION_STATUS_CONFIG: Record<
  TransporterRegistrationStatus,
  { label: string; color: string; bg: string; border: string }
> = {
  DRAFT: {
    label: 'DRAFT',
    color: '#94a3b8',
    bg: 'rgba(148, 163, 184, 0.12)',
    border: 'rgba(148, 163, 184, 0.3)',
  },
  SUBMITTED: {
    label: 'SUBMITTED',
    color: '#60a5fa',
    bg: 'rgba(59, 130, 246, 0.12)',
    border: 'rgba(59, 130, 246, 0.3)',
  },
  UNDER_REVIEW: {
    label: 'UNDER_REVIEW',
    color: '#fbbf24',
    bg: 'rgba(245, 158, 11, 0.12)',
    border: 'rgba(245, 158, 11, 0.3)',
  },
  APPROVED: {
    label: 'APPROVED',
    color: '#10b981',
    bg: 'rgba(16, 185, 129, 0.16)',
    border: 'rgba(16, 185, 129, 0.4)',
  },
  REJECTED: {
    label: 'REJECTED',
    color: '#f87171',
    bg: 'rgba(239, 68, 68, 0.12)',
    border: 'rgba(239, 68, 68, 0.3)',
  },
};

const AVAILABILITY_CONFIG: Record<
  TransporterAvailability,
  { label: string; color: string; bg: string; border: string }
> = {
  AVAILABLE: {
    label: 'Available',
    color: '#34d399',
    bg: 'rgba(16, 185, 129, 0.12)',
    border: 'rgba(16, 185, 129, 0.3)',
  },
  BUSY: {
    label: 'On Assignment',
    color: '#fbbf24',
    bg: 'rgba(245, 158, 11, 0.12)',
    border: 'rgba(245, 158, 11, 0.3)',
  },
  OFFLINE: {
    label: 'Unavailable',
    color: '#94a3b8',
    bg: 'rgba(148, 163, 184, 0.12)',
    border: 'rgba(148, 163, 184, 0.3)',
  },
};

function StatusPill({
  label,
  color,
  bg,
  border,
}: {
  label: string;
  color: string;
  bg: string;
  border: string;
}) {
  return (
    <span
      className="fl-log-pill"
      style={{
        color,
        backgroundColor: bg,
        borderColor: border,
      }}
    >
      {label}
    </span>
  );
}

export function DeliveryStatusBadge({ status }: { status: DeliveryStatus }) {
  const cfg = DELIVERY_STATUS_CONFIG[status] ?? DELIVERY_STATUS_CONFIG.PENDING;
  return <StatusPill {...cfg} />;
}

export function QuotationStatusBadge({ status }: { status: QuotationStatus }) {
  const cfg = QUOTATION_STATUS_CONFIG[status] ?? QUOTATION_STATUS_CONFIG.PENDING;
  return <StatusPill {...cfg} />;
}

export function RegistrationStatusBadge({
  status,
}: {
  status: TransporterRegistrationStatus;
}) {
  const cfg = REGISTRATION_STATUS_CONFIG[status] ?? REGISTRATION_STATUS_CONFIG.DRAFT;
  return <StatusPill {...cfg} />;
}

export function AvailabilityBadge({ status }: { status: TransporterAvailability }) {
  const cfg = AVAILABILITY_CONFIG[status] ?? AVAILABILITY_CONFIG.AVAILABLE;
  return <StatusPill {...cfg} />;
}
