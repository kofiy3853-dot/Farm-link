'use client';

import { useEffect, useState, use, useCallback } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  MapPin,
  Package,
  Truck,
  Calendar,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  PlusCircle,
  AlertCircle,
} from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import { useAuthStore } from '@/lib/store';
import {
  acceptDeliveryQuotation,
  confirmDeliveryReceipt,
  explainApiError,
  fetchDeliveryRequest,
  rejectDeliveryQuotation,
  submitTransporterQuotation,
  updateDeliveryStatus,
  type DeliveryRequestDetail,
} from '@/lib/logistics/api';
import { validateQuotation, type QuotationFormValues } from '@/lib/logistics/validators';
import type { DeliveryStatus } from '@/lib/logistics/types';
import { LogisticsSubnav } from '@/components/logistics/LogisticsSubnav';
import { DeliveryStatusBadge } from '@/components/logistics/LogisticsStatusBadge';
import { DeliveryTimeline } from '@/components/logistics/DeliveryTimeline';
import { QuotationComparison } from '@/components/logistics/QuotationComparison';
import '../../logistics-module.css';

export default function DeliveryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { user, isAuthenticated } = useAuthStore();

  const [delivery, setDelivery] = useState<DeliveryRequestDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [quoteOpen, setQuoteOpen] = useState(false);
  const [quoteValues, setQuoteValues] = useState<QuotationFormValues>({
    price: '',
    estimatedCollectionDate: '',
    estimatedDuration: '',
    vehicleSummary: Array.isArray(user?.vehicleTypes) && user.vehicleTypes[0] ? user.vehicleTypes[0] : '',
    validUntil: '',
    conditions: '',
  });
  const [quoteErrors, setQuoteErrors] = useState<Record<string, string>>({});
  const [quoteSubmitting, setQuoteSubmitting] = useState(false);

  const [checkpointLabel, setCheckpointLabel] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [proofRef, setProofRef] = useState('');
  const [statusSubmitting, setStatusSubmitting] = useState(false);

  const reload = useCallback(async () => {
    try {
      const detail = await fetchDeliveryRequest(id);
      setDelivery(detail);
      setLoadError(null);
    } catch (error) {
      setLoadError(await explainApiError(error));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload();
  }, [reload]);

  if (loading) {
    return (
      <div className="fl-log-page">
        <LogisticsSubnav />
        <div className="fl-log-card" style={{ alignItems: 'center', textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
          Loading delivery record...
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="fl-log-page">
        <LogisticsSubnav />
        <div className="fl-log-card" style={{ alignItems: 'center', textAlign: 'center', padding: '3rem' }}>
          <AlertCircle size={36} color="#f87171" />
          <h1 style={{ margin: 0, color: 'var(--text-main)' }}>Unable to open delivery record</h1>
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>{loadError}</p>
          <Link href="/logistics/deliveries" className="btn-primary" style={{ textDecoration: 'none' }}>
            Back to My Deliveries
          </Link>
        </div>
      </div>
    );
  }

  if (!delivery) {
    return (
      <div className="fl-log-page">
        <LogisticsSubnav />
        <div className="fl-log-card" style={{ alignItems: 'center', textAlign: 'center', padding: '3rem' }}>
          <Truck size={36} color="var(--text-muted)" />
          <h1 style={{ margin: 0, color: 'var(--text-main)' }}>Delivery Record Not Found</h1>
          <Link href="/logistics/deliveries" className="btn-primary" style={{ textDecoration: 'none' }}>
            Back to My Deliveries
          </Link>
        </div>
      </div>
    );
  }

  const canDecide = delivery.viewerPermissions.canDecide;
  const canUpdateStatus = delivery.viewerPermissions.canUpdateStatus;

  const handleSubmitQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated || (user?.role !== 'LOGISTICS' && user?.role !== 'ADMIN')) {
      toast.error('Only logistics operators can submit quotations.');
      return;
    }

    const errs = validateQuotation(quoteValues);
    if (Object.keys(errs).length > 0) {
      setQuoteErrors(errs);
      toast.error('Complete all required quotation fields.');
      return;
    }

    setQuoteSubmitting(true);
    try {
      await submitTransporterQuotation(delivery.id, {
        price: Number(quoteValues.price),
        estimatedCollectionDate: quoteValues.estimatedCollectionDate,
        estimatedDuration: quoteValues.estimatedDuration.trim(),
        vehicleSummary: quoteValues.vehicleSummary.trim(),
        conditions: quoteValues.conditions.trim() || undefined,
        validUntil: quoteValues.validUntil,
      });
      toast.success('Quotation sent.');
      setQuoteOpen(false);
      setQuoteErrors({});
      setQuoteValues({
        price: '',
        estimatedCollectionDate: delivery.transport.preferredPickupDate,
        estimatedDuration: '',
        vehicleSummary: Array.isArray(user?.vehicleTypes) && user.vehicleTypes[0] ? user.vehicleTypes[0] : '',
        validUntil: delivery.transport.preferredDeliveryDate,
        conditions: '',
      });
      await reload();
    } catch (error) {
      toast.error(await explainApiError(error));
    } finally {
      setQuoteSubmitting(false);
    }
  };

  const handleManualStatus = async (nextStatus: DeliveryStatus, defaultNote: string) => {
    setStatusSubmitting(true);
    try {
      await updateDeliveryStatus(delivery.id, {
        status: nextStatus,
        note: statusNote.trim() || defaultNote,
        locationLabel: checkpointLabel.trim() || undefined,
        proofUrl: proofRef.trim() || undefined,
      });
      setStatusNote('');
      setCheckpointLabel('');
      setProofRef('');
      toast.success('Status updated.');
      await reload();
    } catch (error) {
      toast.error(await explainApiError(error));
    } finally {
      setStatusSubmitting(false);
    }
  };

  const nextTransporterTransition: { status: DeliveryStatus; label: string; note: string } | null =
    delivery.status === 'TRANSPORTER_ASSIGNED'
      ? {
          status: 'PICKUP_CONFIRMED',
          label: 'Confirm Produce Collection',
          note: 'Cargo inspected and loaded onto vehicle.',
        }
      : delivery.status === 'PICKUP_CONFIRMED'
        ? {
            status: 'IN_TRANSIT',
            label: 'Mark In Transit',
            note: 'Carrier departed pickup point along delivery route.',
          }
        : delivery.status === 'IN_TRANSIT'
          ? {
              status: 'DELIVERED',
              label: 'Confirm Delivery Complete',
              note: 'Produce delivered to recipient at destination.',
            }
          : null;

  return (
    <div className="fl-log-page animate-fade-in">
      <Toaster position="top-right" toastOptions={{ style: { background: '#151a18', color: '#fff' } }} />
      <LogisticsSubnav />

      <div style={{ marginBottom: '1.15rem' }}>
        <Link
          href="/logistics/deliveries"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-muted)', fontSize: '0.88rem', textDecoration: 'none' }}
        >
          <ChevronLeft size={16} /> Back to My Deliveries
        </Link>
      </div>

      {/* Header Summary */}
      <section className="fl-log-card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <span className="fl-log-field-label">
              Delivery Ref {delivery.referenceNumber}
              {delivery.sourceOrderRef ? ` · Linked Order ${delivery.sourceOrderRef}` : ''}
            </span>
            <h1 style={{ fontSize: 'clamp(1.45rem, 2.8vw, 2rem)', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
              {delivery.cargo.productName} — {delivery.cargo.quantityMT} MT
            </h1>
          </div>
          <DeliveryStatusBadge status={delivery.status} />
        </div>

        <div className="fl-log-grid-4">
          <div>
            <span className="fl-log-field-label">Pickup</span>
            <p style={{ margin: 0, fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-main)' }}>
              <MapPin size={13} color="#10b981" style={{ display: 'inline', marginRight: 4 }} />
              {delivery.pickup.region}
            </p>
            <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {delivery.pickup.address}
            </p>
          </div>

          <div>
            <span className="fl-log-field-label">Destination</span>
            <p style={{ margin: 0, fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-main)' }}>
              <MapPin size={13} color="#34d399" style={{ display: 'inline', marginRight: 4 }} />
              {delivery.destination.region}
            </p>
            <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {delivery.destination.address}
            </p>
          </div>

          <div>
            <span className="fl-log-field-label">Cargo &amp; Packaging</span>
            <p style={{ margin: 0, fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-main)' }}>
              <Package size={13} color="#10b981" style={{ display: 'inline', marginRight: 4 }} />
              {delivery.cargo.category}
            </p>
            <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {delivery.cargo.packagingType}
            </p>
          </div>

          <div>
            <span className="fl-log-field-label">Expected Delivery &amp; Carrier</span>
            <p style={{ margin: 0, fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-main)' }}>
              <Calendar size={13} color="#10b981" style={{ display: 'inline', marginRight: 4 }} />
              {delivery.transport.preferredDeliveryDate}
            </p>
            <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {delivery.assignedTransporterName ? (
                <Link href={`/logistics/transporters/${delivery.assignedTransporterId}`} style={{ color: '#34d399', textDecoration: 'underline' }}>
                  {delivery.assignedTransporterName}
                </Link>
              ) : (
                `Requested: ${delivery.transport.requiredVehicleType}`
              )}
            </p>
          </div>
        </div>
      </section>

      {/* Progress Timeline & Controls */}
      <section className="fl-log-card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)' }}>
            Delivery Tracking Timeline
          </h2>
          {delivery.buyerConfirmedReceipt && (
            <span className="fl-log-pill" style={{ color: '#10b981', background: 'rgba(16,185,129,0.16)', borderColor: 'rgba(16,185,129,0.4)' }}>
              <CheckCircle2 size={14} /> Receipt Confirmed by Buyer
            </span>
          )}
        </div>

        <DeliveryTimeline currentStatus={delivery.status} events={delivery.timeline} />

        {/* Operational Actions */}
        <div style={{ paddingTop: '1rem', borderTop: '1px solid rgba(255, 255, 255, 0.08)', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          {canUpdateStatus && nextTransporterTransition && (
            <div style={{ padding: '1rem', borderRadius: 14, background: 'rgba(16, 185, 129, 0.06)', border: '1px solid rgba(16, 185, 129, 0.22)', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <strong style={{ fontSize: '0.9rem', color: 'var(--text-main)' }}>
                Transporter Assignment Update
              </strong>
              <div className="fl-log-grid-3" style={{ gap: '0.75rem' }}>
                <input
                  type="text"
                  className="input-field"
                  style={{ padding: '10px 12px', fontSize: '0.88rem' }}
                  placeholder="Checkpoint location (e.g. Nkawkaw)"
                  value={checkpointLabel}
                  onChange={(e) => setCheckpointLabel(e.target.value)}
                />
                <input
                  type="text"
                  className="input-field"
                  style={{ padding: '10px 12px', fontSize: '0.88rem' }}
                  placeholder="Manual status note"
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                />
                {nextTransporterTransition.status === 'DELIVERED' && (
                  <input
                    type="text"
                    className="input-field"
                    style={{ padding: '10px 12px', fontSize: '0.88rem' }}
                    placeholder="Delivery evidence / waybill ref"
                    value={proofRef}
                    onChange={(e) => setProofRef(e.target.value)}
                  />
                )}
              </div>
              <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  disabled={statusSubmitting}
                  onClick={() => handleManualStatus(nextTransporterTransition.status, nextTransporterTransition.note)}
                  className="btn-primary"
                  style={{ gap: '0.4rem', padding: '0.6rem 1.1rem', fontSize: '0.88rem' }}
                >
                  <Truck size={15} /> {nextTransporterTransition.label}
                </button>
                <button
                  type="button"
                  disabled={statusSubmitting}
                  onClick={() => handleManualStatus('DELIVERY_FAILED', 'Carrier reported delivery issue or delay.')}
                  className="btn-secondary"
                  style={{ padding: '0.6rem 1rem', fontSize: '0.86rem', color: '#fda4af' }}
                >
                  <AlertTriangle size={14} /> Report Failure
                </button>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
            {canDecide && delivery.status === 'DELIVERED' && !delivery.buyerConfirmedReceipt && (
              <button
                type="button"
                disabled={statusSubmitting}
                onClick={async () => {
                  try {
                    await confirmDeliveryReceipt(delivery.id);
                    toast.success('Receipt confirmed.');
                    await reload();
                  } catch (error) {
                    toast.error(await explainApiError(error));
                  }
                }}
                className="btn-primary"
                style={{ gap: '0.45rem' }}
              >
                <CheckCircle2 size={16} /> Confirm Receipt
              </button>
            )}
            {canDecide && ['PENDING', 'QUOTATION_RECEIVED', 'TRANSPORTER_ASSIGNED'].includes(delivery.status) && (
              <button
                type="button"
                disabled={statusSubmitting}
                onClick={() => handleManualStatus('CANCELLED', 'Transport request cancelled by requester.')}
                className="btn-secondary"
                style={{ color: '#f87171' }}
              >
                <XCircle size={15} /> Cancel Request
              </button>
            )}
            {canDecide && ['PICKUP_CONFIRMED', 'IN_TRANSIT', 'DELIVERED', 'DELIVERY_FAILED'].includes(delivery.status) && (
              <button
                type="button"
                disabled={statusSubmitting}
                onClick={() => handleManualStatus('DISPUTED', 'Escalated to dispute review.')}
                className="btn-secondary"
                style={{ color: '#fb923c' }}
              >
                <AlertTriangle size={15} /> Flag Delivery Dispute
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Quotations Section */}
      <section className="fl-log-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)' }}>
              Delivery Quotations ({delivery.quotations.length})
            </h2>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              Review price, collection schedule, vehicle details, and verification before choosing a carrier.
            </p>
          </div>
          {delivery.viewerPermissions.canQuote && ['PENDING', 'QUOTATION_RECEIVED'].includes(delivery.status) && (
            <button
              type="button"
              onClick={() => {
                setQuoteValues((prev) => ({
                  ...prev,
                  estimatedCollectionDate: prev.estimatedCollectionDate || delivery.transport.preferredPickupDate,
                  validUntil: prev.validUntil || delivery.transport.preferredDeliveryDate,
                }));
                setQuoteOpen((v) => !v);
              }}
              className="btn-secondary"
              style={{ gap: '0.4rem' }}
            >
              <PlusCircle size={15} /> {quoteOpen ? 'Close Quote Form' : 'Submit Transporter Quotation'}
            </button>
          )}
        </div>

        {quoteOpen && delivery.viewerPermissions.canQuote && (
          <form
            onSubmit={handleSubmitQuote}
            noValidate
            style={{
              padding: '1.1rem',
              borderRadius: 14,
              background: 'rgba(16, 185, 129, 0.05)',
              border: '1px solid rgba(16, 185, 129, 0.25)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.9rem',
            }}
          >
            <strong style={{ color: 'var(--text-main)', fontSize: '0.94rem' }}>
              Prepare Transporter Quotation
            </strong>

            <div className="fl-log-grid-3" style={{ gap: '0.75rem' }}>
              <div>
                <label htmlFor="q-price" className="fl-log-field-label">Transport Price (GHS) *</label>
                <input
                  id="q-price"
                  type="number"
                  min={1}
                  className="input-field"
                  style={{ padding: '10px 12px', fontSize: '0.88rem' }}
                  placeholder="e.g. 1650"
                  value={quoteValues.price}
                  onChange={(e) => setQuoteValues((prev) => ({ ...prev, price: e.target.value }))}
                />
                {quoteErrors.price && <p style={{ color: '#f87171', fontSize: '0.76rem', margin: '4px 0 0' }}>{quoteErrors.price}</p>}
              </div>

              <div>
                <label htmlFor="q-collect" className="fl-log-field-label">Est. Collection Date *</label>
                <input
                  id="q-collect"
                  type="date"
                  className="input-field"
                  style={{ padding: '10px 12px', fontSize: '0.88rem' }}
                  value={quoteValues.estimatedCollectionDate}
                  onChange={(e) => setQuoteValues((prev) => ({ ...prev, estimatedCollectionDate: e.target.value }))}
                />
                {quoteErrors.estimatedCollectionDate && <p style={{ color: '#f87171', fontSize: '0.76rem', margin: '4px 0 0' }}>{quoteErrors.estimatedCollectionDate}</p>}
              </div>

              <div>
                <label htmlFor="q-duration" className="fl-log-field-label">Est. Delivery Duration *</label>
                <input
                  id="q-duration"
                  type="text"
                  className="input-field"
                  style={{ padding: '10px 12px', fontSize: '0.88rem' }}
                  placeholder="e.g. 6-8 hours"
                  value={quoteValues.estimatedDuration}
                  onChange={(e) => setQuoteValues((prev) => ({ ...prev, estimatedDuration: e.target.value }))}
                />
                {quoteErrors.estimatedDuration && <p style={{ color: '#f87171', fontSize: '0.76rem', margin: '4px 0 0' }}>{quoteErrors.estimatedDuration}</p>}
              </div>

              <div>
                <label htmlFor="q-vehicle" className="fl-log-field-label">Vehicle Information *</label>
                <input
                  id="q-vehicle"
                  type="text"
                  className="input-field"
                  style={{ padding: '10px 12px', fontSize: '0.88rem' }}
                  placeholder="e.g. 10-Ton Truck (NR-4821-22)"
                  value={quoteValues.vehicleSummary}
                  onChange={(e) => setQuoteValues((prev) => ({ ...prev, vehicleSummary: e.target.value }))}
                />
                {quoteErrors.vehicleSummary && <p style={{ color: '#f87171', fontSize: '0.76rem', margin: '4px 0 0' }}>{quoteErrors.vehicleSummary}</p>}
              </div>

              <div>
                <label htmlFor="q-valid" className="fl-log-field-label">Valid Until *</label>
                <input
                  id="q-valid"
                  type="date"
                  className="input-field"
                  style={{ padding: '10px 12px', fontSize: '0.88rem' }}
                  value={quoteValues.validUntil}
                  onChange={(e) => setQuoteValues((prev) => ({ ...prev, validUntil: e.target.value }))}
                />
                {quoteErrors.validUntil && <p style={{ color: '#f87171', fontSize: '0.76rem', margin: '4px 0 0' }}>{quoteErrors.validUntil}</p>}
              </div>
            </div>

            <div>
              <label htmlFor="q-conditions" className="fl-log-field-label">Additional Conditions (Optional)</label>
              <input
                id="q-conditions"
                type="text"
                className="input-field"
                style={{ padding: '10px 12px', fontSize: '0.88rem' }}
                placeholder="Loading assistance, tarpaulin cover, fuel terms..."
                value={quoteValues.conditions}
                onChange={(e) => setQuoteValues((prev) => ({ ...prev, conditions: e.target.value }))}
              />
            </div>

            <div>
              <button type="submit" disabled={quoteSubmitting} className="btn-primary" style={{ padding: '0.6rem 1.2rem', fontSize: '0.88rem' }}>
                {quoteSubmitting ? 'Submitting Quotation...' : 'Submit Quotation'}
              </button>
            </div>
          </form>
        )}

        <QuotationComparison
          quotations={delivery.quotations}
          selectedQuotationId={delivery.selectedQuotationId}
          canDecide={canDecide}
          onAccept={async (qId) => {
            try {
              await acceptDeliveryQuotation(qId);
              toast.success('Carrier selected.');
              await reload();
            } catch (error) {
              toast.error(await explainApiError(error));
            }
          }}
          onReject={async (qId) => {
            try {
              await rejectDeliveryQuotation(qId);
              toast('Quote declined.');
              await reload();
            } catch (error) {
              toast.error(await explainApiError(error));
            }
          }}
        />
      </section>
    </div>
  );
}
