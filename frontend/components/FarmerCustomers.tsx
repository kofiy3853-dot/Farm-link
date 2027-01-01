'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
    Users, Search, RefreshCw, MessageSquare, ChevronDown, ChevronUp,
    ShieldCheck, Mail, Phone, MapPin, Package, AlertCircle,
} from 'lucide-react';
import api from '@/lib/api';

interface CustomerOrder {
    id: string;
    product: { id: string; name: string; price: number };
    quantity: number;
    totalprice: number;
    paymentMethod: string;
    paymentStatus: string;
    status: string;
    deliveryRegion: string | null;
    createdAt: string;
}

interface CustomerRecord {
    isSelf: boolean;
    profile: {
        id: string;
        name: string;
        email: string;
        phone: string | null;
        avatarUrl: string | null;
        businessName: string | null;
        industryType: string | null;
        region: string | null;
        district: string | null;
        isVerified: boolean;
        createdAt: string;
    };
    orders: CustomerOrder[];
    summary: {
        totalOrders: number;
        activeOrders: number;
        completedOrders: number;
        cancelledOrders: number;
        disputedOrders: number;
        orderValueExclCancelled: number;
        completedOrderValue: number;
        totalQuantity: number;
        distinctProducts: number;
        firstOrderAt: string;
        lastOrderAt: string;
    };
    productBreakdown: Array<{
        productId: string;
        productName: string;
        orderCount: number;
        totalQuantity: number;
        totalValue: number;
    }>;
}

interface CrmResponse {
    totalCustomers: number;
    matchingCustomers: number;
    totalOrders: number;
    truncated: boolean;
    customers: CustomerRecord[];
}

const STATUS_STYLE: Record<string, { bg: string; color: string }> = {
    pending: { bg: 'rgba(245,158,11,0.14)', color: '#fbbf24' },
    processing: { bg: 'rgba(59,130,246,0.14)', color: '#60a5fa' },
    packed: { bg: 'rgba(139,92,246,0.14)', color: '#c4b5fd' },
    shipped: { bg: 'rgba(6,182,212,0.14)', color: '#67e8f9' },
    delivered: { bg: 'rgba(16,185,129,0.14)', color: '#34d399' },
    completed: { bg: 'rgba(16,185,129,0.14)', color: '#34d399' },
    cancelled: { bg: 'rgba(239,68,68,0.14)', color: '#f87171' },
    disputed: { bg: 'rgba(249,115,22,0.14)', color: '#fb923c' },
};

const formatMoney = (value: number) =>
    `GHS ${value.toLocaleString('en-GH', { maximumFractionDigits: 2 })}`;

