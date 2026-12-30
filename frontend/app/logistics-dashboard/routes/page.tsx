/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useEffect, useState, useMemo, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { Package, Truck, Clock, MapPin, CheckCircle, Navigation, RefreshCw } from 'lucide-react';
import api from '@/lib/api';
import toast, { Toaster } from 'react-hot-toast';

interface DeliveryRoute {
    id: string;
    orderId: string;
    routeStatus: 'PENDING' | 'ACCEPTED' | 'AT_PICKUP' | 'IN_TRANSIT' | 'DELIVERED' | 'CANCELLED';
    pickupLocation: string;
    pickupLat?: number;
    pickupLng?: number;
    dropoffLocation: string;
    dropoffLat?: number;
    dropoffLng?: number;
    currentLat?: number;
    currentLng?: number;
    driverNotes?: string;
    createdAt: string;
    order?: {
        quantity?: number;
        totalprice?: number;
        product?: {
            name?: string;
            imageUrls?: string[];
            region?: string;
        };
        customer?: {
            name?: string;
        };
    };
}

interface VehicleOption {
    id: string;
    licensePlate: string;
    vehicleType: string;
    capacityMT: number;
    status: string;
}

const NEXT_STATUS: Record<string, { next: 'AT_PICKUP' | 'IN_TRANSIT' | 'DELIVERED'; label: string }> = {
    ACCEPTED:   { next: 'AT_PICKUP',  label: 'Mark At Pickup →' },
    AT_PICKUP:  { next: 'IN_TRANSIT', label: 'Start Transit →' },
    IN_TRANSIT: { next: 'DELIVERED',  label: 'Confirm Delivery ✓' },
};

const STATUS_COLORS: Record<string, string> = {
    DELIVERED:  '#10b981',
    IN_TRANSIT: '#3b82f6',
    AT_PICKUP:  '#f59e0b',
    ACCEPTED:   '#60a5fa',
    PENDING:    '#a78bfa',
    CANCELLED:  '#ef4444',
};

const DeliveryMap = dynamic(() => import('@/components/DeliveryMap'), {
    ssr: false,
    loading: () => (
        <div
            style={{
                height: '100%',
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'rgba(255,255,255,0.02)',
                color: 'var(--text-muted)',
                fontSize: '0.9rem',
                fontWeight: 500,
            }}
        >
            Loading Route Map…
        </div>
    ),
});

