'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ClipboardList,
  MessageSquareQuote,
  Truck,
  CheckCircle2,
  ShieldCheck,
  MapPin,
  Package,
  PlusCircle,
  ArrowRight,
} from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import { useAuthStore } from '@/lib/store';
import {
  explainApiError,
  fetchAssignedTransportRequests,
  fetchCompletedTransportRequests,
  fetchMyQuotations,
  fetchMyTransporterApplication,
  fetchOpenTransportRequests,
  submitTransporterQuotation,
  updateDeliveryStatus,
} from '@/lib/logistics/api';
import type { DeliveryQuotation, DeliveryRequest, DeliveryStatus, TransporterApplication } from '@/lib/logistics/types';
import { validateQuotation, type QuotationFormValues } from '@/lib/logistics/validators';
import {
  DeliveryStatusBadge,
  QuotationStatusBadge,
  RegistrationStatusBadge,
} from '@/components/logistics/LogisticsStatusBadge';

type WorkspaceTab = 'AVAILABLE' | 'QUOTATIONS' | 'ASSIGNED' | 'ACTIVE' | 'COMPLETED';

export default function TransporterMarketplaceWorkspacePage() {
  const { user, isAuthenticated } = useAuthStore();

  const [availableRequests, setAvailableRequests] = useState<DeliveryRequest[]>([]);
  const [assignedRequests, setAssignedRequests] = useState<DeliveryRequest[]>([]);
  const [completedShipments, setCompletedShipments] = useState<DeliveryRequest[]>([]);
  const [quotations, setQuotations] = useState<DeliveryQuotation[]>([]);
  const [myApp, setMyApp] = useState<TransporterApplication | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [tab, setTab] = useState<WorkspaceTab>('AVAILABLE');
  const [quotingRequestId, setQuotingRequestId] = useState<string | null>(null);
  const [quoteValues, setQuoteValues] = useState<QuotationFormValues>({
    price: '',
    estimatedCollectionDate: '',
    estimatedDuration: '',
    vehicleSummary: Array.isArray(user?.vehicleTypes) && user.vehicleTypes[0] ? user.vehicleTypes[0] : '',
    validUntil: '',
    conditions: '',
  });
  const [quoteErrors, setQuoteErrors] = useState<Record<string, string>>({});
  const [checkpointInput, setCheckpointInput] = useState<Record<string, string>>({});
  const [evidenceInput, setEvidenceInput] = useState<Record<string, string>>({});

  const reload = useCallback(async () => {
    try {
      const [open, assigned, completed, quotes, application] = await Promise.all([
        fetchOpenTransportRequests(),
        fetchAssignedTransportRequests(),
        fetchCompletedTransportRequests(),
        fetchMyQuotations(),
        fetchMyTransporterApplication(),
      ]);
      setAvailableRequests(open);
      setAssignedRequests(assigned);
      setCompletedShipments(completed);
      setQuotations(quotes);
      setMyApp(application);
      setLoadError(null);
    } catch (error) {
      setLoadError(await explainApiError(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      void reload();
    }
  }, [isAuthenticated, reload]);

  const activeShipments = assignedRequests.filter((r) =>
    ['PICKUP_CONFIRMED', 'IN_TRANSIT'].includes(r.status)
  );

  const openQuoteForm = (reqId: string, pickupDate: string, deliveryDate: string) => {
    setQuotingRequestId(reqId);
    setQuoteErrors({});
    setQuoteValues((prev) => ({
      ...prev,
      estimatedCollectionDate: pickupDate,
      validUntil: deliveryDate,
    }));
  };

  const handleSubmitQuote = async (e: React.FormEvent, reqId: string) => {
    e.preventDefault();
    const errs = validateQuotation(quoteValues);
    if (Object.keys(errs).length > 0) {
      setQuoteErrors(errs);
      toast.error('Fix highlighted quotation errors.');
      return;
    }

    try {
      await submitTransporterQuotation(reqId, {
        price: Number(quoteValues.price),
        estimatedCollectionDate: quoteValues.estimatedCollectionDate,
        estimatedDuration: quoteValues.estimatedDuration.trim(),
        vehicleSummary: quoteValues.vehicleSummary.trim(),
        conditions: quoteValues.conditions.trim() || undefined,
        validUntil: quoteValues.validUntil,
      });

      toast.success('Quotation submitted to requester.');
      setQuotingRequestId(null);
      await reload();
    } catch (error) {
      toast.error(await explainApiError(error));
    }
  };

  const advanceShipment = async (
    reqId: string,
    nextStatus: DeliveryStatus,
    note: string
  ) => {
    try {
      await updateDeliveryStatus(reqId, {
        status: nextStatus,
        note,
        locationLabel: checkpointInput[reqId]?.trim() || undefined,
        proofUrl: evidenceInput[reqId]?.trim() || undefined,
      });
      toast.success(`Shipment updated to ${nextStatus.replace('_', ' ')}`);
      await reload();
    } catch (error) {
      toast.error(await explainApiError(error));
    }
  };

  const displayedList =
    tab === 'AVAILABLE'
      ? availableRequests
      : tab === 'ASSIGNED'
        ? assignedRequests.filter((r) => r.status === 'TRANSPORTER_ASSIGNED')
        : tab === 'ACTIVE'
          ? activeShipments
          : tab === 'COMPLETED'
            ? completedShipments
            : [];

  return (
    <div className="logistics-page animate-fade-in">
      <Toaster position="top-right" toastOptions={{ style: { background: '#151a18', color: '#fff' } }} />

      <div className="logistics-header">
        <div>
          <p className="logistics-eyebrow">Transporter Workspace</p>
          <h1 className="logistics-title">Delivery Requests &amp; Quotations</h1>
          <p className="logistics-subtitle">
            Browse eligible agricultural transport requests, submit itemised quotations, and manage assigned deliveries.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
          {myApp ? (
            <RegistrationStatusBadge status={myApp.reviewStatus} />
          ) : (
            <Link href="/logistics/become-transporter" className="btn-secondary" style={{ textDecoration: 'none', gap: '0.4rem' }}>
              <ShieldCheck size={15} color="#10b981" /> Verification Docs
            </Link>
          )}
          <Link href="/logistics/deliveries" className="btn-primary" style={{ textDecoration: 'none', gap: '0.45rem' }}>
            Customer Deliveries View <ArrowRight size={15} />
          </Link>
        </div>
      </div>

      {/* Verification Status Summary */}
      <div className="glass-card" style={{ padding: '1rem 1.25rem', marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <ShieldCheck size={18} color={user?.isVerified ? '#10b981' : '#f59e0b'} />
          <span style={{ fontSize: '0.88rem', color: 'var(--text-main)' }}>
            Operator Identity: <strong>{user?.isVerified ? 'Verified' : 'Pending Review'}</strong> · Onboarding Record:{' '}
            <strong>{myApp ? myApp.reviewStatus : 'Not Submitted'}</strong>
          </span>
        </div>
        <Link href="/logistics/become-transporter" style={{ fontSize: '0.82rem', color: '#34d399', fontWeight: 600, textDecoration: 'underline' }}>
          Manage Permits &amp; Onboarding Docs
        </Link>
      </div>

      {isAuthenticated && loading && (
        <div className="glass-card" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          Loading live transport requests...
        </div>
      )}
      {loadError && (
        <div className="glass-card" style={{ padding: '2rem', textAlign: 'center', color: '#fca5a5' }}>
          {loadError}
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
        {(
          [
            { id: 'AVAILABLE', label: `Available Requests (${availableRequests.length})` },
            { id: 'QUOTATIONS', label: `My Quotations (${quotations.length})` },
            { id: 'ASSIGNED', label: `Assigned (${assignedRequests.length})` },
            { id: 'ACTIVE', label: `Active Shipments (${activeShipments.length})` },
            { id: 'COMPLETED', label: `Completed (${completedShipments.length})` },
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
                borderColor: active ? 'rgba(16,185,129,0.55)' : undefined,
                background: active ? 'rgba(16,185,129,0.14)' : undefined,
                color: active ? '#34d399' : undefined,
              }}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === 'QUOTATIONS' ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '1.15rem' }}>
          {quotations.length === 0 ? (
            <div className="glass-card" style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              No quotations submitted yet.
            </div>
          ) : (
            quotations.map((q) => {
              return (
                <div key={q.id} className="glass-card" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <strong style={{ color: 'var(--text-main)' }}>Quote for request {q.deliveryRequestId.slice(0, 8)}</strong>
                    <QuotationStatusBadge status={q.status} />
                  </div>
                  <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                    {q.vehicleSummary} · Collection {q.estimatedCollectionDate} · {q.estimatedDuration}
                  </p>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Submitted Price</span>
                    <strong style={{ fontSize: '1.2rem', color: '#34d399' }}>{q.currency} {q.price.toLocaleString()}</strong>
                  </div>
                  <Link href={`/logistics/deliveries/${q.deliveryRequestId}`} style={{ color: '#34d399', fontSize: '0.83rem', fontWeight: 600, textDecoration: 'underline' }}>
                    Open Delivery Record
                  </Link>
                </div>
              );
            })
          )}
        </div>
      ) : displayedList.length === 0 ? (
        <div className="glass-card" style={{ padding: '2.75rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          <ClipboardList size={34} style={{ margin: '0 auto 0.65rem', opacity: 0.45, display: 'block' }} />
          No delivery requests in this view.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          {displayedList.map((req) => {
            const nextAction: { status: DeliveryStatus; label: string; note: string } | null =
              req.status === 'TRANSPORTER_ASSIGNED'
                ? { status: 'PICKUP_CONFIRMED', label: 'Confirm Produce Collection', note: 'Cargo collected from farm/depot.' }
                : req.status === 'PICKUP_CONFIRMED'
                  ? { status: 'IN_TRANSIT', label: 'Update: In Transit', note: 'Shipment departed pickup location.' }
                  : req.status === 'IN_TRANSIT'
                    ? { status: 'DELIVERED', label: 'Confirm Delivery Completion', note: 'Cargo delivered and handed to recipient.' }
                    : null;

            return (
              <div key={req.id} className="glass-card" style={{ padding: '1.35rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <div>
                    <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                      Ref {req.referenceNumber} · Requested by {req.requesterName}
                    </span>
                    <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)', margin: '0.2rem 0 0' }}>
                      {req.cargo.productName} ({req.cargo.quantityMT} MT)
                    </h2>
                  </div>
                  <DeliveryStatusBadge status={req.status} />
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <MapPin size={14} color="#10b981" /> {req.pickup.region} → {req.destination.region}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Package size={14} color="#10b981" /> {req.cargo.category} · {req.cargo.packagingType}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Truck size={14} color="#10b981" /> {req.transport.requiredVehicleType} · Pickup {req.transport.preferredPickupDate}
                  </span>
                </div>

                {tab === 'AVAILABLE' && (
                  <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() =>
                        quotingRequestId === req.id
                          ? setQuotingRequestId(null)
                          : openQuoteForm(req.id, req.transport.preferredPickupDate, req.transport.preferredDeliveryDate)
                      }
                      className="btn-primary"
                      style={{ gap: '0.45rem', padding: '0.6rem 1.1rem', fontSize: '0.86rem' }}
                    >
                      <PlusCircle size={15} /> {quotingRequestId === req.id ? 'Close Quote Form' : 'Submit Quotation'}
                    </button>
                    <Link href={`/logistics/deliveries/${req.id}`} className="btn-secondary" style={{ textDecoration: 'none', padding: '0.6rem 1rem', fontSize: '0.86rem' }}>
                      Inspect Full Request
                    </Link>
                  </div>
                )}

                {quotingRequestId === req.id && tab === 'AVAILABLE' && (
                  <form
                    onSubmit={(e) => handleSubmitQuote(e, req.id)}
                    noValidate
                    style={{
                      padding: '1rem',
                      borderRadius: 12,
                      background: 'rgba(16,185,129,0.05)',
                      border: '1px solid rgba(16,185,129,0.25)',
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))',
                      gap: '0.75rem',
                    }}
                  >
                    <div>
                      <label className="logistics-eyebrow" style={{ display: 'block', marginBottom: 4 }}>Price (GHS) *</label>
                      <input
                        type="number"
                        min={1}
                        className="input-field"
                        style={{ padding: '9px 12px', fontSize: '0.88rem' }}
                        placeholder="e.g. 1800"
                        value={quoteValues.price}
                        onChange={(e) => setQuoteValues((prev) => ({ ...prev, price: e.target.value }))}
                      />
                      {quoteErrors.price && <p style={{ color: '#f87171', fontSize: '0.75rem', margin: '3px 0 0' }}>{quoteErrors.price}</p>}
                    </div>

                    <div>
                      <label className="logistics-eyebrow" style={{ display: 'block', marginBottom: 4 }}>Collection Date *</label>
                      <input
                        type="date"
                        className="input-field"
                        style={{ padding: '9px 12px', fontSize: '0.88rem' }}
                        value={quoteValues.estimatedCollectionDate}
                        onChange={(e) => setQuoteValues((prev) => ({ ...prev, estimatedCollectionDate: e.target.value }))}
                      />
                    </div>

                    <div>
                      <label className="logistics-eyebrow" style={{ display: 'block', marginBottom: 4 }}>Est. Duration *</label>
                      <input
                        type="text"
                        className="input-field"
                        style={{ padding: '9px 12px', fontSize: '0.88rem' }}
                        placeholder="e.g. 8 hours"
                        value={quoteValues.estimatedDuration}
                        onChange={(e) => setQuoteValues((prev) => ({ ...prev, estimatedDuration: e.target.value }))}
                      />
                      {quoteErrors.estimatedDuration && <p style={{ color: '#f87171', fontSize: '0.75rem', margin: '3px 0 0' }}>{quoteErrors.estimatedDuration}</p>}
                    </div>

                    <div>
                      <label className="logistics-eyebrow" style={{ display: 'block', marginBottom: 4 }}>Vehicle Details *</label>
                      <input
                        type="text"
                        className="input-field"
                        style={{ padding: '9px 12px', fontSize: '0.88rem' }}
                        placeholder="Vehicle type & plate"
                        value={quoteValues.vehicleSummary}
                        onChange={(e) => setQuoteValues((prev) => ({ ...prev, vehicleSummary: e.target.value }))}
                      />
                    </div>

                    <div>
                      <label className="logistics-eyebrow" style={{ display: 'block', marginBottom: 4 }}>Valid Until *</label>
                      <input
                        type="date"
                        className="input-field"
                        style={{ padding: '9px 12px', fontSize: '0.88rem' }}
                        value={quoteValues.validUntil}
                        onChange={(e) => setQuoteValues((prev) => ({ ...prev, validUntil: e.target.value }))}
                      />
                    </div>

                    <div>
                      <label className="logistics-eyebrow" style={{ display: 'block', marginBottom: 4 }}>Conditions (Optional)</label>
                      <input
                        type="text"
                        className="input-field"
                        style={{ padding: '9px 12px', fontSize: '0.88rem' }}
                        placeholder="Tarpaulin, wait time..."
                        value={quoteValues.conditions}
                        onChange={(e) => setQuoteValues((prev) => ({ ...prev, conditions: e.target.value }))}
                      />
                    </div>

                    <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end' }}>
                      <button type="submit" className="btn-primary" style={{ padding: '0.6rem 1.2rem', fontSize: '0.86rem', gap: '0.4rem' }}>
                        <MessageSquareQuote size={15} /> Send Quotation
                      </button>
                    </div>
                  </form>
                )}

                {nextAction && (tab === 'ASSIGNED' || tab === 'ACTIVE') && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '0.65rem', paddingTop: '0.4rem' }}>
                    <input
                      type="text"
                      className="input-field"
                      style={{ padding: '9px 12px', fontSize: '0.85rem' }}
                      placeholder="Checkpoint location (manual update)"
                      value={checkpointInput[req.id] || ''}
                      onChange={(e) => setCheckpointInput((prev) => ({ ...prev, [req.id]: e.target.value }))}
                    />
                    {nextAction.status === 'DELIVERED' && (
                      <input
                        type="text"
                        className="input-field"
                        style={{ padding: '9px 12px', fontSize: '0.85rem' }}
                        placeholder="Delivery evidence / waybill reference"
                        value={evidenceInput[req.id] || ''}
                        onChange={(e) => setEvidenceInput((prev) => ({ ...prev, [req.id]: e.target.value }))}
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => advanceShipment(req.id, nextAction.status, nextAction.note)}
                      className="btn-primary"
                      style={{ padding: '0.6rem 1rem', fontSize: '0.86rem', gap: '0.4rem' }}
                    >
                      <CheckCircle2 size={15} /> {nextAction.label}
                    </button>
                  </div>
                )}

                {tab === 'COMPLETED' && (
                  <Link href={`/logistics/deliveries/${req.id}`} style={{ color: '#34d399', fontSize: '0.85rem', fontWeight: 600, textDecoration: 'underline' }}>
                    View Completed Timeline &amp; Evidence
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