const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export default function FarmerCustomers() {
    const [data, setData] = useState<CrmResponse | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [query, setQuery] = useState('');
    const [appliedQuery, setAppliedQuery] = useState('');
    const [expanded, setExpanded] = useState<string | null>(null);

    const load = useCallback(async (q: string) => {
        setIsLoading(true);
        setError('');
        try {
            const res = await api.get<CrmResponse>('/crm/customers', { params: q ? { q } : {} });
            setData(res.data);
        } catch (err: any) { // eslint-disable-line @typescript-eslint/no-explicit-any
            setError(err?.response?.data?.error || 'Could not load customer records.');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void load(appliedQuery);
    }, [load, appliedQuery]);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        setAppliedQuery(query.trim());
    };

    const totals = data?.customers.reduce(
        (acc, c) => ({
            orderValue: acc.orderValue + c.summary.orderValueExclCancelled,
            completedValue: acc.completedValue + c.summary.completedOrderValue,
            activeOrders: acc.activeOrders + c.summary.activeOrders,
        }),
        { orderValue: 0, completedValue: 0, activeOrders: 0 }
    ) ?? { orderValue: 0, completedValue: 0, activeOrders: 0 };

    return (
        <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                <div>
                    <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-main)', margin: '0 0 0.35rem' }}>
                        Customers
                    </h1>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0, maxWidth: 720, lineHeight: 1.6 }}>
                        Buyers who have placed orders on your listings. Profiles and figures are derived only from real orders —
                        there are no imported contact lists, estimated credit scores, or seeded purchase histories.
                    </p>
                </div>
                <button type="button" className="btn-secondary" onClick={() => void load(appliedQuery)}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                    <RefreshCw size={14} /> Refresh
                </button>
            </div>

            {data && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: '0.9rem' }}>
                    {[
                        { label: 'Buyers', value: data.totalCustomers, sub: 'With at least one order' },
                        { label: 'Orders', value: data.totalOrders, sub: 'Across your listings' },
                        { label: 'Active orders', value: totals.activeOrders, sub: 'Pending → shipped' },
                        { label: 'Order value', value: formatMoney(totals.orderValue), sub: 'Excludes cancelled orders' },
                    ].map((stat) => (
                        <div key={stat.label} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '1.1rem' }}>
                            <p style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', margin: '0 0 0.45rem' }}>{stat.label}</p>
                            <p style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>{stat.value}</p>
                            <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', margin: '0.3rem 0 0' }}>{stat.sub}</p>
                        </div>
                    ))}
                </div>
            )}

            {data?.truncated && (
                <p style={{ fontSize: '0.78rem', color: '#fbbf24', margin: 0, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <AlertCircle size={14} /> Showing the most recent 1,000 orders; older purchases are not included in these totals.
                </p>
            )}

            {/* Search */}
            <form onSubmit={handleSearch} style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative', flex: '1 1 260px' }}>
                    <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input
                        className="input-field"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search by buyer name, business, email or region…"
                        style={{ paddingLeft: 36 }}
                        aria-label="Search customers"
                    />
                </div>
                <button type="submit" className="btn-primary" style={{ padding: '0.6rem 1.1rem' }}>Search</button>
                {appliedQuery && (
                    <button type="button" className="btn-secondary" onClick={() => { setQuery(''); setAppliedQuery(''); }}>
                        Clear
                    </button>
                )}
            </form>

            {error && (
                <div style={{ padding: '1rem', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: '12px', color: '#f87171', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <AlertCircle size={16} /> {error}
                </div>
            )}

            {isLoading ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>Loading customers…</p>
            ) : data && data.customers.length === 0 ? (
                <div style={{ padding: '2.5rem 1.5rem', textAlign: 'center', background: 'rgba(255,255,255,0.02)', border: '1px dashed rgba(255,255,255,0.14)', borderRadius: '16px' }}>
                    <Users size={30} style={{ margin: '0 auto 0.75rem', opacity: 0.35, display: 'block' }} color="var(--text-muted)" />
                    <p style={{ color: 'var(--text-main)', fontWeight: 700, margin: '0 0 0.35rem' }}>
                        {appliedQuery ? 'No matching customers' : 'No customers yet'}
                    </p>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.84rem', margin: 0 }}>
                        {appliedQuery
                            ? 'Try a different name, business, email or region.'
                            : 'Buyers appear here automatically after placing an order on one of your product listings.'}
                    </p>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {data?.customers.map((c) => {
                        const isOpen = expanded === c.profile.id;
                        const chatProductId = c.orders[0]?.product.id;
                        return (
                            <div key={c.profile.id} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', overflow: 'hidden' }}>
                                <div style={{ padding: '1.25rem 1.4rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                                            <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'rgba(16,185,129,0.14)', color: '#34d399', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1.05rem', flexShrink: 0 }}>
                                                {c.profile.name?.charAt(0) || 'B'}
                                            </div>
                                            <div>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                                                    <span style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)' }}>{c.profile.name}</span>
                                                    {c.profile.isVerified && (
                                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.68rem', fontWeight: 700, color: '#34d399', background: 'rgba(16,185,129,0.12)', padding: '0.15rem 0.5rem', borderRadius: 999 }}>
                                                            <ShieldCheck size={11} /> Verified
                                                        </span>
                                                    )}
                                                    {c.isSelf && (
                                                        <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#fbbf24', background: 'rgba(245,158,11,0.12)', padding: '0.15rem 0.5rem', borderRadius: 999 }}>
                                                            Same account as seller
                                                        </span>
                                                    )}
                                                </div>
                                                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0.2rem 0 0' }}>
                                                    {[c.profile.businessName, c.profile.industryType].filter(Boolean).join(' · ') || 'Buyer account'}
                                                </p>
                                            </div>
                                        </div>
                                        {chatProductId && (
                                            <Link href={`/messages?productId=${chatProductId}`}
                                                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', fontWeight: 600, color: '#34d399', textDecoration: 'none', padding: '0.45rem 0.75rem', border: '1px solid rgba(16,185,129,0.3)', borderRadius: '9px' }}>
                                                <MessageSquare size={13} /> Open chat
                                            </Link>
                                        )}
                                    </div>

                                    <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                                        {c.profile.email && <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}><Mail size={12} /> {c.profile.email}</span>}
                                        {c.profile.phone && <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}><Phone size={12} /> {c.profile.phone}</span>}
                                        {(c.profile.district || c.profile.region) && (
                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                                                <MapPin size={12} /> {[c.profile.district, c.profile.region].filter(Boolean).join(', ')}
                                            </span>
                                        )}
                                    </div>

                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))', gap: '0.65rem' }}>
                                        {[
                                            { label: 'Orders', value: c.summary.totalOrders },
                                            { label: 'Completed', value: c.summary.completedOrders },
                                            { label: 'Active', value: c.summary.activeOrders },
                                            { label: 'Distinct products', value: c.summary.distinctProducts },
                                            { label: 'Order value*', value: formatMoney(c.summary.orderValueExclCancelled) },
                                            { label: 'Last order', value: formatDate(c.summary.lastOrderAt) },
                                        ].map((item) => (
                                            <div key={item.label} style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '10px', padding: '0.65rem 0.8rem' }}>
                                                <p style={{ fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', margin: '0 0 0.2rem' }}>{item.label}</p>
                                                <p style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>{item.value}</p>
                                            </div>
                                        ))}
                                    </div>

                                    <button type="button" onClick={() => setExpanded(isOpen ? null : c.profile.id)}
                                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', alignSelf: 'flex-start', background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: 'var(--primary-color)', fontWeight: 700, fontSize: '0.8rem', fontFamily: 'inherit' }}>
                                        <Package size={14} /> {isOpen ? 'Hide order history' : `View order history (${c.orders.length})`}
                                        {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                                    </button>
                                </div>

                                {isOpen && (
                                    <div style={{ borderTop: '1px solid rgba(255,255,255,0.07)', padding: '1.1rem 1.4rem 1.35rem', background: 'rgba(0,0,0,0.12)' }}>
                                        <p style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', margin: '0 0 0.75rem' }}>
                                            Order history · {c.orders.length} order{c.orders.length === 1 ? '' : 's'}
                                        </p>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                                            {c.orders.map((order) => {
                                                const style = STATUS_STYLE[order.status] ?? { bg: 'rgba(255,255,255,0.06)', color: 'var(--text-muted)' };
                                                return (
                                                    <div key={order.id} style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap', padding: '0.75rem 0.9rem', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '10px' }}>
                                                        <div>
                                                            <p style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>{order.product.name}</p>
                                                            <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', margin: '0.25rem 0 0' }}>
                                                                {formatDate(order.createdAt)} · {order.quantity} MT · {order.deliveryRegion || 'Delivery region not set'}
                                                            </p>
                                                        </div>
                                                        <div style={{ textAlign: 'right' }}>
                                                            <p style={{ fontSize: '0.88rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>{formatMoney(order.totalprice)}</p>
                                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.4rem', marginTop: '0.3rem', flexWrap: 'wrap' }}>
                                                                <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '0.15rem 0.55rem', borderRadius: 999, background: style.bg, color: style.color, textTransform: 'capitalize' }}>{order.status}</span>
                                                                <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Payment: {order.paymentStatus}</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                        <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', margin: '0.8rem 0 0' }}>
                                            *Order value excludes cancelled orders. Payment status reflects recorded platform payments only; offline payments may still show as pending.
                                        </p>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
