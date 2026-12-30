/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
    Wallet, ShieldCheck, ArrowDownLeft, ArrowUpRight,
    CreditCard, Landmark, Clock, ArrowLeft,
    RefreshCw, CheckCircle, X, TrendingUp, Banknote,
    ChevronRight, AlertTriangle,
} from 'lucide-react';
import { getDashboardPath, useAuthStore } from '@/lib/store';
import api from '@/lib/api';
import toast, { Toaster } from 'react-hot-toast';

const fmt = (n: number) =>
    n.toLocaleString('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const TX_META: Record<string, { label: string; color: string; bg: string; sign: '+' | '-' }> = {
    DEPOSIT:        { label: 'Deposit',        color: '#10b981', bg: 'rgba(16,185,129,0.12)',  sign: '+' },
    WITHDRAWAL:     { label: 'Withdrawal',     color: '#ef4444', bg: 'rgba(239,68,68,0.12)',   sign: '-' },
    ESCROW_HOLD:    { label: 'Escrow Hold',    color: '#3b82f6', bg: 'rgba(59,130,246,0.12)',  sign: '-' },
    ESCROW_RELEASE: { label: 'Escrow Release', color: '#10b981', bg: 'rgba(16,185,129,0.12)',  sign: '+' },
    REFUND:         { label: 'Refund',         color: '#a78bfa', bg: 'rgba(167,139,250,0.12)', sign: '+' },
};

function txMeta(type: string) {
    return TX_META[type] ?? {
        label: type.replace(/_/g, ' '),
        color: 'var(--text-muted)',
        bg: 'rgba(255,255,255,0.06)',
        sign: '+' as const,
    };
}

