/* eslint-disable @next/next/no-img-element */
'use client';

import { Suspense, useState, useEffect, use } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Truck,
  ShieldCheck,
  CreditCard,
  CheckCircle2,
  Package,
  AlertCircle,
  MapPin,
  Repeat,
  Landmark,
  Smartphone,
  Lock,
  Sparkles,
} from 'lucide-react';
import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { GHANA_REGIONS } from '@/lib/ghanaRegions';
import { formatCategory } from '@/lib/productCategories';
import { CategoryIllustration } from '@/components/AgriIllustrations';
import '../checkout.css';

interface CheckoutProduct {
  id: string;
  name: string;
  price: number;
  imageUrls?: string[];
  category?: string;
  region: string;
  availableQuantity: number;
  minOrderQuantity?: number;
  qualityGrade?: string;
  isOrganic?: boolean;
  isSoldOut?: boolean;
  farmer?: {
    id: string;
    name: string;
    isVerified?: boolean;
    rating?: number;
  };
}

interface OrderQuote {
  unitPrice: number;
  quantity: number;
  subtotal: number;
  deliveryCost: number;
  totalPrice: number;
}

const LOGISTICS_OPTIONS = [
  {
    value: 'FarmLink Fleet',
    title: 'FarmLink Fleet',
    desc: 'Dispatched to a FarmLink driver — driver-reported route updates.',
    rateLabel: '1.2x managed rate',
  },
  {
    value: 'Third-Party Transporter',
    title: 'Third-Party Transporter',
    desc: 'Order dispatched to a third-party driver on FarmLink — no external verification.',
    rateLabel: '0.9x partner rate',
  },
  {
    value: 'Self-Pickup',
    title: 'Self-Pickup',
    desc: 'Arrange your own truck and collect directly at the farm gate.',
    rateLabel: 'GHS 0 delivery',
  },
] as const;

const PAYMENT_OPTIONS = [
  {
    id: 'ESCROW',
    title: 'Pay from FarmLink Wallet (Escrow)',
    desc: 'Funds held securely in your FarmLink wallet until you confirm delivery.',
    badge: 'Escrow Protected',
    icon: Landmark,
  },
  {
    id: 'CASH_ON_DELIVERY',
    title: 'Pay on Delivery (No Funds Collected)',
    desc: 'Order recorded; payment arranged directly with the farmer outside FarmLink.',
    badge: 'Offline Payment',
    icon: Smartphone,
  },
] as const;

