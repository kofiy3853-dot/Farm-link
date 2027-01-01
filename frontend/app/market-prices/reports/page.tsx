'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  FileDown,
  FileSpreadsheet,
  FileJson,
  Printer,
  ArrowLeft,
  RefreshCw,
  AlertTriangle,
  TrendingUp,
  Search,
  BarChart3,
  MapPin,
  Package,
} from 'lucide-react';
import api from '@/lib/api';
import { formatCategory } from '@/lib/productCategories';
import { CategoryIllustration } from '@/components/AgriIllustrations';

type OpportunityLevel = 'HIGH' | 'MODERATE' | 'LOW';

interface OpportunityRow {
  commodity: string;
  category: string;
  region: string;
  supplyMT: number;
  demand30dMT: number;
  supplyGapMT: number;
  avgListingPrice: number | null;
  avgTradedPrice: number | null;
  opportunityLevel: OpportunityLevel;
  recommendation: string;
}

interface RegionalGapRow {
  region: string;
  activeListings: number;
  supplyMT: number;
  demand30dMT: number;
  netBalanceMT: number;
  status: 'DEFICIT' | 'BALANCED' | 'SURPLUS';
}

interface MarketOpportunityReport {
  generatedAt: string;
  windowDays: number;
  currency: 'GHS';
  dataSource: string;
  summary: {
    totalListings: number;
    totalSupplyMT: number;
    totalDemand30dMT: number;
    regionsCovered: number;
    highOpportunityCount: number;
    deficitRegionsCount: number;
  };
  opportunities: OpportunityRow[];
  regionalGaps: RegionalGapRow[];
}

function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => {
    if (ch === '&') return '&amp;';
    if (ch === '<') return '&lt;';
    if (ch === '>') return '&gt;';
    if (ch === '"') return '&quot;';
    return '&#39;';
  });
}

function triggerBlobDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function buildPrintableHtml(report: MarketOpportunityReport): string {
  const dateLabel = new Date(report.generatedAt).toLocaleString('en-GB');
  const oppRows = report.opportunities
    .map(
      (r) => `
      <tr>
        <td><strong>${escapeHtml(r.commodity)}</strong><br><span class="muted">${escapeHtml(formatCategory(r.category))}</span></td>
        <td>${escapeHtml(r.region)}</td>
        <td class="num">${r.supplyMT.toLocaleString()} MT</td>
        <td class="num">${r.demand30dMT.toLocaleString()} MT</td>
        <td class="num">${r.supplyGapMT > 0 ? '+' : ''}${r.supplyGapMT.toLocaleString()} MT</td>
        <td class="num">${r.avgListingPrice !== null ? `${report.currency} ${r.avgListingPrice.toLocaleString()}` : '—'}</td>
        <td><strong>${escapeHtml(r.opportunityLevel)}</strong></td>
        <td>${escapeHtml(r.recommendation)}</td>
      </tr>`
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>FarmLink Market Opportunity Report</title>
<style>
  body { font-family: Arial, sans-serif; color: #111; margin: 32px auto; max-width: 1024px; line-height: 1.45; }
  h1 { margin: 0 0 4px; font-size: 1.5rem; }
  .muted { color: #555; font-size: 0.85rem; }
  .summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 20px 0; }
  .kpi { border: 1px solid #ddd; border-radius: 8px; padding: 12px; }
  .kpi span { display: block; font-size: 0.72rem; text-transform: uppercase; color: #666; }
  .kpi strong { font-size: 1.25rem; }
  table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 0.84rem; }
  th, td { border-bottom: 1px solid #ddd; padding: 8px 6px; text-align: left; vertical-align: top; }
  th { font-size: 0.72rem; text-transform: uppercase; color: #444; background: #f5f5f5; }
  .num { text-align: right; white-space: nowrap; }
  @media print { body { margin: 12px; } }
</style>
</head>
<body>
  <h1>FarmLink Market Opportunity Report</h1>
  <p class="muted">Generated ${escapeHtml(dateLabel)} &bull; Rolling ${report.windowDays}-day demand window &bull; Source: ${escapeHtml(report.dataSource)}</p>
  <div class="summary">
    <div class="kpi"><span>Active Supply</span><strong>${report.summary.totalSupplyMT.toLocaleString()} MT</strong></div>
    <div class="kpi"><span>${report.windowDays}-Day Demand</span><strong>${report.summary.totalDemand30dMT.toLocaleString()} MT</strong></div>
    <div class="kpi"><span>High-Opportunity Gaps</span><strong>${report.summary.highOpportunityCount}</strong></div>
    <div class="kpi"><span>Deficit Regions</span><strong>${report.summary.deficitRegionsCount}</strong></div>
  </div>
  <h2>Commodity Opportunities by Region</h2>
  <table>
    <thead>
      <tr>
        <th>Commodity</th><th>Region</th><th class="num">Supply</th><th class="num">Demand</th><th class="num">Gap</th><th class="num">Avg Price</th><th>Level</th><th>Recommendation</th>
      </tr>
    </thead>
    <tbody>${oppRows || '<tr><td colspan="8">No active listings or orders found.</td></tr>'}</tbody>
  </table>
</body>
</html>`;
}

export default function MarketOpportunityReportsPage() {
  const [report, setReport] = useState<MarketOpportunityReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [downloading, setDownloading] = useState<'csv' | 'json' | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<'ALL' | OpportunityLevel>('ALL');
  const [regionFilter, setRegionFilter] = useState('ALL');

  const fetchReport = useCallback(async () => {
    setIsLoading(true);
    setLoadError(false);
    try {
      const res = await api.get<MarketOpportunityReport>('/insights/opportunity-reports');
      setReport(res.data);
    } catch {
      setLoadError(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    api
      .get<MarketOpportunityReport>('/insights/opportunity-reports')
      .then((res) => {
        if (alive) {
          setReport(res.data);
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

  const regions = useMemo(
    () => Array.from(new Set((report?.opportunities ?? []).map((o) => o.region))).sort(),
    [report?.opportunities]
  );

  const filteredOpportunities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (report?.opportunities ?? []).filter((row) => {
      if (levelFilter !== 'ALL' && row.opportunityLevel !== levelFilter) return false;
      if (regionFilter !== 'ALL' && row.region !== regionFilter) return false;
      if (q) {
        const hay = `${row.commodity} ${row.category} ${row.region} ${row.recommendation}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [report?.opportunities, searchQuery, levelFilter, regionFilter]);

  const handleServerDownload = async (format: 'csv' | 'json') => {
    setDownloading(format);
    try {
      const res = await api.get(`/insights/opportunity-reports/download?format=${format}`, {
        responseType: 'blob',
      });
      const dateTag = (report?.generatedAt ?? new Date().toISOString()).slice(0, 10);
      const blob = res.data as Blob;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `farmlink-market-opportunity-report-${dateTag}.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    } finally {
      setDownloading(null);
    }
  };

  const handleDownloadPrintable = () => {
    if (!report) return;
    const dateTag = report.generatedAt.slice(0, 10);
    triggerBlobDownload(
      `farmlink-market-opportunity-report-${dateTag}.html`,
      buildPrintableHtml(report),
      'text/html;charset=utf-8'
    );
  };

  const levelBadgeStyle = (level: OpportunityLevel) => {
    if (level === 'HIGH') {
      return { color: '#34d399', bg: 'rgba(16, 185, 129, 0.14)', border: 'rgba(16, 185, 129, 0.35)' };
    }
    if (level === 'MODERATE') {
      return { color: '#fbbf24', bg: 'rgba(245, 158, 11, 0.14)', border: 'rgba(245, 158, 11, 0.35)' };
    }
    return { color: '#94a3b8', bg: 'rgba(148, 163, 184, 0.12)', border: 'rgba(148, 163, 184, 0.28)' };
  };

  return (
    <div style={{ maxWidth: 1320, margin: '0 auto', width: '100%', padding: 'clamp(1.5rem, 3vw, 2.5rem) clamp(1rem, 4vw, 2.5rem) 4rem' }} className="animate-fade-in">
      <div style={{ marginBottom: '1.15rem' }}>
        <Link
          href="/market-prices"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)', fontSize: '0.88rem', textDecoration: 'none' }}
        >
          <ArrowLeft size={16} /> Back to Wholesale Market Prices
        </Link>
      </div>

      {/* Header & Download Actions */}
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
            <FileDown size={13} /> Downloadable Reports
          </span>
          <h1 style={{ fontSize: 'clamp(1.75rem, 3.2vw, 2.45rem)', fontWeight: 800, color: 'var(--text-main)', margin: 0, lineHeight: 1.15 }}>
            Market Opportunity Reports
          </h1>
          <p style={{ color: 'var(--text-muted)', margin: '0.5rem 0 0', fontSize: '0.95rem', maxWidth: 680 }}>
            Real-time supply-and-demand gap analysis generated directly from FarmLink&apos;s active listings and rolling 30-day orders. Export as CSV, JSON, or a print-ready HTML report.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            disabled={!report || downloading !== null}
            onClick={() => void handleServerDownload('csv')}
            className="btn-primary"
            style={{ gap: 6, padding: '0.65rem 1.05rem', fontSize: '0.86rem' }}
          >
            <FileSpreadsheet size={15} /> {downloading === 'csv' ? 'Exporting...' : 'Download CSV'}
          </button>
          <button
            type="button"
            disabled={!report || downloading !== null}
            onClick={() => void handleServerDownload('json')}
            className="btn-secondary"
            style={{ gap: 6, padding: '0.65rem 1rem', fontSize: '0.86rem' }}
          >
            <FileJson size={15} /> {downloading === 'json' ? 'Exporting...' : 'Download JSON'}
          </button>
          <button
            type="button"
            disabled={!report}
            onClick={handleDownloadPrintable}
            className="btn-secondary"
            style={{ gap: 6, padding: '0.65rem 1rem', fontSize: '0.86rem' }}
          >
            <Printer size={15} /> Printable Report
          </button>
        </div>
      </div>

      {/* KPI Summary */}
      {report && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '1rem', marginBottom: '1.75rem' }}>
          {[
            { label: 'Active Supply', value: `${report.summary.totalSupplyMT.toLocaleString()} MT`, icon: <Package size={18} color="#10b981" /> },
            { label: `${report.windowDays}-Day Demand`, value: `${report.summary.totalDemand30dMT.toLocaleString()} MT`, icon: <TrendingUp size={18} color="#60a5fa" /> },
            { label: 'High Opportunities', value: String(report.summary.highOpportunityCount), icon: <BarChart3 size={18} color="#34d399" /> },
            { label: 'Deficit Regions', value: String(report.summary.deficitRegionsCount), icon: <MapPin size={18} color="#fbbf24" /> },
          ].map((kpi) => (
            <div key={kpi.label} className="glass-card" style={{ padding: '1.15rem 1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
                  {kpi.label}
                </span>
                {kpi.icon}
              </div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)' }}>{kpi.value}</div>
            </div>
          ))}
        </div>
      )}

      {isLoading ? (
        <div className="glass-card" style={{ padding: '3.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          <RefreshCw size={28} className="animate-spin" style={{ margin: '0 auto 0.75rem', display: 'block', color: '#10b981' }} />
          Generating market opportunity report...
        </div>
      ) : loadError || !report ? (
        <div className="glass-card" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          <AlertTriangle size={34} color="#f87171" style={{ margin: '0 auto 0.75rem', display: 'block' }} />
          <p style={{ margin: '0 0 1rem', color: 'var(--text-main)', fontWeight: 700 }}>Could not generate opportunity report</p>
          <button type="button" onClick={() => void fetchReport()} className="btn-primary">
            Retry
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Regional Balance */}
          <section className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '1.15rem 1.35rem', borderBottom: '1px solid rgba(255,255,255,0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700, color: 'var(--text-main)' }}>
                Regional Supply vs Demand Balance
              </h2>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Generated {new Date(report.generatedAt).toLocaleString('en-GB')}
              </span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 620 }}>
                <thead>
                  <tr style={{ background: 'rgba(255,255,255,0.025)' }}>
                    {['Region', 'Active Listings', 'Supply (MT)', '30d Demand (MT)', 'Net Balance (MT)', 'Status'].map((h) => (
                      <th
                        key={h}
                        style={{
                          textAlign: 'left',
                          padding: '0.8rem 1rem',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em',
                          color: 'var(--text-muted)',
                          borderBottom: '1px solid rgba(255,255,255,0.08)',
                        }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {report.regionalGaps.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ padding: '1.75rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                        No regional supply or order records yet.
                      </td>
                    </tr>
                  ) : (
                    report.regionalGaps.map((row) => (
                      <tr key={row.region}>
                        <td style={{ padding: '0.8rem 1rem', fontWeight: 600, color: 'var(--text-main)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>{row.region}</td>
                        <td style={{ padding: '0.8rem 1rem', color: 'var(--text-muted)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>{row.activeListings}</td>
                        <td style={{ padding: '0.8rem 1rem', color: 'var(--text-main)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>{row.supplyMT.toLocaleString()}</td>
                        <td style={{ padding: '0.8rem 1rem', color: 'var(--text-main)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>{row.demand30dMT.toLocaleString()}</td>
                        <td style={{ padding: '0.8rem 1rem', fontWeight: 700, color: row.netBalanceMT < 0 ? '#fbbf24' : '#34d399', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                          {row.netBalanceMT > 0 ? '+' : ''}{row.netBalanceMT.toLocaleString()}
                        </td>
                        <td style={{ padding: '0.8rem 1rem', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                          <span
                            style={{
                              padding: '0.22rem 0.6rem',
                              borderRadius: 999,
                              fontSize: '0.7rem',
                              fontWeight: 800,
                              color: row.status === 'DEFICIT' ? '#fbbf24' : '#34d399',
                              background: row.status === 'DEFICIT' ? 'rgba(245,158,11,0.14)' : 'rgba(16,185,129,0.14)',
                            }}
                          >
                            {row.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Filters */}
          <div className="glass-card" style={{ padding: '1rem 1.15rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '0.85rem' }}>
            <div style={{ position: 'relative' }}>
              <Search size={15} color="var(--text-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
              <input
                type="search"
                className="input-field"
                style={{ paddingLeft: 36, paddingTop: 9, paddingBottom: 9, fontSize: '0.88rem' }}
                placeholder="Search commodity or region..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <select
              className="input-field"
              style={{ padding: '9px 12px', fontSize: '0.88rem' }}
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value as 'ALL' | OpportunityLevel)}
            >
              <option value="ALL">All Opportunity Levels</option>
              <option value="HIGH">High Opportunity</option>
              <option value="MODERATE">Moderate Opportunity</option>
              <option value="LOW">Low / Well Supplied</option>
            </select>
            <select
              className="input-field"
              style={{ padding: '9px 12px', fontSize: '0.88rem' }}
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
            >
              <option value="ALL">All Regions</option>
              {regions.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          {/* Commodity Opportunity Table */}
          <section className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 880 }}>
                <thead>
                  <tr style={{ background: 'rgba(255,255,255,0.025)' }}>
                    {['Commodity', 'Region', 'Supply / Demand', 'Gap (MT)', 'Avg Price (GHS/MT)', 'Level', 'Recommendation'].map((h) => (
                      <th
                        key={h}
                        style={{
                          textAlign: 'left',
                          padding: '0.85rem 1rem',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em',
                          color: 'var(--text-muted)',
                          borderBottom: '1px solid rgba(255,255,255,0.08)',
                        }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredOpportunities.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ padding: '2.5rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                        No opportunity records match your filters.
                      </td>
                    </tr>
                  ) : (
                    filteredOpportunities.map((row) => {
                      const badge = levelBadgeStyle(row.opportunityLevel);
                      return (
                        <tr key={`${row.commodity}-${row.region}`}>
                          <td style={{ padding: '0.85rem 1rem', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                              <CategoryIllustration category={row.category} size={28} />
                              <div>
                                <Link
                                  href={`/marketplace?search=${encodeURIComponent(row.commodity)}`}
                                  style={{ fontWeight: 700, color: 'var(--text-main)', textDecoration: 'none' }}
                                >
                                  {row.commodity}
                                </Link>
                                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                                  {formatCategory(row.category)}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: '0.85rem 1rem', color: 'var(--text-main)', fontSize: '0.86rem', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>{row.region}</td>
                          <td style={{ padding: '0.85rem 1rem', color: 'var(--text-muted)', fontSize: '0.84rem', borderBottom: '1px solid rgba(255,255,255,0.05)', whiteSpace: 'nowrap' }}>
                            {row.supplyMT.toLocaleString()} / {row.demand30dMT.toLocaleString()} MT
                          </td>
                          <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: row.supplyGapMT > 0 ? '#fbbf24' : '#34d399', borderBottom: '1px solid rgba(255,255,255,0.05)', whiteSpace: 'nowrap' }}>
                            {row.supplyGapMT > 0 ? `+${row.supplyGapMT.toLocaleString()}` : row.supplyGapMT.toLocaleString()}
                          </td>
                          <td style={{ padding: '0.85rem 1rem', color: 'var(--text-main)', fontSize: '0.86rem', borderBottom: '1px solid rgba(255,255,255,0.05)', whiteSpace: 'nowrap' }}>
                            {row.avgListingPrice !== null ? row.avgListingPrice.toLocaleString() : '—'}
                          </td>
                          <td style={{ padding: '0.85rem 1rem', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                            <span
                              style={{
                                display: 'inline-block',
                                padding: '0.22rem 0.6rem',
                                borderRadius: 999,
                                fontSize: '0.7rem',
                                fontWeight: 800,
                                color: badge.color,
                                background: badge.bg,
                                border: `1px solid ${badge.border}`,
                              }}
                            >
                              {row.opportunityLevel}
                            </span>
                          </td>
                          <td style={{ padding: '0.85rem 1rem', color: 'var(--text-muted)', fontSize: '0.82rem', lineHeight: 1.45, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                            {row.recommendation}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
