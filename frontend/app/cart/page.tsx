'use client';

/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  Truck,
  ShieldCheck,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  MapPin,
  Landmark,
  Smartphone,
  Lock,
  Sparkles,
  Repeat,
} from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { useCartStore } from '@/lib/cartStore';
import { GHANA_REGIONS } from '@/lib/ghanaRegions';
import { formatCategory } from '@/lib/productCategories';
import { CategoryIllustration } from '@/components/AgriIllustrations';
import '../checkout/checkout.css';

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
    multiplier: 1.2,
  },
  {
    value: 'Third-Party Transporter',
    title: 'Third-Party Transporter',
    desc: 'Order dispatched to a third-party driver on FarmLink.',
    rateLabel: '0.9x partner rate',
    multiplier: 0.9,
  },
  {
    value: 'Self-Pickup',
    title: 'Self-Pickup',
    desc: 'Arrange your own truck and collect directly at the farm gate.',
    rateLabel: 'GHS 0 delivery',
    multiplier: 0,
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
    id: 'MOMO',
    title: 'Mobile Money / Direct Settlement',
    desc: 'Order recorded with PENDING payment status; payment arranged outside escrow hold.',
    badge: 'Direct Payment',
    icon: Smartphone,
  },
] as const;

function estimateItemDelivery(
  productRegion: string,
  deliveryRegion: string,
  logisticsPartner: string,
  quantity: number
): number {
  const opt = LOGISTICS_OPTIONS.find((o) => o.value === logisticsPartner);
  if (!opt || opt.multiplier === 0 || !deliveryRegion) return 0;
  const sameRegion =
    productRegion.trim().toLowerCase() === deliveryRegion.trim().toLowerCase();
  const baseRate = sameRegion ? 50 : 150;
  return Math.round(baseRate * quantity * opt.multiplier * 100) / 100;
}

