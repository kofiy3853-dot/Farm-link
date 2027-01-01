'use client';

import { CheckCircle2, Circle, AlertTriangle, Clock, Info } from 'lucide-react';
import type { DeliveryStatus, DeliveryTimelineEvent } from '@/lib/logistics/types';

const PIPELINE_STEPS: Array<{ status: DeliveryStatus; label: string }> = [
  { status: 'PENDING', label: 'Request Posted' },
  { status: 'QUOTATION_RECEIVED', label: 'Quotations Received' },
  { status: 'TRANSPORTER_ASSIGNED', label: 'Transporter Assigned' },
  { status: 'PICKUP_CONFIRMED', label: 'Pickup Confirmed' },
  { status: 'IN_TRANSIT', label: 'In Transit' },
  { status: 'DELIVERED', label: 'Delivered' },
];

const EXCEPTION_STATUSES: ReadonlySet<DeliveryStatus> = new Set([
  'CANCELLED',
  'DELIVERY_FAILED',
  'DISPUTED',
]);

interface DeliveryTimelineProps {
  currentStatus: DeliveryStatus;
  events: DeliveryTimelineEvent[];
}

export function DeliveryTimeline({ currentStatus, events }: DeliveryTimelineProps) {
  const isException = EXCEPTION_STATUSES.has(currentStatus);
  const currentIdx = PIPELINE_STEPS.findIndex((step) => step.status === currentStatus);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Visual Progress Stepper */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 140px), 1fr))',
          gap: '0.65rem',
        }}
      >
        {PIPELINE_STEPS.map((step, idx) => {
          const completed = !isException && currentIdx >= idx;
          const isCurrent = !isException && currentIdx === idx;
          return (
            <div
              key={step.status}
              style={{
                padding: '0.75rem 0.85rem',
                borderRadius: 12,
                border: `1px solid ${
                  isCurrent
                    ? 'rgba(16, 185, 129, 0.55)'
                    : completed
                      ? 'rgba(16, 185, 129, 0.25)'
                      : 'rgba(255, 255, 255, 0.08)'
                }`,
                background: isCurrent
                  ? 'rgba(16, 185, 129, 0.14)'
                  : completed
                    ? 'rgba(16, 185, 129, 0.06)'
                    : 'rgba(255, 255, 255, 0.02)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              {completed ? (
                <CheckCircle2 size={16} color="#10b981" style={{ flexShrink: 0 }} />
              ) : (
                <Circle size={15} color="var(--text-muted)" style={{ opacity: 0.45, flexShrink: 0 }} />
              )}
              <span
                style={{
                  fontSize: '0.78rem',
                  fontWeight: completed ? 700 : 500,
                  color: completed ? 'var(--text-main)' : 'var(--text-muted)',
                  lineHeight: 1.25,
                }}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>

      {isException && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            padding: '0.85rem 1rem',
            borderRadius: 12,
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            color: '#fca5a5',
            fontSize: '0.86rem',
            fontWeight: 600,
          }}
        >
          <AlertTriangle size={17} />
          <span>
            Exception State Active: <strong>{currentStatus.replace('_', ' ')}</strong>
          </span>
        </div>
      )}

      {/* Manual Status Notice */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.6rem',
          padding: '0.7rem 0.95rem',
          borderRadius: 10,
          background: 'rgba(255, 255, 255, 0.03)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          color: 'var(--text-muted)',
          fontSize: '0.8rem',
        }}
      >
        <Info size={15} color="#10b981" style={{ flexShrink: 0 }} />
        <span>
          Progress is recorded via timestamped manual status updates from the transporter and recipient. Live continuous GPS telemetry is not connected.
        </span>
      </div>

      {/* Event History */}
      <div className="fl-log-timeline">
        {[...events].reverse().map((ev) => (
          <div key={ev.id} className="fl-log-timeline-item">
            <Clock size={16} color="#10b981" style={{ marginTop: 2, flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem' }}>
                <strong style={{ fontSize: '0.9rem', color: 'var(--text-main)' }}>
                  {ev.title}
                </strong>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {new Date(ev.timestamp).toLocaleString('en-GB', {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.84rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                {ev.note}
              </p>
              <div style={{ marginTop: '0.35rem', display: 'flex', gap: '0.6rem', flexWrap: 'wrap', fontSize: '0.74rem', color: '#94a3b8' }}>
                <span>Updated by: {ev.actor}</span>
                {ev.locationLabel && <span>Checkpoint: {ev.locationLabel}</span>}
                <span>{ev.isManualUpdate ? 'Manual Status Update' : 'Telemetry'}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