function TxIcon({ type }: { type: string }) {
    const isCredit = ['DEPOSIT', 'ESCROW_RELEASE', 'REFUND'].includes(type);
    const isEscrow = type.startsWith('ESCROW');
    const color = isCredit ? '#10b981' : isEscrow ? '#3b82f6' : '#ef4444';
    const bg = isCredit ? 'rgba(16,185,129,0.1)' : isEscrow ? 'rgba(59,130,246,0.1)' : 'rgba(239,68,68,0.1)';
    return (
        <div style={{ width: 38, height: 38, borderRadius: '10px', background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            {isCredit
                ? <ArrowDownLeft size={17} color={color} />
                : isEscrow
                    ? <ShieldCheck size={17} color={color} />
                    : <ArrowUpRight size={17} color={color} />}
        </div>
    );
}

export default function WalletView({ embeddedInDashboard = false }: { embeddedInDashboard?: boolean }) {
    const { user, isAuthenticated, isLoading } = useAuthStore();
    const router = useRouter();

    const [wallet, setWallet] = useState<any>(null);
    const [transactions, setTransactions] = useState<any[]>([]);
    const [fetchError, setFetchError] = useState(false);
    const [filter, setFilter] = useState<string>('ALL');

    const [modal, setModal] = useState<'deposit' | 'withdraw' | null>(null);
    const [amount, setAmount] = useState('');
    const [momoRef, setMomoRef] = useState('');
    const [isBusy, setIsBusy] = useState(false);

    const fetchWalletData = useCallback(async () => {
        setFetchError(false);
        try {
            const res = await api.get('/wallet');
            setWallet(res.data.wallet ?? res.data);
            setTransactions(res.data.transactions ?? []);
        } catch {
            setFetchError(true);
            toast.error('Failed to load wallet');
        }
    }, []);

    useEffect(() => {
        if (isLoading) return;
        if (!isAuthenticated) {
            router.push('/login');
            return;
        }
        let alive = true;
        api.get('/wallet')
            .then((res) => {
                if (!alive) return;
                setWallet(res.data.wallet ?? res.data);
                setTransactions(res.data.transactions ?? []);
                setFetchError(false);
            })
            .catch(() => {
                if (!alive) return;
                setFetchError(true);
                toast.error('Failed to load wallet');
            });
        return () => { alive = false; };
    }, [isAuthenticated, isLoading, router]);

    const handleDeposit = async () => {
        const val = parseFloat(amount);
        if (!val || val <= 0) { toast.error('Enter a valid amount'); return; }
        setIsBusy(true);
        try {
            await api.post('/wallet/simulate', {
                amount: val,
                type: 'DEPOSIT',
                reference: `SANDBOX-${Date.now()}`,
            });
            toast.success('Demo funds added to your wallet.');
            setModal(null);
            setAmount('');
            await fetchWalletData();
        } catch (e: any) {
            toast.error(e.response?.data?.error || 'Deposit failed');
        } finally {
            setIsBusy(false);
        }
    };

    const handleWithdraw = async () => {
        const val = parseFloat(amount);
        if (!val || val <= 0) { toast.error('Enter a valid amount'); return; }
        if (val > (wallet?.balance ?? 0)) { toast.error('Insufficient balance'); return; }
        if (!momoRef.trim()) { toast.error('Enter your MoMo number'); return; }
        setIsBusy(true);
        try {
            await api.post('/wallet/withdraw', { amount: val, reference: momoRef.trim() });
            toast.success('Withdrawal requested. It stays pending until a payout is processed.');
            setModal(null);
            setAmount('');
            setMomoRef('');
            await fetchWalletData();
        } catch (e: any) {
            toast.error(e.response?.data?.error || 'Withdrawal failed');
        } finally {
            setIsBusy(false);
        }
    };

    const isPayoutRole = user?.role === 'FARMER' || user?.role === 'LOGISTICS';
    const dashboardHref = getDashboardPath(user?.role);

    const filteredTx = filter === 'ALL'
        ? transactions
        : transactions.filter((tx) => tx.type === filter);

    const totalIn = transactions
        .filter((t) => ['DEPOSIT', 'ESCROW_RELEASE', 'REFUND'].includes(t.type))
        .reduce((s, t) => s + t.amount, 0);
    const totalOut = transactions
        .filter((t) => ['WITHDRAWAL', 'ESCROW_HOLD'].includes(t.type))
        .reduce((s, t) => s + Math.abs(t.amount), 0);

    const wrapperStyle: React.CSSProperties = embeddedInDashboard
        ? { padding: 'clamp(1.25rem, 3vw, 2rem)', maxWidth: 1200, margin: '0 auto', width: '100%' }
        : { padding: 'clamp(1.5rem, 4vw, 3rem) clamp(1.5rem, 5vw, 5rem)', maxWidth: 1100, margin: '0 auto', width: '100%' };

    if (isLoading || (!wallet && !fetchError)) {
        return (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '0.75rem' }}>
                <RefreshCw size={24} color="var(--primary-color)" className="animate-spin" />
                <span style={{ color: 'var(--text-muted)' }}>Loading wallet…</span>
            </div>
        );
    }

    if (fetchError) {
        return (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '1rem', color: 'var(--text-muted)' }}>
                <AlertTriangle size={40} color="#f59e0b" />
                <p>Could not load wallet data.</p>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                    {!embeddedInDashboard && (
                        <Link href={dashboardHref} className="btn-secondary" style={{ textDecoration: 'none' }}>
                            <ArrowLeft size={15} /> Back to Dashboard
                        </Link>
                    )}
                    <button type="button" className="btn-primary" onClick={() => void fetchWalletData()}>Retry</button>
                </div>
            </div>
        );
    }

    return (
        <div className="animate-fade-in" style={wrapperStyle}>
            <Toaster position="top-right" toastOptions={{ style: { background: '#1e2522', color: '#fff' } }} />

            {!embeddedInDashboard && (
                <div style={{ marginBottom: '1.25rem' }}>
                    <Link
                        href={dashboardHref}
                        className="btn-secondary"
                        style={{ padding: '0.5rem 0.9rem', fontSize: '0.84rem', textDecoration: 'none' }}
                    >
                        <ArrowLeft size={15} /> Back to Dashboard
                    </Link>
                </div>
            )}

            {/* Page header */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', marginBottom: '2rem' }}>
                <div>
                    {embeddedInDashboard && (
                        <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#a78bfa', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 0.35rem' }}>
                            Logistics Dashboard
                        </p>
                    )}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.3rem' }}>
                        <div style={{ width: 36, height: 36, borderRadius: '10px', background: 'rgba(16,185,129,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Wallet size={18} color="var(--primary-color)" />
                        </div>
                        <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0, color: 'var(--text-main)' }}>FarmLink Wallet</h1>
                    </div>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', margin: 0 }}>
                        {isPayoutRole ? 'Your earnings, escrow, and payout history.' : 'Procurement funds, escrow locks, and payment history.'}
                    </p>
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <button
                        type="button"
                        onClick={() => void fetchWalletData()}
                        className="btn-secondary"
                        style={{ padding: '0.55rem 1rem', fontSize: '0.85rem' }}
                    >
                        <RefreshCw size={14} /> Refresh
                    </button>
                    {isPayoutRole ? (
                        <button type="button" onClick={() => setModal('withdraw')} className="btn-primary" style={{ gap: '0.5rem', fontSize: '0.9rem', padding: '0.55rem 1.25rem' }}>
                            <Banknote size={16} /> Withdraw
                        </button>
                    ) : (
                        <button type="button" onClick={() => setModal('deposit')} className="btn-primary" style={{ gap: '0.5rem', fontSize: '0.9rem', padding: '0.55rem 1.25rem' }}>
                            <Landmark size={16} /> Load Funds
                        </button>
                    )}
                </div>
            </div>

            {/* Balance cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%, 220px),1fr))', gap: '1rem', marginBottom: '2rem' }}>
                <div style={{ borderRadius: '18px', padding: '1.75rem', background: 'linear-gradient(135deg,rgba(16,185,129,0.18) 0%,rgba(16,185,129,0.04) 100%)', border: '1px solid rgba(16,185,129,0.25)', position: 'relative', overflow: 'hidden' }}>
                    <div style={{ position: 'absolute', bottom: -16, right: -12, opacity: 0.06 }}>
                        <Wallet size={110} />
                    </div>
                    <p style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#6ee7b7', margin: '0 0 0.6rem' }}>Available Balance</p>
                    <p style={{ fontSize: '2.2rem', fontWeight: 800, color: '#fff', margin: '0 0 0.3rem', lineHeight: 1 }}>
                        <span style={{ fontSize: '0.95rem', color: '#6ee7b7', marginRight: '0.3rem', verticalAlign: 'super', lineHeight: 2 }}>GH₵</span>
                        {fmt(wallet.balance ?? 0)}
                    </p>
                    <p style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.45)', margin: 0 }}>
                        {isPayoutRole ? 'Ready to withdraw via MoMo' : 'Ready for procurement'}
                    </p>
                    {isPayoutRole ? (
                        <button type="button" onClick={() => setModal('withdraw')} style={{ marginTop: '1.1rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', fontWeight: 700, color: '#10b981', background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.25)', borderRadius: '8px', padding: '5px 12px', cursor: 'pointer' }}>
                            Withdraw <ChevronRight size={12} />
                        </button>
                    ) : (
                        <button type="button" onClick={() => setModal('deposit')} style={{ marginTop: '1.1rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', fontWeight: 700, color: '#10b981', background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.25)', borderRadius: '8px', padding: '5px 12px', cursor: 'pointer' }}>
                            Load funds <ChevronRight size={12} />
                        </button>
                    )}
                </div>

                <div style={{ borderRadius: '18px', padding: '1.75rem', background: 'linear-gradient(135deg,rgba(59,130,246,0.14) 0%,rgba(59,130,246,0.03) 100%)', border: '1px solid rgba(59,130,246,0.22)', position: 'relative', overflow: 'hidden' }}>
                    <div style={{ position: 'absolute', bottom: -16, right: -12, opacity: 0.06 }}>
                        <ShieldCheck size={110} />
                    </div>
                    <p style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#93c5fd', margin: '0 0 0.6rem' }}>Escrow Held</p>
                    <p style={{ fontSize: '2.2rem', fontWeight: 800, color: '#fff', margin: '0 0 0.3rem', lineHeight: 1 }}>
                        <span style={{ fontSize: '0.95rem', color: '#93c5fd', marginRight: '0.3rem', verticalAlign: 'super', lineHeight: 2 }}>GH₵</span>
                        {fmt(wallet.escrowBalance ?? 0)}
                    </p>
                    <p style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.45)', margin: 0 }}>Released on delivery confirmation</p>
                    <div style={{ marginTop: '1.1rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', fontWeight: 700, color: '#3b82f6', background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: '8px', padding: '5px 12px' }}>
                        <ShieldCheck size={12} /> Escrow secured
                    </div>
                </div>

                <div style={{ borderRadius: '18px', padding: '1.75rem', background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)' }}>
                    <p style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', margin: '0 0 0.6rem' }}>Total In</p>
                    <p style={{ fontSize: '2.2rem', fontWeight: 800, color: '#10b981', margin: '0 0 0.3rem', lineHeight: 1 }}>
                        <span style={{ fontSize: '0.95rem', marginRight: '0.3rem', verticalAlign: 'super', lineHeight: 2 }}>GH₵</span>
                        {fmt(totalIn)}
                    </p>
                    <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0 }}>Deposits + releases</p>
                    <div style={{ marginTop: '1.1rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', fontWeight: 700, color: '#10b981', background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.15)', borderRadius: '8px', padding: '5px 12px' }}>
                        <TrendingUp size={12} /> All time
                    </div>
                </div>

                <div style={{ borderRadius: '18px', padding: '1.75rem', background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)' }}>
                    <p style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', margin: '0 0 0.6rem' }}>Total Out</p>
                    <p style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--text-main)', margin: '0 0 0.3rem', lineHeight: 1 }}>
                        <span style={{ fontSize: '0.95rem', marginRight: '0.3rem', verticalAlign: 'super', lineHeight: 2 }}>GH₵</span>
                        {fmt(totalOut)}
                    </p>
                    <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0 }}>Withdrawals + escrow holds</p>
                    <div style={{ marginTop: '1.1rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', padding: '5px 12px' }}>
                        <CreditCard size={12} /> All time
                    </div>
                </div>
            </div>

            {/* Transaction ledger */}
            <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '18px', overflow: 'hidden' }}>
                <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                    <p style={{ fontWeight: 700, fontSize: '0.95rem', margin: 0 }}>
                        {isPayoutRole ? 'Earnings Ledger' : 'Procurement Ledger'}
                        {transactions.length > 0 && (
                            <span style={{ marginLeft: '0.5rem', fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                                {filteredTx.length} transaction{filteredTx.length !== 1 ? 's' : ''}
                            </span>
                        )}
                    </p>

                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                        {['ALL', 'DEPOSIT', 'WITHDRAWAL', 'ESCROW_HOLD', 'ESCROW_RELEASE'].map((f) => (
                            <button
                                key={f}
                                type="button"
                                onClick={() => setFilter(f)}
                                style={{
                                    padding: '4px 12px',
                                    borderRadius: '20px',
                                    border: 'none',
                                    cursor: 'pointer',
                                    fontSize: '0.72rem',
                                    fontWeight: 700,
                                    background: filter === f ? 'var(--primary-color)' : 'rgba(255,255,255,0.06)',
                                    color: filter === f ? '#fff' : 'var(--text-muted)',
                                    transition: 'all 0.15s',
                                }}
                            >
                                {f === 'ALL' ? 'All' : f.replace(/_/g, ' ')}
                            </button>
                        ))}
                    </div>
                </div>

                {filteredTx.length === 0 ? (
                    <div style={{ padding: '4rem 2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                        <Clock size={36} style={{ margin: '0 auto 0.75rem', opacity: 0.3 }} />
                        <p style={{ margin: 0, fontSize: '0.875rem' }}>
                            {transactions.length === 0 ? 'No transactions yet.' : `No ${filter.replace(/_/g, ' ').toLowerCase()} transactions.`}
                        </p>
                    </div>
                ) : (
                    <div>
                        {filteredTx.map((tx: any, i: number) => {
                            const meta = txMeta(tx.type);
                            const isLast = i === filteredTx.length - 1;
                            return (
                                <div
                                    key={tx.id}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '1rem',
                                        padding: '1rem 1.5rem',
                                        borderBottom: isLast ? 'none' : '1px solid rgba(255,255,255,0.04)',
                                        transition: 'background 0.12s',
                                    }}
                                    onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.025)')}
                                    onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                                >
                                    <TxIcon type={tx.type} />

                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.15rem' }}>
                                            <span style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--text-main)' }}>{meta.label}</span>
                                            <span style={{ fontSize: '0.65rem', fontWeight: 700, padding: '1px 8px', borderRadius: '20px', background: tx.status === 'COMPLETED' ? 'rgba(16,185,129,0.1)' : tx.status === 'PENDING' ? 'rgba(251,191,36,0.1)' : 'rgba(239,68,68,0.1)', color: tx.status === 'COMPLETED' ? '#10b981' : tx.status === 'PENDING' ? '#fbbf24' : '#ef4444' }}>
                                                {tx.status}
                                            </span>
                                        </div>
                                        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                            {tx.description || tx.reference || '—'}
                                        </p>
                                    </div>

                                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                        <p style={{ fontWeight: 800, fontSize: '0.95rem', margin: '0 0 0.1rem', color: meta.color }}>
                                            {meta.sign}GH₵{fmt(Math.abs(tx.amount))}
                                        </p>
                                        <p style={{ fontSize: '0.68rem', color: 'var(--text-muted)', margin: 0 }} suppressHydrationWarning>
                                            {new Date(tx.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* DEPOSIT MODAL */}
            {modal === 'deposit' && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(6px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
                    <div style={{ background: '#161c1a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '20px', width: '100%', maxWidth: 440, padding: '2rem', position: 'relative' }} className="animate-fade-in">
                        <button type="button" onClick={() => { setModal(null); setAmount(''); }} title="Close" style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'rgba(255,255,255,0.05)', border: 'none', cursor: 'pointer', borderRadius: '8px', width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                            <X size={15} />
                        </button>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1.5rem' }}>
                            <div style={{ width: 36, height: 36, borderRadius: '10px', background: 'rgba(16,185,129,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Landmark size={17} color="var(--primary-color)" />
                            </div>
                            <h2 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>Load Funds (Sandbox)</h2>
                        </div>

                        <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'flex-start', padding: '0.8rem 0.9rem', borderRadius: '12px', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.25)', marginBottom: '1.25rem' }}>
                            <AlertTriangle size={16} color="#f59e0b" style={{ flexShrink: 0, marginTop: '1px' }} />
                            <p style={{ fontSize: '0.8rem', lineHeight: 1.55, color: 'var(--text-muted)', margin: 0 }}>
                                <strong style={{ color: '#f59e0b' }}>Sandbox wallet.</strong> No MoMo or bank transfer takes place — FarmLink has no payment provider connected. Whatever you enter is credited to your demo balance straight away.
                            </p>
                        </div>

                        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600, margin: '0 0 0.5rem' }}>Amount (GH₵)</p>
                        <input
                            type="number"
                            min="1"
                            step="0.01"
                            placeholder="e.g. 5000"
                            className="input-field"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            style={{ fontSize: '1.4rem', padding: '0.9rem 1rem', marginBottom: '0.75rem' }}
                            title="Amount to deposit"
                        />

                        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
                            {[500, 1000, 5000, 10000].map((q) => (
                                <button key={q} type="button" onClick={() => setAmount(String(q))} style={{ padding: '4px 12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)', background: amount === String(q) ? 'rgba(16,185,129,0.1)' : 'rgba(255,255,255,0.03)', color: amount === String(q) ? '#10b981' : 'var(--text-muted)', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600 }}>
                                    GH₵{q.toLocaleString()}
                                </button>
                            ))}
                        </div>

                        <div style={{ display: 'flex', gap: '0.75rem' }}>
                            <button type="button" onClick={() => { setModal(null); setAmount(''); }} className="btn-outline" style={{ flex: 1, fontSize: '0.9rem' }}>Cancel</button>
                            <button type="button" onClick={() => void handleDeposit()} disabled={isBusy || !amount || parseFloat(amount) <= 0} className="btn-primary" style={{ flex: 1, fontSize: '0.9rem', gap: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                {isBusy ? <RefreshCw size={16} className="animate-spin" /> : <CheckCircle size={16} />}
                                {isBusy ? 'Processing…' : 'Add Demo Funds'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* WITHDRAW MODAL */}
            {modal === 'withdraw' && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(6px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
                    <div style={{ background: '#161c1a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '20px', width: '100%', maxWidth: 440, padding: '2rem', position: 'relative' }} className="animate-fade-in">
                        <button type="button" onClick={() => { setModal(null); setAmount(''); setMomoRef(''); }} title="Close" style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'rgba(255,255,255,0.05)', border: 'none', cursor: 'pointer', borderRadius: '8px', width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                            <X size={15} />
                        </button>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1.5rem' }}>
                            <div style={{ width: 36, height: 36, borderRadius: '10px', background: 'rgba(16,185,129,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Banknote size={17} color="var(--primary-color)" />
                            </div>
                            <div>
                                <h2 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>Request Withdrawal</h2>
                                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>
                                    Available: <strong style={{ color: '#10b981' }}>GH₵{fmt(wallet.balance ?? 0)}</strong>
                                </p>
                            </div>
                        </div>

                        <div style={{ padding: '0.75rem 1rem', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: '10px', fontSize: '0.78rem', color: '#f59e0b', marginBottom: '1.25rem' }}>
                            No payout provider is connected. Withdrawal requests are recorded as pending and are not paid out automatically.
                        </div>

                        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600, margin: '0 0 0.5rem' }}>MoMo Number (for reference)</p>
                        <input
                            type="tel"
                            placeholder="024 123 4567"
                            className="input-field"
                            value={momoRef}
                            onChange={(e) => setMomoRef(e.target.value)}
                            style={{ padding: '0.9rem 1rem', marginBottom: '1.25rem', fontSize: '1rem' }}
                            title="MoMo number"
                        />

                        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600, margin: '0 0 0.5rem' }}>Amount (GH₵)</p>
                        <input
                            type="number"
                            min="1"
                            step="0.01"
                            max={wallet.balance}
                            placeholder="e.g. 500"
                            className="input-field"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            style={{ fontSize: '1.4rem', padding: '0.9rem 1rem', marginBottom: '0.5rem', borderColor: amount && parseFloat(amount) > (wallet.balance ?? 0) ? '#ef4444' : undefined }}
                            title="Withdrawal amount"
                        />
                        {amount && parseFloat(amount) > (wallet.balance ?? 0) && (
                            <p style={{ fontSize: '0.75rem', color: '#ef4444', margin: '0 0 0.75rem' }}>Exceeds available balance</p>
                        )}

                        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
                            {[100, 500, 1000].map((q) => (
                                <button key={q} type="button" onClick={() => setAmount(String(Math.min(q, wallet.balance ?? 0)))} disabled={(wallet.balance ?? 0) < q} style={{ padding: '4px 12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)', background: amount === String(q) ? 'rgba(16,185,129,0.1)' : 'rgba(255,255,255,0.03)', color: amount === String(q) ? '#10b981' : 'var(--text-muted)', cursor: (wallet.balance ?? 0) >= q ? 'pointer' : 'not-allowed', fontSize: '0.78rem', fontWeight: 600, opacity: (wallet.balance ?? 0) >= q ? 1 : 0.4 }}>
                                    GH₵{q.toLocaleString()}
                                </button>
                            ))}
                            <button type="button" onClick={() => setAmount(String(wallet.balance ?? 0))} style={{ padding: '4px 12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.03)', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600 }}>
                                Max
                            </button>
                        </div>

                        <div style={{ display: 'flex', gap: '0.75rem' }}>
                            <button type="button" onClick={() => { setModal(null); setAmount(''); setMomoRef(''); }} className="btn-outline" style={{ flex: 1, fontSize: '0.9rem' }}>Cancel</button>
                            <button type="button" onClick={() => void handleWithdraw()} disabled={isBusy || !amount || parseFloat(amount) <= 0 || parseFloat(amount) > (wallet.balance ?? 0) || !momoRef.trim()} className="btn-primary" style={{ flex: 1, fontSize: '0.9rem', gap: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                {isBusy ? <RefreshCw size={16} className="animate-spin" /> : <Banknote size={16} />}
                                {isBusy ? 'Processing…' : 'Withdraw Funds'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
