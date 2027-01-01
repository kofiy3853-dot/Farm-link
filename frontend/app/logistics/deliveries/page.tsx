'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  MapPin,
  Package,
  Calendar,
  ArrowRight,
  Truck,
  FilePlus2,
  AlertCircle,
} from 'lucide-react';
import { useAuthStore } from '@/lib/store';
import {
  explainApiError,
  fetchMyDeliveries,
} from '@/lib/logistics/api';
import type { DeliveryQuotation, DeliveryRequest, DeliveryStatus } from '@/lib/logistics/types';
import { LogisticsSubnav } from '@/components/logistics/LogisticsSubnav';
import { DeliveryStatusBadge, QuotationStatusBadge } from '@/components/logistics/LogisticsStatusBadge';
import '../logistics-module.css';

type DeliveryTab = 'ALL' | 'PENDING' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
type SortKey = 'newest' | 'pickup_date' | 'qty_desc';

const PENDING_SET = new Set<DeliveryStatus>(['PENDING', 'QUOTATION_RECEIVED']);
const ACTIVE_SET = new Set<DeliveryStatus>(['TRANSPORTER_ASSIGNED', 'PICKUP_CONFIRMED', 'IN_TRANSIT']);
const CANCELLED_SET = new Set<DeliveryStatus>(['CANCELLED', 'DELIVERY_FAILED', 'DISPUTED']);

