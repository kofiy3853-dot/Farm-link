'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  TrendingUp,
  TrendingDown,
  Search,
  RefreshCw,
  Globe2,
  Database,
  AlertTriangle,
  ArrowRight,
  MapPin,
  BarChart3,
  Clock,
  Plus,
  X,
} from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { GHANA_REGIONS } from '@/lib/ghanaRegions';
import { PRODUCT_CATEGORIES, formatCategory } from '@/lib/productCategories';
import { CategoryIllustration } from '@/components/AgriIllustrations';

const UNIT_OPTIONS = ['MT', '100kg Bag', '50kg Bag', 'Crate', 'Paint Rubber', 'Kg', 'Dozen', 'Bunch'];

interface WholesalePriceRecord {
  id: string;
  commodity: string;
  category: string;
  market: string;
  region: string;
  unit: string;
  wholesalePrice: number;
  previousPrice: number | null;
  changePct: number | null;
  availableVolumeMT: number | null;
  currency: string;
  source: string;
  updatedAt: string;
}

interface WholesaleFeedResponse {
  sourceType: 'EXTERNAL' | 'FARMLINK_INTERNAL';
  feedStatus: 'CONNECTED' | 'UNCONFIGURED' | 'ERROR';
  feedName: string;
  updatedAt: string;
  message: string;
  records: WholesalePriceRecord[];
  regions: string[];
  markets: string[];
  categories: string[];
}

type SortOption = 'commodity_asc' | 'price_desc' | 'price_asc' | 'change_desc';

