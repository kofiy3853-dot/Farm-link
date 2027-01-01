/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useState, useMemo } from 'react';
import {
    Calculator, TrendingUp, TrendingDown, Package,
    AlertTriangle, ChevronDown, ChevronUp,
    Sprout, Coins, BarChart2, RefreshCw, CheckCircle,
} from 'lucide-react';
import api from '@/lib/api';
import toast, { Toaster } from 'react-hot-toast';
import { CropIllustration } from '@/components/AgriIllustrations';

/* ── crop catalogue ──────────────────────────────────────────── */
const CROPS = [
    { value: 'Maize',    label: 'Maize',    desc: 'Main season cereal'       },
    { value: 'Cassava',  label: 'Cassava',  desc: 'Year-round root crop'      },
    { value: 'Rice',     label: 'Rice',     desc: 'High-demand staple'        },
    { value: 'Soybeans', label: 'Soybeans', desc: 'Export-grade legume'       },
    { value: 'Cocoa',    label: 'Cocoa',    desc: 'Premium export commodity'  },
    { value: 'Tomato',   label: 'Tomato',   desc: 'High-value vegetable'      },
    { value: 'Yam',      label: 'Yam',      desc: "Ghana's iconic root crop"  },
    { value: 'Plantain', label: 'Plantain', desc: 'Year-round demand'         },
];

/* ── cost categories ─────────────────────────────────────────── */
const COST_FIELDS = [
    { key: 'seeds',      label: 'Seeds / Saplings',     placeholder: '500'  },
    { key: 'fertilizer', label: 'Fertilizer / Chemicals',placeholder: '1200' },
    { key: 'labor',      label: 'Labour / Machinery',   placeholder: '800'  },
    { key: 'transport',  label: 'Logistics / Transport', placeholder: '300'  },
] as const;

type CostKey = typeof COST_FIELDS[number]['key'];

/* ── small helpers ───────────────────────────────────────────── */
const fmt = (n: number, dec = 0) =>
    n.toLocaleString('en-GH', { minimumFractionDigits: dec, maximumFractionDigits: dec });

function Label({ children }: { children: React.ReactNode }) {
    return (
        <span style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>
            {children}
        </span>
    );
}

function FieldBox({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <Label>{label}</Label>
            {children}
        </div>
    );
}

/* ── ROI gauge ───────────────────────────────────────────────── */
function RoiGauge({ roi }: { roi: number }) {
    const clamped = Math.max(-100, Math.min(200, roi));
    // Map [-100, 200] → [0, 100] for the fill
    const pct = ((clamped + 100) / 300) * 100;
    const color = roi < 0 ? '#ef4444' : roi < 20 ? '#fbbf24' : roi < 60 ? '#10b981' : '#22c55e';
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Label>Return on Investment</Label>
                <span style={{ fontSize: '1.1rem', fontWeight: 800, color }}>{roi >= 0 ? '+' : ''}{roi.toFixed(1)}%</span>
            </div>
            <div style={{ height: 8, borderRadius: '99px', background: 'rgba(255,255,255,0.08)', overflow: 'hidden', position: 'relative' }}>
                {/* Zero-line marker */}
                <div style={{ position: 'absolute', left: '33.3%', top: 0, bottom: 0, width: 2, background: 'rgba(255,255,255,0.15)', zIndex: 1 }} />
                <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: '99px', transition: 'width 0.5s ease, background 0.3s' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.62rem', color: 'var(--text-muted)' }}>
                <span>-100%</span><span>0%</span><span>+200%</span>
            </div>
        </div>
    );
}

/* ── cost breakdown bar ──────────────────────────────────────── */
function CostBar({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
    const pct = total > 0 ? (value / total) * 100 : 0;
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>{label}</span>
                <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>GH₵{fmt(value)} <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>({pct.toFixed(0)}%)</span></span>
            </div>
            <div style={{ height: 5, borderRadius: '99px', background: 'rgba(255,255,255,0.07)' }}>
                <div style={{ width: `${pct}%`, height: '100%', borderRadius: '99px', background: color, transition: 'width 0.4s ease' }} />
            </div>
        </div>
    );
}

