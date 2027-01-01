'use client';

import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  Truck,
  MapPin,
  ShieldCheck,
  FileCheck2,
  Lock,
  Star,
  ArrowRight,
  Scale,
  Snowflake,
  CheckCircle2,
  PackageCheck,
} from 'lucide-react';
import { fetchTransporter } from '@/lib/logistics/api';
import type { TransporterProfile } from '@/lib/logistics/types';
import { LogisticsSubnav } from '@/components/logistics/LogisticsSubnav';
import { AvailabilityBadge } from '@/components/logistics/LogisticsStatusBadge';
import { VerificationBadges } from '@/components/logistics/VerificationBadges';
import '../../logistics-module.css';

export default function TransporterProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [transporter, setTransporter] = useState<TransporterProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    fetchTransporter(id)
      .then((profile) => {
        if (alive) setTransporter(profile);
      })
      .catch(() => {
        if (alive) setTransporter(null);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="fl-log-page">
        <LogisticsSubnav />
        <div className="fl-log-card" style={{ alignItems: 'center', textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
          Loading transporter profile...
        </div>
      </div>
    );
  }

  if (!transporter) {
    return (
      <div className="fl-log-page">
        <LogisticsSubnav />
        <div className="fl-log-card" style={{ alignItems: 'center', textAlign: 'center', padding: '3rem' }}>
          <Truck size={36} color="var(--text-muted)" />
          <h1 style={{ margin: 0, color: 'var(--text-main)' }}>Transporter Profile Not Found</h1>
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>
            This carrier profile is unavailable or has been removed from the directory.
          </p>
          <Link href="/logistics/transporters" className="btn-primary" style={{ textDecoration: 'none' }}>
            Back to Find a Transporter
          </Link>
        </div>
      </div>
    );
  }

  const hasAuthorizedEngagement = Boolean(transporter.contactPhonePrivate);

  const hasGenuineRating = transporter.rating !== null && transporter.reviewCount > 0;

  return (
    <div className="fl-log-page animate-fade-in">
      <LogisticsSubnav />

      <div style={{ marginBottom: '1.25rem' }}>
        <Link
          href="/logistics/transporters"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            color: 'var(--text-muted)',
            fontSize: '0.88rem',
            textDecoration: 'none',
          }}
        >
          <ChevronLeft size={16} /> Back to Transporter Directory
        </Link>
      </div>

      {/* Header Card */}
      <section className="fl-log-card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1.25rem' }}>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <div
              style={{
                width: 72,
                height: 72,
                borderRadius: 18,
                background: 'rgba(16, 185, 129, 0.14)',
                border: '1px solid rgba(16, 185, 129, 0.35)',
                color: '#34d399',
                fontSize: '1.5rem',
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                overflow: 'hidden',
              }}
            >
              {transporter.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={transporter.logoUrl} alt={`${transporter.businessName} logo`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                transporter.avatarInitials
              )}
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                <h1 style={{ fontSize: 'clamp(1.4rem, 2.5vw, 1.9rem)', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                  {transporter.businessName}
                </h1>
                <AvailabilityBadge status={transporter.availability} />
              </div>
              <p style={{ color: 'var(--text-muted)', margin: '0 0 0.6rem', fontSize: '0.92rem' }}>
                Primary Operator: <strong style={{ color: 'var(--text-main)' }}>{transporter.operatorName}</strong> · Based in {transporter.baseDistrict}, {transporter.baseRegion}
              </p>
              <VerificationBadges
                identityVerified={transporter.identityVerified}
                vehicleDocsVerified={transporter.vehicleDocsVerified}
              />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', alignItems: 'flex-end' }}>
            <Link
              href={`/logistics/request?transporterId=${transporter.id}`}
              className="btn-primary"
              style={{ textDecoration: 'none', gap: '0.45rem' }}
            >
              Request Quotation <ArrowRight size={16} />
            </Link>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              {hasGenuineRating ? (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--text-main)', fontWeight: 600 }}>
                  <Star size={14} fill="#fbbf24" color="#fbbf24" />
                  {transporter.rating!.toFixed(1)} ({transporter.reviewCount} verified reviews)
                </span>
              ) : (
                'No verified ratings yet'
              )}
            </div>
          </div>
        </div>

        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: 1.6, margin: 0 }}>
          {transporter.tagline}
        </p>
      </section>

      {/* Main Detail Grid */}
      <div className="fl-log-grid-2" style={{ marginBottom: '1.5rem' }}>
        {/* Verification Breakdown */}
        <section className="fl-log-card">
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
            Verification &amp; Compliance Separation
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem', margin: 0 }}>
            FarmLink tracks personal/business identity independently from vehicle roadworthiness and cargo insurance documentation.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ padding: '0.85rem', borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontWeight: 700, fontSize: '0.9rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <ShieldCheck size={16} color={transporter.identityVerified ? '#10b981' : '#fbbf24'} />
                  Operator Identity Check
                </span>
                <strong style={{ fontSize: '0.8rem', color: transporter.identityVerified ? '#34d399' : '#fbbf24' }}>
                  {transporter.identityVerified ? 'Verified' : 'Pending Review'}
                </strong>
              </div>
              <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                National ID / business registration documents are stored privately and never exposed in public listings.
              </p>
            </div>

            <div style={{ padding: '0.85rem', borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontWeight: 700, fontSize: '0.9rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <FileCheck2 size={16} color={transporter.vehicleDocsVerified ? '#10b981' : '#94a3b8'} />
                  Vehicle Documentation &amp; Permits
                </span>
                <strong style={{ fontSize: '0.8rem', color: transporter.vehicleDocsVerified ? '#34d399' : '#94a3b8' }}>
                  {transporter.vehicleDocsVerified ? 'Verified' : 'Incomplete / Pending'}
                </strong>
              </div>
              <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Covers vehicle registration certificates, roadworthy status, and goods-in-transit insurance certificates.
              </p>
            </div>
          </div>
        </section>

        {/* Contact Privacy & Coverage */}
        <section className="fl-log-card">
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
            Contact Controls &amp; Coverage
          </h2>
          <div style={{ padding: '0.85rem', borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6, fontWeight: 700, fontSize: '0.88rem' }}>
              <Lock size={15} color="#10b981" /> Privacy-Protected Contact Details
            </div>
            {hasAuthorizedEngagement ? (
              <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-main)' }}>
                Active engagement contact: <strong>{transporter.contactPhonePrivate || transporter.contactPhoneMasked}</strong>
              </p>
            ) : (
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)', lineHeight: 1.55 }}>
                Phone ({transporter.contactPhoneMasked}) and email ({transporter.contactEmailMasked}) remain partially masked until you submit a transport request and engage this operator.
              </p>
            )}
          </div>

          <div>
            <span className="fl-log-field-label">Service Regions ({transporter.serviceRegions.length})</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {transporter.serviceRegions.map((region) => (
                <span key={region} className="fl-log-chip">
                  <MapPin size={12} color="#10b981" /> {region}
                </span>
              ))}
            </div>
          </div>

          <div>
            <span className="fl-log-field-label">Supported Cargo Types</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {transporter.cargoCategories.map((cat) => (
                <span
                  key={cat}
                  style={{
                    fontSize: '0.76rem',
                    padding: '0.28rem 0.65rem',
                    borderRadius: 8,
                    background: 'rgba(16, 185, 129, 0.1)',
                    border: '1px solid rgba(16, 185, 129, 0.25)',
                    color: '#a7f3d0',
                    fontWeight: 600,
                  }}
                >
                  {cat}
                </span>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Vehicle Specifications */}
      <section className="fl-log-card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
            Registered Vehicles &amp; Capacity ({transporter.vehicles.length})
          </h2>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>
            Max carrying capacity: <strong style={{ color: 'var(--text-main)' }}>{transporter.maxCapacityMT} MT</strong>
          </span>
        </div>

        <div className="fl-log-grid-2">
          {transporter.vehicles.map((veh) => (
            <div
              key={veh.id}
              style={{
                padding: '1rem',
                borderRadius: 14,
                background: 'rgba(255,255,255,0.025)',
                border: '1px solid rgba(255,255,255,0.07)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.55rem',
              }}
            >
              {veh.photoUrls?.[0] ? (
                <div style={{ width: '100%', height: 160, borderRadius: 10, overflow: 'hidden', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={veh.photoUrls[0]} alt={`${veh.vehicleType} ${veh.registrationNumber}`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                </div>
              ) : (
                <div style={{ width: '100%', height: 120, borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px dashed rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.8rem', gap: 8 }}>
                  <Truck size={18} /> No vehicle photo uploaded
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                <strong style={{ color: 'var(--text-main)', fontSize: '0.96rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Truck size={16} color="#10b981" /> {veh.vehicleType}
                </strong>
                <span className="fl-log-chip">{veh.registrationNumber}</span>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Scale size={13} color="#10b981" /> {veh.capacityMT} MT capacity
                </span>
                {veh.isColdStorage && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#38bdf8' }}>
                    <Snowflake size={13} /> Temperature Controlled
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', fontSize: '0.75rem' }}>
                <span style={{ color: veh.insuranceVerified ? '#34d399' : '#94a3b8' }}>
                  {veh.insuranceVerified ? 'Insurance Verified' : 'Insurance Pending'}
                </span>
                <span>·</span>
                <span style={{ color: veh.roadworthyVerified ? '#34d399' : '#94a3b8' }}>
                  {veh.roadworthyVerified ? 'Roadworthy Verified' : 'Roadworthy Pending'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Reviews & Delivery History */}
      <div className="fl-log-grid-2">
        <section className="fl-log-card">
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
            Customer Reviews
          </h2>
          {transporter.reviews.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', margin: 0 }}>
              No customer reviews recorded yet. FarmLink only displays reviews tied to completed dispatches.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {transporter.reviews.map((rev) => (
                <div
                  key={rev.id}
                  style={{
                    padding: '0.9rem',
                    borderRadius: 12,
                    background: 'rgba(255,255,255,0.025)',
                    border: '1px solid rgba(255,255,255,0.07)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: 4 }}>
                    <strong style={{ fontSize: '0.88rem', color: 'var(--text-main)' }}>
                      {rev.authorName} <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>({rev.authorRole})</span>
                    </strong>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.8rem', fontWeight: 700, color: '#fbbf24' }}>
                      <Star size={13} fill="#fbbf24" color="#fbbf24" /> {rev.rating.toFixed(1)}
                    </span>
                  </div>
                  <p style={{ margin: '0 0 6px', fontSize: '0.86rem', color: 'var(--text-main)', lineHeight: 1.5 }}>
                    {rev.comment}
                  </p>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{rev.routeSummary}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="fl-log-card">
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
            Recent Permitted Delivery History
          </h2>
          {transporter.recentDeliveries.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', margin: 0 }}>
              No public delivery history available yet.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {transporter.recentDeliveries.map((del) => (
                <div
                  key={del.id}
                  style={{
                    padding: '0.9rem',
                    borderRadius: 12,
                    background: 'rgba(255,255,255,0.025)',
                    border: '1px solid rgba(255,255,255,0.07)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.75rem',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <PackageCheck size={15} color="#10b981" /> {del.routeSummary}
                    </div>
                    <p style={{ margin: '3px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {del.cargoSummary} · Ref {del.reference}
                    </p>
                  </div>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.75rem', fontWeight: 700, color: '#34d399' }}>
                    <CheckCircle2 size={13} /> {del.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
