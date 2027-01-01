/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useAuthStore } from '@/lib/store';
import { Truck, MapPin, Clock, Wallet, Navigation, User, ArrowRight, Package, ClipboardList } from 'lucide-react';
import Link from 'next/link';
import api from '@/lib/api';

const ROUTE_STATUS_COLORS: Record<string, string> = {
    DELIVERED: '#10b981',
    IN_TRANSIT: '#3b82f6',
    AT_PICKUP: '#f59e0b',
    ACCEPTED: '#60a5fa',
    PENDING: '#a78bfa',
    CANCELLED: '#ef4444',
};

export default function LogisticsDashboardHome() {
    const { user } = useAuthStore();
    const [balance, setBalance] = useState<number | null>(null);
    const [walletLoaded, setWalletLoaded] = useState(false);
    const [routes, setRoutes] = useState<any[]>([]);
    const [routesLoaded, setRoutesLoaded] = useState(false);
    const [routesError, setRoutesError] = useState(false);
    const [vehicleCount, setVehicleCount] = useState<number | null>(null);

    useEffect(() => {
        let alive = true;

        api.get('/wallet')
            .then((res) => {
                if (alive) setBalance(res.data?.wallet?.balance ?? res.data?.balance ?? null);
            })
            .catch(() => {
                if (alive) setBalance(null);
            })
            .finally(() => {
                if (alive) setWalletLoaded(true);
            });

        api.get('/logistics/me')
            .then((res) => {
                if (alive) {
                    setRoutes(Array.isArray(res.data) ? res.data : []);
                    setRoutesError(false);
                }
            })
            .catch(() => {
                if (alive) setRoutesError(true);
            })
            .finally(() => {
                if (alive) setRoutesLoaded(true);
            });

        api.get('/vehicles/me')
            .then((res) => {
                if (alive && Array.isArray(res.data)) {
                    setVehicleCount(res.data.length);
                }
            })
            .catch(() => {
                if (alive) setVehicleCount(null);
            });

        return () => { alive = false; };
    }, []);

    const totalRoutes = routes.length;
    const deliveredRoutes = routes.filter((r) => r.routeStatus === 'DELIVERED').length;
    const activeRoutes = routes.filter((r) => r.routeStatus !== 'DELIVERED' && r.routeStatus !== 'CANCELLED').length;
    const successRate = routesLoaded && !routesError && totalRoutes > 0
        ? Math.round((deliveredRoutes / totalRoutes) * 100)
        : null;

    const displayedFleetCount = vehicleCount !== null ? vehicleCount : (user?.fleetSize || 0);
    const fleetSub = vehicleCount !== null
        ? `${vehicleCount} registered vehicle${vehicleCount === 1 ? '' : 's'}`
        : 'Declared fleet size';

    const regions = Array.isArray(user?.serviceRegions) ? user.serviceRegions : [];
    const regionSub = regions.length > 0
        ? regions.slice(0, 2).join(', ') + (regions.length > 2 ? ` +${regions.length - 2}` : '')
        : 'No service regions set';

    const statCards = [
        {
            label: 'Fleet Size',
            value: String(displayedFleetCount),
            sub: fleetSub,
            icon: <Truck size={20} color="#10b981" />,
            bg: 'rgba(16,185,129,0.12)',
        },
        {
            label: 'Active Regions',
            value: String(regions.length),
            sub: regionSub,
            icon: <MapPin size={20} color="#60a5fa" />,
            bg: 'rgba(96,165,250,0.12)',
        },
        {
            label: 'Delivery Success',
            value: !routesLoaded ? '…' : successRate === null ? '—' : `${successRate}%`,
            sub: !routesLoaded ? 'Loading routes…'
                : routesError ? 'Could not load routes'
                : totalRoutes === 0 ? 'No routes assigned yet'
                : `${deliveredRoutes} of ${totalRoutes} routes delivered`,
            icon: <Clock size={20} color="#f59e0b" />,
            bg: 'rgba(245,158,11,0.12)',
        },
        {
            label: 'Wallet Balance',
            value: !walletLoaded ? '…' : balance === null ? '—' : `GH₵ ${balance.toFixed(2)}`,
            sub: !walletLoaded ? 'Loading wallet…' : balance === null ? 'Wallet unavailable' : 'Available funds',
            icon: <Wallet size={20} color="#a78bfa" />,
            bg: 'rgba(167,139,250,0.12)',
        },
    ];

    const statusBreakdown = [
        { label: 'Pending', value: routes.filter((r) => r.routeStatus === 'PENDING').length, color: '#a78bfa' },
        { label: 'Accepted', value: routes.filter((r) => r.routeStatus === 'ACCEPTED').length, color: '#60a5fa' },
        { label: 'At Pickup', value: routes.filter((r) => r.routeStatus === 'AT_PICKUP').length, color: '#f59e0b' },
        { label: 'In Transit', value: routes.filter((r) => r.routeStatus === 'IN_TRANSIT').length, color: '#3b82f6' },
        { label: 'Delivered', value: routes.filter((r) => r.routeStatus === 'DELIVERED').length, color: '#10b981' },
    ];

    return (
        <div className="logistics-page animate-fade-in">
            <section
                className="glass-card"
                style={{
                    padding: 'clamp(1.25rem, 3vw, 1.75rem)',
                    marginBottom: '1.75rem',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
                    gap: 'clamp(1.25rem, 3vw, 2rem)',
                    alignItems: 'center',
                    border: '1px solid rgba(16, 185, 129, 0.22)',
                }}
            >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                    <p className="logistics-eyebrow" style={{ color: '#34d399', margin: 0 }}>
                        Agricultural Transportation &amp; Delivery
                    </p>
                    <h1 className="logistics-title" style={{ margin: 0 }}>
                        Welcome back, {user?.name || 'Driver'}
                    </h1>
                    <p className="logistics-subtitle" style={{ margin: 0, maxWidth: 520, lineHeight: 1.6 }}>
                        Coordinate farm-to-market produce deliveries, respond to transport requests, and track every shipment from pickup confirmation to buyer receipt.
                    </p>
                    <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', paddingTop: '0.25rem' }}>
                        <Link
                            href="/logistics-dashboard/routes"
                            className="btn-primary"
                            style={{ gap: '0.5rem', textDecoration: 'none' }}
                        >
                            <Navigation size={16} /> Open Dispatch
                        </Link>
                        <Link
                            href="/logistics-dashboard/requests"
                            className="btn-secondary"
                            style={{ gap: '0.5rem', textDecoration: 'none' }}
                        >
                            <ClipboardList size={16} /> Transport Requests
                        </Link>
                    </div>
                </div>

                <div
                    style={{
                        position: 'relative',
                        width: '100%',
                        aspectRatio: '16 / 10',
                        borderRadius: 16,
                        overflow: 'hidden',
                        border: '1px solid rgba(16, 185, 129, 0.25)',
                        background: 'rgba(13, 17, 16, 0.5)',
                    }}
                >
                    <Image
                        src="/images/logistics-hero-truck.jpg"
                        alt="Agricultural produce delivery truck carrying maize sacks, tomato crates, and plantains across Ghana"
                        fill
                        priority
                        sizes="(max-width: 900px) 100vw, 480px"
                        style={{ objectFit: 'cover' }}
                    />
                </div>
            </section>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '1rem', marginBottom: '1.75rem' }}>
                {statCards.map((card) => (
                    <div key={card.label} className="glass-card" style={{ padding: '1.25rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{card.label}</span>
                            <div style={{ width: 40, height: 40, borderRadius: 12, background: card.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                {card.icon}
                            </div>
                        </div>
                        <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.1 }}>{card.value}</div>
                        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.5rem', marginBottom: 0 }}>{card.sub}</p>
                    </div>
                ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))', gap: '1.25rem', marginBottom: '1.5rem' }}>
                <div className="glass-card" style={{ padding: '1.6rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div style={{ width: 48, height: 48, borderRadius: 14, background: 'rgba(16,185,129,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Navigation size={22} color="#10b981" />
                    </div>
                    <div>
                        <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>Delivery Routes</h2>
                        <p style={{ color: 'var(--text-muted)', marginTop: '0.45rem', marginBottom: 0, lineHeight: 1.6, fontSize: '0.9rem' }}>
                            Claim open produce payloads, update pickup and transit statuses, and track dropoff coordinates.
                        </p>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: 'auto', paddingTop: '0.5rem', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                            <Package size={14} color="#10b981" />
                            {!routesLoaded ? 'Loading routes…' : `${activeRoutes} active route${activeRoutes === 1 ? '' : 's'}`}
                        </span>
                        <Link href="/logistics-dashboard/routes" style={{ marginLeft: 'auto', color: '#10b981', fontWeight: 700, fontSize: '0.88rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                            View dispatch routes <ArrowRight size={15} />
                        </Link>
                    </div>
                </div>

                <div className="glass-card" style={{ padding: '1.6rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div style={{ width: 48, height: 48, borderRadius: 14, background: 'rgba(96,165,250,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <User size={22} color="#60a5fa" />
                    </div>
                    <div>
                        <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>Company Profile</h2>
                        <p style={{ color: 'var(--text-muted)', marginTop: '0.45rem', marginBottom: 0, lineHeight: 1.6, fontSize: '0.9rem' }}>
                            Update your vehicle types, contact details, and service regions so you receive matching dispatches.
                        </p>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: 'auto', paddingTop: '0.5rem', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '0.8rem', color: user?.isVerified ? '#10b981' : '#f59e0b' }}>
                            {user?.isVerified ? 'Verified logistics partner' : 'Verification pending'}
                        </span>
                        <Link href="/logistics-dashboard/profile" style={{ marginLeft: 'auto', color: '#60a5fa', fontWeight: 700, fontSize: '0.88rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                            Manage profile <ArrowRight size={15} />
                        </Link>
                    </div>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '1.25rem' }}>
                <div className="glass-card" style={{ padding: '1.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', gap: '1rem', flexWrap: 'wrap' }}>
                        <div>
                            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>Recent Routes</h2>
                            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: '0.25rem 0 0' }}>Your latest assigned delivery routes.</p>
                        </div>
                        <Link href="/logistics-dashboard/routes" style={{ fontSize: '0.82rem', color: '#a78bfa', fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                            Manage routes <ArrowRight size={14} />
                        </Link>
                    </div>

                    {!routesLoaded ? (
                        <p style={{ color: 'var(--text-muted)', margin: 0 }}>Loading recent routes…</p>
                    ) : routesError ? (
                        <p style={{ color: '#f87171', margin: 0 }}>Could not load routes right now.</p>
                    ) : routes.length === 0 ? (
                        <div style={{ padding: '1.5rem 0.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                            <Package size={28} style={{ margin: '0 auto 0.6rem', opacity: 0.35, display: 'block' }} />
                            <p style={{ margin: 0 }}>No routes assigned yet. Accept an open payload in Dispatch Routes.</p>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                            {routes.slice(0, 5).map((route) => {
                                const status = route.routeStatus || 'PENDING';
                                const color = ROUTE_STATUS_COLORS[status] || '#a78bfa';
                                return (
                                    <Link
                                        key={route.id}
                                        href="/logistics-dashboard/routes"
                                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', padding: '0.9rem 0', borderBottom: '1px solid rgba(255,255,255,0.05)', flexWrap: 'wrap', textDecoration: 'none' }}
                                    >
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', minWidth: 0, flex: '1 1 180px' }}>
                                            <div style={{ width: 38, height: 38, borderRadius: 10, background: `${color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                <Truck size={17} color={color} />
                                            </div>
                                            <div style={{ minWidth: 0 }}>
                                                <p style={{ margin: 0, fontWeight: 600, color: 'var(--text-main)', fontSize: '0.9rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                    {route.order?.product?.name || 'Delivery'} <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>#{String(route.orderId || '').slice(0, 8)}</span>
                                                </p>
                                                <p style={{ margin: '0.15rem 0 0', fontSize: '0.76rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                    {route.pickupLocation || 'Pickup'} → {route.dropoffLocation || 'Dropoff'}
                                                </p>
                                            </div>
                                        </div>
                                        <span style={{ padding: '0.25rem 0.6rem', borderRadius: 999, fontSize: '0.68rem', fontWeight: 800, background: `${color}18`, color, flexShrink: 0 }}>
                                            {status.replace('_', ' ')}
                                        </span>
                                    </Link>
                                );
                            })}
                        </div>
                    )}
                </div>

                <div className="glass-card" style={{ padding: '1.5rem' }}>
                    <div style={{ marginBottom: '1.25rem' }}>
                        <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>Route Status</h2>
                        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: '0.25rem 0 0' }}>A quick view of your dispatch workload.</p>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                        {statusBreakdown.map((s) => {
                            const pct = totalRoutes > 0 ? Math.round((s.value / totalRoutes) * 100) : 0;
                            return (
                                <div key={s.label}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem', gap: '0.75rem' }}>
                                        <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{s.label}</span>
                                        <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-main)' }}>{s.value}</span>
                                    </div>
                                    <div style={{ height: 8, borderRadius: 999, background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
                                        <div style={{ width: `${pct}%`, height: '100%', borderRadius: 999, background: s.color, transition: 'width 0.3s ease' }} />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total routes</span>
                        <span style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text-main)' }}>{totalRoutes}</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