export default function MyDeliveriesPage() {
  const { isAuthenticated } = useAuthStore();
  const [requests, setRequests] = useState<DeliveryRequest[]>([]);
  const [quotations, setQuotations] = useState<DeliveryQuotation[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) return;
    let alive = true;
    fetchMyDeliveries()
      .then((data) => {
        if (!alive) return;
        setRequests(data.requests);
        setQuotations(data.quotations);
        setLoadError(null);
      })
      .catch(async (error) => {
        if (alive) setLoadError(await explainApiError(error));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [isAuthenticated]);

  const [tab, setTab] = useState<DeliveryTab>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('newest');

  const counts = useMemo(
    () => ({
      ALL: requests.length,
      PENDING: requests.filter((r) => PENDING_SET.has(r.status)).length,
      ACTIVE: requests.filter((r) => ACTIVE_SET.has(r.status)).length,
      COMPLETED: requests.filter((r) => r.status === 'DELIVERED').length,
      CANCELLED: requests.filter((r) => CANCELLED_SET.has(r.status)).length,
    }),
    [requests]
  );

  const filteredRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = requests.filter((r) => {
      if (tab === 'PENDING' && !PENDING_SET.has(r.status)) return false;
      if (tab === 'ACTIVE' && !ACTIVE_SET.has(r.status)) return false;
      if (tab === 'COMPLETED' && r.status !== 'DELIVERED') return false;
      if (tab === 'CANCELLED' && !CANCELLED_SET.has(r.status)) return false;

      if (q) {
        const hay = `${r.referenceNumber} ${r.cargo.productName} ${r.pickup.region} ${r.destination.region} ${r.assignedTransporterName ?? ''} ${r.sourceOrderRef ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'qty_desc') return b.cargo.quantityMT - a.cargo.quantityMT;
      if (sortBy === 'pickup_date') return a.transport.preferredPickupDate.localeCompare(b.transport.preferredPickupDate);
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [requests, tab, searchQuery, sortBy]);

  return (
    <div className="fl-log-page animate-fade-in">
      <LogisticsSubnav />

      <div className="fl-log-section-head">
        <div>
          <h1 className="fl-log-section-title" style={{ fontSize: 'clamp(1.65rem, 3vw, 2.25rem)' }}>
            My Deliveries &amp; Quotations
          </h1>
          <p className="fl-log-section-sub">
            Track pending transport requests, compare quotations, follow active routes, and review completed shipments.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <Link href="/logistics/request" className="btn-primary" style={{ textDecoration: 'none', gap: '0.45rem' }}>
            <FilePlus2 size={16} /> New Transport Request
          </Link>
        </div>
      </div>

      {!isAuthenticated && (
        <div className="fl-log-card" style={{ alignItems: 'center', textAlign: 'center', padding: '2.5rem' }}>
          <AlertCircle size={30} color="#fbbf24" />
          <h2 style={{ margin: 0, color: 'var(--text-main)', fontSize: '1.15rem' }}>Sign in to view your deliveries</h2>
          <p style={{ margin: 0, color: 'var(--text-muted)', maxWidth: 460 }}>
            Transport requests, quotations, and delivery timelines are tied to your FarmLink account.
          </p>
          <Link href="/login" className="btn-primary" style={{ textDecoration: 'none' }}>
            Sign In
          </Link>
        </div>
      )}
      {isAuthenticated && loading && (        <div className="fl-log-card" style={{ alignItems: 'center', textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
          Loading your delivery requests...
        </div>
      )}
      {isAuthenticated && loadError && (
        <div className="fl-log-card" style={{ alignItems: 'center', textAlign: 'center', padding: '2rem' }}>
          <AlertCircle size={30} color="#f87171" />
          <p style={{ margin: '0.25rem 0', color: 'var(--text-muted)' }}>{loadError}</p>
        </div>
      )}

      {/* Category Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
        {(
          [
            { id: 'ALL', label: 'All Deliveries' },
            { id: 'PENDING', label: 'Pending Requests' },
            { id: 'ACTIVE', label: 'Active Deliveries' },
            { id: 'COMPLETED', label: 'Completed' },
            { id: 'CANCELLED', label: 'Cancelled / Exceptions' },
          ] as const
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className="btn-secondary"
              style={{
                padding: '0.55rem 0.95rem',
                borderColor: active ? 'rgba(16, 185, 129, 0.5)' : undefined,
                background: active ? 'rgba(16, 185, 129, 0.14)' : undefined,
                color: active ? '#34d399' : undefined,
              }}
            >
              {item.label} ({counts[item.id]})
            </button>
          );
        })}
      </div>

      {/* Search & Sort */}
      <div className="fl-log-filter-bar" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search
            size={16}
            color="var(--text-muted)"
            style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
          />
          <input
            type="search"
            className="input-field"
            style={{ paddingLeft: 40, paddingTop: 10, paddingBottom: 10 }}
            placeholder="Search reference, crop, region, or carrier..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search deliveries"
          />
        </div>
        <select
          className="input-field"
          style={{ width: 'auto', minWidth: 210, paddingTop: 10, paddingBottom: 10 }}
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortKey)}
          aria-label="Sort deliveries"
        >
          <option value="newest">Sort: Recently Updated</option>
          <option value="pickup_date">Sort: Preferred Pickup Date</option>
          <option value="qty_desc">Sort: Highest Cargo Volume (MT)</option>
        </select>
      </div>

      {/* Deliveries List */}
      {filteredRequests.length === 0 ? (
        <div className="fl-log-card" style={{ alignItems: 'center', textAlign: 'center', padding: '3rem 1.5rem' }}>
          <Truck size={36} color="var(--text-muted)" style={{ opacity: 0.5 }} />
          <h2 style={{ margin: 0, color: 'var(--text-main)', fontSize: '1.15rem' }}>No deliveries in this view</h2>
          <p style={{ margin: 0, color: 'var(--text-muted)', maxWidth: 420 }}>
            Create a new transportation request or switch filter tabs to view other shipments.
          </p>
          <Link href="/logistics/request" className="btn-primary" style={{ textDecoration: 'none' }}>
            Request Transportation
          </Link>
        </div>
      ) : (
        <div className="fl-log-grid-2" style={{ marginBottom: '2.5rem' }}>
          {filteredRequests.map((req) => {
            const reqQuotes = quotations.filter((q) => q.deliveryRequestId === req.id);
            const pendingQuotes = reqQuotes.filter((q) => q.status === 'PENDING').length;

            return (
              <article key={req.id} className="fl-log-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <div>
                    <span className="fl-log-field-label" style={{ marginBottom: 3 }}>
                      Ref {req.referenceNumber}
                      {req.sourceOrderRef ? ` · Order ${req.sourceOrderRef}` : ''}
                    </span>
                    <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)' }}>
                      {req.cargo.productName} ({req.cargo.quantityMT} MT)
                    </h2>
                  </div>
                  <DeliveryStatusBadge status={req.status} />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <MapPin size={14} color="#10b981" />
                    <strong style={{ color: 'var(--text-main)' }}>{req.pickup.region}</strong> →{' '}
                    <strong style={{ color: 'var(--text-main)' }}>{req.destination.region}</strong>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Package size={14} color="#10b981" /> {req.cargo.category} · {req.cargo.packagingType}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Calendar size={14} color="#10b981" /> Pickup {req.transport.preferredPickupDate} · Expect {req.transport.preferredDeliveryDate}
                  </span>
                </div>

                <div
                  style={{
                    padding: '0.75rem 0.9rem',
                    borderRadius: 12,
                    background: 'rgba(255, 255, 255, 0.025)',
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.5rem',
                    fontSize: '0.82rem',
                  }}
                >
                  <span style={{ color: 'var(--text-muted)' }}>
                    {req.assignedTransporterName
                      ? `Carrier: ${req.assignedTransporterName}`
                      : `${reqQuotes.length} quotation${reqQuotes.length === 1 ? '' : 's'} (${pendingQuotes} awaiting review)`}
                  </span>
                </div>

                <Link
                  href={`/logistics/deliveries/${req.id}`}
                  className="btn-primary"
                  style={{ marginTop: 'auto', textDecoration: 'none', gap: '0.45rem', padding: '0.65rem 1rem', fontSize: '0.88rem' }}
                >
                  Track &amp; Manage Quotations <ArrowRight size={15} />
                </Link>
              </article>
            );
          })}
        </div>
      )}

      {/* Quotation History */}
      <section className="fl-log-card">
        <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)' }}>
          Quotation History ({quotations.length})
        </h2>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 640 }}>
            <thead>
              <tr>
                {['Request Ref', 'Transporter', 'Price', 'Collection / Duration', 'Status', 'Action'].map((head) => (
                  <th
                    key={head}
                    style={{
                      textAlign: head === 'Action' ? 'right' : 'left',
                      padding: '0.75rem 0.65rem',
                      fontSize: '0.72rem',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      color: 'var(--text-muted)',
                      borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                    }}
                  >
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {quotations.map((q) => {
                const req = requests.find((r) => r.id === q.deliveryRequestId);
                return (
                  <tr key={q.id}>
                    <td style={{ padding: '0.75rem 0.65rem', fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-main)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      {req?.referenceNumber ?? q.deliveryRequestId}
                    </td>
                    <td style={{ padding: '0.75rem 0.65rem', fontSize: '0.85rem', color: 'var(--text-main)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      {q.transporterName}
                    </td>
                    <td style={{ padding: '0.75rem 0.65rem', fontSize: '0.85rem', fontWeight: 700, color: '#34d399', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      {q.currency} {q.price.toLocaleString()}
                    </td>
                    <td style={{ padding: '0.75rem 0.65rem', fontSize: '0.82rem', color: 'var(--text-muted)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      {q.estimatedCollectionDate} · {q.estimatedDuration}
                    </td>
                    <td style={{ padding: '0.75rem 0.65rem', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <QuotationStatusBadge status={q.status} />
                    </td>
                    <td style={{ padding: '0.75rem 0.65rem', textAlign: 'right', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <Link
                        href={`/logistics/deliveries/${q.deliveryRequestId}`}
                        style={{ color: '#34d399', fontSize: '0.82rem', fontWeight: 600, textDecoration: 'underline' }}
                      >
                        Open Request
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
