/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
    Building2, FileCheck, ShieldCheck, CheckCircle, Clock,
    Star, TrendingUp, Package, Wallet, MessageSquare,
    Settings, Home, BarChart2, ChevronRight, AlertTriangle,
    ShoppingBag, Leaf, Menu, X, Truck, MapPin, Heart,
} from 'lucide-react';
import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import toast, { Toaster } from 'react-hot-toast';
import AnalyticsPanel from './AnalyticsPanel';
import { GHANA_REGIONS } from '@/lib/ghanaRegions';

/* ── sidebar tabs ──────────────────────────────────────────── */
const NAV_TABS = [
    { id: 'OVERVIEW',   label: 'Overview',    icon: Home      },
    { id: 'ANALYTICS',  label: 'Analytics',   icon: BarChart2 },
    { id: 'PROFILE',    label: 'Profile & KYC', icon: Settings },
];

/* ── small helpers ─────────────────────────────────────────── */
function SectionHead({ title, action }: { title: string; action?: React.ReactNode }) {
    return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
            <h2 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>{title}</h2>
            {action}
        </div>
    );
}

function TrustBar({ label, value, color }: { label: string; value: number | null; color: string }) {
    // `null` means the platform does not measure this yet — we show that
    // instead of inventing a percentage.
    const pct = value === null ? 0 : Math.min(Math.max(value, 0), 100);
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>{label}</span>
                <span style={{ fontWeight: 700, color: value === null ? 'var(--text-muted)' : color }}>
                    {value === null ? 'Not tracked' : `${value}%`}
                </span>
            </div>
            <div style={{ height: 6, borderRadius: '99px', background: 'rgba(255,255,255,0.08)' }}>
                <div style={{ width: `${pct}%`, height: '100%', borderRadius: '99px', background: color, transition: 'width 0.5s ease', opacity: value === null ? 0.25 : 1 }} />
            </div>
        </div>
    );
}

