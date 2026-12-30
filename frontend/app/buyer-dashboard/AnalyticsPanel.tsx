/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useState, useEffect } from 'react';
import {
    AreaChart, Area, LineChart, Line, BarChart, Bar,
    XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import api from '@/lib/api';
import { TrendingUp, PackageSearch, Clock, Coins, RefreshCw, AlertTriangle, Leaf } from 'lucide-react';

function StatCard({ label, value, sub, color, icon: Icon }: {
    label: string; value: string | number; sub?: string; color?: string; icon: React.ElementType;
}) {
    return (
        <div style={{ borderRadius: '14px', padding: '1.25rem', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>{label}</span>
                <span style={{ width: 30, height: 30, borderRadius: '8px', background: color ? `${color}18` : 'rgba(16,185,129,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={15} color={color ?? 'var(--primary-color)'} />
                </span>
            </div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: color ?? 'var(--text-main)', lineHeight: 1 }}>{value}</div>
            {sub && <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{sub}</div>}
        </div>
    );
}

export default function AnalyticsPanel() {
    const [stats,     setStats]     = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [hasError,  setHasError]  = useState(false);

    useEffect(() => { fetchAnalytics(); }, []);

    const fetchAnalytics = async () => {
        setIsLoading(true); setHasError(false);
        try {
            const res = await api.get('/users/analytics/buyer');
            setStats(res.data);
        } catch { setHasError(true); }
        finally  { setIsLoading(false); }
    };

    if (isLoading) return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '4rem', gap: '0.75rem', color: 'var(--text-muted)' }}>
            <Leaf size={22} color="var(--primary-color)" className="animate-pulse" />
            <span>Loading analytics…</span>
        </div>
    );

    if (hasError || !stats) return (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            <AlertTriangle size={36} color="#f59e0b" style={{ margin: '0 auto 0.75rem' }} />
            <p style={{ marginBottom: '1rem' }}>Could not load analytics.</p>
            <button className="btn-primary" onClick={fetchAnalytics}>Retry</button>
        </div>
    );

    const tooltipStyle = { backgroundColor: '#1e2522', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' };

    return (
        <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

            {/* Stat row */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: '0.75rem' }}>
                <StatCard label="30-Day Spend"   value={`GH₵${(stats.totalSpent ?? 0).toLocaleString()}`} sub="Total procurement" icon={Coins} color="#10b981" />
                <StatCard label="Completed"      value={stats.completedOrders ?? 0}  sub="Fulfilled orders"  icon={PackageSearch} color="#22c55e" />
                <StatCard label="Active Orders"  value={stats.activeOrders   ?? 0}   sub="In progress"       icon={TrendingUp}    color="#3b82f6" />
                <StatCard label="Pending"        value={stats.pendingOrders  ?? 0}   sub="Awaiting farmer"   icon={Clock}         color="#f59e0b" />
            </div>

            {/* Spend trend */}
            <div style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', padding: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                    <p style={{ fontWeight: 700, fontSize: '0.9rem', margin: 0 }}>Daily Procurement Spend</p>
                    <button onClick={fetchAnalytics} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem' }}>
                        <RefreshCw size={12} /> Refresh
                    </button>
                </div>
                <div style={{ height: 220 }}>
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={stats.spendingTrend ?? []} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                            <defs>
                                <linearGradient id="spendGrad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%"  stopColor="#10b981" stopOpacity={0.25} />
                                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}    />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.04)" />
                            <XAxis dataKey="date" stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false}
                                tickFormatter={v => { const d = new Date(v); return `${d.getMonth()+1}/${d.getDate()}`; }} />
                            <YAxis stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} tickFormatter={v => `₵${v}`} />
                            <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: '#fff' }} formatter={(v: any) => [`GH₵${Number(v).toFixed(2)}`, 'Spent']} />
                            <Area type="monotone" dataKey="spent" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#spendGrad)" dot={false} activeDot={{ r: 5, fill: '#10b981' }} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Top commodities */}
            <div style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', padding: '1.5rem' }}>
                <p style={{ fontWeight: 700, fontSize: '0.9rem', margin: '0 0 1.25rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <TrendingUp size={15} color="var(--primary-color)" /> Top Sourced Commodities
                </p>
                {(stats.topCrops ?? []).length > 0 ? (
                    <div style={{ height: 200 }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={stats.topCrops} layout="vertical" margin={{ left: 10, right: 20, top: 0, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" horizontal={false} />
                                <XAxis type="number" stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} />
                                <YAxis type="category" dataKey="name" stroke="var(--text-muted)" fontSize={11} width={90} tickLine={false} axisLine={false} />
                                <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: '#fff' }} cursor={{ fill: 'rgba(255,255,255,0.04)' }} formatter={(v: any) => [v, 'Orders']} />
                                <Bar dataKey="value" fill="#3b82f6" radius={[0, 6, 6, 0]} barSize={18} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                ) : (
                    <div style={{ height: 160, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                        No commodity data yet — place orders to populate.
                    </div>
                )}
            </div>
        </div>
    );
}
