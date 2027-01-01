'use client';

import Link from 'next/link';
import { Truck, MapPin, Star, Scale, ArrowRight } from 'lucide-react';
import type { TransporterProfile } from '@/lib/logistics/types';
import { AvailabilityBadge } from './LogisticsStatusBadge';
import { VerificationBadges } from './VerificationBadges';

interface TransporterCardProps {
  transporter: TransporterProfile;
  onRequestQuote?: (transporter: TransporterProfile) => void;
}

export function TransporterCard({ transporter, onRequestQuote }: TransporterCardProps) {
  const hasGenuineRating =
    transporter.rating !== null && transporter.reviewCount > 0;
  const vehiclePhoto = transporter.vehicles.find((v) => v.photoUrls?.length > 0)?.photoUrls[0];

  return (
    <article className="fl-log-card">
      {vehiclePhoto ? (
        <div className="fl-log-card-vehicle-img">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={vehiclePhoto}
            alt={`${transporter.businessName} vehicle`}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        </div>
      ) : null}

      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.85rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', minWidth: 0 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 14,
              background: 'rgba(16, 185, 129, 0.14)',
              border: '1px solid rgba(16, 185, 129, 0.32)',
              color: '#34d399',
              fontWeight: 800,
              fontSize: '1rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              overflow: 'hidden',
            }}
          >
            {transporter.logoUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={transporter.logoUrl}
                alt={`${transporter.businessName} logo`}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              transporter.avatarInitials
            )}
          </div>
          <div style={{ minWidth: 0 }}>
            <h3
              style={{
                fontSize: '1.08rem',
                fontWeight: 700,
                color: 'var(--text-main)',
                margin: 0,
                lineHeight: 1.25,
              }}
            >
              {transporter.businessName}
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', margin: '0.2rem 0 0' }}>
              {transporter.baseDistrict}, {transporter.baseRegion}
            </p>
          </div>
        </div>

        <AvailabilityBadge status={transporter.availability} />
      </div>

      <VerificationBadges
        identityVerified={transporter.identityVerified}
        vehicleDocsVerified={transporter.vehicleDocsVerified}
        compact
      />

      {transporter.isDemoData && (
        <span
          style={{
            alignSelf: 'flex-start',
            fontSize: '0.68rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            color: '#fbbf24',
            background: 'rgba(245, 158, 11, 0.1)',
            border: '1px solid rgba(245, 158, 11, 0.25)',
            borderRadius: 6,
            padding: '0.18rem 0.5rem',
          }}
        >
          Demonstration Profile
        </span>
      )}

      <p style={{ color: 'var(--text-muted)', fontSize: '0.87rem', lineHeight: 1.55, margin: 0 }}>
        {transporter.tagline}
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem', padding: '0.75rem', borderRadius: 12, background: 'rgba(255, 255, 255, 0.025)', border: '1px solid rgba(255, 255, 255, 0.06)' }}>
        <div>
          <span className="fl-log-field-label" style={{ marginBottom: 2 }}>Vehicles</span>
          <span style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-main)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Truck size={14} color="#10b981" /> {transporter.vehicleTypes.join(', ')}
          </span>
        </div>
        <div>
          <span className="fl-log-field-label" style={{ marginBottom: 2 }}>Max Capacity</span>
          <span style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-main)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Scale size={14} color="#10b981" /> Up to {transporter.maxCapacityMT} MT
          </span>
        </div>
      </div>

      <div>
        <span className="fl-log-field-label">Service Locations</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
          {transporter.serviceRegions.slice(0, 3).map((region) => (
            <span key={region} className="fl-log-chip">
              <MapPin size={11} color="#10b981" /> {region.replace(' Region', '')}
            </span>
          ))}
          {transporter.serviceRegions.length > 3 && (
            <span className="fl-log-chip">+{transporter.serviceRegions.length - 3} more</span>
          )}
        </div>
      </div>

      <div>
        <span className="fl-log-field-label">Supported Cargo</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
          {transporter.cargoCategories.map((cat) => (
            <span
              key={cat}
              style={{
                fontSize: '0.73rem',
                padding: '0.22rem 0.55rem',
                borderRadius: 6,
                background: 'rgba(16, 185, 129, 0.08)',
                border: '1px solid rgba(16, 185, 129, 0.2)',
                color: '#a7f3d0',
                fontWeight: 600,
              }}
            >
              {cat}
            </span>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '0.4rem', borderTop: '1px solid rgba(255, 255, 255, 0.06)', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
        {hasGenuineRating ? (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--text-main)', fontWeight: 600 }}>
            <Star size={14} fill="#fbbf24" color="#fbbf24" />
            {transporter.rating!.toFixed(1)} ({transporter.reviewCount} review{transporter.reviewCount === 1 ? '' : 's'})
          </span>
        ) : (
          <span>No verified reviews yet</span>
        )}
        <span>{transporter.completedDeliveriesCount} completed deliveries</span>
      </div>

      <div style={{ display: 'flex', gap: '0.65rem', marginTop: 'auto', flexWrap: 'wrap' }}>
        <Link
          href={`/logistics/transporters/${transporter.id}`}
          className="btn-secondary"
          style={{ flex: '1 1 120px', textDecoration: 'none', padding: '0.65rem 0.9rem', fontSize: '0.86rem' }}
        >
          View Profile
        </Link>
        {onRequestQuote ? (
          <button
            type="button"
            onClick={() => onRequestQuote(transporter)}
            className="btn-primary"
            style={{ flex: '1 1 140px', padding: '0.65rem 0.9rem', fontSize: '0.86rem', gap: '0.35rem' }}
          >
            Request a Quote <ArrowRight size={15} />
          </button>
        ) : (
          <Link
            href={`/logistics/request?transporterId=${transporter.id}`}
            className="btn-primary"
            style={{ flex: '1 1 140px', textDecoration: 'none', padding: '0.65rem 0.9rem', fontSize: '0.86rem', gap: '0.35rem' }}
          >
            Request a Quote <ArrowRight size={15} />
          </Link>
        )}
      </div>
    </article>
  );
}
