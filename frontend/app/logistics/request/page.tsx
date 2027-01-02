'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  MapPin,
  Package,
  Truck,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ChevronLeft,
  Edit3,
  Info,
} from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { GHANA_REGIONS } from '@/lib/ghanaRegions';
import { VEHICLE_TYPES } from '@/lib/vehicleTypes';
import { CARGO_CATEGORIES, PACKAGING_TYPES } from '@/lib/logistics/constants';
import {
  createTransportRequest,
  explainApiError,
  fetchTransporters,
} from '@/lib/logistics/api';
import type { TransporterProfile } from '@/lib/logistics/types';
import { validateDeliveryRequest, type RequestFormValues } from '@/lib/logistics/validators';
import type { CargoCategory } from '@/lib/logistics/types';
import { LogisticsSubnav } from '@/components/logistics/LogisticsSubnav';
import '../logistics-module.css';

function todayPlus(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

function RequestTransportContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderIdParam = searchParams.get('orderId')?.trim() || '';
  const transporterIdParam = searchParams.get('transporterId')?.trim() || '';
  const pickupParam = searchParams.get('pickupRegion')?.trim() || '';
  const destParam = searchParams.get('destinationRegion')?.trim() || '';
  const productParam = searchParams.get('product')?.trim() || '';
  const qtyParam = searchParams.get('qty')?.trim() || '';

  const { user, isAuthenticated } = useAuthStore();
  const [transporters, setTransporters] = useState<TransporterProfile[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchTransporters()
      .then((list) => {
        if (alive) setTransporters(list);
      })
      .catch(() => {
        /* preferred-transporter list stays empty when the directory is unreachable */
      });
    return () => {
      alive = false;
    };
  }, []);

  const [values, setValues] = useState<RequestFormValues>(() => ({
    pickupRegion: pickupParam,
    pickupAddress: '',
    pickupContactPerson: '',
    pickupContactPhone: '',
    destinationRegion: destParam,
    destinationAddress: '',
    recipientName: '',
    recipientPhone: '',
    productName: productParam,
    cargoCategory: productParam ? 'Bulk Agricultural Produce' : '',
    quantityMT: qtyParam,
    weightKg: '',
    packagingType: PACKAGING_TYPES[0],
    dimensions: '',
    specialHandling: '',
    requiredVehicleType: '',
    preferredPickupDate: todayPlus(1),
    preferredDeliveryDate: todayPlus(2),
    instructions: '',
  }));

  const [selectedTransporterId, setSelectedTransporterId] = useState(transporterIdParam);
  const [linkedOrderRef, setLinkedOrderRef] = useState('');
  const [orderPrefillNotice, setOrderPrefillNotice] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [reviewMode, setReviewMode] = useState(false);

  // Pull existing order/seller/buyer fields when launched from Checkout or Orders.
  useEffect(() => {
    if (!orderIdParam || !isAuthenticated) return;
    let alive = true;
    const endpoint =
      user?.role === 'FARMER'
        ? '/orders/farmer'
        : user?.role === 'CUSTOMER'
          ? '/orders/customer'
          : '/orders';

    api
      .get(endpoint)
      .then((res) => {
        if (!alive) return;
        const list = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.data?.orders)
            ? res.data.orders
            : Array.isArray(res.data?.data)
              ? res.data.data
              : [];
        const match = list.find((item: { id?: string }) => item.id === orderIdParam);
        if (!match) return;

        const ref = `ORD-${String(match.id).slice(0, 8).toUpperCase()}`;
        setLinkedOrderRef(ref);
        setOrderPrefillNotice(
          `Prefilled pickup, destination, and cargo details from order ${ref}. Only missing logistics fields need completion.`
        );

        setValues((prev) => ({
          ...prev,
          pickupRegion: prev.pickupRegion || match.product?.region || '',
          pickupContactPerson: prev.pickupContactPerson || match.product?.farmer?.name || '',
          destinationRegion:
            prev.destinationRegion ||
            (GHANA_REGIONS.includes(match.deliveryRegion) ? match.deliveryRegion : ''),
          recipientName: prev.recipientName || match.customer?.name || user?.name || '',
          recipientPhone: prev.recipientPhone || user?.phone || '',
          productName: prev.productName || match.product?.name || '',
          cargoCategory: prev.cargoCategory || 'Bulk Agricultural Produce',
          quantityMT: prev.quantityMT || String(match.quantity || ''),
          weightKg:
            prev.weightKg ||
            (Number(match.quantity) > 0 ? String(Number(match.quantity) * 1000) : ''),
        }));
      })
      .catch(() => {
        /* keep query params if order lookup is unavailable */
      });

    return () => {
      alive = false;
    };
  }, [orderIdParam, isAuthenticated, user?.role, user?.name, user?.phone]);

  const setField = <K extends keyof RequestFormValues>(key: K, value: RequestFormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const preferredTransporter = transporters.find((t) => t.id === selectedTransporterId);

  const handleContinueToReview = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateDeliveryRequest(values);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      toast.error('Fix the highlighted fields before continuing.');
      return;
    }
    setErrors({});
    setReviewMode(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitRequest = async () => {
    const validation = validateDeliveryRequest(values);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      setReviewMode(false);
      return;
    }

    if (!isAuthenticated) {
      toast.error('Sign in to submit this transport request to live operators.');
      router.push('/login');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createTransportRequest({
        sourceOrderRef: linkedOrderRef || orderIdParam || undefined,
        targetTransporterId: selectedTransporterId || undefined,
        pickup: {
          region: values.pickupRegion,
          address: values.pickupAddress.trim(),
          contactPerson: values.pickupContactPerson.trim(),
          contactPhone: values.pickupContactPhone.trim(),
        },
        destination: {
          region: values.destinationRegion,
          address: values.destinationAddress.trim(),
          recipientName: values.recipientName.trim(),
          recipientPhone: values.recipientPhone.trim(),
        },
        cargo: {
          productName: values.productName.trim(),
          category: values.cargoCategory as CargoCategory,
          quantityMT: Number(values.quantityMT),
          weightKg: values.weightKg.trim() ? Number(values.weightKg) : undefined,
          packagingType: values.packagingType.trim(),
          dimensions: values.dimensions.trim() || undefined,
          specialHandling: values.specialHandling.trim() || undefined,
        },
        transport: {
          requiredVehicleType: values.requiredVehicleType,
          preferredPickupDate: values.preferredPickupDate,
          preferredDeliveryDate: values.preferredDeliveryDate,
          instructions: values.instructions.trim() || undefined,
        },
      });

      toast.success(`Request ${created.referenceNumber} posted — carriers can now quote you.`);
      router.push(`/logistics/deliveries/${created.id}`);
    } catch (error) {
      toast.error(await explainApiError(error));
      setSubmitting(false);
    }
  };

  return (
    <div className="fl-log-page animate-fade-in">
      <Toaster position="top-right" toastOptions={{ style: { background: '#151a18', color: '#fff' } }} />
      <LogisticsSubnav />

      <div className="fl-log-section-head">
        <div>
          <h1 className="fl-log-section-title" style={{ fontSize: 'clamp(1.65rem, 3vw, 2.25rem)' }}>
            {reviewMode ? 'Review Transportation Request' : 'Request Agricultural Transportation'}
          </h1>
          <p className="fl-log-section-sub">
            {reviewMode
              ? 'Verify pickup, destination, cargo, and schedule details before opening this request to independent transporters.'
              : 'Enter pickup, destination, cargo, and transport requirements. Farmers, buyers, and standalone trade shipments are supported.'}
          </p>
        </div>
        <Link href="/logistics/deliveries" className="btn-secondary" style={{ textDecoration: 'none' }}>
          View My Deliveries
        </Link>
      </div>

      {orderPrefillNotice && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            padding: '0.8rem 1rem',
            borderRadius: 12,
            background: 'rgba(16, 185, 129, 0.1)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            color: '#a7f3d0',
            fontSize: '0.86rem',
            marginBottom: '1.25rem',
          }}
        >
          <Info size={17} style={{ flexShrink: 0 }} />
          <span>{orderPrefillNotice}</span>
        </div>
      )}

      {/* Step progress indicator */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
        {[
          { n: 1, label: 'Fill in details' },
          { n: 2, label: 'Review & confirm' },
          { n: 3, label: 'Request posted' },
        ].map((step, idx) => {
          const active = reviewMode ? step.n === 2 : step.n === 1;
          const done = reviewMode && step.n === 1;
          return (
            <div key={step.n} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: '0.5rem',
                opacity: active || done ? 1 : 0.4,
              }}>
                <div style={{
                  width: 26, height: 26, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontWeight: 700, fontSize: '0.78rem',
                  background: done ? '#10b981' : active ? 'rgba(16,185,129,0.2)' : 'rgba(255,255,255,0.06)',
                  border: `1px solid ${done || active ? '#10b981' : 'rgba(255,255,255,0.12)'}`,
                  color: done ? '#fff' : active ? '#10b981' : 'var(--text-muted)',
                }}>
                  {done ? '✓' : step.n}
                </div>
                <span style={{ fontSize: '0.82rem', fontWeight: active ? 600 : 400, color: active ? 'var(--text-main)' : 'var(--text-muted)' }}>
                  {step.label}
                </span>
              </div>
              {idx < 2 && <div style={{ width: 32, height: 1, background: 'rgba(255,255,255,0.1)' }} />}
            </div>
          );
        })}
      </div>

      {!isAuthenticated && (
        <div className="fl-log-notice-banner">
          <AlertCircle size={18} color="#fbbf24" style={{ flexShrink: 0 }} />
          <span>
            You're not signed in. Sign in to post this request to live carriers and link it to your orders.{' '}
            <Link href="/login" style={{ color: '#fff', textDecoration: 'underline' }}>
              Sign in
            </Link>
          </span>
        </div>
      )}

      {reviewMode ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="fl-log-grid-2">
            <section className="fl-log-card">
              <h2 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                <MapPin size={17} color="#10b981" /> Pickup Details
              </h2>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                <strong style={{ color: 'var(--text-main)' }}>Region:</strong> {values.pickupRegion}
              </p>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                <strong style={{ color: 'var(--text-main)' }}>Address:</strong> {values.pickupAddress}
              </p>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                <strong style={{ color: 'var(--text-main)' }}>Contact:</strong> {values.pickupContactPerson} ({values.pickupContactPhone})
              </p>
            </section>

            <section className="fl-log-card">
              <h2 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                <MapPin size={17} color="#34d399" /> Destination Details
              </h2>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                <strong style={{ color: 'var(--text-main)' }}>Region:</strong> {values.destinationRegion}
              </p>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                <strong style={{ color: 'var(--text-main)' }}>Address:</strong> {values.destinationAddress}
              </p>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                <strong style={{ color: 'var(--text-main)' }}>Recipient:</strong> {values.recipientName} ({values.recipientPhone})
              </p>
            </section>

            <section className="fl-log-card">
              <h2 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Package size={17} color="#10b981" /> Cargo Details
              </h2>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                <strong style={{ color: 'var(--text-main)' }}>Product:</strong> {values.productName} ({values.cargoCategory})
              </p>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                <strong style={{ color: 'var(--text-main)' }}>Quantity / Weight:</strong> {values.quantityMT} MT
                {values.weightKg ? ` (${Number(values.weightKg).toLocaleString()} kg)` : ''}
              </p>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                <strong style={{ color: 'var(--text-main)' }}>Packaging:</strong> {values.packagingType}
              </p>
              {values.dimensions && (
                <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                  <strong style={{ color: 'var(--text-main)' }}>Dimensions:</strong> {values.dimensions}
                </p>
              )}
              {values.specialHandling && (
                <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                  <strong style={{ color: 'var(--text-main)' }}>Special Handling:</strong> {values.specialHandling}
                </p>
              )}
            </section>

            <section className="fl-log-card">
              <h2 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Truck size={17} color="#10b981" /> Transport Schedule &amp; Carrier
              </h2>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                <strong style={{ color: 'var(--text-main)' }}>Vehicle Needed:</strong> {values.requiredVehicleType}
              </p>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                <strong style={{ color: 'var(--text-main)' }}>Preferred Dates:</strong> Pickup {values.preferredPickupDate} → Delivery {values.preferredDeliveryDate}
              </p>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                <strong style={{ color: 'var(--text-main)' }}>Target Transporter:</strong>{' '}
                {preferredTransporter ? preferredTransporter.businessName : 'Open to all qualified transporters'}
              </p>
              {values.instructions && (
                <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                  <strong style={{ color: 'var(--text-main)' }}>Instructions:</strong> {values.instructions}
                </p>
              )}
            </section>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setReviewMode(false)}
              className="btn-secondary"
              style={{ gap: '0.45rem' }}
            >
              <Edit3 size={15} /> Back to Edit Details
            </button>
            <button
              type="button"
              onClick={handleSubmitRequest}
              disabled={submitting}
              className="btn-primary"
              style={{ gap: '0.5rem' }}
            >
              <CheckCircle2 size={17} /> {submitting ? 'Submitting Request...' : 'Confirm & Submit Transport Request'}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleContinueToReview} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
          <div className="fl-log-grid-2">
            {/* PICKUP DETAILS */}
            <section className="fl-log-card">
              <h2 style={{ fontSize: '1.08rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: 7 }}>
                <MapPin size={17} color="#10b981" /> 1. Pickup Details
              </h2>

              <div>
                <label htmlFor="pickup-region" className="fl-log-field-label">Pickup Location (Region) *</label>
                <select
                  id="pickup-region"
                  className="input-field"
                  value={values.pickupRegion}
                  onChange={(e) => setField('pickupRegion', e.target.value)}
                >
                  <option value="">Select pickup region</option>
                  {GHANA_REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
                {errors.pickupRegion && <p style={{ color: '#f87171', fontSize: '0.78rem', margin: '0.35rem 0 0' }}>{errors.pickupRegion}</p>}
              </div>

              <div>
                <label htmlFor="pickup-address" className="fl-log-field-label">Pickup Address / Farm Gate Landmark *</label>
                <input
                  id="pickup-address"
                  type="text"
                  className="input-field"
                  placeholder="e.g. Ejisu Aggregation Yard, Plot 9"
                  value={values.pickupAddress}
                  onChange={(e) => setField('pickupAddress', e.target.value)}
                />
                {errors.pickupAddress && <p style={{ color: '#f87171', fontSize: '0.78rem', margin: '0.35rem 0 0' }}>{errors.pickupAddress}</p>}
              </div>

              <div className="fl-log-grid-2" style={{ gap: '0.75rem' }}>
                <div>
                  <label htmlFor="pickup-person" className="fl-log-field-label">Contact Person *</label>
                  <input
                    id="pickup-person"
                    type="text"
                    className="input-field"
                    placeholder="e.g. Ama Serwaa"
                    value={values.pickupContactPerson}
                    onChange={(e) => setField('pickupContactPerson', e.target.value)}
                  />
                  {errors.pickupContactPerson && <p style={{ color: '#f87171', fontSize: '0.78rem', margin: '0.35rem 0 0' }}>{errors.pickupContactPerson}</p>}
                </div>
                <div>
                  <label htmlFor="pickup-phone" className="fl-log-field-label">Contact Phone Number *</label>
                  <input
                    id="pickup-phone"
                    type="tel"
                    className="input-field"
                    placeholder="e.g. +233 24 123 4567"
                    value={values.pickupContactPhone}
                    onChange={(e) => setField('pickupContactPhone', e.target.value)}
                  />
                  {errors.pickupContactPhone && <p style={{ color: '#f87171', fontSize: '0.78rem', margin: '0.35rem 0 0' }}>{errors.pickupContactPhone}</p>}
                </div>
              </div>
            </section>

            {/* DESTINATION DETAILS */}
            <section className="fl-log-card">
              <h2 style={{ fontSize: '1.08rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: 7 }}>
                <MapPin size={17} color="#34d399" /> 2. Destination Details
              </h2>

              <div>
                <label htmlFor="dest-region" className="fl-log-field-label">Delivery Location (Region) *</label>
                <select
                  id="dest-region"
                  className="input-field"
                  value={values.destinationRegion}
                  onChange={(e) => setField('destinationRegion', e.target.value)}
                >
                  <option value="">Select delivery region</option>
                  {GHANA_REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
                {errors.destinationRegion && <p style={{ color: '#f87171', fontSize: '0.78rem', margin: '0.35rem 0 0' }}>{errors.destinationRegion}</p>}
              </div>

              <div>
                <label htmlFor="dest-address" className="fl-log-field-label">Delivery Address / Market Warehouse *</label>
                <input
                  id="dest-address"
                  type="text"
                  className="input-field"
                  placeholder="e.g. Agbogbloshie Wholesale Gate 4, Accra"
                  value={values.destinationAddress}
                  onChange={(e) => setField('destinationAddress', e.target.value)}
                />
                {errors.destinationAddress && <p style={{ color: '#f87171', fontSize: '0.78rem', margin: '0.35rem 0 0' }}>{errors.destinationAddress}</p>}
              </div>

              <div className="fl-log-grid-2" style={{ gap: '0.75rem' }}>
                <div>
                  <label htmlFor="dest-person" className="fl-log-field-label">Recipient Name *</label>
                  <input
                    id="dest-person"
                    type="text"
                    className="input-field"
                    placeholder="e.g. Kwesi Boateng"
                    value={values.recipientName}
                    onChange={(e) => setField('recipientName', e.target.value)}
                  />
                  {errors.recipientName && <p style={{ color: '#f87171', fontSize: '0.78rem', margin: '0.35rem 0 0' }}>{errors.recipientName}</p>}
                </div>
                <div>
                  <label htmlFor="dest-phone" className="fl-log-field-label">Recipient Phone Number *</label>
                  <input
                    id="dest-phone"
                    type="tel"
                    className="input-field"
                    placeholder="e.g. +233 54 987 6543"
                    value={values.recipientPhone}
                    onChange={(e) => setField('recipientPhone', e.target.value)}
                  />
                  {errors.recipientPhone && <p style={{ color: '#f87171', fontSize: '0.78rem', margin: '0.35rem 0 0' }}>{errors.recipientPhone}</p>}
                </div>
              </div>
            </section>

            {/* CARGO DETAILS */}
            <section className="fl-log-card">
              <h2 style={{ fontSize: '1.08rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: 7 }}>
                <Package size={17} color="#10b981" /> 3. Cargo Details
              </h2>

              <div className="fl-log-grid-2" style={{ gap: '0.75rem' }}>
                <div>
                  <label htmlFor="cargo-product" className="fl-log-field-label">Agricultural Product *</label>
                  <input
                    id="cargo-product"
                    type="text"
                    className="input-field"
                    placeholder="e.g. White Maize, Pona Yam"
                    value={values.productName}
                    onChange={(e) => setField('productName', e.target.value)}
                  />
                  {errors.productName && <p style={{ color: '#f87171', fontSize: '0.78rem', margin: '0.35rem 0 0' }}>{errors.productName}</p>}
                </div>

                <div>
                  <label htmlFor="cargo-category" className="fl-log-field-label">Service Category *</label>
                  <select
                    id="cargo-category"
                    className="input-field"
                    value={values.cargoCategory}
                    onChange={(e) => setField('cargoCategory', e.target.value as CargoCategory | '')}
                  >
                    <option value="">Select category</option>
                    {CARGO_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  {errors.cargoCategory && <p style={{ color: '#f87171', fontSize: '0.78rem', margin: '0.35rem 0 0' }}>{errors.cargoCategory}</p>}
                </div>
              </div>

              <div className="fl-log-grid-2" style={{ gap: '0.75rem' }}>
                <div>
                  <label htmlFor="cargo-qty" className="fl-log-field-label">Quantity (Metric Tons) *</label>
                  <input
                    id="cargo-qty"
                    type="number"
                    min={0.1}
                    step={0.1}
                    className="input-field"
                    placeholder="e.g. 5"
                    value={values.quantityMT}
                    onChange={(e) => setField('quantityMT', e.target.value)}
                  />
                  {errors.quantityMT && <p style={{ color: '#f87171', fontSize: '0.78rem', margin: '0.35rem 0 0' }}>{errors.quantityMT}</p>}
                </div>
                <div>
                  <label htmlFor="cargo-weight" className="fl-log-field-label">Total Weight in kg (Optional)</label>
                  <input
                    id="cargo-weight"
                    type="number"
                    min={1}
                    className="input-field"
                    placeholder="e.g. 5000"
                    value={values.weightKg}
                    onChange={(e) => setField('weightKg', e.target.value)}
                  />
                  {errors.weightKg && <p style={{ color: '#f87171', fontSize: '0.78rem', margin: '0.35rem 0 0' }}>{errors.weightKg}</p>}
                </div>
              </div>

              <div className="fl-log-grid-2" style={{ gap: '0.75rem' }}>
                <div>
                  <label htmlFor="cargo-packaging" className="fl-log-field-label">Packaging Type *</label>
                  <select
                    id="cargo-packaging"
                    className="input-field"
                    value={values.packagingType}
                    onChange={(e) => setField('packagingType', e.target.value)}
                  >
                    {PACKAGING_TYPES.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                  {errors.packagingType && <p style={{ color: '#f87171', fontSize: '0.78rem', margin: '0.35rem 0 0' }}>{errors.packagingType}</p>}
                </div>
                <div>
                  <label htmlFor="cargo-dimensions" className="fl-log-field-label">Cargo Dimensions (Optional)</label>
                  <input
                    id="cargo-dimensions"
                    type="text"
                    className="input-field"
                    placeholder="e.g. 50 crates / 4 pallets"
                    value={values.dimensions}
                    onChange={(e) => setField('dimensions', e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="cargo-handling" className="fl-log-field-label">Special Handling Requirements</label>
                <input
                  id="cargo-handling"
                  type="text"
                  className="input-field"
                  placeholder="e.g. Waterproof tarpaulin, chilled 12°C, avoid crushing crates"
                  value={values.specialHandling}
                  onChange={(e) => setField('specialHandling', e.target.value)}
                />
              </div>
            </section>

            {/* TRANSPORT DETAILS */}
            <section className="fl-log-card">
              <h2 style={{ fontSize: '1.08rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: 7 }}>
                <Truck size={17} color="#10b981" /> 4. Transport Details
              </h2>

              <div>
                <label htmlFor="trans-vehicle" className="fl-log-field-label">Required Vehicle Type *</label>
                <select
                  id="trans-vehicle"
                  className="input-field"
                  value={values.requiredVehicleType}
                  onChange={(e) => setField('requiredVehicleType', e.target.value)}
                >
                  <option value="">Select required vehicle type</option>
                  {VEHICLE_TYPES.map((v) => <option key={v} value={v}>{v}</option>)}
                </select>
                {errors.requiredVehicleType && <p style={{ color: '#f87171', fontSize: '0.78rem', margin: '0.35rem 0 0' }}>{errors.requiredVehicleType}</p>}
              </div>

              <div className="fl-log-grid-2" style={{ gap: '0.75rem' }}>
                <div>
                  <label htmlFor="trans-pickup-date" className="fl-log-field-label">Preferred Pickup Date *</label>
                  <input
                    id="trans-pickup-date"
                    type="date"
                    className="input-field"
                    value={values.preferredPickupDate}
                    onChange={(e) => setField('preferredPickupDate', e.target.value)}
                  />
                  {errors.preferredPickupDate && <p style={{ color: '#f87171', fontSize: '0.78rem', margin: '0.35rem 0 0' }}>{errors.preferredPickupDate}</p>}
                </div>
                <div>
                  <label htmlFor="trans-delivery-date" className="fl-log-field-label">Preferred Delivery Date *</label>
                  <input
                    id="trans-delivery-date"
                    type="date"
                    className="input-field"
                    value={values.preferredDeliveryDate}
                    onChange={(e) => setField('preferredDeliveryDate', e.target.value)}
                  />
                  {errors.preferredDeliveryDate && <p style={{ color: '#f87171', fontSize: '0.78rem', margin: '0.35rem 0 0' }}>{errors.preferredDeliveryDate}</p>}
                </div>
              </div>

              <div>
                <label htmlFor="trans-preferred" className="fl-log-field-label">Preferred Transporter (Optional)</label>
                <select
                  id="trans-preferred"
                  className="input-field"
                  value={selectedTransporterId}
                  onChange={(e) => setSelectedTransporterId(e.target.value)}
                >
                  <option value="">Broadcast to all eligible independent transporters</option>
                  {transporters
                    .filter((tr) => tr.maxCapacityMT > 0)
                    .map((tr) => (
                      <option key={tr.id} value={tr.id}>
                        {tr.businessName} ({tr.baseRegion}, up to {tr.maxCapacityMT} MT)
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label htmlFor="trans-instructions" className="fl-log-field-label">Additional Instructions</label>
                <textarea
                  id="trans-instructions"
                  rows={3}
                  className="input-field"
                  placeholder="Loading bay times, weighbridge check, road conditions, or gate access notes..."
                  value={values.instructions}
                  onChange={(e) => setField('instructions', e.target.value)}
                />
              </div>
            </section>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <Link href="/logistics/transporters" className="btn-secondary" style={{ textDecoration: 'none' }}>
              <ChevronLeft size={15} /> Browse Transporters
            </Link>
            <button type="submit" className="btn-primary" style={{ gap: '0.5rem' }}>
              Review Request Details <ArrowRight size={16} />
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function RequestTransportPage() {
  return (
    <Suspense fallback={<div className="fl-log-page" style={{ color: 'var(--text-muted)' }}>Loading transport request form...</div>}>
      <RequestTransportContent />
    </Suspense>
  );
}