export default function ActiveRoutesPage() {
    const [availableRoutes, setAvailableRoutes] = useState<DeliveryRoute[]>([]);
    const [myRoutes, setMyRoutes] = useState<DeliveryRoute[]>([]);
    const [vehicles, setVehicles] = useState<VehicleOption[]>([]);
    const [selectedVehicles, setSelectedVehicles] = useState<Record<string, string>>({});
    const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
    const [routeFilter, setRouteFilter] = useState<'ACTIVE' | 'DELIVERED' | 'ALL'>('ACTIVE');
    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [busyRouteId, setBusyRouteId] = useState<string | null>(null);

    const fetchRoutes = useCallback(async (quiet = false) => {
        if (quiet) setIsRefreshing(true);
        try {
            const [availableRes, myRes, vehiclesRes] = await Promise.all([
                api.get('/logistics/available'),
                api.get('/logistics/me'),
                api.get('/vehicles/me').catch(() => ({ data: [] })),
            ]);
            setAvailableRoutes(Array.isArray(availableRes.data) ? availableRes.data : []);
            setMyRoutes(Array.isArray(myRes.data) ? myRes.data : []);
            const allVehicles: VehicleOption[] = Array.isArray(vehiclesRes.data) ? vehiclesRes.data : [];
            setVehicles(allVehicles.filter((v) => v.status === 'AVAILABLE'));
        } catch {
            toast.error('Failed to load delivery routes');
        } finally {
            setIsLoading(false);
            setIsRefreshing(false);
        }
    }, []);

    useEffect(() => {
        let alive = true;
        Promise.all([
            api.get('/logistics/available'),
            api.get('/logistics/me'),
            api.get('/vehicles/me').catch(() => ({ data: [] })),
        ])
            .then(([availableRes, myRes, vehiclesRes]) => {
                if (!alive) return;
                setAvailableRoutes(Array.isArray(availableRes.data) ? availableRes.data : []);
                setMyRoutes(Array.isArray(myRes.data) ? myRes.data : []);
                const allVehicles: VehicleOption[] = Array.isArray(vehiclesRes.data) ? vehiclesRes.data : [];
                setVehicles(allVehicles.filter((v) => v.status === 'AVAILABLE'));
            })
            .catch(() => {
                if (alive) toast.error('Failed to load delivery routes');
            })
            .finally(() => {
                if (alive) setIsLoading(false);
            });
        return () => { alive = false; };
    }, []);

    const filteredMyRoutes = useMemo(() => {
        if (routeFilter === 'ACTIVE') {
            return myRoutes.filter((r) => r.routeStatus !== 'DELIVERED' && r.routeStatus !== 'CANCELLED');
        }
        if (routeFilter === 'DELIVERED') {
            return myRoutes.filter((r) => r.routeStatus === 'DELIVERED');
        }
        return myRoutes;
    }, [myRoutes, routeFilter]);

    const selectedRoute = useMemo(
        () => filteredMyRoutes.find((r) => r.id === selectedRouteId) || filteredMyRoutes[0] || myRoutes[0],
        [filteredMyRoutes, myRoutes, selectedRouteId]
    );

    const activeCount = myRoutes.filter((r) => r.routeStatus !== 'DELIVERED' && r.routeStatus !== 'CANCELLED').length;

    const handleAcceptRoute = async (routeId: string) => {
        setBusyRouteId(routeId);
        try {
            const vehicleId = selectedVehicles[routeId];
            await api.post(`/logistics/${routeId}/accept`, vehicleId ? { vehicleId } : {});
            toast.success('Route accepted successfully!');
            await fetchRoutes(true);
            setSelectedRouteId(routeId);
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Failed to accept route');
        } finally {
            setBusyRouteId(null);
        }
    };

    const handleUpdateStatus = async (routeId: string, currentStatus: string) => {
        const transition = NEXT_STATUS[currentStatus];
        if (!transition) return;

        setBusyRouteId(routeId);
        try {
            await api.put(`/logistics/${routeId}/status`, { routeStatus: transition.next });
            toast.success(`Route status updated to ${transition.next.replace('_', ' ')}`);
            await fetchRoutes(true);
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Failed to update route status');
        } finally {
            setBusyRouteId(null);
        }
    };

    if (isLoading) {
        return (
            <div className="logistics-page" style={{ padding: '3rem', textAlign: 'center' }}>
                <div style={{ width: 40, height: 40, border: '4px solid rgba(139,92,246,0.2)', borderTopColor: '#8b5cf6', borderRadius: '50%', margin: '0 auto' }} className="animate-spin" />
                <p style={{ color: 'var(--text-muted)', marginTop: '1rem' }}>Loading dispatch routes…</p>
            </div>
        );
    }

    return (
        <div className="logistics-page animate-fade-in">
            <Toaster position="top-right" />

            <div className="logistics-header">
                <div>
                    <p className="logistics-eyebrow">Logistics Dashboard</p>
                    <h1 className="logistics-title">Fleet Dispatch Terminal</h1>
                    <p className="logistics-subtitle">Manage unassigned payloads and live deliveries.</p>
                </div>
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <button
                        type="button"
                        onClick={() => void fetchRoutes(true)}
                        disabled={isRefreshing}
                        className="btn-secondary"
                    >
                        <RefreshCw size={15} className={isRefreshing ? 'animate-spin' : ''} />
                        {isRefreshing ? 'Refreshing…' : 'Refresh'}
                    </button>
                    <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', background: 'rgba(16,185,129,0.1)', color: '#10b981', padding: '0.6rem 0.95rem', borderRadius: 12, border: '1px solid rgba(16,185,129,0.25)', fontWeight: 700, fontSize: '0.88rem' }}>
                        <Truck size={17} />
                        <span>{activeCount} Active Route{activeCount === 1 ? '' : 's'}</span>
                    </div>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: '1.5rem', alignItems: 'start' }}>
                {/* Available Payloads */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <Package size={20} color="#60a5fa" />
                        <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>Available Payloads</h2>
                        <span style={{ marginLeft: 'auto', background: 'rgba(96,165,250,0.12)', color: '#60a5fa', fontSize: '0.78rem', padding: '0.25rem 0.7rem', borderRadius: 999, fontWeight: 700 }}>
                            {availableRoutes.length}
                        </span>
                    </div>

                    {availableRoutes.length === 0 ? (
                        <div className="glass-card" style={{ padding: '2.5rem 1.5rem', textAlign: 'center' }}>
                            <Truck size={40} color="var(--text-muted)" style={{ margin: '0 auto 0.75rem', opacity: 0.5 }} />
                            <p style={{ color: 'var(--text-muted)', margin: 0 }}>No open payloads available in your network.</p>
                        </div>
                    ) : (
                        availableRoutes.map((route) => {
                            const busy = busyRouteId === route.id;
                            return (
                                <div key={route.id} className="glass-card" style={{ padding: '1.25rem' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '1rem' }}>
                                        <div>
                                            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                                                {route.order?.product?.name || 'Produce'} Payload
                                            </h3>
                                            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem', marginBottom: 0 }}>
                                                Order #{route.orderId.slice(0, 8)}
                                                {route.order?.quantity ? ` · ${route.order.quantity} MT` : ''}
                                            </p>
                                        </div>
                                        <div style={{ textAlign: 'right' }}>
                                            <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#10b981' }}>Platform-calculated</div>
                                            <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', margin: 0 }}>Payout at delivery</p>
                                        </div>
                                    </div>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginBottom: '1.1rem' }}>
                                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                                            <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'rgba(16,185,129,0.12)', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 800, flexShrink: 0 }}>A</div>
                                            <div>
                                                <p style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', margin: 0 }}>Pickup From</p>
                                                <p style={{ fontSize: '0.88rem', color: 'var(--text-main)', margin: '0.15rem 0 0' }}>{route.pickupLocation}</p>
                                            </div>
                                        </div>
                                        <div style={{ width: 1, height: 12, background: 'rgba(255,255,255,0.12)', marginLeft: 13 }} />
                                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                                            <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'rgba(96,165,250,0.12)', color: '#60a5fa', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 800, flexShrink: 0 }}>B</div>
                                            <div>
                                                <p style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', margin: 0 }}>Dropoff To</p>
                                                <p style={{ fontSize: '0.88rem', color: 'var(--text-main)', margin: '0.15rem 0 0' }}>{route.dropoffLocation}</p>
                                            </div>
                                        </div>
                                    </div>

                                    {vehicles.length > 0 && (
                                        <div style={{ marginBottom: '0.85rem' }}>
                                            <label htmlFor={`veh-${route.id}`} style={{ display: 'block', fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
                                                Assign Vehicle (optional)
                                            </label>
                                            <select
                                                id={`veh-${route.id}`}
                                                className="input-field"
                                                style={{ padding: '0.55rem 0.75rem', fontSize: '0.85rem' }}
                                                value={selectedVehicles[route.id] || ''}
                                                onChange={(e) => setSelectedVehicles((prev) => ({ ...prev, [route.id]: e.target.value }))}
                                            >
                                                <option value="">Assign later</option>
                                                {vehicles.map((v) => (
                                                    <option key={v.id} value={v.id}>
                                                        {v.licensePlate} · {v.vehicleType} ({v.capacityMT} MT)
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    )}

                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => void handleAcceptRoute(route.id)}
                                        className="btn-primary"
                                        style={{ width: '100%', gap: '0.5rem', opacity: busy ? 0.65 : 1 }}
                                    >
                                        <CheckCircle size={17} />
                                        {busy ? 'Accepting…' : 'Accept Dispatch Route'}
                                    </button>
                                </div>
                            );
                        })
                    )}
                </div>

                {/* My Active Routes & Map */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <Navigation size={20} color="#10b981" />
                        <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>Route Map</h2>
                        {selectedRoute && (
                            <span style={{ marginLeft: 'auto', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                {selectedRoute.order?.product?.name || `Order #${selectedRoute.orderId.slice(0, 8)}`}
                            </span>
                        )}
                    </div>

                    <div className="glass-card" style={{ padding: 0, overflow: 'hidden', height: 340 }}>
                        {myRoutes.length > 0 && selectedRoute ? (
                            <DeliveryMap
                                pickupCoords={selectedRoute.pickupLat ? [selectedRoute.pickupLat, selectedRoute.pickupLng!] : undefined}
                                dropoffCoords={selectedRoute.dropoffLat ? [selectedRoute.dropoffLat, selectedRoute.dropoffLng!] : undefined}
                                currentLocation={selectedRoute.currentLat ? [selectedRoute.currentLat, selectedRoute.currentLng!] : undefined}
                            />
                        ) : (
                            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.02)', flexDirection: 'column', gap: '0.5rem' }}>
                                <MapPin size={28} style={{ opacity: 0.4 }} />
                                <p style={{ margin: 0 }}>No active deliveries to track.</p>
                            </div>
                        )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
                        <Truck size={20} color="#10b981" />
                        <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>My Routes</h2>
                        <div style={{ marginLeft: 'auto', display: 'flex', gap: '0.35rem' }}>
                            {(['ACTIVE', 'DELIVERED', 'ALL'] as const).map((tab) => (
                                <button
                                    key={tab}
                                    type="button"
                                    onClick={() => setRouteFilter(tab)}
                                    style={{
                                        padding: '0.3rem 0.7rem',
                                        borderRadius: 999,
                                        border: '1px solid rgba(255,255,255,0.1)',
                                        fontSize: '0.75rem',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                        background: routeFilter === tab ? 'rgba(16,185,129,0.16)' : 'rgba(255,255,255,0.03)',
                                        color: routeFilter === tab ? '#34d399' : 'var(--text-muted)',
                                    }}
                                >
                                    {tab === 'ACTIVE' ? `Active (${activeCount})` : tab === 'DELIVERED' ? 'Delivered' : `All (${myRoutes.length})`}
                                </button>
                            ))}
                        </div>
                    </div>

                    {filteredMyRoutes.length === 0 ? (
                        <div className="glass-card" style={{ padding: '2.5rem 1.5rem', textAlign: 'center' }}>
                            <MapPin size={40} color="var(--text-muted)" style={{ margin: '0 auto 0.75rem', opacity: 0.5 }} />
                            <p style={{ color: 'var(--text-muted)', margin: 0 }}>
                                {myRoutes.length === 0 ? 'You have no assigned routes yet.' : 'No routes match this filter.'}
                            </p>
                        </div>
                    ) : (
                        filteredMyRoutes.map((route) => {
                            const selected = selectedRoute?.id === route.id;
                            const transition = NEXT_STATUS[route.routeStatus];
                            const color = STATUS_COLORS[route.routeStatus] || '#a78bfa';
                            const busy = busyRouteId === route.id;

                            return (
                                <div
                                    key={route.id}
                                    onClick={() => setSelectedRouteId(route.id)}
                                    className="glass-card"
                                    style={{
                                        padding: '1.1rem 1.25rem',
                                        cursor: 'pointer',
                                        borderLeft: `4px solid ${selected ? '#10b981' : 'transparent'}`,
                                        background: selected ? 'rgba(16,185,129,0.06)' : undefined,
                                    }}
                                >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', marginBottom: '0.75rem' }}>
                                        <div>
                                            <span style={{ display: 'inline-block', padding: '0.2rem 0.55rem', background: `${color}18`, color, fontSize: '0.68rem', fontWeight: 800, borderRadius: 6, letterSpacing: '0.03em', marginBottom: '0.4rem' }}>
                                                {route.routeStatus.replace('_', ' ')}
                                            </span>
                                            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                                                {route.order?.product?.name || `Order #${route.orderId.slice(0, 8)}`}
                                            </h3>
                                        </div>
                                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                            #{route.orderId.slice(0, 8)}
                                        </span>
                                    </div>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginBottom: transition ? '1rem' : 0, color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                                            <MapPin size={15} style={{ marginTop: 2, flexShrink: 0 }} />
                                            <span>{route.pickupLocation} → {route.dropoffLocation}</span>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                                            <Clock size={15} style={{ marginTop: 2, flexShrink: 0 }} />
                                            <span>Dispatched: {new Date(route.createdAt).toLocaleDateString()}</span>
                                        </div>
                                    </div>

                                    {transition && (
                                        <button
                                            type="button"
                                            disabled={busy}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                void handleUpdateStatus(route.id, route.routeStatus);
                                            }}
                                            className="btn-secondary"
                                            style={{ width: '100%', padding: '0.7rem 1rem' }}
                                        >
                                            {busy ? 'Updating…' : transition.label}
                                        </button>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </div>
    );
}