export default function CartCheckoutPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuthStore();
  const {
    items,
    updateQuantity,
    removeItem,
    removeItemsByIds,
    clearCart,
  } = useCartStore();

  const [deliveryRegion, setDeliveryRegion] = useState<string>(
    () => (user?.region && (GHANA_REGIONS as readonly string[]).includes(user.region) ? user.region : 'Greater Accra Region')
  );
  const [logisticsPartner, setLogisticsPartner] = useState<string>('FarmLink Fleet');
  const [paymentMethod, setPaymentMethod] = useState<string>('ESCROW');
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringInterval, setRecurringInterval] = useState<'WEEKLY' | 'MONTHLY'>('WEEKLY');

  const [quotesByProductId, setQuotesByProductId] = useState<Record<string, OrderQuote>>({});
  const [quoteErrorsByProductId, setQuoteErrorsByProductId] = useState<Record<string, string>>({});
  const [isQuoting, setIsQuoting] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [needsWalletTopUp, setNeedsWalletTopUp] = useState(false);

  const canQuoteLive = Boolean(
    isAuthenticated &&
      user?.role === 'CUSTOMER' &&
      items.length > 0 &&
      deliveryRegion &&
      logisticsPartner
  );

  // Fetch live server-computed quotes for every item when signed in as buyer
  useEffect(() => {
    if (!canQuoteLive) return;

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setIsQuoting(true);
      const nextQuotes: Record<string, OrderQuote> = {};
      const nextErrors: Record<string, string> = {};

      await Promise.all(
        items.map(async (item) => {
          try {
            const { data } = await api.post<OrderQuote>('/orders/quote', {
              productId: item.productId,
              quantity: item.quantity,
              logisticsPartner,
              deliveryRegion,
            });
            nextQuotes[item.productId] = data;
          } catch (err: unknown) {
            const msg =
              (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
              'Could not verify live quote.';
            nextErrors[item.productId] = msg;
          }
        })
      );

      if (!cancelled) {
        setQuotesByProductId(nextQuotes);
        setQuoteErrorsByProductId(nextErrors);
        setIsQuoting(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [canQuoteLive, items, deliveryRegion, logisticsPartner]);

  const totals = useMemo(() => {
    let produceSubtotal = 0;
    let deliveryTotal = 0;
    let totalMT = 0;

    for (const item of items) {
      const liveQuote = canQuoteLive ? quotesByProductId[item.productId] : undefined;
      const itemSub = liveQuote?.subtotal ?? item.price * item.quantity;
      const itemDel =
        liveQuote?.deliveryCost ??
        estimateItemDelivery(item.region, deliveryRegion, logisticsPartner, item.quantity);

      produceSubtotal += itemSub;
      deliveryTotal += itemDel;
      totalMT += item.quantity;
    }

    return {
      produceSubtotal: Math.round(produceSubtotal * 100) / 100,
      deliveryTotal: Math.round(deliveryTotal * 100) / 100,
      grandTotal: Math.round((produceSubtotal + deliveryTotal) * 100) / 100,
      totalMT,
    };
  }, [items, canQuoteLive, quotesByProductId, deliveryRegion, logisticsPartner]);

  const hasQuoteBlockingErrors =
    canQuoteLive && Object.keys(quoteErrorsByProductId).length > 0;

  const canPlaceOrders =
    !authLoading &&
    isAuthenticated &&
    user?.role === 'CUSTOMER' &&
    items.length > 0 &&
    Boolean(deliveryRegion) &&
    Boolean(logisticsPartner) &&
    Boolean(paymentMethod) &&
    !isQuoting &&
    !hasQuoteBlockingErrors &&
    !isSubmitting;

  const handleCheckoutAll = async () => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    if (user?.role !== 'CUSTOMER') {
      setSubmitError('Only buyer accounts can place marketplace orders.');
      return;
    }
    if (items.length === 0) return;

    setIsSubmitting(true);
    setSubmitError('');
    setNeedsWalletTopUp(false);

    const succeededIds: string[] = [];
    let failedError = '';
    let walletShortage = false;

    for (const item of items) {
      try {
        await api.post('/orders', {
          productId: item.productId,
          quantity: item.quantity,
          deliveryRegion,
          logisticsPartner,
          paymentMethod,
          ...(isRecurring ? { isRecurring: true, recurringInterval } : {}),
        });
        succeededIds.push(item.productId);
      } catch (err: unknown) {
        const resp = (
          err as { response?: { status?: number; data?: { error?: string; code?: string } } }
        )?.response;
        const msg = resp?.data?.error || `Failed to place order for ${item.name}.`;
        const code = resp?.data?.code;
        walletShortage =
          resp?.status === 402 || code === 'INSUFFICIENT_FUNDS' || code === 'WALLET_MISSING';
        failedError = `${item.name}: ${msg}`;
        break;
      }
    }

    if (succeededIds.length > 0) {
      removeItemsByIds(succeededIds);
    }

    if (failedError) {
      setNeedsWalletTopUp(walletShortage);
      setSubmitError(
        succeededIds.length > 0
          ? `${succeededIds.length} order(s) placed; stopped on remaining item — ${failedError}`
          : failedError
      );
      setIsSubmitting(false);
      return;
    }

    toast.success(`Placed ${succeededIds.length} order${succeededIds.length === 1 ? '' : 's'}!`);
    router.push('/orders?success=true');
  };

  if (items.length === 0) {
    return (
      <div className="ck-page animate-fade-in">
        <Toaster position="top-right" toastOptions={{ style: { background: '#151a18', color: '#fff' } }} />
        <Link href="/marketplace" className="ck-breadcrumb">
          <ArrowLeft size={16} /> Back to Marketplace
        </Link>
        <div className="ck-card" style={{ padding: '4rem 2rem', textAlign: 'center', alignItems: 'center' }}>
          <ShoppingCart size={44} color="#10b981" style={{ margin: '0 auto 1rem', opacity: 0.7 }} />
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-main)', margin: '0 0 0.5rem' }}>
            Your Shopping Cart is Empty
          </h1>
          <p style={{ color: 'var(--text-muted)', maxWidth: 440, margin: '0 auto 1.5rem', lineHeight: 1.6 }}>
            Add produce from verified Ghanaian farmers across the marketplace and check out together in one multi-item flow.
          </p>
          <Link href="/marketplace" className="btn-primary" style={{ textDecoration: 'none' }}>
            Browse Marketplace
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="ck-page animate-fade-in">
      <Toaster position="top-right" toastOptions={{ style: { background: '#151a18', color: '#fff' } }} />

      <Link href="/marketplace" className="ck-breadcrumb">
        <ArrowLeft size={16} /> Continue Shopping in Marketplace
      </Link>

      <div className="ck-header">
        <div className="ck-title-wrap">
          <h1 className="ck-title">
            <ShoppingCart size={28} color="#10b981" />
            Multi-Item Produce Cart ({items.length})
          </h1>
          <p className="ck-subtitle">
            Review items from multiple listings, choose shared delivery &amp; escrow terms, and submit orders together with live server pricing.
          </p>
        </div>

        <button
          type="button"
          onClick={clearCart}
          className="btn-secondary"
          style={{ color: '#f87171', borderColor: 'rgba(239,68,68,0.3)' }}
        >
          <Trash2 size={15} /> Clear Cart
        </button>
      </div>

      {!authLoading && !isAuthenticated && (
        <div className="ck-alert warn">
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Lock size={16} />
            Sign in with a buyer account to verify live quotes and place your cart orders.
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
            You are signed in as <strong>{user?.role}</strong>. Multi-item checkout requires a buyer (CUSTOMER) account.
          </span>
        </div>
      )}

      {submitError && (
        <div className="ck-alert error">
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertCircle size={16} />
            {submitError}
          </span>
          {needsWalletTopUp && (
            <Link href="/wallet" className="btn-primary" style={{ padding: '7px 14px', fontSize: '0.82rem', flexShrink: 0 }}>
              Load Wallet Funds
            </Link>
          )}
        </div>
      )}

      <div className="ck-layout">
        <div className="ck-main">
          {/* Step 1: Cart Items */}
          <section className="ck-card">
            <div className="ck-card-head">
              <h2 className="ck-card-title">
                <span className="ck-step-num">1</span>
                <ShoppingCart size={18} color="var(--primary-color)" />
                Cart Items ({items.length})
              </h2>
              <span className="ck-tag green">{totals.totalMT} MT total</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              {items.map((item) => {
                const imgSrc = item.imageUrl?.replace('https://res.cloudinary.com', '/media');
                const liveQuote = canQuoteLive ? quotesByProductId[item.productId] : undefined;
                const itemQuoteErr = canQuoteLive ? quoteErrorsByProductId[item.productId] : undefined;
                const itemSub = liveQuote?.subtotal ?? item.price * item.quantity;
                const itemDel =
                  liveQuote?.deliveryCost ??
                  estimateItemDelivery(item.region, deliveryRegion, logisticsPartner, item.quantity);

                return (
                  <div
                    key={item.productId}
                    style={{
                      padding: '1rem',
                      borderRadius: 14,
                      background: 'rgba(255, 255, 255, 0.025)',
                      border: `1px solid ${itemQuoteErr ? 'rgba(239, 68, 68, 0.4)' : 'rgba(255, 255, 255, 0.08)'}`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.75rem',
                    }}
                  >
                    <div style={{ display: 'flex', gap: '0.9rem', alignItems: 'center', flexWrap: 'wrap' }}>
                      <div className="ck-thumb" style={{ width: 64, height: 64 }}>
                        {imgSrc ? (
                          <img src={imgSrc} alt={item.name} />
                        ) : (
                          <CategoryIllustration category={item.category} size={34} />
                        )}
                      </div>

                      <div style={{ flex: '1 1 200px', minWidth: 0 }}>
                        <Link
                          href={`/products/${item.productId}`}
                          style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-main)', textDecoration: 'none' }}
                        >
                          {item.name}
                        </Link>
                        <div className="ck-tags" style={{ marginTop: 4 }}>
                          {item.category && <span className="ck-tag">{formatCategory(item.category)}</span>}
                          <span className="ck-tag">
                            <MapPin size={11} /> {item.region}
                          </span>
                          {item.farmerName && <span className="ck-tag">{item.farmerName}</span>}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.productId)}
                        aria-label={`Remove ${item.name}`}
                        style={{
                          background: 'rgba(239, 68, 68, 0.1)',
                          border: '1px solid rgba(239, 68, 68, 0.25)',
                          color: '#f87171',
                          borderRadius: 8,
                          padding: '6px 10px',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          fontSize: '0.78rem',
                          fontWeight: 600,
                        }}
                      >
                        <Trash2 size={13} /> Remove
                      </button>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                        <button
                          type="button"
                          className="ck-qty-btn"
                          onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                          disabled={item.quantity <= item.minOrderQuantity}
                          aria-label={`Decrease ${item.name} quantity`}
                        >
                          <Minus size={14} />
                        </button>
                        <input
                          type="number"
                          className="input-field"
                          min={item.minOrderQuantity}
                          max={item.availableQuantity}
                          value={item.quantity}
                          onChange={(e) => updateQuantity(item.productId, Number(e.target.value))}
                          style={{ width: 82, textAlign: 'center', padding: '7px 8px', fontWeight: 700 }}
                          aria-label={`${item.name} quantity in MT`}
                        />
                        <button
                          type="button"
                          className="ck-qty-btn"
                          onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                          disabled={item.quantity >= item.availableQuantity}
                          aria-label={`Increase ${item.name} quantity`}
                        >
                          <Plus size={14} />
                        </button>
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          MT (Min {item.minOrderQuantity} / Max {item.availableQuantity})
                        </span>
                      </div>

                      <div style={{ textAlign: 'right' }}>
                        <strong style={{ fontSize: '1rem', color: 'var(--text-main)' }}>
                          GHS {itemSub.toLocaleString()}
                        </strong>
                        <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                          Delivery: GHS {itemDel.toLocaleString()}
                        </p>
                      </div>
                    </div>

                    {itemQuoteErr && (
                      <p style={{ margin: 0, color: '#f87171', fontSize: '0.8rem', fontWeight: 600 }}>
                        {itemQuoteErr}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="ck-recurring-row">
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600 }}>
                <input
                  type="checkbox"
                  checked={isRecurring}
                  onChange={(e) => setIsRecurring(e.target.checked)}
                  style={{ accentColor: 'var(--primary-color)', width: 16, height: 16 }}
                />
                <Repeat size={15} color="var(--primary-color)" />
                Schedule all cart items as recurring supply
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

          {/* Step 2: Shared Delivery & Logistics */}
          <section className="ck-card">
            <div className="ck-card-head">
              <h2 className="ck-card-title">
                <span className="ck-step-num">2</span>
                <Truck size={18} color="#3b82f6" />
                Delivery Region &amp; Logistics Partner
              </h2>
            </div>

            <div>
              <label htmlFor="cart-region" className="ck-field-label">Destination Region</label>
              <select
                id="cart-region"
                className="input-field"
                value={deliveryRegion}
                onChange={(e) => setDeliveryRegion(e.target.value)}
              >
                {GHANA_REGIONS.map((region) => (
                  <option key={region} value={region}>{region}</option>
                ))}
              </select>
            </div>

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
                  >
                    <div className="ck-option-top">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Icon size={17} color={selected ? '#c4b5fd' : 'var(--text-muted)'} />
                        {method.title}
                      </span>
                      {selected && <CheckCircle2 size={17} color="#a78bfa" />}
                    </div>
                    <p className="ck-option-desc">{method.desc}</p>
                    <span className="ck-option-rate" style={{ color: '#c4b5fd' }}>{method.badge}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Summary Sidebar */}
        <aside className="ck-summary">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0, color: 'var(--text-main)' }}>
              Cart Summary
            </h2>
            <span className="ck-tag green">
              <Sparkles size={11} /> {canQuoteLive ? 'Live Quotes' : 'Estimated'}
            </span>
          </div>

          <div className="ck-summary-rows">
            <div className="ck-summary-row">
              <span>Produce Subtotal ({items.length} items · {totals.totalMT} MT)</span>
              <strong>GHS {totals.produceSubtotal.toLocaleString()}</strong>
            </div>
            <div className="ck-summary-row">
              <span>Logistics ({logisticsPartner})</span>
              <strong>
                {isQuoting ? 'Calculating...' : `GHS ${totals.deliveryTotal.toLocaleString()}`}
              </strong>
            </div>
            <div className="ck-summary-row">
              <span>Payment Protection</span>
              <strong style={{ color: paymentMethod === 'ESCROW' ? '#6ee7b7' : 'var(--text-muted)' }}>
                {paymentMethod === 'ESCROW' ? 'Escrow Protected' : 'Direct / Non-Escrow'}
              </strong>
            </div>
          </div>

          <div className="ck-total-row">
            <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>Total Due</span>
            <span className="ck-total-val">GHS {totals.grandTotal.toLocaleString()}</span>
          </div>

          <button
            type="button"
            className="btn-primary"
            style={{ width: '100%', padding: '0.95rem 1.25rem', gap: '0.5rem', fontSize: '1rem' }}
            onClick={handleCheckoutAll}
            disabled={!canPlaceOrders}
          >
            <ShieldCheck size={19} />
            {isSubmitting
              ? 'Placing Cart Orders...'
              : !isAuthenticated
                ? 'Sign in to Checkout'
                : `Place ${items.length} Order${items.length === 1 ? '' : 's'}`}
          </button>

          <p style={{ margin: '0.75rem 0 0', fontSize: '0.76rem', color: 'var(--text-muted)', lineHeight: 1.55 }}>
            Each listing creates an individual supplier order so farmers and logistics drivers can track and fulfill each farm-gate pickup independently.
          </p>
        </aside>
      </div>
    </div>
  );
}