/* ══════════════════════════════════════════════════════════════
   MAIN PAGE
══════════════════════════════════════════════════════════════ */
export default function ProfitEstimator() {
    const [crop,         setCrop]         = useState('Maize');
    const [acres,        setAcres]        = useState(5);
    const [yieldPerAcre, setYieldPerAcre] = useState(2500);
    const [costs,        setCosts]        = useState<Record<CostKey, number>>({
        seeds: 500, fertilizer: 1200, labor: 800, transport: 300,
    });
    const [isCalculating, setIsCalculating] = useState(false);
    const [result,         setResult]        = useState<any>(null);
    const [showCostBreak,  setShowCostBreak] = useState(false);

    /* live derived values (no API needed) */
    const totalCosts   = useMemo(() => Object.values(costs).reduce((s, v) => s + (v || 0), 0), [costs]);
    const totalYieldKg = acres * yieldPerAcre;
    const selectedCrop = CROPS.find(c => c.value === crop)!;

    const handleCalculate = async () => {
        if (acres <= 0 || yieldPerAcre <= 0) { toast.error('Farm size and yield must be greater than 0'); return; }
        setIsCalculating(true);
        try {
            const res = await api.get(`/insights/predict/prices?crop=${crop}`);
            const avgPrice = Number(res.data.currentAvgPerKg ?? 0);
            const revenue  = totalYieldKg * avgPrice;
            const profit   = revenue - totalCosts;
            const roi      = totalCosts > 0 ? (profit / totalCosts) * 100 : 0;

            setResult({
                avgPrice:    avgPrice.toFixed(2),
                totalYield:  totalYieldKg,
                revenue,
                totalCosts,
                profit,
                roi,
                analysis:    res.data.note,
                crop,
            });
        } catch {
            toast.error('No market data available for this crop yet.');
        } finally {
            setIsCalculating(false);
        }
    };

    /* ═══════════════════════════════════════════════════════════
       RENDER
    ═══════════════════════════════════════════════════════════ */
    return (
        <div style={{ padding: 'clamp(1.5rem,4vw,3rem) clamp(1.5rem,5vw,5rem)', maxWidth: 1080, margin: '0 auto', width: '100%' }} className="animate-fade-in">
            <Toaster position="top-right" toastOptions={{ style: { background: '#1e2522', color: '#fff' } }} />

            {/* ── Page header ── */}
            <div style={{ marginBottom: '2rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.4rem' }}>
                    <div style={{ width: 36, height: 36, borderRadius: '10px', background: 'rgba(16,185,129,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Calculator size={18} color="var(--primary-color)" />
                    </div>
                    <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0 }}>Yield &amp; Profit Estimator</h1>
                </div>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', margin: 0 }}>
                    Enter your farm variables to get a revenue projection backed by live FarmLink market data.
                </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem', alignItems: 'start' }}>

                {/* ══ LEFT — Input panel ══ */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

                    {/* Crop selector */}
                    <div style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', padding: '1.25rem' }}>
                        <Label>Target Crop</Label>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem', marginTop: '0.75rem' }}>
                            {CROPS.map(c => (
                                <button key={c.value} onClick={() => { setCrop(c.value); setResult(null); }}
                                    title={c.desc}
                                    style={{
                                        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.25rem',
                                        padding: '0.6rem 0.3rem', borderRadius: '10px', border: 'none', cursor: 'pointer',
                                        background: crop === c.value ? 'rgba(16,185,129,0.15)' : 'rgba(255,255,255,0.03)',
                                        outline: crop === c.value ? '1.5px solid var(--primary-color)' : '1.5px solid transparent',
                                        transition: 'all 0.15s',
                                    }}>
                                    <CropIllustration crop={c.value} size={28} />
                                    <span style={{ fontSize: '0.62rem', fontWeight: 700, color: crop === c.value ? 'var(--primary-color)' : 'var(--text-muted)' }}>{c.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Farm variables */}
                    <div style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Sprout size={15} color="var(--primary-color)" />
                            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-main)' }}>Farm Variables</span>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                            <FieldBox label="Farm Size (Acres)">
                                <input id="acres" type="number" min="0.1" step="0.1" className="input-field" value={acres}
                                    onChange={e => { setAcres(Number(e.target.value)); setResult(null); }}
                                    style={{ padding: '10px 12px', fontSize: '1rem' }} title="Farm size in acres" />
                            </FieldBox>
                            <FieldBox label="Est. Yield (kg/acre)">
                                <input id="yield" type="number" min="1" className="input-field" value={yieldPerAcre}
                                    onChange={e => { setYieldPerAcre(Number(e.target.value)); setResult(null); }}
                                    style={{ padding: '10px 12px', fontSize: '1rem' }} title="Estimated yield per acre" />
                            </FieldBox>
                        </div>
                        {/* Live total yield preview */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.6rem 0.75rem', borderRadius: '9px', background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.15)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                <Package size={13} color="var(--primary-color)" />
                                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Total projected yield</span>
                            </div>
                            <span style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--primary-color)' }}>
                                {totalYieldKg.toLocaleString()} kg
                            </span>
                        </div>
                    </div>

                    {/* Cost inputs */}
                    <div style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <Coins size={15} color="var(--accent-color)" />
                                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-main)' }}>Expenses (GH₵)</span>
                            </div>
                            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent-color)' }}>Total: GH₵{fmt(totalCosts)}</span>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
                            {COST_FIELDS.map(f => (
                                <FieldBox key={f.key} label={f.label}>
                                    <input id={f.key} type="number" min="0" placeholder={f.placeholder} className="input-field"
                                        value={costs[f.key]}
                                        onChange={e => { setCosts(p => ({ ...p, [f.key]: Number(e.target.value) })); setResult(null); }}
                                        style={{ padding: '9px 12px', fontSize: '0.9rem' }}
                                        title={f.label} />
                                </FieldBox>
                            ))}
                        </div>

                        {/* Live cost breakdown bars */}
                        {totalCosts > 0 && (
                            <div>
                                <button onClick={() => setShowCostBreak(s => !s)}
                                    style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '0.72rem', fontWeight: 600, padding: 0 }}>
                                    {showCostBreak ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                                    {showCostBreak ? 'Hide' : 'Show'} breakdown
                                </button>
                                {showCostBreak && (
                                    <div style={{ marginTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }} className="animate-fade-in">
                                        {COST_FIELDS.map((f, i) => {
                                            const colors = ['#10b981','#3b82f6','#f59e0b','#8b5cf6'];
                                            return <CostBar key={f.key} label={f.label} value={costs[f.key]} total={totalCosts} color={colors[i]!} />;
                                        })}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* CTA */}
                    <button onClick={handleCalculate} disabled={isCalculating || acres <= 0 || yieldPerAcre <= 0}
                        className="btn-primary"
                        style={{ width: '100%', padding: '0.9rem', fontSize: '0.95rem', gap: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: (acres <= 0 || yieldPerAcre <= 0) ? 0.5 : 1 }}>
                        {isCalculating
                            ? <><RefreshCw size={17} className="animate-spin" /> Computing…</>
                            : <><Calculator size={17} /> Calculate Projection</>
                        }
                    </button>
                </div>

                {/* ══ RIGHT — Results panel ══ */}
                <div>
                    {!result ? (
                        /* Placeholder */
                        <div style={{ background: 'rgba(255,255,255,0.015)', border: '1px dashed rgba(255,255,255,0.1)', borderRadius: '16px', padding: '3.5rem 2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: '0.75rem', minHeight: 420 }}>
                            <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'rgba(255,255,255,0.04)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.25rem' }}>
                                <BarChart2 size={28} color="var(--text-muted)" style={{ opacity: 0.4 }} />
                            </div>
                            <p style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-main)', margin: 0 }}>Awaiting your inputs</p>
                            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0, maxWidth: 260, lineHeight: 1.6 }}>
                                Fill in the farm variables on the left and hit <strong style={{ color: 'var(--text-main)' }}>Calculate</strong> to see your profit projection.
                            </p>
                            {/* Hint cards */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.75rem', width: '100%', maxWidth: 320 }}>
                                {[
                                    { icon: <Sprout size={14} color="var(--primary-color)" />, text: '8 crops supported' },
                                    { icon: <BarChart2 size={14} color="#3b82f6" />, text: 'Live market prices' },
                                    { icon: <Coins size={14} color="#f59e0b" />, text: 'Live market average' },
                                    { icon: <TrendingUp size={14} color="#10b981" />, text: 'ROI & net profit' },
                                ].map(h => (
                                    <div key={h.text} style={{ padding: '0.65rem', borderRadius: '10px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                        {h.icon} {h.text}
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : (
                        /* Results */
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }} className="animate-fade-in">

                            {/* Header */}
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                                    <CropIllustration crop={selectedCrop.value} size={30} />
                                    <div>
                                        <p style={{ fontWeight: 800, fontSize: '1rem', margin: 0 }}>Projection: {result.crop}</p>
                                        <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', margin: 0 }}>Based on {acres} acres · {fmt(totalYieldKg)} kg total yield</p>
                                    </div>
                                </div>
                                <button onClick={() => setResult(null)} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', padding: '5px 12px', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 600 }}>
                                    Reset
                                </button>
                            </div>

                            {/* Top 2 stat cards */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                                <div style={{ borderRadius: '14px', padding: '1rem', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                                    <Label>Projected Yield</Label>
                                    <p style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)', margin: '0.3rem 0 0.15rem' }}>{fmt(result.totalYield)} <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--text-muted)' }}>kg</span></p>
                                    <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', margin: 0 }}>From {acres} acres</p>
                                </div>
                                <div style={{ borderRadius: '14px', padding: '1rem', background: 'rgba(59,130,246,0.07)', border: '1px solid rgba(59,130,246,0.2)' }}>
                                    <Label>Current Average Listing Price</Label>
                                    <p style={{ fontSize: '1.5rem', fontWeight: 800, color: '#93c5fd', margin: '0.3rem 0 0.15rem' }}>
                                        GH₵{result.avgPrice} <span style={{ fontSize: '0.75rem', fontWeight: 500, color: '#60a5fa' }}>/kg</span>
                                    </p>
                                    <p style={{ fontSize: '0.72rem', color: '#60a5fa', margin: 0 }}>Based on current marketplace listings</p>
                                </div>
                            </div>

                            {/* P&L rows */}
                            <div style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '14px', overflow: 'hidden' }}>
                                {[
                                    { label: 'Gross Revenue',  value: result.revenue,    sign: '+', color: '#10b981' },
                                    { label: 'Total Expenses', value: result.totalCosts, sign: '-', color: '#ef4444' },
                                ].map(row => (
                                    <div key={row.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.85rem 1rem', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{row.label}</span>
                                        <span style={{ fontWeight: 700, fontSize: '0.95rem', color: row.color }}>
                                            {row.sign}GH₵{fmt(row.value)}
                                        </span>
                                    </div>
                                ))}
                                {/* Net profit row */}
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem', background: result.profit >= 0 ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                        {result.profit >= 0
                                            ? <CheckCircle size={16} color="#10b981" />
                                            : <AlertTriangle size={16} color="#ef4444" />}
                                        <span style={{ fontWeight: 700, fontSize: '0.9rem', color: result.profit >= 0 ? '#10b981' : '#ef4444' }}>Net Profit</span>
                                    </div>
                                    <span style={{ fontWeight: 800, fontSize: '1.3rem', color: result.profit >= 0 ? '#10b981' : '#ef4444' }}>
                                        {result.profit >= 0 ? '+' : ''}GH₵{fmt(result.profit)}
                                    </span>
                                </div>
                            </div>

                            {/* ROI gauge */}
                            <div style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '14px', padding: '1rem' }}>
                                <RoiGauge roi={result.roi} />
                            </div>

                            {/* Warning if loss */}
                            {result.profit < 0 && (
                                <div style={{ display: 'flex', gap: '0.75rem', padding: '0.9rem 1rem', borderRadius: '12px', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.25)' }} className="animate-fade-in">
                                    <AlertTriangle size={17} color="#f59e0b" style={{ flexShrink: 0, marginTop: 1 }} />
                                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.6 }}>
                                        Your costs exceed projected revenue at the current market price. Consider reducing input expenses, increasing yield per acre, or waiting for a better price window.
                                    </p>
                                </div>
                            )}

                            {/* Per-unit insight */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.6rem' }}>
                                {[
                                    { label: 'Cost / kg',    value: `GH₵${(result.totalCosts / result.totalYield).toFixed(2)}` },
                                    { label: 'Revenue / kg', value: `GH₵${result.avgPrice}` },
                                    { label: 'Profit / kg',  value: `GH₵${((result.revenue - result.totalCosts) / result.totalYield).toFixed(2)}` },
                                ].map(s => (
                                    <div key={s.label} style={{ borderRadius: '10px', padding: '0.75rem', background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)', textAlign: 'center' }}>
                                        <p style={{ fontSize: '0.62rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', margin: '0 0 0.3rem' }}>{s.label}</p>
                                        <p style={{ fontWeight: 800, fontSize: '0.9rem', margin: 0 }}>{s.value}</p>
                                    </div>
                                ))}
                            </div>

                            {/* market basis note (historical average, not AI) */}
                            <div style={{ padding: '1rem', borderRadius: '12px', background: 'rgba(167,139,250,0.06)', border: '1px solid rgba(167,139,250,0.2)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                                    <BarChart2 size={15} color="#a78bfa" />
                                    <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#c4b5fd' }}>Market Basis</span>
                                </div>
                                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.65, fontStyle: 'italic' }}>
                                    &ldquo;{result.analysis}&rdquo;
                                </p>
                            </div>

                            {/* Profitability icon */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', padding: '0.75rem 1rem', borderRadius: '10px', background: result.profit >= 0 ? 'rgba(34,197,94,0.07)' : 'rgba(239,68,68,0.07)', border: `1px solid ${result.profit >= 0 ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)'}` }}>
                                {result.profit >= 0
                                    ? <TrendingUp size={18} color="#22c55e" />
                                    : <TrendingDown size={18} color="#ef4444" />}
                                <p style={{ fontSize: '0.78rem', margin: 0, color: result.profit >= 0 ? '#86efac' : '#fca5a5', fontWeight: 600 }}>
                                    {result.profit >= 0
                                        ? `Profitable at GH₵${result.avgPrice}/kg. You earn GH₵${((result.revenue - result.totalCosts) / result.totalYield).toFixed(2)} net per kg sold.`
                                        : `Break-even requires a market price of at least GH₵${(result.totalCosts / result.totalYield).toFixed(2)}/kg.`
                                    }
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
