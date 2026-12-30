'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { Map, RefreshCw, AlertTriangle, CheckCircle, MapPin, Package } from 'lucide-react';
import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';

interface HeatmapRow {
    region: string;
    supplyVolume: number;
    alertLevel: 'LOW_SUPPLY_WARNING' | 'HEALTHY';
}

export default function DemandHeatmapPage() {
    const { user } = useAuthStore();
    const [rows, setRows] = useState<HeatmapRow[]>([]);
    const [filter, setFilter] = useState<'ALL' | 'HEALTHY' | 'LOW_SUPPLY_WARNING'>('ALL');
    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [error, setError] = useState('');

    const fetchHeatmap = useCallback(async (quiet = false) => {
        if (quiet) setIsRefreshing(true);
        try {
            const { data } = await api.get('/insights/heatmap');
            const list: HeatmapRow[] = Array.isArray(data?.heatmap) ? data.heatmap : [];
            setRows([...list].sort((a, b) => b.supplyVolume - a.supplyVolume));
            setError('');
        } catch {
            setError('Could not load the regional supply heatmap.');
        } finally {
            setIsLoading(false);
            setIsRefreshing(false);
        }
    }, []);

    useEffect(() => {
        let alive = true;
        api.get('/insights/heatmap')
            .then(({ data }) => {
                if (!alive) return;
                const list: HeatmapRow[] = Array.isArray(data?.heatmap) ? data.heatmap : [];
                setRows([...list].sort((a, b) => b.supplyVolume - a.supplyVolume));
                setError('');
            })
            .catch(() => {
                if (alive) setError('Could not load the regional supply heatmap.');
            })
            .finally(() => {
                if (alive) setIsLoading(false);
            });
        return () => { alive = false; };
    }, []);

    const serviceRegions = useMemo(
        () => new Set((Array.isArray(user?.serviceRegions) ? user.serviceRegions : []).map((r) => r.trim().toLowerCase())),
        [user]
    );

    const totalVolume = rows.reduce((sum, r) => sum + r.supplyVolume, 0);
    const lowCount = rows.filter((r) => r.alertLevel === 'LOW_SUPPLY_WARNING').length;
    const maxVolume = Math.max(1, ...rows.map((r) => r.supplyVolume));

    const visibleRows = useMemo(() => {
        if (filter === 'ALL') return rows;
        return rows.filter((r) => r.alertLevel === filter);
    }, [rows, filter]);

    return (
        <div className="logistics-page animate-fade-in">
            <header className="logistics-header">
                <div>
                    <p className="logistics-eyebrow">Logistics Dashboard</p>
                    <h1 className="logistics-title" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <Map color="#10b981" size={26} /> Regional Supply Heatmap
                    </h1>
                    <p className="logistics-subtitle">
                        Active produce volume per region, useful for planning pickups and backhauls.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => void fetchHeatmap(true)}
                    disabled={isRefreshing || isLoading}
                    className="btn-secondary"
                >
                    <RefreshCw size={15} className={isRefreshing ? 'animate-spin' : ''} />
                    {isRefreshing ? 'Refreshing…' : 'Refresh'}
                </button>
            </header>

            {isLoading && (
                <div style={{ padding: '3rem', textAlign: 'center' }}>
                    <div style={{ width: 40, height: 40, border: '4px solid rgba(16,185,129,0.2)', borderTopColor: '#10b981', borderRadius: '50%', margin: '0 auto' }} className="animate-spin" />
                    <p style={{ color: 'var(--text-muted)', marginTop: '1rem' }}>Loading regional data…</p>
                </div>
            )}

            {error && (
                <div className="glass-card" style={{ padding: '1.25rem', borderColor: 'rgba(239,68,68,0.35)', color: '#fca5a5', marginBottom: '1.5rem' }}>
                    {error}
                </div>
            )}

            {!isLoading && !error && rows.length === 0 && (
                <div className="glass-card" style={{ padding: '2.5rem', textAlign: 'center' }}>
                    <Package size={36} style={{ margin: '0 auto 0.75rem', opacity: 0.4, color: 'var(--text-muted)' }} />
                    <p style={{ color: 'var(--text-muted)', margin: 0 }}>No active listings are available yet.</p>
                </div>
            )}

            {!isLoading && !error && rows.length > 0 && (
                <>
                    {/* Summary KPIs */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                        <div className="glass-card" style={{ padding: '1.25rem' }}>
                            <p style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 0.5rem' }}>Active Regional Volume</p>
                            <p style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>{totalVolume.toLocaleString()} MT</p>
                        </div>
                        <div className="glass-card" style={{ padding: '1.25rem' }}>
                            <p style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 0.5rem' }}>Regions Covered</p>
                            <p style={{ fontSize: '1.8rem', fontWeight: 800, color: '#60a5fa', margin: 0 }}>{rows.length}</p>
                        </div>
                        <div className="glass-card" style={{ padding: '1.25rem' }}>
                            <p style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 0.5rem' }}>Low-Supply Alerts</p>
                            <p style={{ fontSize: '1.8rem', fontWeight: 800, color: lowCount > 0 ? '#f59e0b' : '#10b981', margin: 0 }}>{lowCount}</p>
                        </div>
                    </div>

                    {/* Filter Pills */}
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
                        {[
                            { id: 'ALL', label: `All Regions (${rows.length})` },
                            { id: 'HEALTHY', label: `Healthy (${rows.length - lowCount})` },
                            { id: 'LOW_SUPPLY_WARNING', label: `Low Supply (${lowCount})` },
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setFilter(tab.id as typeof filter)}
                                style={{
                                    padding: '0.45rem 0.9rem',
                                    borderRadius: 999,
                                    border: '1px solid rgba(255,255,255,0.1)',
                                    fontSize: '0.8rem',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    background: filter === tab.id ? 'rgba(139,92,246,0.16)' : 'rgba(255,255,255,0.03)',
                                    color: filter === tab.id ? '#c4b5fd' : 'var(--text-muted)',
                                }}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '1rem' }}>
                        {visibleRows.map((row) => {
                            const low = row.alertLevel === 'LOW_SUPPLY_WARNING';
                            const pct = Math.max(6, Math.round((row.supplyVolume / maxVolume) * 100));
                            const covered = serviceRegions.has(row.region.trim().toLowerCase());
                            return (
                                <div key={row.region} className="glass-card" style={{ padding: '1.25rem' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.6rem', gap: '0.75rem' }}>
                                        <h2 style={{ fontWeight: 700, color: 'var(--text-main)', margin: 0, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                            <MapPin size={15} color="#a78bfa" />
                                            {row.region}
                                        </h2>
                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.74rem', fontWeight: 700, color: low ? '#f59e0b' : '#10b981' }}>
                                            {low ? <AlertTriangle size={14} /> : <CheckCircle size={14} />}
                                            {low ? 'Low supply' : 'Healthy'}
                                        </span>
                                    </div>

                                    <p style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', margin: '0 0 0.75rem' }}>
                                        {row.supplyVolume.toLocaleString()}{' '}
                                        <span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-muted)' }}>MT</span>
                                    </p>

                                    <div style={{ height: 7, borderRadius: 999, background: 'rgba(255,255,255,0.06)', overflow: 'hidden', marginBottom: '0.65rem' }}>
                                        <div style={{ width: `${pct}%`, height: '100%', borderRadius: 999, background: low ? '#f59e0b' : '#10b981' }} />
                                    </div>

                                    <div style={{ fontSize: '0.75rem', color: covered ? '#c4b5fd' : 'var(--text-muted)' }}>
                                        {covered ? '✓ Covered by your service regions' : 'Outside your current service regions'}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </>
            )}
        </div>
    );
}