function QuickLinkCard({ href, icon: Icon, label, sub, color }: {
    href: string; icon: React.ElementType; label: string; sub: string; color: string;
}) {
    return (
        <Link href={href} style={{ textDecoration: 'none' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', padding: '0.9rem 1rem', borderRadius: '12px', background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)', cursor: 'pointer', transition: 'border-color 0.15s, background 0.15s' }}
                onMouseEnter={e => { const d = e.currentTarget as HTMLDivElement; d.style.borderColor = `${color}40`; d.style.background = `${color}08`; }}
                onMouseLeave={e => { const d = e.currentTarget as HTMLDivElement; d.style.borderColor = 'rgba(255,255,255,0.07)'; d.style.background = 'rgba(255,255,255,0.025)'; }}
            >
                <div style={{ width: 36, height: 36, borderRadius: '10px', background: `${color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon size={17} color={color} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontWeight: 700, fontSize: '0.85rem', margin: 0, color: 'var(--text-main)' }}>{label}</p>
                    <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', margin: 0 }}>{sub}</p>
                </div>
                <ChevronRight size={14} color="var(--text-muted)" />
            </div>
        </Link>
    );
}

/* ══════════════════════════════════════════════════════════════
   MAIN PAGE
══════════════════════════════════════════════════════════════ */
export default function BuyerDashboardPage() {
    const { user, isAuthenticated, isLoading: authLoading } = useAuthStore();
    const router = useRouter();

    const [activeTab,       setActiveTab]        = useState('OVERVIEW');
    const [sidebarOpen,     setSidebarOpen]      = useState(false);
    const [isSavingProfile, setIsSavingProfile]  = useState(false);
    const [walletBalance,   setWalletBalance]    = useState<number | null>(null);
    const [recentOrders,    setRecentOrders]     = useState<any[]>([]);
    const [profileDraft,    setProfileDraft]     = useState<Partial<{
        name: string; phone: string; businessName: string; industryType: string;
        region: string; district: string; community: string; businessLicense: string;
    }>>({});

    const profileData = {
        name:            profileDraft.name            ?? user?.name            ?? '',
        phone:           profileDraft.phone           ?? user?.phone           ?? '',
        businessName:    profileDraft.businessName    ?? user?.businessName    ?? '',
        industryType:    profileDraft.industryType    ?? user?.industryType    ?? 'Retailer',
        region:          profileDraft.region          ?? user?.region          ?? '',
        district:        profileDraft.district        ?? user?.district        ?? '',
        community:       profileDraft.community       ?? user?.community       ?? '',
        businessLicense: profileDraft.businessLicense ?? user?.businessLicense ?? '',
    };

    const setProfileData = (next: typeof profileData) => {
        setProfileDraft(next);
    };

    /* ── auth guard ── */
    useEffect(() => {
        if (authLoading) return;
        if (!isAuthenticated) { router.push('/login'); return; }
        if (user?.role === 'FARMER') { router.push('/dashboard'); return; }
        if (user?.role === 'ADMIN')  { router.push('/admin');     return; }
        if (user?.role === 'LOGISTICS') { router.push('/logistics-dashboard'); return; }
        if (user?.role === 'EXPERT') { router.push('/expert-dashboard'); return; }
        if (!user) return;

        let alive = true;
        Promise.allSettled([
            api.get('/wallet'),
            api.get('/orders/customer'),
        ]).then(([walletRes, ordersRes]) => {
            if (!alive) return;
            if (walletRes.status === 'fulfilled') {
                const w = walletRes.value.data;
                setWalletBalance((w.wallet ?? w)?.balance ?? null);
            }
            if (ordersRes.status === 'fulfilled') {
                const payload = ordersRes.value.data;
                const list = Array.isArray(payload) ? payload
                    : Array.isArray(payload?.orders) ? payload.orders
                    : Array.isArray(payload?.data)   ? payload.data : [];
                setRecentOrders(list.slice(0, 5));
            }
        }).catch(() => { /* silent — overview still renders */ });

        return () => { alive = false; };
    }, [authLoading, isAuthenticated, user, router]);

    const isLoading = authLoading;

    const handleSaveProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSavingProfile(true);
        try {
            const payload: any = { ...profileData };
            if (!payload.businessLicense) delete payload.businessLicense;
            await api.put('/users/profile', payload);
            const me = await api.get('/auth/me');
            useAuthStore.getState().login(me.data, localStorage.getItem('token') || '');
            toast.success('Profile updated!');
            if (profileData.businessLicense.length > 5 && !me.data?.isVerified) {
                toast.success('Business license submitted for KYC review.');
            }
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Failed to update profile');
        } finally {
            setIsSavingProfile(false);
        }
    };

    const STATUS_COLOR: Record<string, string> = {
        pending:    '#fbbf24', processing: '#3b82f6', packed:    '#0ea5e9',
        shipped:    '#8b5cf6', delivered:  '#10b981', completed: '#22c55e',
        cancelled:  '#ef4444', disputed:   '#f97316',
    };

    if (isLoading || authLoading) return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '0.75rem' }}>
            <Leaf size={28} color="var(--primary-color)" className="animate-pulse" />
            <span style={{ color: 'var(--text-muted)' }}>Loading buyer portal…</span>
        </div>
    );

    /* ════════════════════════════════════════════════════════════
       RENDER
    ════════════════════════════════════════════════════════════ */
    return (
        <div className="buyer-shell">
            <Toaster position="top-right" toastOptions={{ style: { background: '#1e2522', color: '#fff' } }} />

            <div
                className={`buyer-overlay ${sidebarOpen ? 'open' : ''}`}
                onClick={() => setSidebarOpen(false)}
                aria-hidden="true"
            />

            {/* ── SIDEBAR ── */}
            <aside className={`buyer-sidebar ${sidebarOpen ? 'open' : ''}`}>
                {/* Identity */}
                <div style={{ padding: '0 1.25rem 1.5rem', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
                        <div style={{ width: 40, height: 40, borderRadius: '12px', overflow: 'hidden', background: 'linear-gradient(135deg,#3b82f6,#2563eb)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1.1rem', color: '#fff', flexShrink: 0 }}>
                            {user?.avatarUrl
                                ? <img src={user.avatarUrl} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                : (user?.name?.charAt(0).toUpperCase() || 'B')
                            }
                        </div>
                        <div style={{ minWidth: 0 }}>
                            <p style={{ fontWeight: 700, fontSize: '0.82rem', margin: 0, lineHeight: 1.3, color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 130 }}>
                                {profileData.businessName || user?.name || 'My Business'}
                            </p>
                            <p style={{ fontSize: '0.68rem', margin: 0 }}>
                                {user?.isVerified
                                    ? <span style={{ color: '#10b981' }}>✓ Verified Buyer</span>
                                    : <span style={{ color: '#f59e0b' }}>⏳ Pending KYC</span>}
                            </p>
                        </div>
                    </div>
                    {sidebarOpen && (
                        <button
                            type="button"
                            onClick={() => setSidebarOpen(false)}
                            aria-label="Close menu"
                            style={{ background: 'rgba(255,255,255,0.06)', border: 'none', color: 'var(--text-muted)', width: 30, height: 30, borderRadius: 8, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                        >
                            <X size={15} />
                        </button>
                    )}
                </div>

                {/* Nav */}
                <nav style={{ padding: '1rem 0.75rem', display: 'flex', flexDirection: 'column', gap: '0.25rem', flex: 1 }}>
                    {NAV_TABS.map(tab => {
                        const Icon   = tab.icon;
                        const active = activeTab === tab.id;
                        return (
                            <button key={tab.id} onClick={() => { setActiveTab(tab.id); setSidebarOpen(false); }} style={{
                                display: 'flex', alignItems: 'center', gap: '0.65rem',
                                padding: '0.6rem 0.75rem', borderRadius: '10px', border: 'none',
                                cursor: 'pointer', fontSize: '0.875rem', fontWeight: active ? 700 : 500,
                                background: active ? 'rgba(59,130,246,0.12)' : 'transparent',
                                color: active ? '#60a5fa' : 'var(--text-muted)',
                                transition: 'all 0.15s', textAlign: 'left', width: '100%',
                            }}>
                                <Icon size={16} />
                                {tab.label}
                                {active && <ChevronRight size={12} style={{ marginLeft: 'auto' }} />}
                            </button>
                        );
                    })}
                </nav>

                {/* Quick actions */}
                <div style={{ padding: '0 0.75rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <Link href="/marketplace" style={{ textDecoration: 'none' }}>
                        <button className="btn-primary" style={{ width: '100%', gap: '0.5rem', fontSize: '0.85rem', padding: '0.65rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <ShoppingBag size={15} /> Browse Market
                        </button>
                    </Link>
                </div>
            </aside>

            {/* ── MAIN ── */}
            <div className="buyer-main-wrap">
                <div className="buyer-mobile-bar">
                    <button
                        type="button"
                        onClick={() => setSidebarOpen(true)}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.45rem 0.8rem', borderRadius: 10, border: '1px solid rgba(255,255,255,0.12)', background: 'rgba(255,255,255,0.04)', color: 'var(--text-main)', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer' }}
                    >
                        <Menu size={16} /> Menu
                    </button>
                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-main)' }}>
                        {NAV_TABS.find(t => t.id === activeTab)?.label || 'Buyer Portal'}
                    </span>
                </div>
                <main style={{ flex: 1, minWidth: 0, padding: 'clamp(1.5rem,3vw,2.5rem)', overflowX: 'hidden' }}>

                {/* ───── OVERVIEW ───── */}
                {activeTab === 'OVERVIEW' && (
                    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>

                        {/* Header */}
                        <div>
                            <h1 style={{ fontSize: '1.6rem', fontWeight: 800, margin: '0 0 0.25rem' }}>
                                Good day, {user?.name?.split(' ')[0]} 👋
                            </h1>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0 }}>
                                {profileData.businessName ? `${profileData.businessName} · ` : ''}{profileData.industryType || 'Buyer'} account
                            </p>
                        </div>

                        {/* Verification banner if not verified */}
                        {!user?.isVerified && (
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', padding: '1rem 1.25rem', borderRadius: '14px', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.25)' }}>
                                <AlertTriangle size={18} color="#f59e0b" style={{ marginTop: 2, flexShrink: 0 }} />
                                <div style={{ flex: 1 }}>
                                    <p style={{ fontWeight: 700, color: '#fbbf24', margin: '0 0 0.2rem', fontSize: '0.875rem' }}>KYC Verification Pending</p>
                                    <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0 }}>
                                        Add your business details and a document URL so an admin can review them. Verification does not change your order limits today — escrow is available to every buyer.
                                    </p>
                                </div>
                                <button onClick={() => setActiveTab('PROFILE')} style={{ flexShrink: 0, background: 'rgba(245,158,11,0.15)', border: '1px solid rgba(245,158,11,0.3)', color: '#f59e0b', cursor: 'pointer', borderRadius: '8px', padding: '5px 12px', fontSize: '0.75rem', fontWeight: 700 }}>
                                    Complete KYC
                                </button>
                            </div>
                        )}

                        {/* Stat row */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: '1rem' }}>
                            {[
                                { label: 'Wallet Balance',    value: walletBalance !== null ? `GH₵ ${walletBalance.toLocaleString('en-US',{minimumFractionDigits:2})}` : '—',  icon: Wallet,   color: '#10b981' },
                                { label: 'Recent Orders',     value: recentOrders.length,                                                                                         icon: Package,  color: '#3b82f6' },
                                { label: 'On-Time Payments',  value: 'Not tracked',                                                                                     icon: CheckCircle, color: '#22c55e' },
                                { label: 'Farmer Rating',     value: user?.rating && user.rating > 0 ? `${user.rating.toFixed(1)} ★` : '—',                                      icon: Star,     color: '#f59e0b' },
                            ].map(s => (
                                <div key={s.label} style={{ borderRadius: '14px', padding: '1.25rem', background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                        <span style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>{s.label}</span>
                                        <div style={{ width: 30, height: 30, borderRadius: '8px', background: `${s.color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            <s.icon size={15} color={s.color} />
                                        </div>
                                    </div>
                                    <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1 }}>{s.value}</div>
                                </div>
                            ))}
                        </div>

                        {/* Two-col: recent orders + trust metrics */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: '1.5rem', alignItems: 'start' }}>

                            {/* Recent orders */}
                            <div style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', padding: '1.5rem' }}>
                                <SectionHead title="Recent Orders" action={
                                    <Link href="/orders" style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.78rem', color: '#60a5fa', fontWeight: 600, textDecoration: 'none' }}>
                                        View all <ChevronRight size={12} />
                                    </Link>
                                } />
                                {recentOrders.length === 0 ? (
                                    <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-muted)' }}>
                                        <Package size={32} style={{ margin: '0 auto 0.75rem', opacity: 0.25 }} />
                                        <p style={{ fontSize: '0.875rem', margin: 0 }}>No orders yet.</p>
                                        <Link href="/marketplace" style={{ display: 'inline-block', marginTop: '0.75rem', fontSize: '0.78rem', color: 'var(--primary-color)', fontWeight: 600, textDecoration: 'none' }}>
                                            Browse marketplace →
                                        </Link>
                                    </div>
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                        {recentOrders.map(o => (
                                            <div key={o.id} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.65rem 0.75rem', borderRadius: '10px', background: 'rgba(255,255,255,0.02)' }}>
                                                <div style={{ width: 36, height: 36, borderRadius: '8px', overflow: 'hidden', background: 'rgba(59,130,246,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                    {o.product?.imageUrls?.[0]
                                                        ? <img src={o.product.imageUrls[0].replace('https://res.cloudinary.com', '/media')} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                        : <Package size={15} color="#3b82f6" />}
                                                </div>
                                                <div style={{ flex: 1, minWidth: 0 }}>
                                                    <p style={{ fontWeight: 600, fontSize: '0.825rem', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                        {o.product?.name ?? 'Unknown'}
                                                    </p>
                                                    <p style={{ fontSize: '0.68rem', color: 'var(--text-muted)', margin: 0 }}>{o.quantity} MT</p>
                                                </div>
                                                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                                    <p style={{ fontWeight: 700, fontSize: '0.825rem', color: 'var(--primary-color)', margin: 0 }}>
                                                        GH₵{(o.totalprice ?? 0).toFixed(0)}
                                                    </p>
                                                    <span style={{ fontSize: '0.62rem', fontWeight: 700, color: STATUS_COLOR[o.status] ?? 'var(--text-muted)', textTransform: 'capitalize' }}>{o.status}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Trust metrics + quick links */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                {/* Trust */}
                                <div style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                    <SectionHead title="Trust Score" />
                                    <TrustBar label="On-Time Payments" value={null} color="#10b981" />
                                    <TrustBar label="Farmer Rating" value={user?.rating && user.rating > 0 ? Math.round((user.rating / 5) * 100) : 0} color="#f59e0b" />
                                    <div style={{ padding: '0.75rem', borderRadius: '10px', background: user?.isVerified ? 'rgba(16,185,129,0.07)' : 'rgba(245,158,11,0.07)', border: `1px solid ${user?.isVerified ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.2)'}`, display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.78rem' }}>
                                        <ShieldCheck size={15} color={user?.isVerified ? '#10b981' : '#f59e0b'} />
                                        <span style={{ color: user?.isVerified ? '#6ee7b7' : '#fcd34d', fontWeight: 600 }}>
                                            {user?.isVerified ? 'KYC verified — your identity check is on file' : 'KYC not started — add your documents from the Profile tab'}
                                        </span>
                                    </div>
                                </div>

                                {/* Quick links */}
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                    <QuickLinkCard href="/orders"      icon={Package}       label="My Orders"      sub="Track & manage orders"     color="#3b82f6" />
                                    <QuickLinkCard href="/wishlist"    icon={Heart}         label="Saved Wishlist" sub="Cross-device saved produce" color="#ef4444" />
                                    <QuickLinkCard href="/logistics/deliveries" icon={Truck} label="My Deliveries" sub="Compare quotes & shipments" color="#10b981" />
                                    <QuickLinkCard href="/logistics/request" icon={MapPin} label="Request Transport" sub="Post standalone haulage" color="#34d399" />
                                    <QuickLinkCard href="/logistics/transporters" icon={Truck} label="Find a Transporter" sub="Browse verified carriers" color="#60a5fa" />
                                    <QuickLinkCard href="/wallet"      icon={Wallet}        label="Digital Wallet" sub="Balance, escrow & history"  color="#10b981" />
                                    <QuickLinkCard href="/messages"    icon={MessageSquare} label="Negotiations"   sub="Chat & counter-offers"      color="#8b5cf6" />
                                    <QuickLinkCard href="/marketplace" icon={TrendingUp}    label="Marketplace"    sub="Browse fresh listings"      color="#f59e0b" />
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* ───── ANALYTICS ───── */}
                {activeTab === 'ANALYTICS' && (
                    <div className="animate-fade-in">
                        <div style={{ marginBottom: '1.5rem' }}>
                            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>Procurement Analytics</h2>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', margin: '0.25rem 0 0' }}>30-day spend, order trends, and top commodities.</p>
                        </div>
                        <AnalyticsPanel />
                    </div>
                )}

                {/* ───── PROFILE & KYC ───── */}
                {activeTab === 'PROFILE' && (
                    <div className="animate-fade-in" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: '1.5rem', alignItems: 'start' }}>

                        {/* Profile form */}
                        <div style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                                <div>
                                    <h2 style={{ fontSize: '1rem', fontWeight: 700, margin: '0 0 0.2rem' }}>Business Profile &amp; KYC</h2>
                                    <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0 }}>This is what farmers and the platform see about you.</p>
                                </div>
                                <span style={{ padding: '4px 12px', borderRadius: '20px', fontSize: '0.72rem', fontWeight: 700, background: user?.isVerified ? 'rgba(16,185,129,0.1)' : 'rgba(245,158,11,0.1)', color: user?.isVerified ? '#10b981' : '#f59e0b', border: `1px solid ${user?.isVerified ? 'rgba(16,185,129,0.3)' : 'rgba(245,158,11,0.3)'}`, flexShrink: 0 }}>
                                    {user?.isVerified ? '✓ Verified' : '⏳ Pending'}
                                </span>
                            </div>

                            {!user?.isVerified && (
                                <div style={{ display: 'flex', gap: '0.65rem', padding: '0.85rem 1rem', borderRadius: '12px', background: 'rgba(245,158,11,0.07)', border: '1px solid rgba(245,158,11,0.2)' }}>
                                    <AlertTriangle size={16} color="#f59e0b" style={{ flexShrink: 0, marginTop: 1 }} />
                                    <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.6 }}>
                                        Fill in your business details and add your license URL. Verification helps other users see that your identity has been reviewed. It does not change escrow or payment limits.
                                    </p>
                                </div>
                            )}

                            <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                                        <label htmlFor="bd-name" style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Contact Name *</label>
                                        <input id="bd-name" type="text" required className="input-field" value={profileData.name} onChange={e => setProfileData({ ...profileData, name: e.target.value })} placeholder="e.g. Ama Serwaa" style={{ padding: '10px 12px', fontSize: '0.9rem' }} />
                                    </div>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                                        <label htmlFor="bd-phone" style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Phone *</label>
                                        <input id="bd-phone" type="tel" className="input-field" value={profileData.phone} onChange={e => setProfileData({ ...profileData, phone: e.target.value })} placeholder="024 123 4567" style={{ padding: '10px 12px', fontSize: '0.9rem' }} />
                                    </div>
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                                    <label htmlFor="bd-biz" style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Business / Buyer Name *</label>
                                    <input id="bd-biz" type="text" required className="input-field" value={profileData.businessName} onChange={e => setProfileData({ ...profileData, businessName: e.target.value })} placeholder="e.g. Fresh Foods Ltd" style={{ padding: '10px 12px', fontSize: '0.9rem' }} />
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                                        <label htmlFor="bd-industry" style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Buyer Type *</label>
                                        <select id="bd-industry" required className="input-field" value={profileData.industryType} onChange={e => setProfileData({ ...profileData, industryType: e.target.value })} style={{ padding: '10px 12px', fontSize: '0.9rem' }}>
                                            <option value="Retailer">Supermarket / Retailer</option>
                                            <option value="Restaurant">Restaurant / Hospitality</option>
                                            <option value="Processor">Agro-Processor</option>
                                            <option value="Exporter">Exporter</option>
                                            <option value="Wholesaler">Wholesaler / Distributor</option>
                                            <option value="Institution">Institution / NGO</option>
                                            <option value="Individual">Individual Buyer</option>
                                        </select>
                                    </div>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                                        <label htmlFor="bd-region" style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Region *</label>
                                        <select id="bd-region" required className="input-field" value={profileData.region} onChange={e => setProfileData({ ...profileData, region: e.target.value })} style={{ padding: '10px 12px', fontSize: '0.9rem' }}>
                                            <option value="">Select region</option>
                                            {GHANA_REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
                                        </select>
                                    </div>
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                                        <label htmlFor="bd-district" style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>District / Town *</label>
                                        <input id="bd-district" type="text" required className="input-field" value={profileData.district} onChange={e => setProfileData({ ...profileData, district: e.target.value })} placeholder="e.g. Accra Central" style={{ padding: '10px 12px', fontSize: '0.9rem' }} />
                                    </div>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                                        <label htmlFor="bd-community" style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Community / Landmark</label>
                                        <input id="bd-community" type="text" className="input-field" value={profileData.community} onChange={e => setProfileData({ ...profileData, community: e.target.value })} placeholder="Nearby landmark" style={{ padding: '10px 12px', fontSize: '0.9rem' }} />
                                    </div>
                                </div>

                                {/* KYC license */}
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                                    <label htmlFor="bd-license" style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                        <FileCheck size={12} color="var(--primary-color)" /> Business License URL
                                        <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(optional)</span>
                                    </label>
                                    <input id="bd-license" type="url" className="input-field" value={profileData.businessLicense} onChange={e => setProfileData({ ...profileData, businessLicense: e.target.value })} placeholder="https://drive.google.com/…" style={{ padding: '10px 12px', fontSize: '0.9rem' }} />
                                    <p style={{ fontSize: '0.68rem', color: 'var(--text-muted)', margin: 0 }}>
                                        Secure link to your registration / certificate for KYC audit.
                                    </p>
                                </div>

                                <button type="submit" className="btn-primary" disabled={isSavingProfile} style={{ alignSelf: 'flex-start', padding: '0.65rem 1.75rem', fontSize: '0.9rem' }}>
                                    {isSavingProfile ? 'Saving…' : 'Save Profile'}
                                </button>
                            </form>
                        </div>

                        {/* Trust sidebar */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {/* Trust metrics */}
                            <div style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
                                <p style={{ fontWeight: 700, fontSize: '0.875rem', margin: 0 }}>Buyer Trust Metrics</p>
                                <TrustBar label="On-Time Payment Rate" value={null} color="#10b981" />
                                <TrustBar label="Farmer Rating" value={user?.rating && user.rating > 0 ? Math.round((user.rating / 5) * 100) : 0} color="#f59e0b" />
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <Star size={14} color="#f59e0b" fill="#f59e0b" />
                                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                        Rating: <strong style={{ color: 'var(--text-main)' }}>{user?.rating && user.rating > 0 ? user.rating.toFixed(1) : 'No ratings yet'}</strong>
                                    </span>
                                </div>
                            </div>

                            {/* Escrow info */}
                            <div style={{ background: 'rgba(59,130,246,0.06)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: '16px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <ShieldCheck size={16} color="#3b82f6" />
                                    <p style={{ fontWeight: 700, fontSize: '0.875rem', margin: 0, color: '#93c5fd' }}>Escrow</p>
                                </div>
                                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.65 }}>
                                    Escrow works for every buyer today. Higher escrow limits and deferred payment options are not offered yet — identity verification is recorded but does not change your limits.
                                </p>
                                <div style={{ padding: '0.65rem 0.75rem', borderRadius: '9px', background: 'rgba(59,130,246,0.08)', fontSize: '0.78rem', fontWeight: 700, color: user?.isVerified ? '#10b981' : '#fbbf24' }}>
                                    Status: {user?.isVerified ? '✓ Identity verified' : '⚠ Not verified yet'}
                                </div>
                            </div>

                            {/* KYC checklist */}
                            <div style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                <p style={{ fontWeight: 700, fontSize: '0.875rem', margin: 0 }}>KYC Checklist</p>
                                {[
                                    { label: 'Business name set',         done: !!profileData.businessName  },
                                    { label: 'Phone number added',        done: !!profileData.phone         },
                                    { label: 'Region & district filled',  done: !!profileData.region && !!profileData.district },
                                    { label: 'Business license uploaded', done: !!profileData.businessLicense },
                                    { label: 'Admin verification',        done: !!user?.isVerified            },
                                ].map(item => (
                                    <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.78rem' }}>
                                        <div style={{ width: 18, height: 18, borderRadius: '50%', background: item.done ? 'rgba(16,185,129,0.15)' : 'rgba(255,255,255,0.05)', border: `1px solid ${item.done ? 'rgba(16,185,129,0.4)' : 'rgba(255,255,255,0.1)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                            {item.done && <CheckCircle size={11} color="#10b981" />}
                                        </div>
                                        <span style={{ color: item.done ? 'var(--text-main)' : 'var(--text-muted)', textDecoration: item.done ? 'none' : 'none' }}>{item.label}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </main>
            </div>
        </div>
    );
}
