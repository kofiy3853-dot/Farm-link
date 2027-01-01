'use client';

import Link from 'next/link';
import { Calendar, Clock, Truck, CheckCircle2, XCircle, Star, Info } from 'lucide-react';
import type { DeliveryQuotation } from '@/lib/logistics/types';
import { QuotationStatusBadge } from './LogisticsStatusBadge';
import { VerificationBadges } from './VerificationBadges';

interface QuotationComparisonProps {
  quotations: DeliveryQuotation[];
  selectedQuotationId?: string;
  canDecide: boolean;
  onAccept: (quotationId: string) => void;
  onReject: (quotationId: string) => void;
}

export function QuotationComparison({
  quotations,
  selectedQuotationId,
  canDecide,
  onAccept,
  onReject,
}: QuotationComparisonProps) {
  if (quotations.length === 0) {
    return (
      <div
        style={{
          padding: '1.75rem',
          borderRadius: 14,
          background: 'rgba(255, 255, 255, 0.02)',
          border: '1px solid rgba(255, 255, 255, 0.07)',
          textAlign: 'center',
          color: 'var(--text-muted)',
        }}
      >
        <p style={{ margin: 0, fontWeight: 600, color: 'var(--text-main)' }}>
          No quotations submitted yet
        </p>
        <p style={{ margin: '0.35rem 0 0', fontSize: '0.86rem' }}>
          Independent transporters can submit itemised quotations below or from the Transporter Workspace.
        </p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.55rem',
          padding: '0.65rem 0.95rem',
          borderRadius: 10,
          background: 'rgba(16, 185, 129, 0.06)',
          border: '1px solid rgba(16, 185, 129, 0.2)',
          color: 'var(--text-muted)',
          fontSize: '0.82rem',
        }}
      >
        <Info size={15} color="#10b981" style={{ flexShrink: 0 }} />
        <span>
          Compare each quote on price, collection timing, vehicle specs, and verification status. FarmLink never auto-selects the lowest quote.
        </span>
      </div>

      <div className="fl-log-grid-2">
        {quotations.map((q) => {
          const isSelected = q.id === selectedQuotationId || q.status === 'ACCEPTED';
          const isPending = q.status === 'PENDING';

          return (
            <article
              key={q.id}
              className="fl-log-card"
              style={{
                borderColor: isSelected
                  ? 'rgba(16, 185, 129, 0.6)'
                  : 'rgba(255, 255, 255, 0.09)',
                background: isSelected
                  ? 'rgba(16, 185, 129, 0.06)'
                  : 'var(--surface-color)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                <div>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                    {q.transporterName}
                  </h3>
                  <div style={{ marginTop: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {q.transporterRating !== null && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.78rem', fontWeight: 600, color: '#fbbf24' }}>
                        <Star size={12} fill="#fbbf24" color="#fbbf24" /> {q.transporterRating.toFixed(1)}
                      </span>
                    )}
                    <Link
                      href={`/logistics/transporters/${q.transporterId}`}
                      style={{ fontSize: '0.78rem', color: '#34d399', fontWeight: 600, textDecoration: 'underline' }}
                    >
                      View Profile
                    </Link>
                  </div>
                </div>
                <QuotationStatusBadge status={q.status} />
              </div>

              <VerificationBadges
                identityVerified={q.transporterIdentityVerified}
                vehicleDocsVerified={q.transporterVehicleVerified}
                compact
              />

              <div
                style={{
                  padding: '0.9rem',
                  borderRadius: 12,
                  background: 'rgba(0, 0, 0, 0.25)',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  gap: '0.5rem',
                  flexWrap: 'wrap',
                }}
              >
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 700 }}>
                  Quoted Price
                </span>
                <strong style={{ fontSize: '1.35rem', fontWeight: 800, color: '#34d399' }}>
                  {q.currency} {q.price.toLocaleString()}
                </strong>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem', fontSize: '0.83rem' }}>
                <div>
                  <span className="fl-log-field-label" style={{ marginBottom: 2 }}>Collection Date</span>
                  <span style={{ color: 'var(--text-main)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Calendar size={13} color="#10b981" /> {q.estimatedCollectionDate}
                  </span>
                </div>
                <div>
                  <span className="fl-log-field-label" style={{ marginBottom: 2 }}>Est. Duration</span>
                  <span style={{ color: 'var(--text-main)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Clock size={13} color="#10b981" /> {q.estimatedDuration}
                  </span>
                </div>
              </div>

              <div style={{ fontSize: '0.84rem', color: 'var(--text-main)' }}>
                <span className="fl-log-field-label" style={{ marginBottom: 2 }}>Vehicle Specification</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Truck size={14} color="#10b981" /> {q.vehicleSummary}
                </span>
              </div>

              {q.conditions && (
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  <strong style={{ color: 'var(--text-main)' }}>Conditions:</strong> {q.conditions}
                </div>
              )}

              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                Valid until: <strong style={{ color: 'var(--text-main)' }}>{q.validUntil}</strong>
                {q.isDemoData && ' · Demonstration Quotation'}
              </div>

              {canDecide && isPending && !selectedQuotationId && (
                <div style={{ display: 'flex', gap: '0.6rem', marginTop: 'auto', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => onAccept(q.id)}
                    className="btn-primary"
                    style={{ flex: '1 1 130px', padding: '0.6rem 0.9rem', fontSize: '0.85rem', gap: '0.4rem' }}
                  >
                    <CheckCircle2 size={15} /> Accept Quote
                  </button>
                  <button
                    type="button"
                    onClick={() => onReject(q.id)}
                    className="btn-secondary"
                    style={{ flex: '1 1 100px', padding: '0.6rem 0.9rem', fontSize: '0.85rem', gap: '0.4rem' }}
                  >
                    <XCircle size={15} /> Reject
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