function CheckoutContent({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedQuantity = searchParams.get('quantity');
  const requestedRegion = searchParams.get('deliveryRegion');
  const requestedPartner = searchParams.get('logisticsPartner');

  const { user, isAuthenticated, isLoading: authLoading } = useAuthStore();

  const [product, setProduct] = useState<CheckoutProduct | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [needsWalletTopUp, setNeedsWalletTopUp] = useState(false);

  // Form State
  const [quantity, setQuantity] = useState(1);
  const [deliveryRegion, setDeliveryRegion] = useState('');
  const [logisticsPartner, setLogisticsPartner] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringInterval, setRecurringInterval] = useState<'WEEKLY' | 'MONTHLY'>('WEEKLY');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Server-computed pricing
  const [quote, setQuote] = useState<OrderQuote | null>(null);
  const [quoteError, setQuoteError] = useState('');
  const [isQuoting, setIsQuoting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const fetchProductData = async () => {
      setIsLoading(true);
      try {
        const res = await api.get<CheckoutProduct>(`/products/${productId}`);
        if (cancelled) return;

        const data = res.data;
        const minQty = data.minOrderQuantity || 1;
        const maxQty = Math.max(minQty, data.availableQuantity || minQty);
        const parsedQty = Number.parseInt(requestedQuantity || '', 10);

        setProduct(data);
        setQuantity(
          Number.isInteger(parsedQty) && parsedQty >= minQty
            ? Math.min(parsedQty, maxQty)
            : minQty
        );

        if (requestedRegion && (GHANA_REGIONS as readonly string[]).includes(requestedRegion)) {
          setDeliveryRegion(requestedRegion);
        } else if (data.region && (GHANA_REGIONS as readonly string[]).includes(data.region)) {
          setDeliveryRegion(data.region);
        }

        if (
          requestedPartner &&
          LOGISTICS_OPTIONS.some((option) => option.value === requestedPartner)
        ) {
          setLogisticsPartner(requestedPartner);
        } else {
          setLogisticsPartner('FarmLink Fleet');
        }
      } catch {
        if (!cancelled) setError('Failed to load product for checkout.');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void fetchProductData();
    return () => {
      cancelled = true;
    };
  }, [productId, requestedQuantity, requestedRegion, requestedPartner]);

  const canQuote = Boolean(
    product &&
      deliveryRegion &&
      logisticsPartner &&
      !product.isSoldOut &&
      product.availableQuantity > 0
  );

  useEffect(() => {
    if (!canQuote) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsQuoting(true);
      try {
        const { data } = await api.post<OrderQuote>('/orders/quote', {
          productId,
          quantity,
          logisticsPartner,
          deliveryRegion,
        });
        if (cancelled) return;
        setQuote(data);
        setQuoteError('');
      } catch (err: unknown) {
        if (cancelled) return;
        const apiError = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
        setQuote(null);
        setQuoteError(apiError || 'Could not calculate delivery cost.');
      } finally {
        if (!cancelled) setIsQuoting(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [canQuote, productId, quantity, logisticsPartner, deliveryRegion]);

  if (isLoading) {
    return (
      <div className="ck-page">
        <div className="ck-card" style={{ padding: '4rem 2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          Loading Secure Checkout...
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="ck-page">
        <div className="ck-card" style={{ padding: '3rem 2rem', textAlign: 'center' }}>
          <AlertCircle size={36} color="#f87171" style={{ margin: '0 auto 0.75rem' }} />
          <h2 style={{ margin: '0 0 0.5rem', color: 'var(--text-main)' }}>Product unavailable</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
            {error || 'We could not load this listing for checkout.'}
          </p>
          <Link href="/marketplace" className="btn-primary">
            Back to Marketplace
          </Link>
        </div>
      </div>
    );
  }

  const minQty = product.minOrderQuantity || 1;
  const maxQty = Math.max(0, product.availableQuantity || 0);
  const isSoldOut = Boolean(product.isSoldOut || maxQty <= 0 || maxQty < minQty);

  const clampQuantity = (next: number) => {
    if (maxQty <= 0) return minQty;
    return Math.min(maxQty, Math.max(minQty, next));
  };

  const presetQuantities = Array.from(
    new Set([minQty, minQty + 5, minQty + 10, maxQty].filter((q) => q >= minQty && q <= maxQty))
  ).slice(0, 4);

  const sameRegion =
    Boolean(deliveryRegion) &&
    product.region.trim().toLowerCase() === deliveryRegion.trim().toLowerCase();

  const activeQuote = canQuote ? quote : null;
  const activeQuoteError = canQuote ? quoteError : '';

  const quantityValid = !isSoldOut && quantity >= minQty && quantity <= maxQty;
  const deliveryValid = Boolean(deliveryRegion && logisticsPartner);
  const paymentValid = Boolean(paymentMethod);
  const canPlaceOrder =
    !authLoading &&
    isAuthenticated &&
    user?.role === 'CUSTOMER' &&
    quantityValid &&
    deliveryValid &&
    paymentValid &&
    Boolean(activeQuote) &&
    !isQuoting &&
    !isSubmitting;

  const subtotal = activeQuote?.subtotal ?? product.price * quantity;
  const deliveryCost = activeQuote?.deliveryCost ?? 0;
  const grandTotal = activeQuote?.totalPrice ?? subtotal;
  const imageSrc = product.imageUrls?.[0]?.replace('https://res.cloudinary.com', '/media');

  const handleCheckout = async () => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    if (user?.role !== 'CUSTOMER') {
      setError('Only buyer accounts can place orders.');
      return;
    }
    if (!deliveryRegion || !logisticsPartner || !paymentMethod) {
      setError('Please complete quantity, delivery, and payment selections.');
      return;
    }
    if (!activeQuote) {
      setError(activeQuoteError || 'Waiting for the delivery quote. Please try again.');
      return;
    }

    setIsSubmitting(true);
    setError('');
    setNeedsWalletTopUp(false);

    try {
      await api.post('/orders', {
        productId,
        quantity,
        deliveryRegion,
        logisticsPartner,
        paymentMethod,
        ...(isRecurring ? { isRecurring: true, recurringInterval } : {}),
      });
      router.push('/orders?success=true');
    } catch (err: unknown) {
      const resp = (err as { response?: { status?: number; data?: { error?: string; code?: string } } })?.response;
      const apiError = resp?.data?.error;
      const code = resp?.data?.code;
      setNeedsWalletTopUp(resp?.status === 402 || code === 'INSUFFICIENT_FUNDS' || code === 'WALLET_MISSING');
      setError(apiError || 'Failed to place order.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="ck-page animate-fade-in">
      <Link href={`/products/${product.id}`} className="ck-breadcrumb">
        <ArrowLeft size={16} /> Back to {product.name}
      </Link>

      {/* Header + Progress */}
      <div className="ck-header">
        <div className="ck-title-wrap">
          <h1 className="ck-title">
            <ShieldCheck size={28} color="#10b981" />
            Secure Checkout
          </h1>
          <p className="ck-subtitle">
            Wholesale order with server-verified delivery pricing. Escrow protection applies only when paying from your FarmLink wallet.
          </p>
        </div>

        <div className="ck-steps" aria-label="Checkout progress">
          <span className={`ck-step-pill ${quantityValid ? 'done' : 'active'}`}>
            1. Quantity
          </span>
          <span className={`ck-step-pill ${deliveryValid ? 'done' : 'active'}`}>
            2. Delivery
          </span>
          <span className={`ck-step-pill ${paymentValid ? 'done' : 'active'}`}>
            3. Payment
          </span>
        </div>
      </div>

      {/* Notices */}
      {!authLoading && !isAuthenticated && (
        <div className="ck-alert warn">
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Lock size={16} />
            Sign in with a buyer account to authorize payment and place this order.
          </span>
          <Link href="/login" className="btn-primary" style={{ padding: '8px 16px', fontSize: '0.85rem' }}>
            Sign In
          </Link>
        </div>
      )}

      {!authLoading && isAuthenticated && user?.role !== 'CUSTOMER' && (
        <div className="ck-alert warn">
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertCircle size={16} />
            You are signed in as <strong>{user?.role}</strong>. Switch to a buyer account to place orders.
          </span>
        </div>
      )}

      {isSoldOut && (
        <div className="ck-alert error">
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertCircle size={16} />
            This listing does not have enough available stock to fulfill the minimum order ({minQty} MT).
          </span>
          <Link href="/marketplace" style={{ color: '#fff', textDecoration: 'underline', fontWeight: 600 }}>
            Browse alternatives
          </Link>
        </div>
      )}

      {error && (
        <div className="ck-alert error">
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertCircle size={16} />
            {error}
          </span>
          {needsWalletTopUp && (
            <Link href="/wallet" className="btn-primary" style={{ padding: '7px 14px', fontSize: '0.82rem', flexShrink: 0 }}>
              Load Wallet Funds
            </Link>
          )}
        </div>
      )}

      <div className="ck-layout">
        {/* LEFT COLUMN */}
        <div className="ck-main">
          {/* Step 1: Produce & Quantity */}
          <section className="ck-card">
            <div className="ck-card-head">
              <h2 className="ck-card-title">
                <span className="ck-step-num">1</span>
                <Package size={18} color="var(--primary-color)" />
                Order Quantity &amp; Supply Terms
              </h2>
              <span className="ck-tag green">{maxQty} MT available</span>
            </div>

            <div className="ck-product-row">
              <div className="ck-product-info">
                <div className="ck-thumb">
                  {imageSrc ? (
                    <img src={imageSrc} alt={product.name} />
                  ) : (
                    <CategoryIllustration category={product.category} size={36} />
                  )}
                </div>
                <div className="ck-product-meta">
                  <h3 className="ck-product-name">{product.name}</h3>
                  <div className="ck-tags">
                    {product.category && (
                      <span className="ck-tag">
                        <CategoryIllustration category={product.category} size={14} /> {formatCategory(product.category)}
                      </span>
                    )}
                    {product.qualityGrade && <span className="ck-tag">{product.qualityGrade}</span>}
                    {product.isOrganic && <span className="ck-tag green">Organic</span>}
                    <span className="ck-tag">
                      <MapPin size={11} /> {product.region}
                    </span>
                  </div>
                  <p style={{ margin: '0.2rem 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    <strong style={{ color: 'var(--text-main)' }}>
                      GHS {product.price.toLocaleString()}
                    </strong>{' '}
                    / MT · Min order {minQty} MT
                    {product.farmer?.name ? ` · ${product.farmer.name}` : ''}
                  </p>
                </div>
              </div>

              <div className="ck-qty-control">
                <label htmlFor="quantity-input" className="ck-field-label" style={{ marginBottom: 0 }}>
                  Quantity (MT)
                </label>
                <div className="ck-stepper">
                  <button
                    type="button"
                    className="ck-stepper-btn"
                    onClick={() => setQuantity((q) => clampQuantity(q - 1))}
                    disabled={isSoldOut || quantity <= minQty}
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  <input
                    id="quantity-input"
                    type="number"
                    className="ck-stepper-input"
                    min={minQty}
                    max={maxQty || minQty}
                    disabled={isSoldOut}
                    value={quantity}
                    onChange={(e) => {
                      const val = Number.parseInt(e.target.value, 10);
                      setQuantity(Number.isNaN(val) ? minQty : clampQuantity(val));
                    }}
                    title="Order Quantity"
                  />
                  <button
                    type="button"
                    className="ck-stepper-btn"
                    onClick={() => setQuantity((q) => clampQuantity(q + 1))}
                    disabled={isSoldOut || quantity >= maxQty}
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {presetQuantities.length > 1 && (
              <div className="ck-presets">
                {presetQuantities.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={`ck-preset-btn ${quantity === preset ? 'active' : ''}`}
                    onClick={() => setQuantity(preset)}
                  >
                    {preset === minQty ? `Min (${preset} MT)` : preset === maxQty ? `Max (${preset} MT)` : `${preset} MT`}
                  </button>
                ))}
              </div>
            )}

            {/* Recurring Order Toggle */}
            <div className="ck-recurring-box">
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', cursor: 'pointer', fontSize: '0.88rem', fontWeight: 600 }}>
                <input
                  type="checkbox"
                  checked={isRecurring}
                  onChange={(e) => setIsRecurring(e.target.checked)}
                  style={{ accentColor: 'var(--primary-color)', width: 16, height: 16 }}
                />
                <Repeat size={15} color="var(--primary-color)" />
                Schedule as recurring supply order
              </label>
              {isRecurring && (
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  {(['WEEKLY', 'MONTHLY'] as const).map((interval) => (
                    <button
                      key={interval}
                      type="button"
                      className={`ck-preset-btn ${recurringInterval === interval ? 'active' : ''}`}
                      onClick={() => setRecurringInterval(interval)}
                    >
                      {interval === 'WEEKLY' ? 'Weekly' : 'Monthly'}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Step 2: Delivery & Logistics */}
          <section className="ck-card">
            <div className="ck-card-head">
              <h2 className="ck-card-title">
                <span className="ck-step-num">2</span>
                <Truck size={18} color="#3b82f6" />
                Delivery &amp; Logistics
              </h2>
            </div>

            <div>
              <label htmlFor="delivery-region" className="ck-field-label">
                Destination Region
              </label>
              <select
                id="delivery-region"
                className="input-field"
                value={deliveryRegion}
                onChange={(e) => setDeliveryRegion(e.target.value)}
                title="Destination Region Selection"
              >
                <option value="" disabled>
                  Select destination region...
                </option>
                {GHANA_REGIONS.map((region) => (
                  <option key={region} value={region}>
                    {region}
                  </option>
                ))}
              </select>
            </div>

            {deliveryRegion && (
              <div className="ck-route-banner">
                <MapPin size={15} />
                <span>
                  Route: <strong>{product.region}</strong>
                </span>
                <ArrowRight size={14} />
                <span>
                  <strong>{deliveryRegion}</strong>
                </span>
                <span className="ck-tag" style={{ marginLeft: 'auto', background: 'rgba(59,130,246,0.2)', color: '#dbeafe' }}>
                  {sameRegion ? 'Same-Region Dispatch' : 'Inter-Regional Freight'}
                </span>
              </div>
            )}

            <div style={{ marginTop: '1.25rem' }}>
              <span className="ck-field-label">Choose Logistics Partner</span>
              <div className="ck-option-grid">
                {LOGISTICS_OPTIONS.map((option) => {
                  const selected = logisticsPartner === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setLogisticsPartner(option.value)}
                      className={`ck-option-card ${selected ? 'selected' : ''}`}
                    >
                      <div className="ck-option-top">
                        <span>{option.title}</span>
                        {selected && <CheckCircle2 size={17} color="#10b981" />}
                      </div>
                      <p className="ck-option-desc">{option.desc}</p>
                      <span className="ck-option-rate">{option.rateLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {activeQuoteError && (
              <div className="ck-alert error" style={{ marginTop: '1rem', marginBottom: 0 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <AlertCircle size={15} />
                  {activeQuoteError}
                </span>
              </div>
            )}

            <div
              style={{
                marginTop: '1.1rem',
                padding: '0.85rem 1rem',
                borderRadius: 12,
                background: 'rgba(16, 185, 129, 0.06)',
                border: '1px solid rgba(16, 185, 129, 0.22)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
                flexWrap: 'wrap',
              }}
            >
              <span style={{ fontSize: '0.83rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                Prefer custom quotes from independent carriers? Compare transporters or arrange agricultural delivery alongside this order.
              </span>
              <span style={{ display: 'inline-flex', gap: '1.1rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <Link
                  href={`/logistics/transporters?pickup=${encodeURIComponent(product.region)}${deliveryRegion ? `&destination=${encodeURIComponent(deliveryRegion)}` : ''}`}
                  style={{ color: '#34d399', fontSize: '0.83rem', fontWeight: 700, whiteSpace: 'nowrap', textDecoration: 'underline' }}
                >
                  Browse Independent Transporters →
                </Link>
                <Link
                  href={`/logistics/request?pickupRegion=${encodeURIComponent(product.region)}${deliveryRegion ? `&destinationRegion=${encodeURIComponent(deliveryRegion)}` : ''}&product=${encodeURIComponent(product.name)}&qty=${quantity}`}
                  style={{ color: '#34d399', fontSize: '0.83rem', fontWeight: 700, whiteSpace: 'nowrap', textDecoration: 'underline' }}
                >
                  Arrange Delivery →
                </Link>
              </span>
            </div>
          </section>

          {/* Step 3: Payment Method */}
          <section className="ck-card">
            <div className="ck-card-head">
              <h2 className="ck-card-title">
                <span className="ck-step-num">3</span>
                <CreditCard size={18} color="#a78bfa" />
                Payment &amp; Escrow Method
              </h2>
            </div>

            <div className="ck-option-grid">
              {PAYMENT_OPTIONS.map((method) => {
                const Icon = method.icon;
                const selected = paymentMethod === method.id;
                return (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => setPaymentMethod(method.id)}
                    className={`ck-option-card ${selected ? 'selected-purple' : ''}`}
                    title={`Select ${method.title}`}
                  >
                    <div className="ck-option-top">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Icon size={17} color={selected ? '#c4b5fd' : 'var(--text-muted)'} />
                        {method.title}
                      </span>
                      {selected && <CheckCircle2 size={17} color="#a78bfa" />}
                    </div>
                    <p className="ck-option-desc">{method.desc}</p>
                    <span className="ck-option-rate" style={{ color: '#c4b5fd' }}>
                      {method.badge}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: Sticky Summary */}
        <aside className="ck-summary">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0, color: 'var(--text-main)' }}>
              Order Summary
            </h2>
            <span className="ck-tag green">
              <Sparkles size={11} /> Live Quote
            </span>
          </div>

          <div className="ck-summary-rows">
            <div className="ck-summary-row">
              <span>
                Produce ({activeQuote?.quantity ?? quantity} MT × GHS {product.price.toLocaleString()})
              </span>
              <strong>GHS {subtotal.toLocaleString()}</strong>
            </div>
            <div className="ck-summary-row">
              <span>Logistics ({logisticsPartner || 'Not selected'})</span>
              <strong>
                {!deliveryValid
                  ? 'Select options'
                  : isQuoting
                    ? 'Calculating...'
                    : `GHS ${deliveryCost.toLocaleString()}`}
              </strong>
            </div>
            {isRecurring && (
              <div className="ck-summary-row">
                <span>Schedule</span>
                <strong>{recurringInterval === 'WEEKLY' ? 'Weekly' : 'Monthly'}</strong>
              </div>
            )}
            <div className="ck-summary-row">
              <span>Payment Protection</span>
              <strong style={{ color: paymentMethod === 'ESCROW' ? '#6ee7b7' : 'var(--text-muted)' }}>
                {paymentMethod === 'ESCROW' ? 'Escrow Protected' : 'Offline — No FarmLink Hold'}
              </strong>
            </div>
          </div>

          <div className="ck-total-row">
            <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>Total Due</span>
            <span className="ck-total-val">GHS {grandTotal.toLocaleString()}</span>
          </div>

          <button
            type="button"
            className="btn-primary"
            style={{ width: '100%', padding: '0.95rem 1.25rem', gap: '0.5rem', fontSize: '1rem' }}
            onClick={handleCheckout}
            disabled={!canPlaceOrder}
            title={paymentMethod === 'ESCROW' ? 'Place Escrow Order' : 'Place Order'}
          >
            <ShieldCheck size={19} />
            {isSubmitting
              ? 'Securing Transaction...'
              : !isAuthenticated
                ? 'Sign in to Checkout'
                : 'Authorize & Place Order'}
          </button>

          {!paymentValid && isAuthenticated && user?.role === 'CUSTOMER' && (
            <p style={{ marginTop: '0.65rem', textAlign: 'center', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Select a payment method in Step 3 to place your order.
            </p>
          )}

          <div className="ck-trust-list">
            <div className="ck-trust-item">
              <ShieldCheck size={14} color={paymentMethod === 'ESCROW' ? '#10b981' : 'var(--text-muted)'} />
              {paymentMethod === 'ESCROW'
                ? 'Funds stay in escrow until you confirm delivery.'
                : 'Payment handled directly with farmer — FarmLink does not hold funds.'}
            </div>
            <div className="ck-trust-item">
              <Truck size={14} color="#3b82f6" />
              Driver-reported location updates on the Orders page.
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function CheckoutPage({ params }: { params: Promise<{ productId: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="ck-page">
          <div className="ck-card" style={{ padding: '4rem 2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            Loading Secure Checkout...
          </div>
        </div>
      }
    >
      <CheckoutContent params={params} />
    </Suspense>
  );
}
