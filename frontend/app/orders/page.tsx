/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { Suspense, useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
    Package, Leaf, MapPin, Truck, Download, FileCheck,
    CheckCircle, XCircle, Clock, RefreshCw, AlertTriangle,
    ChevronDown, ChevronUp, ShieldAlert, X, Filter,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import api, { SOCKET_URL } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { fetchMyDeliveries } from '@/lib/logistics/api';
import type { DeliveryRequest } from '@/lib/logistics/types';
import toast, { Toaster } from 'react-hot-toast';

const DeliveryMap = dynamic(() => import('@/components/DeliveryMap'), {
    ssr: false,
    loading: () => (
        <div style={{ height: '100%', width: '100%', borderRadius: '12px', background: 'rgba(255,255,255,0.03)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Loading map…
        </div>
    ),
});

/* ── helpers ─────────────────────────────────────────────────── */
const STATUS_META: Record<string, { label: string; color: string; bg: string }> = {
    pending:    { label: 'Pending',    color: '#fbbf24', bg: 'rgba(251,191,36,0.12)'  },
    processing: { label: 'Processing', color: '#3b82f6', bg: 'rgba(59,130,246,0.12)'  },
    packed:     { label: 'Packed',     color: '#0ea5e9', bg: 'rgba(14,165,233,0.12)'  },
    shipped:    { label: 'In Transit', color: '#8b5cf6', bg: 'rgba(139,92,246,0.12)'  },
    delivered:  { label: 'Delivered',  color: '#10b981', bg: 'rgba(16,185,129,0.12)'  },
    completed:  { label: 'Completed',  color: '#22c55e', bg: 'rgba(34,197,94,0.12)'   },
    cancelled:  { label: 'Cancelled',  color: '#ef4444', bg: 'rgba(239,68,68,0.12)'   },
    disputed:   { label: 'Disputed',   color: '#f97316', bg: 'rgba(249,115,22,0.12)'  },
};

function StatusBadge({ status }: { status: string }) {
    const m = STATUS_META[status?.toLowerCase()] ?? { label: status, color: 'var(--text-muted)', bg: 'rgba(255,255,255,0.06)' };
    return (
        <span style={{ padding: '4px 12px', borderRadius: '20px', fontSize: '0.72rem', fontWeight: 700, background: m.bg, color: m.color, border: `1px solid ${m.color}30`, textTransform: 'capitalize', whiteSpace: 'nowrap' }}>
            {m.label}
        </span>
    );
}

function InfoRow({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
            <span style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)' }}>{label}</span>
            <span style={{ fontSize: '0.9rem', fontWeight: 600, color: accent ? 'var(--primary-color)' : 'var(--text-main)' }}>{value}</span>
        </div>
    );
}

/* ── downloadable documents ────────────────────────────────────────
   Invoices and proof of delivery are generated from the real order
   record and saved as a standalone HTML file (opens in any browser,
   prints to PDF). These buttons previously showed a success toast
   while producing no document at all. */

const docEscape = (value: unknown): string =>
    String(value ?? '—').replace(/[&<>"']/g, (char) => {
        if (char === '&') return '&amp;';
        if (char === '<') return '&lt;';
        if (char === '>') return '&gt;';
        if (char === '"') return '&quot;';
        return '&#39;';
    });

const docMoney = (value: unknown): string =>
    `GH₵ ${(Number(value) || 0).toLocaleString('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const docDate = (value: unknown): string =>
    value ? new Date(String(value)).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' }) : '—';

function saveDocument(filename: string, body: string): void {
    const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${docEscape(filename)}</title>
<style>
  body { font-family: Georgia, 'Times New Roman', serif; color: #111; margin: 40px auto; max-width: 720px; line-height: 1.55; }
  h1 { font-size: 1.5rem; margin: 0 0 0.2rem; }
  h2 { font-size: 1rem; margin: 2rem 0 0.4rem; text-transform: uppercase; letter-spacing: 0.06em; color: #444; }
  .muted { color: #555; font-size: 0.9rem; }
  table { width: 100%; border-collapse: collapse; margin: 1.25rem 0; }
  th, td { text-align: left; padding: 0.55rem 0.4rem; border-bottom: 1px solid #ddd; font-size: 0.95rem; }
  th { font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.06em; color: #555; }
  .num { text-align: right; }
  .total td { font-weight: 700; border-top: 2px solid #111; border-bottom: none; font-size: 1.05rem; }
  .meta { display: flex; gap: 2rem; flex-wrap: wrap; margin-top: 1.25rem; font-size: 0.9rem; }
  .meta div { min-width: 160px; }
  .label { display: block; font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.06em; color: #666; }
  .note { margin-top: 1.75rem; padding: 0.85rem; background: #f6f6f6; border-left: 3px solid #999; font-size: 0.85rem; }
</style>
</head>
<body>${body}</body>
</html>`;

    const blob = new Blob([page], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function buildInvoice(order: any, proforma: boolean): string {
    const unit = Number(order?.product?.price ?? 0);
    const qty = Number(order?.quantity ?? 0);
    const delivery = Number(order?.deliveryCost ?? 0);
    const subtotal = unit * qty;
    const total = Number(order?.totalprice) || subtotal + delivery;
    const ref = String(order?.id ?? '').slice(0, 12).toUpperCase();

    const rows = [
        ['Product', docEscape(order?.product?.name ?? 'Unknown product')],
        ['Quantity', `${qty} MT`],
        ['Unit price', docMoney(unit)],
        ['Subtotal', docMoney(subtotal)],
        ['Delivery', docMoney(delivery)],
    ];

    return `
<h1>${proforma ? 'Pro Forma Invoice' : 'Invoice'}</h1>
<p class="muted">FarmLink &bull; Order reference ${docEscape(ref)} &bull; Issued ${docDate(order?.createdAt)}</p>
<p class="muted">${proforma ? 'Estimate only — not a demand for payment. Amounts are confirmed when the order is placed.' : 'Generated from the order record held on FarmLink.'}</p>
<table>
  <tr><th>Item</th><th class="num">Detail</th></tr>
  ${rows.map(([k, v]) => `<tr><td>${k}</td><td class="num">${v}</td></tr>`).join('')}
  <tr class="total"><td>Total</td><td class="num">${docMoney(total)}</td></tr>
</table>
<div class="meta">
  <div><span class="label">Buyer</span>${docEscape(order?.customer?.name ?? '—')}</div>
  <div><span class="label">Seller</span>${docEscape(order?.product?.farmer?.name ?? '—')}</div>
  <div><span class="label">Payment method</span>${docEscape(order?.paymentMethod ?? '—')}</div>
  <div><span class="label">Payment status</span>${docEscape(order?.paymentStatus === 'PENDING' && order?.paymentMethod !== 'ESCROW' ? 'Not yet recorded (offline payment)' : (order?.paymentStatus ?? '—'))}</div>
  <div><span class="label">Order status</span>${docEscape(order?.status ?? '—')}</div>
  <div><span class="label">Delivery region</span>${docEscape(order?.deliveryRegion ?? '—')}</div>
</div>`;
}

function buildProofOfDelivery(order: any): string {
    const ref = String(order?.id ?? '').slice(0, 12).toUpperCase();
    return `
<h1>Proof of Delivery</h1>
<p class="muted">FarmLink &bull; Order reference ${docEscape(ref)}</p>
<table>
  <tr><td>Product</td><td>${docEscape(order?.product?.name ?? 'Unknown product')}</td></tr>
  <tr><td>Quantity delivered</td><td>${Number(order?.quantity ?? 0)} MT</td></tr>
  <tr><td>Buyer</td><td>${docEscape(order?.customer?.name ?? '—')}</td></tr>
  <tr><td>Seller</td><td>${docEscape(order?.product?.farmer?.name ?? '—')}</td></tr>
  <tr><td>Logistics partner</td><td>${docEscape(order?.logisticsPartner ?? '—')}</td></tr>
  <tr><td>Delivery region</td><td>${docEscape(order?.deliveryRegion ?? '—')}</td></tr>
  <tr><td>Status</td><td>${docEscape(order?.status ?? '—')}</td></tr>
  <tr><td>Last updated</td><td>${docDate(order?.updatedAt ?? order?.createdAt)}</td></tr>
  <tr><td>Payment status</td><td>${docEscape(order?.paymentStatus === 'PENDING' && order?.paymentMethod !== 'ESCROW' ? 'Not yet recorded (offline payment)' : (order?.paymentStatus ?? '—'))}</td></tr>
</table>
<p class="note">This receipt reflects the status recorded on FarmLink at the time of download. It is not a signed carrier document.</p>`;
}

/* ── main page ───────────────────────────────────────────────── */
function OrdersContent() {
    const [orders,         setOrders]         = useState<any[]>([]);
    const [isLoading,      setIsLoading]      = useState(true);
    const [busyOrderId,    setBusyOrderId]    = useState<string | null>(null);
    const [expandedId,     setExpandedId]     = useState<string | null>(null);
    const [trackingId,     setTrackingId]     = useState<string | null>(null);
    const [selectedPartner, setSelectedPartner] = useState<Record<string, string>>({});
    const [filter,         setFilter]         = useState('ALL');

    /* dispute */
    const [disputeOpen,    setDisputeOpen]    = useState(false);
    const [disputeOrderId, setDisputeOrderId] = useState<string | null>(null);
    const [disputeReason,  setDisputeReason]  = useState('');
    const [disputeEvidence,setDisputeEvidence]= useState('');
    const [disputeBusy,    setDisputeBusy]    = useState(false);

    const { user, isAuthenticated, isLoading: authLoading } = useAuthStore();
    const [logisticsRequests, setLogisticsRequests] = useState<DeliveryRequest[]>([]);
    const router = useRouter();
    const searchParams = useSearchParams();
    const isCheckoutSuccess = searchParams.get('success') === 'true';

    useEffect(() => {
        if (!isAuthenticated) return;
        let alive = true;
        fetchMyDeliveries()
            .then((data) => {
                if (alive) setLogisticsRequests(data.requests);
            })
            .catch(() => {
                /* transport linkage is optional decoration on this page */
            });
        return () => {
            alive = false;
        };
    }, [isAuthenticated]);

    const getOrdersEndpoint = useCallback((role?: string) => (
        role === 'FARMER' ? '/orders/farmer'
            : role === 'CUSTOMER' ? '/orders/customer'
            : '/orders'
    ), []);

    const extractOrders = (payload: any): any[] => (
        Array.isArray(payload) ? payload
            : Array.isArray(payload?.orders) ? payload.orders
            : Array.isArray(payload?.data) ? payload.data
            : []
    );

    const fetchOrders = useCallback(async () => {
        if (!user?.role || user.role === 'LOGISTICS') return;
        try {
            const res = await api.get(getOrdersEndpoint(user.role));
            setOrders(extractOrders(res.data));
        } catch {
            toast.error('Failed to load orders');
            setOrders([]);
        } finally {
            setIsLoading(false);
        }
    }, [getOrdersEndpoint, user?.role]);

    /* ── auth + load ── */
    useEffect(() => {
        if (authLoading) return;
        if (!isAuthenticated) {
            router.push('/login');
            return;
        }
        if (user?.role === 'LOGISTICS') {
            router.replace('/logistics-dashboard/routes');
            return;
        }

        let alive = true;
        api.get(getOrdersEndpoint(user?.role))
            .then((res) => {
                if (!alive) return;
                const list = extractOrders(res.data);
                setOrders(list);
                if (isCheckoutSuccess && list[0]?.id) {
                    setExpandedId(list[0].id);
                }
            })
            .catch(() => {
                if (!alive) return;
                toast.error('Failed to load orders');
                setOrders([]);
            })
            .finally(() => {
                if (alive) setIsLoading(false);
            });

        return () => { alive = false; };
    }, [isAuthenticated, authLoading, router, user?.role, getOrdersEndpoint, isCheckoutSuccess]);

    const updateStatus = async (orderId: string, status: string, logisticsPartner?: string, customToast?: string) => {
        setBusyOrderId(orderId);
        try {
            const res = await api.patch(`/orders/${orderId}/status`, { status, ...(logisticsPartner ? { logisticsPartner } : {}) });
            const updated = res.data;
            setOrders(prev => prev.map(o => o.id === orderId
                ? {
                    ...o,
                    status,
                    ...(updated?.paymentStatus ? { paymentStatus: updated.paymentStatus } : {}),
                    ...(updated?.logisticsPartner ? { logisticsPartner: updated.logisticsPartner } : {}),
                }
                : o));
            toast.success(customToast ?? 'Order updated');
        } catch (err: any) {
            toast.error(err.response?.data?.error || 'Failed to update order');
        } finally {
            setBusyOrderId(null);
        }
    };

    const handleDispatch = async (orderId: string) => {
        const partner = selectedPartner[orderId];
        if (!partner) { toast.error('Select a logistics partner first'); return; }
        await updateStatus(orderId, 'shipped', partner, `Dispatched via ${partner}`);
    };

    const submitDispute = async () => {
        if (!disputeOrderId || !disputeReason.trim()) return;
        setDisputeBusy(true);
        try {
            await api.post('/disputes', { orderId: disputeOrderId, reason: disputeReason, evidenceUrl: disputeEvidence || undefined });
            toast.success('Dispute raised. Admins will review shortly.');
            setDisputeOpen(false); setDisputeReason(''); setDisputeEvidence('');
            await fetchOrders();
        } catch (e: any) { toast.error(e.response?.data?.error || 'Failed to raise dispute'); }
        finally { setDisputeBusy(false); }
    };

    /* ── live truck tracking ── */
    useEffect(() => {
        if (!isAuthenticated || orders.length === 0) return;
        const trackable = orders.filter(o => ['shipped','delivered'].includes(o.status)).map(o => o.id);
        if (trackable.length === 0) return;

        let socket: any = null;
        void import('socket.io-client').then(({ io }) => {
            socket = io(SOCKET_URL, { auth: { token: localStorage.getItem('token') } });
            socket.on('connect', () => trackable.forEach((id: string) => socket.emit('joinRoom', id)));
            socket.on('truck_location', (data: { lat: number; lng: number; routeId: string }) => {
                setOrders(prev => prev.map(o =>
                    o.delivery?.id === data.routeId
                        ? { ...o, delivery: { ...o.delivery, currentLat: data.lat, currentLng: data.lng } }
                        : o
                ));
            });
        }).catch(console.error);

        return () => { socket?.disconnect(); socket = null; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isAuthenticated, orders.length]);

    /* ── derived ── */
    const isFarmer   = user?.role === 'FARMER';
    const safeOrders = Array.isArray(orders) ? orders : [];

    const FILTER_TABS = ['ALL', 'pending', 'processing', 'packed', 'shipped', 'delivered', 'completed', 'cancelled'];
    const filtered    = filter === 'ALL' ? safeOrders : safeOrders.filter(o => o.status === filter);

    /* summary counts */
    const counts = {
        pending:   safeOrders.filter(o => o.status === 'pending').length,
        active:    safeOrders.filter(o => ['processing','packed','shipped'].includes(o.status)).length,
        completed: safeOrders.filter(o => ['completed','delivered'].includes(o.status)).length,
    };

    /* ── loading ── */
    if (isLoading || authLoading) return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '0.75rem' }}>
            <Leaf size={28} color="var(--primary-color)" className="animate-pulse" />
            <span style={{ color: 'var(--text-muted)' }}>Loading orders…</span>
        </div>
    );

    /* ════════════════════════════════════════════════════════════
       RENDER
    ════════════════════════════════════════════════════════════ */
    return (
        <div style={{ padding: 'clamp(1.5rem,4vw,3rem) clamp(1.5rem,5vw,5rem)', maxWidth: 1000, margin: '0 auto', width: '100%' }}>
            <Toaster position="top-right" toastOptions={{ style: { background: '#1e2522', color: '#fff' } }} />

            {/* ── Header ── */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', marginBottom: '2rem' }}>
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.3rem' }}>
                        <div style={{ width: 36, height: 36, borderRadius: '10px', background: 'rgba(16,185,129,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Package size={18} color="var(--primary-color)" />
                        </div>
                        <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0 }}>
                            {isFarmer ? 'Incoming Orders' : 'My Orders'}
                        </h1>
                    </div>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', margin: 0 }}>
                        {safeOrders.length} order{safeOrders.length !== 1 ? 's' : ''} total
                    </p>
                </div>
                <button onClick={fetchOrders} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.55rem 1rem', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.1)', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 }}>
                    <RefreshCw size={14} /> Refresh
                </button>
            </div>

            {/* ── Checkout success notice ── */}
            {isCheckoutSuccess && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', padding: '0.9rem 1.15rem', borderRadius: '14px', marginBottom: '1.5rem', background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.35)', color: '#6ee7b7', fontSize: '0.9rem', fontWeight: 600 }}>
                    <CheckCircle size={18} />
                    <span>Order placed successfully! Your order details are shown below.</span>
                </div>
            )}

            {/* ── Summary stat cards ── */}
            {safeOrders.length > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '0.75rem', marginBottom: '1.75rem' }}>
                    {[
                        { label: 'Pending',   value: counts.pending,   color: '#fbbf24', icon: Clock },
                        { label: 'Active',    value: counts.active,    color: '#3b82f6', icon: Truck },
                        { label: 'Completed', value: counts.completed, color: '#10b981', icon: CheckCircle },
                    ].map(({ label, value, color, icon: Icon }) => (
                        <div key={label} style={{ borderRadius: '14px', padding: '1rem 1.25rem', background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <div style={{ width: 34, height: 34, borderRadius: '9px', background: `${color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                <Icon size={16} color={color} />
                            </div>
                            <div>
                                <p style={{ fontSize: '1.4rem', fontWeight: 800, margin: 0, lineHeight: 1, color }}>{value}</p>
                                <p style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', margin: 0 }}>{label}</p>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* ── Filter pills ── */}
            <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '1.5rem', overflowX: 'auto', paddingBottom: '0.25rem' }} className="hide-scrollbar">
                <Filter size={14} color="var(--text-muted)" style={{ flexShrink: 0, marginTop: 5 }} />
                {FILTER_TABS.map(f => (
                    <button key={f} onClick={() => setFilter(f)} style={{
                        padding: '5px 14px', borderRadius: '20px', border: 'none', cursor: 'pointer', whiteSpace: 'nowrap',
                        fontSize: '0.75rem', fontWeight: 700,
                        background: filter === f ? 'var(--primary-color)' : 'rgba(255,255,255,0.06)',
                        color:      filter === f ? '#fff' : 'var(--text-muted)',
                        transition: 'all 0.15s',
                    }}>
                        {f === 'ALL' ? 'All' : (STATUS_META[f]?.label ?? f)}
                        {f !== 'ALL' && safeOrders.filter(o => o.status === f).length > 0 && (
                            <span style={{ marginLeft: '0.35rem', background: filter === f ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.1)', padding: '1px 6px', borderRadius: '10px' }}>
                                {safeOrders.filter(o => o.status === f).length}
                            </span>
                        )}
                    </button>
                ))}
            </div>

            {/* ── Empty state ── */}
            {filtered.length === 0 && (
                <div style={{ textAlign: 'center', padding: '5rem 2rem', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.02)', borderRadius: '18px', border: '1px dashed rgba(255,255,255,0.1)' }}>
                    <Package size={44} style={{ margin: '0 auto 1rem', opacity: 0.25 }} />
                    <p style={{ margin: '0 0 0.5rem', fontWeight: 600, color: 'var(--text-main)' }}>No orders here</p>
                    <p style={{ margin: 0, fontSize: '0.875rem', marginBottom: filter === 'ALL' && !isFarmer ? '1rem' : 0 }}>
                        {filter !== 'ALL' ? `No ${STATUS_META[filter]?.label.toLowerCase() ?? filter} orders.` : isFarmer ? 'Buyers will appear here when they place orders.' : 'Head to the marketplace to place your first order.'}
                    </p>
                    {filter === 'ALL' && !isFarmer && (
                        <Link href="/marketplace" className="btn-primary" style={{ display: 'inline-flex', textDecoration: 'none', padding: '0.6rem 1.2rem', fontSize: '0.875rem' }}>
                            Browse Marketplace
                        </Link>
                    )}
                </div>
            )}

            {/* ── Order cards ── */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {filtered.map(order => {
                    const isExpanded = expandedId === order.id;
                    const isTracking = trackingId === order.id;

                    return (
                        <div key={order.id} style={{ borderRadius: '16px', border: '1px solid rgba(255,255,255,0.07)', background: 'rgba(255,255,255,0.02)', overflow: 'hidden', transition: 'border-color 0.15s' }}
                            onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.12)')}
                            onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)')}
                        >
                            {/* ── Card header (always visible) ── */}
                            <div
                                style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem 1.25rem', cursor: 'pointer' }}
                                onClick={() => setExpandedId(isExpanded ? null : order.id)}
                            >
                                {/* Product thumbnail */}
                                <div style={{ width: 48, height: 48, borderRadius: '10px', overflow: 'hidden', background: 'rgba(16,185,129,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                    {order.product?.imageUrls?.[0]
                                        ? <img src={order.product.imageUrls[0].replace('https://res.cloudinary.com', '/media')} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                        : <Leaf size={20} color="var(--primary-color)" />
                                    }
                                </div>

                                {/* Core info */}
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.15rem' }}>
                                        <span style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-main)' }}>
                                            {order.product?.name ?? 'Unknown Product'}
                                        </span>
                                        <StatusBadge status={order.status} />
                                    </div>
                                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }} suppressHydrationWarning>
                                        #{order.id?.slice(0, 8)} &bull; {order.quantity} MT &bull; {order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Just now'}
                                    </p>
                                </div>

                                {/* Price + expand toggle */}
                                <div style={{ textAlign: 'right', flexShrink: 0, display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                    <div>
                                        <p style={{ fontWeight: 800, color: 'var(--primary-color)', fontSize: '1rem', margin: 0 }}>
                                            GH₵ {(order.totalprice ?? order.quantity * (order.product?.price ?? 0)).toFixed(2)}
                                        </p>
                                        {order.paymentStatus && (
                                            <p style={{ fontSize: '0.65rem', color: 'var(--text-muted)', margin: 0, textTransform: 'uppercase' }}>{order.paymentStatus}</p>
                                        )}
                                    </div>
                                    <div style={{ color: 'var(--text-muted)' }}>
                                        {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                                    </div>
                                </div>
                            </div>

                            {/* ── Expanded body ── */}
                            {isExpanded && (
                                <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', padding: '1.25rem' }} className="animate-fade-in">

                                    {/* Detail grid */}
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
                                        <InfoRow label="Quantity"      value={`${order.quantity} MT`} />
                                        <InfoRow label="Unit Price"    value={`GH₵ ${order.product?.price?.toLocaleString() ?? '—'}/MT`} />
                                        <InfoRow label="Delivery Cost" value={`GH₵ ${(order.deliveryCost ?? 0).toFixed(2)}`} />
                                        <InfoRow label="Total"         value={`GH₵ ${(order.totalprice ?? 0).toFixed(2)}`} accent />
                                        {order.logisticsPartner && <InfoRow label="Logistics" value={order.logisticsPartner} />}
                                        {order.deliveryRegion   && <InfoRow label="Delivery Region" value={order.deliveryRegion} />}
                                        {order.paymentMethod    && <InfoRow label="Payment" value={order.paymentMethod} />}
                                    </div>

                                    {/* Live map & delivery route status */}
                                    {isTracking && order.delivery && (
                                        <div style={{ marginBottom: '1.25rem' }} className="animate-fade-in">
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', fontSize: '0.78rem', color: 'var(--text-muted)', flexWrap: 'wrap', gap: '0.5rem' }}>
                                                <span>
                                                    Route Status: <strong style={{ color: 'var(--text-main)' }}>{String(order.delivery.routeStatus || 'PENDING').replace('_', ' ')}</strong>
                                                </span>
                                                <span>
                                                    {order.delivery.pickupLocation} → {order.delivery.dropoffLocation}
                                                </span>
                                            </div>
                                            {order.delivery.currentLat || order.delivery.pickupLat || order.delivery.dropoffLat ? (
                                                <div style={{ height: 280, borderRadius: '12px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.08)' }}>
                                                    <DeliveryMap
                                                        pickupCoords={order.delivery.pickupLat ? [order.delivery.pickupLat, order.delivery.pickupLng] : undefined}
                                                        dropoffCoords={order.delivery.dropoffLat ? [order.delivery.dropoffLat, order.delivery.dropoffLng] : undefined}
                                                        currentLocation={order.delivery.currentLat ? [order.delivery.currentLat, order.delivery.currentLng] : undefined}
                                                    />
                                                </div>
                                            ) : (
                                                <div style={{ padding: '1.25rem', borderRadius: '12px', background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                                                    Waiting for live GPS coordinates from the assigned logistics driver.
                                                </div>
                                            )}
                                        </div>
                                    )}
                                    {isTracking && !order.delivery && (
                                        <div style={{ padding: '1rem', borderRadius: '12px', marginBottom: '1.25rem', background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                                            No delivery route attached to this order (Self-Pickup).
                                        </div>
                                    )}

                                    {/* ── Farmer action bar ── */}
                                    {isFarmer && (
                                        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                                            {order.status === 'pending' && (
                                                <>
                                                    <button disabled={busyOrderId === order.id} onClick={() => updateStatus(order.id, 'processing')} className="btn-primary" style={{ flex: 1, fontSize: '0.875rem', padding: '0.6rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', opacity: busyOrderId === order.id ? 0.6 : 1 }}>
                                                        <CheckCircle size={15} /> Accept Order
                                                    </button>
                                                    <button disabled={busyOrderId === order.id} onClick={() => updateStatus(order.id, 'cancelled')} className="btn-outline" style={{ flex: 1, fontSize: '0.875rem', padding: '0.6rem', color: '#ef4444', borderColor: 'rgba(239,68,68,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', opacity: busyOrderId === order.id ? 0.6 : 1 }}>
                                                        <XCircle size={15} /> Decline
                                                    </button>
                                                </>
                                            )}

                                            {order.status === 'processing' && (
                                                <button disabled={busyOrderId === order.id} onClick={() => updateStatus(order.id, 'packed')} className="btn-primary" style={{ flex: 1, fontSize: '0.875rem', padding: '0.6rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', opacity: busyOrderId === order.id ? 0.6 : 1 }}>
                                                    <Package size={15} /> Mark as Packed
                                                </button>
                                            )}

                                            {order.status === 'packed' && (
                                                <>
                                                    <select className="input-field" style={{ flex: 2, padding: '0.6rem 0.9rem', fontSize: '0.875rem' }}
                                                        value={selectedPartner[order.id] || order.logisticsPartner || ''}
                                                        onChange={e => setSelectedPartner(p => ({ ...p, [order.id]: e.target.value }))}
                                                        aria-label="Select logistics partner" title="Select logistics partner"
                                                    >
                                                        <option value="">Select logistics partner…</option>
                                                        <option value="FarmLink Fleet">FarmLink Fleet</option>
                                                        <option value="Third-Party Transporter">Third-Party Transporter</option>
                                                        <option value="Self-Pickup">Self-Pickup</option>
                                                    </select>
                                                    <button disabled={busyOrderId === order.id} onClick={() => handleDispatch(order.id)} className="btn-primary" style={{ flex: 1, fontSize: '0.875rem', padding: '0.6rem', background: '#8b5cf6', borderColor: '#8b5cf6', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', opacity: busyOrderId === order.id ? 0.6 : 1 }}>
                                                        <Truck size={15} /> Dispatch
                                                    </button>
                                                </>
                                            )}

                                            {order.status === 'shipped' && (
                                                <>
                                                    <div style={{ flex: 2, display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1rem', borderRadius: '10px', background: 'rgba(139,92,246,0.1)', border: '1px solid rgba(139,92,246,0.25)', fontSize: '0.85rem', fontWeight: 600, color: '#a78bfa' }}>
                                                        <Truck size={15} /> In Transit via {order.logisticsPartner || selectedPartner[order.id] || 'Fleet'}
                                                    </div>
                                                    <button disabled={busyOrderId === order.id} onClick={() => updateStatus(order.id, 'delivered')} className="btn-primary" style={{ flex: 1, fontSize: '0.875rem', padding: '0.6rem', background: '#10b981', borderColor: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', opacity: busyOrderId === order.id ? 0.6 : 1 }}>
                                                        <CheckCircle size={15} /> Confirm Delivery
                                                    </button>
                                                </>
                                            )}

                                            {order.status === 'delivered' && (
                                                <button disabled={busyOrderId === order.id} onClick={() => updateStatus(order.id, 'completed')} className="btn-primary" style={{ flex: 1, fontSize: '0.875rem', padding: '0.6rem', background: '#22c55e', borderColor: '#22c55e', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', opacity: busyOrderId === order.id ? 0.6 : 1 }}>
                                                    <CheckCircle size={15} /> Complete Order
                                                </button>
                                            )}

                                            {order.status === 'completed' && (
                                                <div style={{ flex: 1, textAlign: 'center', padding: '0.6rem', borderRadius: '10px', background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.2)', color: '#22c55e', fontWeight: 700, fontSize: '0.875rem' }}>
                                                    ✓ Order Fulfilled
                                                </div>
                                            )}

                                            {['pending','processing','packed','shipped','delivered'].includes(order.status) && (
                                                <button onClick={() => { setDisputeOrderId(order.id); setDisputeOpen(true); }}
                                                    style={{ padding: '0.6rem 1rem', borderRadius: '10px', border: '1px solid rgba(249,115,22,0.3)', background: 'transparent', color: '#f97316', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                                    <ShieldAlert size={15} /> Dispute
                                                </button>
                                            )}
                                        </div>
                                    )}

                                    {/* ── Buyer action bar ── */}
                                    {user?.role === 'CUSTOMER' && (
                                        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                                            {order.status === 'completed' ? (
                                                <>
                                                    <button onClick={() => { saveDocument(`farmlink-invoice-${String(order.id ?? '').slice(0, 8)}.html`, buildInvoice(order, false)); toast.success('Invoice downloaded'); }} className="btn-outline" style={{ flex: 1, fontSize: '0.875rem', padding: '0.6rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}>
                                                        <Download size={15} /> Download Invoice
                                                    </button>
                                                    <button onClick={() => { saveDocument(`farmlink-delivery-receipt-${String(order.id ?? '').slice(0, 8)}.html`, buildProofOfDelivery(order)); toast.success('Proof of delivery downloaded'); }} className="btn-outline" style={{ flex: 1, fontSize: '0.875rem', padding: '0.6rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', borderColor: 'rgba(16,185,129,0.3)', color: '#10b981' }}>
                                                        <FileCheck size={15} /> Proof of Delivery
                                                    </button>
                                                </>
                                            ) : (
                                                <>
                                                    <button onClick={() => { saveDocument(`farmlink-proforma-${String(order.id ?? '').slice(0, 8)}.html`, buildInvoice(order, true)); toast.success('Pro forma invoice downloaded'); }} className="btn-outline" style={{ flex: 1, fontSize: '0.875rem', padding: '0.6rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}>
                                                        <Download size={15} /> Pro Forma Invoice
                                                    </button>

                                                    {['shipped','delivered'].includes(order.status) && (
                                                        <button onClick={() => setTrackingId(isTracking ? null : order.id)}
                                                            style={{ flex: 1, fontSize: '0.875rem', padding: '0.6rem', borderRadius: '10px', border: '1px solid rgba(59,130,246,0.3)', background: isTracking ? 'rgba(59,130,246,0.15)' : 'rgba(59,130,246,0.08)', color: '#3b82f6', cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}>
                                                            <MapPin size={15} /> {isTracking ? 'Close Map' : 'Track Shipment'}
                                                        </button>
                                                    )}

                                                    {order.status === 'delivered' && (
                                                        <button disabled={busyOrderId === order.id} onClick={() => updateStatus(order.id, 'completed')} className="btn-primary" style={{ flex: 1, fontSize: '0.875rem', padding: '0.6rem', background: '#22c55e', borderColor: '#22c55e', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', opacity: busyOrderId === order.id ? 0.6 : 1 }}>
                                                            <CheckCircle size={15} /> Confirm Receipt &amp; Release Escrow
                                                        </button>
                                                    )}

                                                    {['pending','processing','packed','shipped','delivered','completed'].includes(order.status) && (
                                                        <button onClick={() => { setDisputeOrderId(order.id); setDisputeOpen(true); }}
                                                            style={{ padding: '0.6rem 1rem', borderRadius: '10px', border: '1px solid rgba(249,115,22,0.3)', background: 'transparent', color: '#f97316', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                                            <ShieldAlert size={15} /> Raise Dispute
                                                        </button>
                                                    )}
                                                </>
                                            )}
                                        </div>
                                    )}
                                    {/* ── Marketplace Transport Link ── */}
                                    <div style={{ marginTop: '0.85rem', paddingTop: '0.85rem', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                                        {(() => {
                                            const orderRef = `ORD-${String(order.id).slice(0, 8).toUpperCase()}`;
                                            const linkedReq = logisticsRequests.find(
                                                (r) =>
                                                    r.sourceOrderRef === orderRef ||
                                                    r.sourceOrderRef === order.id ||
                                                    (r.sourceOrderRef ?? '').includes(String(order.id).slice(0, 8))
                                            );
                                            if (linkedReq) {
                                                return (
                                                    <>
                                                        <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                                                            Linked Transport Request: <strong style={{ color: 'var(--text-main)' }}>{linkedReq.referenceNumber}</strong> ({linkedReq.status.replace('_', ' ')})
                                                        </span>
                                                        <Link href={`/logistics/deliveries/${linkedReq.id}`} style={{ color: '#34d399', fontSize: '0.82rem', fontWeight: 700, textDecoration: 'underline' }}>
                                                            Track &amp; Compare Quotations →
                                                        </Link>
                                                    </>
                                                );
                                            }
                                            return (
                                                <>
                                                    <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                                                        Arrange independent transport or compare carrier quotations using this order&apos;s details.
                                                    </span>
                                                    <Link href={`/logistics/request?orderId=${order.id}`} style={{ color: '#34d399', fontSize: '0.82rem', fontWeight: 700, textDecoration: 'underline' }}>
                                                        Request Transport Quotations →
                                                    </Link>
                                                </>
                                            );
                                        })()}
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* ════════════════════════════════════════════════════════
                DISPUTE MODAL
            ════════════════════════════════════════════════════════ */}
            {disputeOpen && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(6px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
                    <div style={{ background: '#161c1a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '20px', width: '100%', maxWidth: 480, padding: '2rem', position: 'relative' }} className="animate-fade-in">

                        <button onClick={() => { setDisputeOpen(false); setDisputeReason(''); setDisputeEvidence(''); }} title="Close" style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'rgba(255,255,255,0.05)', border: 'none', cursor: 'pointer', borderRadius: '8px', width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                            <X size={15} />
                        </button>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.5rem' }}>
                            <div style={{ width: 36, height: 36, borderRadius: '10px', background: 'rgba(249,115,22,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <ShieldAlert size={17} color="#f97316" />
                            </div>
                            <h2 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0, color: '#f97316' }}>Raise a Dispute</h2>
                        </div>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0 0 1.5rem' }}>
                            Order #{disputeOrderId?.slice(0, 8)} — FarmLink admins will review and mediate.
                        </p>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>Reason *</label>
                                <textarea className="input-field" rows={4} placeholder="Describe the issue (e.g. quality poor, items missing, wrong quantity…)" value={disputeReason} onChange={e => setDisputeReason(e.target.value)} style={{ padding: '10px 14px', fontSize: '0.875rem', resize: 'vertical' }} />
                                {disputeReason.length > 0 && disputeReason.length < 10 && (
                                    <span style={{ fontSize: '0.68rem', color: '#f97316' }}>Please add more detail (min 10 characters)</span>
                                )}
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>Evidence URL <span style={{ fontWeight: 400 }}>(optional)</span></label>
                                <input type="url" className="input-field" placeholder="https://link-to-photo-or-video.com" value={disputeEvidence} onChange={e => setDisputeEvidence(e.target.value)} style={{ padding: '10px 14px', fontSize: '0.875rem' }} />
                            </div>

                            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.25rem' }}>
                                <button onClick={() => { setDisputeOpen(false); setDisputeReason(''); setDisputeEvidence(''); }} className="btn-outline" style={{ flex: 1, fontSize: '0.9rem' }}>Cancel</button>
                                <button onClick={submitDispute} disabled={disputeBusy || disputeReason.trim().length < 10}
                                    style={{ flex: 1, padding: '0.6rem', borderRadius: '10px', border: 'none', background: disputeReason.trim().length >= 10 && !disputeBusy ? '#f97316' : 'rgba(249,115,22,0.3)', color: '#fff', cursor: disputeReason.trim().length >= 10 && !disputeBusy ? 'pointer' : 'not-allowed', fontWeight: 700, fontSize: '0.9rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}>
                                    {disputeBusy ? <RefreshCw size={15} className="animate-spin" /> : <ShieldAlert size={15} />}
                                    {disputeBusy ? 'Submitting…' : 'Submit Dispute'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default function OrdersPage() {
    return (
        <Suspense fallback={
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '0.75rem' }}>
                <Leaf size={28} color="var(--primary-color)" className="animate-pulse" />
                <span style={{ color: 'var(--text-muted)' }}>Loading orders…</span>
            </div>
        }>
            <OrdersContent />
        </Suspense>
    );
}
