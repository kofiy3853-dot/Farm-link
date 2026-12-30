/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useState, useEffect } from 'react';
import { Loader2, Activity, TrendingUp, Users, Package, Scale } from 'lucide-react';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    BarChart, Bar, Cell
} from 'recharts';
import api from '@/lib/api';

/* Dispute statuses are stored as free-form strings; map the known set to labels. */
const DISPUTE_LABELS: Record<string, string> = {
    OPEN: 'Open',
    UNDER_REVIEW: 'Under review',
    RESOLVED_REFUND: 'Resolved (refund)',
    RESOLVED_RELEASE: 'Resolved (release)',
};

const DISPUTE_COLORS: Record<string, string> = {
    OPEN: '#ef4444',
    UNDER_REVIEW: '#f59e0b',
    RESOLVED_REFUND: '#3b82f6',
    RESOLVED_RELEASE: '#10b981',
};

export default function AdminIntelligenceDashboard() {
    const [data, setData] = useState<any>(null);
    const [revenueTrend, setRevenueTrend] = useState<any[]>([]);
    const [disputes, setDisputes] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);

    useEffect(() => {
        const fetchAdminStatus = async () => {
            try {
                // Admin-only endpoints; each requires the ADMIN role server-side.
                const [status, analytics, disputeRes] = await Promise.all([
                    api.get('/insights/admin-status'),
                    api.get('/admin/analytics'),
                    api.get('/disputes/admin/all'),
                ]);
                setData(status.data);
                setRevenueTrend(Array.isArray(analytics.data?.revenueTrend) ? analytics.data.revenueTrend : []);
                setDisputes(Array.isArray(disputeRes.data) ? disputeRes.data : []);
            } catch (error) {
                console.error('Failed to fetch admin intelligence', error);
                setLoadError('Failed to load admin intelligence. Ensure you have admin access.');
            } finally {
                setIsLoading(false);
            }
        };
        fetchAdminStatus();
    }, []);

    if (isLoading) {
        return (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '6rem' }}>
                <Loader2 size={40} color="var(--primary-color)" className="animate-spin" />
            </div>
        );
    }

    if (!data) {
        return (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#ef4444' }}>
                {loadError ?? 'Failed to load Admin Intelligence Dashboard. Ensure you have admin access.'}
            </div>
        );
    }

    /* Real dispute counts grouped by status — no modelled or synthetic values. */
    const disputeCounts = new Map<string, number>();
    for (const d of disputes) {
        const key = String(d.status ?? 'UNKNOWN');
        disputeCounts.set(key, (disputeCounts.get(key) ?? 0) + 1);
    }
    const disputeSeries = Array.from(disputeCounts.entries()).map(([status, count]) => ({
        status,
        label: DISPUTE_LABELS[status] ?? status,
        count,
        color: DISPUTE_COLORS[status] ?? '#64748b',
    }));

    const hasRevenue = revenueTrend.length > 0;

    return (
        <div className="animate-fade-in" style={{ padding: '2rem', maxWidth: '1400px', margin: '0 auto', width: '100%' }}>

            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '3rem', flexWrap: 'wrap', gap: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '2rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <Activity size={36} color="#3b82f6" />
                    <div>
                        <h1 className="heading-2">FarmLink Ecosystem Health</h1>
                        <p className="text-muted" style={{ marginTop: '0.25rem' }}>Live platform totals, order revenue and dispute load.</p>
                    </div>
                </div>
            </div>

            {/* KPI Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '2rem', marginBottom: '3rem' }}>
                <div className="glass-card" style={{ padding: '2rem', display: 'flex', alignItems: 'center', gap: '1.5rem', borderLeft: '4px solid #3b82f6' }}>
                    <div style={{ padding: '1rem', backgroundColor: 'rgba(59, 130, 246, 0.1)', borderRadius: '12px', color: '#3b82f6' }}>
                        <Users size={28} />
                    </div>
                    <div>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>Total Network Users</p>
                        <h3 style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--text-main)' }}>{data.userCount} <span style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-muted)' }}>Registered</span></h3>
                    </div>
                </div>

                <div className="glass-card" style={{ padding: '2rem', display: 'flex', alignItems: 'center', gap: '1.5rem', borderLeft: '4px solid var(--primary-color)' }}>
                    <div style={{ padding: '1rem', backgroundColor: 'rgba(16, 185, 129, 0.1)', borderRadius: '12px', color: 'var(--primary-color)' }}>
                        <Package size={28} />
                    </div>
                    <div>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>Lifetime Orders</p>
                        <h3 style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--text-main)' }}>{data.orderCount} <span style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-muted)' }}>Placed</span></h3>
                    </div>
                </div>

                <div className="glass-card" style={{ padding: '2rem', display: 'flex', alignItems: 'center', gap: '1.5rem', borderLeft: '4px solid #8b5cf6' }}>
                    <div style={{ padding: '1rem', backgroundColor: 'rgba(139, 92, 246, 0.1)', borderRadius: '12px', color: '#8b5cf6' }}>
                        <TrendingUp size={28} />
                    </div>
                    <div>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>Completed Order Value</p>
                        <h3 style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--text-main)' }}>₵ {(data.totalRevenue || 0).toLocaleString()}</h3>
                    </div>
                </div>
            </div>

            {/* Charts */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(500px, 1fr))', gap: '2rem' }}>

                {/* Real revenue trend */}
                <div className="glass-card" style={{ padding: '2rem', height: '400px', display: 'flex', flexDirection: 'column' }}>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <TrendingUp size={18} color="#3b82f6" /> Order Value — Last 30 Days
                    </h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                        Actual recorded order value per day. No forecast is shown.
                    </p>
                    <div style={{ flex: 1, minHeight: 0 }}>
                        {hasRevenue ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={revenueTrend} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="colorRevI" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                                    <XAxis dataKey="date" stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                                    <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                                    <Tooltip contentStyle={{ backgroundColor: 'var(--surface-color)', border: '1px solid var(--border-color)', borderRadius: '8px' }} itemStyle={{ color: '#fff' }} />
                                    <Area type="monotone" dataKey="revenue" stroke="#3b82f6" fillOpacity={1} fill="url(#colorRevI)" />
                                </AreaChart>
                            </ResponsiveContainer>
                        ) : (
                            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center' }}>
                                No orders were placed in the last 30 days.
                            </div>
                        )}
                    </div>
                </div>

                {/* Real dispute counts */}
                <div className="glass-card" style={{ padding: '2rem', height: '400px', display: 'flex', flexDirection: 'column' }}>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Scale size={18} color="#f97316" /> Disputes by Status
                    </h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                        Actual counts from raised disputes across the marketplace.
                    </p>
                    <div style={{ flex: 1, minHeight: 0 }}>
                        {disputeSeries.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={disputeSeries} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                                    <XAxis dataKey="label" stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                                    <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                                    <Tooltip contentStyle={{ backgroundColor: 'var(--surface-color)', border: '1px solid var(--border-color)', borderRadius: '8px' }} itemStyle={{ color: '#fff' }} />
                                    <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                                        {disputeSeries.map((entry, index) => (
                                            <Cell key={index} fill={entry.color} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center' }}>
                                No disputes have been raised.
                            </div>
                        )}
                    </div>
                </div>

            </div>
        </div>
    );
}