export default function WholesaleMarketPricesPage() {
  const { user, isAuthenticated } = useAuthStore();
  const isAdmin = isAuthenticated && user?.role === 'ADMIN';

  const [data, setData] = useState<WholesaleFeedResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('commodity_asc');

  const [addOpen, setAddOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [obsForm, setObsForm] = useState({
    commodity: '',
    category: 'GRAINS',
    location: '',
    region: 'Greater Accra Region',
    unit: '100kg Bag',
    price: '',
    observationDate: new Date().toISOString().split('T')[0],
    source: 'FarmLink Field Survey',
    notes: '',
  });

  const fetchFeed = useCallback(async () => {
    setIsLoading(true);
    setLoadError(false);
    try {
      const res = await api.get<WholesaleFeedResponse>('/insights/wholesale-market');
      setData(res.data);
    } catch {
      setLoadError(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    api
      .get<WholesaleFeedResponse>('/insights/wholesale-market')
      .then((res) => {
        if (alive) {
          setData(res.data);
          setLoadError(false);
        }
      })
      .catch(() => {
        if (alive) setLoadError(true);
      })
      .finally(() => {
        if (alive) setIsLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const filteredRecords = useMemo(() => {
    const list = data?.records ?? [];
    const q = searchQuery.trim().toLowerCase();

    const filtered = list.filter((rec) => {
      if (regionFilter !== 'ALL' && rec.region !== regionFilter) return false;
      if (categoryFilter !== 'ALL' && rec.category !== categoryFilter) return false;
      if (q) {
        const hay = `${rec.commodity} ${rec.market} ${rec.region} ${rec.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'price_desc') return b.wholesalePrice - a.wholesalePrice;
      if (sortBy === 'price_asc') return a.wholesalePrice - b.wholesalePrice;
      if (sortBy === 'change_desc') return Math.abs(b.changePct ?? 0) - Math.abs(a.changePct ?? 0);
      return a.commodity.localeCompare(b.commodity);
    });
  }, [data?.records, searchQuery, regionFilter, categoryFilter, sortBy]);

  const isExternal = data?.sourceType === 'EXTERNAL' && data?.feedStatus === 'CONNECTED';
  const bannerColor = isExternal
    ? { bg: 'rgba(16, 185, 129, 0.1)', border: 'rgba(16, 185, 129, 0.35)', text: '#a7f3d0', icon: '#34d399' }
    : data?.feedStatus === 'ERROR'
      ? { bg: 'rgba(239, 68, 68, 0.1)', border: 'rgba(239, 68, 68, 0.35)', text: '#fecaca', icon: '#f87171' }
      : { bg: 'rgba(245, 158, 11, 0.08)', border: 'rgba(245, 158, 11, 0.3)', text: '#fde68a', icon: '#fbbf24' };

  const handleRecordObservation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!obsForm.commodity.trim() || !obsForm.location.trim() || !obsForm.price) {
      toast.error('Enter commodity, market location, and observed price.');
      return;
    }
    setIsSaving(true);
    try {
      await api.post('/market-prices', {
        commodity: obsForm.commodity.trim(),
        category: obsForm.category,
        location: obsForm.location.trim(),
        region: obsForm.region,
        unit: obsForm.unit.trim(),
        price: Number(obsForm.price),
        currency: 'GHS',
        observationDate: obsForm.observationDate,
        source: obsForm.source.trim() || undefined,
        notes: obsForm.notes.trim() || undefined,
      });
      toast.success('Market price observation recorded.');
      setAddOpen(false);
      setObsForm((prev) => ({ ...prev, commodity: '', location: '', price: '', notes: '' }));
      await fetchFeed();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      toast.error(msg || 'Failed to record observation.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: 1320, margin: '0 auto', width: '100%', padding: 'clamp(1.5rem, 3vw, 2.5rem) clamp(1rem, 4vw, 2.5rem) 4rem' }} className="animate-fade-in">
      <Toaster position="top-right" toastOptions={{ style: { background: '#151a18', color: '#fff' } }} />
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.75rem' }}>
        <div>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '0.32rem 0.8rem',
              borderRadius: 999,
              background: 'rgba(16, 185, 129, 0.12)',
              border: '1px solid rgba(16, 185, 129, 0.28)',
              color: '#34d399',
              fontSize: '0.75rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              marginBottom: '0.75rem',
            }}
          >
            <BarChart3 size={13} /> Wholesale Market Information
          </span>
          <h1 style={{ fontSize: 'clamp(1.75rem, 3.2vw, 2.5rem)', fontWeight: 800, color: 'var(--text-main)', margin: 0, lineHeight: 1.15 }}>
            Ghana Wholesale Produce Prices
          </h1>
          <p style={{ color: 'var(--text-muted)', margin: '0.5rem 0 0', fontSize: '0.96rem', maxWidth: 680 }}>
            Monitor commodity benchmarks by region and market, connected to an external wholesale feed when configured and grounded in live FarmLink listings otherwise.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="btn-primary"
              style={{ gap: 6 }}
            >
              <Plus size={15} /> Record Market Price
            </button>
          )}
          <Link href="/market-prices/reports" className="btn-secondary" style={{ textDecoration: 'none', gap: 6 }}>
            Opportunity Reports
          </Link>
          <button
            type="button"
            onClick={() => void fetchFeed()}
            className="btn-secondary"
            disabled={isLoading}
          >
            <RefreshCw size={15} className={isLoading ? 'animate-spin' : ''} />
            Refresh Feed
          </button>
          <Link href="/marketplace" className="btn-primary" style={{ textDecoration: 'none', gap: 6 }}>
            Browse Marketplace <ArrowRight size={15} />
          </Link>
        </div>
      </div>

      {/* Honest Feed Source Status Banner */}
      {data && (
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.75rem',
            padding: '0.9rem 1.15rem',
            borderRadius: 14,
            background: bannerColor.bg,
            border: `1px solid ${bannerColor.border}`,
            color: bannerColor.text,
            fontSize: '0.86rem',
            lineHeight: 1.55,
            marginBottom: '1.5rem',
          }}
        >
          {isExternal ? (
            <Globe2 size={18} color={bannerColor.icon} style={{ marginTop: 2, flexShrink: 0 }} />
          ) : data.feedStatus === 'ERROR' ? (
            <AlertTriangle size={18} color={bannerColor.icon} style={{ marginTop: 2, flexShrink: 0 }} />
          ) : (
            <Database size={18} color={bannerColor.icon} style={{ marginTop: 2, flexShrink: 0 }} />
          )}
          <div>
            <strong style={{ color: '#fff' }}>
              {isExternal
                ? `External Feed Connected — ${data.feedName}`
                : data.feedStatus === 'ERROR'
                  ? 'External Feed Unavailable — Fallback Active'
                  : 'Internal FarmLink Wholesale Benchmarks'}
            </strong>
            <div>{data.message}</div>
          </div>
        </div>
      )}

      {/* KPI Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        {[
          {
            label: 'Price Records',
            value: data ? String(data.records.length) : '—',
            icon: <BarChart3 size={18} color="#10b981" />,
          },
          {
            label: 'Regions Covered',
            value: data ? String(data.regions.length) : '—',
            icon: <MapPin size={18} color="#60a5fa" />,
          },
          {
            label: 'Data Source',
            value: !data ? '—' : isExternal ? 'External API' : 'FarmLink DB',
            icon: isExternal ? <Globe2 size={18} color="#34d399" /> : <Database size={18} color="#fbbf24" />,
          },
          {
            label: 'Last Updated',
            value: data
              ? new Date(data.updatedAt).toLocaleString('en-GB', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : '—',
            icon: <Clock size={18} color="#a78bfa" />,
          },
        ].map((kpi) => (
          <div key={kpi.label} className="glass-card" style={{ padding: '1.15rem 1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.55rem' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
                {kpi.label}
              </span>
              {kpi.icon}
            </div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-main)' }}>
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="glass-card" style={{ padding: '1.15rem', marginBottom: '1.5rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))', gap: '0.85rem' }}>
        <div style={{ position: 'relative' }}>
          <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
          <input
            type="search"
            className="input-field"
            style={{ paddingLeft: 38, paddingTop: 10, paddingBottom: 10, fontSize: '0.9rem' }}
            placeholder="Search commodity or market..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search wholesale market prices"
          />
        </div>

        <select
          className="input-field"
          style={{ padding: '10px 12px', fontSize: '0.9rem' }}
          value={regionFilter}
          onChange={(e) => setRegionFilter(e.target.value)}
          aria-label="Filter by region"
        >
          <option value="ALL">All Regions</option>
          {(data?.regions ?? []).map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>

        <select
          className="input-field"
          style={{ padding: '10px 12px', fontSize: '0.9rem' }}
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by category"
        >
          <option value="ALL">All Categories</option>
          {(data?.categories ?? []).map((c) => (
            <option key={c} value={c}>{formatCategory(c)}</option>
          ))}
        </select>

        <select
          className="input-field"
          style={{ padding: '10px 12px', fontSize: '0.9rem' }}
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortOption)}
          aria-label="Sort wholesale prices"
        >
          <option value="commodity_asc">Sort: Commodity (A–Z)</option>
          <option value="price_desc">Sort: Highest Price</option>
          <option value="price_asc">Sort: Lowest Price</option>
          <option value="change_desc">Sort: Biggest Variance</option>
        </select>
      </div>

      {/* Data Table */}
      <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
        {isLoading ? (
          <div style={{ padding: '3.5rem 1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            <RefreshCw size={28} className="animate-spin" style={{ margin: '0 auto 0.75rem', display: 'block', color: '#10b981' }} />
            Loading wholesale market information...
          </div>
        ) : loadError ? (
          <div style={{ padding: '3rem 1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            <AlertTriangle size={34} color="#f87171" style={{ margin: '0 auto 0.75rem', display: 'block' }} />
            <p style={{ margin: '0 0 1rem', color: 'var(--text-main)', fontWeight: 700 }}>
              Could not load wholesale market prices
            </p>
            <button type="button" onClick={() => void fetchFeed()} className="btn-primary">
              Try Again
            </button>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div style={{ padding: '3.5rem 1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            <BarChart3 size={34} style={{ margin: '0 auto 0.75rem', opacity: 0.4, display: 'block' }} />
            <p style={{ margin: 0, color: 'var(--text-main)', fontWeight: 700 }}>No matching wholesale records</p>
            <p style={{ margin: '0.35rem 0 0', fontSize: '0.88rem' }}>
              Adjust your search/filters or add active listings in the marketplace to generate internal benchmarks.
            </p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 780 }}>
              <thead>
                <tr style={{ background: 'rgba(255,255,255,0.025)' }}>
                  {['Commodity', 'Location / Region', 'Price / Unit', 'Observed Date', 'vs Traded / Prev', 'Source', 'Action'].map((head) => (
                    <th
                      key={head}
                      style={{
                        textAlign: head === 'Action' ? 'right' : 'left',
                        padding: '0.9rem 1rem',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                        color: 'var(--text-muted)',
                        borderBottom: '1px solid rgba(255,255,255,0.08)',
                      }}
                    >
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredRecords.map((rec) => {
                  const hasChange = rec.changePct !== null;
                  const isUp = (rec.changePct ?? 0) > 0;
                  const isDown = (rec.changePct ?? 0) < 0;
                  return (
                    <tr key={rec.id}>
                      <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                          <CategoryIllustration category={rec.category} size={30} />
                          <div>
                            <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.94rem' }}>
                              {rec.commodity}
                            </div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                              {formatCategory(rec.category)}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                        <div style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: '0.88rem' }}>{rec.market}</div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{rec.region}</div>
                      </td>
                      <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                        <strong style={{ color: '#34d399', fontSize: '0.98rem' }}>
                          {rec.currency} {rec.wholesalePrice.toLocaleString()}
                        </strong>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}> / {rec.unit}</span>
                      </td>
                      <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.84rem', color: 'var(--text-main)', whiteSpace: 'nowrap' }}>
                        {new Date(rec.updatedAt).toLocaleDateString('en-GB', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                        {hasChange ? (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              fontSize: '0.8rem',
                              fontWeight: 700,
                              color: isUp ? '#fbbf24' : isDown ? '#34d399' : 'var(--text-muted)',
                            }}
                          >
                            {isUp ? <TrendingUp size={13} /> : isDown ? <TrendingDown size={13} /> : null}
                            {isUp ? '+' : ''}{rec.changePct}%
                          </span>
                        ) : (
                          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>—</span>
                        )}
                      </td>
                      <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {rec.source}
                      </td>
                      <td style={{ padding: '0.9rem 1rem', borderBottom: '1px solid rgba(255,255,255,0.05)', textAlign: 'right' }}>
                        <Link
                          href={`/marketplace?search=${encodeURIComponent(rec.commodity)}`}
                          style={{ color: '#34d399', fontSize: '0.82rem', fontWeight: 700, textDecoration: 'underline', whiteSpace: 'nowrap' }}
                        >
                          Compare Listings
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Admin Record Market Price Modal */}
      {addOpen && isAdmin && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.72)', backdropFilter: 'blur(6px)', zIndex: 1300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <form onSubmit={handleRecordObservation} className="glass-card" style={{ width: '100%', maxWidth: 520, padding: '1.5rem', background: '#121715', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-main)' }}>
                Record Market Price Observation
              </h2>
              <button type="button" onClick={() => setAddOpen(false)} aria-label="Close modal" style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <input type="text" required className="input-field" placeholder="Commodity (e.g. White Maize)" value={obsForm.commodity} onChange={(e) => setObsForm({ ...obsForm, commodity: e.target.value })} style={{ padding: '10px 12px', fontSize: '0.88rem' }} />
              <select className="input-field" value={obsForm.category} onChange={(e) => setObsForm({ ...obsForm, category: e.target.value })} style={{ padding: '10px 12px', fontSize: '0.88rem' }}>
                {PRODUCT_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
              <input type="text" required className="input-field" placeholder="Market location (e.g. Techiman Central)" value={obsForm.location} onChange={(e) => setObsForm({ ...obsForm, location: e.target.value })} style={{ padding: '10px 12px', fontSize: '0.88rem' }} />
              <select className="input-field" value={obsForm.region} onChange={(e) => setObsForm({ ...obsForm, region: e.target.value })} style={{ padding: '10px 12px', fontSize: '0.88rem' }}>
                {GHANA_REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
              <input type="number" required min={0.01} step={0.01} className="input-field" placeholder="Observed price (GHS)" value={obsForm.price} onChange={(e) => setObsForm({ ...obsForm, price: e.target.value })} style={{ padding: '10px 12px', fontSize: '0.88rem' }} />
              <select className="input-field" value={obsForm.unit} onChange={(e) => setObsForm({ ...obsForm, unit: e.target.value })} style={{ padding: '10px 12px', fontSize: '0.88rem' }}>
                {UNIT_OPTIONS.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
              <input type="date" required className="input-field" value={obsForm.observationDate} onChange={(e) => setObsForm({ ...obsForm, observationDate: e.target.value })} style={{ padding: '10px 12px', fontSize: '0.88rem' }} />
              <input type="text" className="input-field" placeholder="Source" value={obsForm.source} onChange={(e) => setObsForm({ ...obsForm, source: e.target.value })} style={{ padding: '10px 12px', fontSize: '0.88rem' }} />
            </div>
            <input type="text" className="input-field" placeholder="Optional survey notes" value={obsForm.notes} onChange={(e) => setObsForm({ ...obsForm, notes: e.target.value })} style={{ padding: '10px 12px', fontSize: '0.88rem' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button type="button" onClick={() => setAddOpen(false)} className="btn-secondary">Cancel</button>
              <button type="submit" disabled={isSaving} className="btn-primary">
                {isSaving ? 'Saving...' : 'Save Observation'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
