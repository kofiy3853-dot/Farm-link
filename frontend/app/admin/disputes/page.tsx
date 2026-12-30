/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useState, useEffect } from 'react';
import {
    ShieldAlert, RefreshCw, CheckCircle, XCircle,
    FileWarning, AlertTriangle, Search, Filter,
} from 'lucide-react';
import api from '@/lib/api';
import toast, { Toaster } from 'react-hot-toast';

const STATUS_STYLE: Record<string, { color: string; bg: string }> = {
    OPEN:             { color: '#f97316', bg: 'rgba(249,115,22,0.12)'  },
    UNDER_REVIEW:     { color: '#fbbf24', bg: 'rgba(251,191,36,0.12)'  },
    RESOLVED_REFUND:  { color: '#ef4444', bg: 'rgba(239,68,68,0.12)'   },
    RESOLVED_RELEASE: { color: '#10b981', bg: 'rgba(16,185,129,0.12)'  },
};

export default function AdminDisputesPage() {
    const [disputes,   setDisputes]   = useState<any[]>([]);
    const [isLoading,  setIsLoading]  = useState(true);
    const [search,     setSearch]     = useState('');
    const [filter,     setFilter]     = useState('ALL');
    const [resolving,  setResolving]  = useState<string | null>(null);
    const [notes,      setNotes]      = useState<Record<string, string>>({});

    useEffect(() => { fetchDisputes(); }, []);

    const fetchDisputes = async () => {
        setIsLoading(true);
        try {
            const res = await api.get('/disputes/admin/all');
            setDisputes(Array.isArray(res.data) ? res.data : []);
        } catch { toast.error('Failed to load disputes'); }
        finally { setIsLoading(false); }
    };

    const resolve = async (id: string, resolution: 'RESOLVED_REFUND' | 'RESOLVED_RELEASE') => {
        setResolving(id);
        try {
            await api.post(`/disputes/${id}/resolve`, {
                resolution,
                adminNotes: notes[id] || undefined,
            });
            toast.success(resolution === 'RESOLVED_REFUND' ? 'Refund issued to buyer.' : 'Escrow released to farmer.');
            await fetchDisputes();
        } catch (e: any) {
            toast.error(e.response?.data?.error || 'Failed to resolve dispute');
        } finally {
            setResolving(null);
        }
    };

    const FILTERS = ['ALL', 'OPEN', 'UNDER_REVIEW', 'RESOLVED_REFUND', 'RESOLVED_RELEASE'];

    const filtered = disputes
        .filter(d => filter === 'ALL' || d.status === filter)
        .filter(d => {
            if (!search.trim()) return true;
            const q = search.toLowerCase();
            return (
                d.raisedBy?.name?.toLowerCase().includes(q) ||
                d.order?.product?.name?.toLowerCase().includes(q) ||
                d.reason?.toLowerCase().includes(q) ||
                d.id?.toLowerCase().includes(q)
            );
        });

    const openCount = disputes.filter(d => d.status === 'OPEN').length;
    const reviewCount = disputes.filter(d => d.status === 'UNDER_REVIEW').length;

    return (
        <div className="animate-fade-in" style={{ padding: '2rem', maxWidth: '1400px', margin: '0 auto', width: '100%' }}>
            <Toaster position="top-right" toastOptions={{ style: { background: '#1e2522', color: '#fff' } }} />

            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', marginBottom: '2rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <ShieldAlert size={36} color="#f97316" />
                    <div>
                        <h1 className="heading-2">Dispute Management</h1>
                        <p className="text-muted" style={{ marginTop: '0.25rem' }}>Review and resolve buyer-farmer conflicts. Decisions release or refund escrow.</p>
                    </div>
                </div>
                <button onClick={fetchDisputes} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.55rem 1rem', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.1)', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 }}>
                    <RefreshCw size={14} /> Refresh
                </button>
            </div>

            {/* Summary cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: '1rem', marginBottom: '1.75rem' }}>
                {[
                    { label: 'Total Disputes',    value: disputes.length,  color: 'var(--text-main)' },
                    { label: 'Open',              value: openCount,        color: '#f97316' },
                    { label: 'Under Review',      value: reviewCount,      color: '#fbbf24' },
                    { label: 'Resolved',          value: disputes.filter(d => d.status.startsWith('RESOLVED')).length, color: '#10b981' },
                ].map(s => (
                    <div key={s.label} style={{ borderRadius: '14px', padding: '1.1rem 1.25rem', background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)' }}>
                        <p style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', margin: '0 0 0.4rem' }}>{s.label}</p>
                        <p style={{ fontSize: '1.75rem', fontWeight: 800, color: s.color, margin: 0, lineHeight: 1 }}>{s.value}</p>
                    </div>
                ))}
            </div>

            {/* Filter + Search bar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
                <Filter size={14} color="var(--text-muted)" style={{ flexShrink: 0 }} />
                {FILTERS.map(f => (
                    <button key={f} onClick={() => setFilter(f)} style={{
                        padding: '5px 14px', borderRadius: '20px', border: 'none', cursor: 'pointer',
                        fontSize: '0.75rem', fontWeight: 700,
                        background: filter === f ? '#f97316' : 'rgba(255,255,255,0.06)',
                        color:      filter === f ? '#fff' : 'var(--text-muted)',
                        transition: 'all 0.15s',
                    }}>
                        {f === 'ALL' ? 'All' : f.replace('_', ' ')}
                    </button>
                ))}
                <div style={{ marginLeft: 'auto', position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <Search size={14} color="var(--text-muted)" style={{ position: 'absolute', left: 10, pointerEvents: 'none' }} />
                    <input
                        type="text"
                        className="input-field"
                        placeholder="Search by user, product, reason…"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        style={{ padding: '7px 12px 7px 32px', fontSize: '0.85rem', width: 260, borderRadius: '10px' }}
                        title="Search disputes"
                    />
                </div>
            </div>

            {/* Disputes list */}
            {isLoading ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: '5rem', color: 'var(--text-muted)', gap: '0.75rem' }}>
                    <RefreshCw size={22} color="var(--primary-color)" className="animate-spin" />
                    <span>Loading disputes…</span>
                </div>
            ) : filtered.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.02)', borderRadius: '16px', border: '1px dashed rgba(255,255,255,0.1)' }}>
                    <ShieldAlert size={44} style={{ margin: '0 auto 1rem', opacity: 0.25 }} />
                    <p style={{ margin: 0 }}>{search || filter !== 'ALL' ? 'No disputes match your filter.' : 'No disputes raised yet.'}</p>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {filtered.map(d => {
                        const style = STATUS_STYLE[d.status] ?? { color: 'var(--text-muted)', bg: 'rgba(255,255,255,0.05)' };
                        const isOpen = d.status === 'OPEN' || d.status === 'UNDER_REVIEW';
                        const busy = resolving === d.id;

                        return (
                            <div key={d.id} style={{ borderRadius: '16px', border: '1px solid rgba(255,255,255,0.07)', background: 'rgba(255,255,255,0.02)', overflow: 'hidden' }}>

                                {/* Card header */}
                                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', padding: '1.1rem 1.5rem', borderBottom: '1px solid rgba(255,255,255,0.05)', flexWrap: 'wrap' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                                        <FileWarning size={18} color="#f97316" />
                                        <div>
                                            <p style={{ fontWeight: 700, fontSize: '0.95rem', margin: 0 }}>
                                                Case #{d.id.slice(0, 8)} &mdash; {d.order?.product?.name ?? 'Unknown Product'}
                                            </p>
                                            <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', margin: 0 }} suppressHydrationWarning>
                                                Raised by <strong style={{ color: 'var(--text-main)' }}>{d.raisedBy?.name}</strong> &bull; {new Date(d.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                                            </p>
                                        </div>
                                    </div>
                                    <span style={{ padding: '4px 14px', borderRadius: '20px', fontSize: '0.72rem', fontWeight: 700, background: style.bg, color: style.color, border: `1px solid ${style.color}30`, flexShrink: 0 }}>
                                        {d.status.replace('_', ' ')}
                                    </span>
                                </div>

                                {/* Detail body */}
                                <div style={{ padding: '1.1rem 1.5rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: '1rem', borderBottom: isOpen ? '1px solid rgba(255,255,255,0.05)' : 'none' }}>
                                    <div>
                                        <p style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', margin: '0 0 0.3rem' }}>Buyer</p>
                                        <p style={{ fontSize: '0.875rem', margin: 0 }}>{d.order?.customer?.name ?? '—'}</p>
                                        <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', margin: 0 }}>{d.order?.customer?.email ?? ''}</p>
                                    </div>
                                    <div>
                                        <p style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', margin: '0 0 0.3rem' }}>Order Value</p>
                                        <p style={{ fontSize: '0.875rem', fontWeight: 700, color: '#f97316', margin: 0 }}>GH₵ {d.order?.totalprice?.toFixed(2) ?? '—'}</p>
                                        <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', margin: 0 }}>Payment: {d.order?.paymentStatus ?? '—'}</p>
                                    </div>
                                    <div style={{ gridColumn: 'span 2' }}>
                                        <p style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', margin: '0 0 0.3rem' }}>Reason</p>
                                        <p style={{ fontSize: '0.875rem', margin: 0, lineHeight: 1.6 }}>{d.reason}</p>
                                    </div>
                                    {d.evidenceUrl && (
                                        <div>
                                            <p style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', margin: '0 0 0.3rem' }}>Evidence</p>
                                            <a href={d.evidenceUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#3b82f6', fontSize: '0.825rem' }}>View attached evidence ↗</a>
                                        </div>
                                    )}
                                    {d.adminNotes && (
                                        <div style={{ gridColumn: 'span 2' }}>
                                            <p style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#10b981', margin: '0 0 0.3rem' }}>Admin Notes</p>
                                            <p style={{ fontSize: '0.875rem', color: 'var(--text-main)', margin: 0 }}>{d.adminNotes}</p>
                                        </div>
                                    )}
                                </div>

                                {/* Resolution panel — only for open disputes */}
                                {isOpen && (
                                    <div style={{ padding: '1.1rem 1.5rem', background: 'rgba(0,0,0,0.15)', display: 'flex', gap: '1rem', alignItems: 'flex-end', flexWrap: 'wrap' }}>
                                        <div style={{ flex: '1 1 240px', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                                            <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                                                Resolution Notes (optional)
                                            </label>
                                            <input
                                                type="text"
                                                className="input-field"
                                                placeholder="Add notes visible to both parties…"
                                                value={notes[d.id] ?? ''}
                                                onChange={e => setNotes(n => ({ ...n, [d.id]: e.target.value }))}
                                                style={{ padding: '8px 12px', fontSize: '0.875rem' }}
                                                title="Admin resolution notes"
                                            />
                                        </div>
                                        <div style={{ display: 'flex', gap: '0.6rem', flexShrink: 0 }}>
                                            <button
                                                onClick={() => resolve(d.id, 'RESOLVED_REFUND')}
                                                disabled={busy}
                                                style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.6rem 1.1rem', borderRadius: '10px', border: '1px solid rgba(239,68,68,0.3)', background: 'rgba(239,68,68,0.08)', color: '#ef4444', cursor: busy ? 'not-allowed' : 'pointer', fontWeight: 700, fontSize: '0.85rem', opacity: busy ? 0.6 : 1 }}
                                            >
                                                {busy ? <RefreshCw size={14} className="animate-spin" /> : <XCircle size={14} />}
                                                Refund Buyer
                                            </button>
                                            <button
                                                onClick={() => resolve(d.id, 'RESOLVED_RELEASE')}
                                                disabled={busy}
                                                style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.6rem 1.1rem', borderRadius: '10px', border: 'none', background: 'var(--primary-color)', color: '#fff', cursor: busy ? 'not-allowed' : 'pointer', fontWeight: 700, fontSize: '0.85rem', opacity: busy ? 0.6 : 1 }}
                                            >
                                                {busy ? <RefreshCw size={14} className="animate-spin" /> : <CheckCircle size={14} />}
                                                Release to Farmer
                                            </button>
                                        </div>
                                        <div style={{ flex: '0 0 100%', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                            <AlertTriangle size={12} color="#f59e0b" />
                                            <strong>Refund Buyer</strong> cancels the order and returns escrow to the buyer.&nbsp;
                                            <strong>Release to Farmer</strong> completes the order and credits the farmer.
                                        </div>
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
