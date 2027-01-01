'use client';

import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  TrendingUp,
  Tractor,
  ShoppingCart,
  Truck,
  Activity,
  ShieldCheck,
  MapPin,
  Smartphone,
  SmartphoneNfc,
  Globe2,
  CheckCircle2,
  Bot,
  Newspaper,
  Zap,
  Layers,
  Star,
  Leaf,
  BadgePercent,
  Timer,
  Heart,
} from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';
import api from '@/lib/api';
import { useCartStore } from '@/lib/cartStore';
import { useWishlistStore } from '@/lib/wishlistStore';
import { useAuthStore } from '@/lib/store';
import { useRouter } from 'next/navigation';
import { MARKETPLACE_CATEGORIES, formatCategory } from '@/lib/productCategories';
import { CategoryIllustration } from '@/components/AgriIllustrations';
import HomeDiscountBanner from '@/components/HomeDiscountBanner';
import HomeLogisticsBanner from '@/components/HomeLogisticsBanner';
import HomeFarmerPromotionBanner from '@/components/HomeFarmerPromotionBanner';
import './home.css';

interface MarketTrend {
  crop: string;
  averagePrice: number | string;
  demandSignal: 'HIGH' | 'LOW' | 'STEADY';
  totalDemand: number;
}

interface FeaturedProduct {
  id: string;
  name: string;
  price: number;
  availableQuantity: number;
  qualityGrade?: string;
  category?: string;
  region: string;
  imageUrls?: string[];
  isOrganic?: boolean;
  flashSalePrice?: number | null;
  flashSaleEndsAt?: string | null;
  bulkDiscountPrice?: number | null;
  bulkDiscountMinMT?: number | null;
  isPromoted?: boolean;
  farmer?: {
    name?: string;
    rating?: number;
    isVerified?: boolean;
  };
}

interface NewsItem {
  id: string;
  title: string;
  category: string;
  published_at: string;
  url: string;
}

type StatsState = {
  totalListings: number;
  activeFarmers: number;
  ordersInTransit: number;
  regionsCovered: number;
};

const EMPTY_STATS: StatsState = {
  totalListings: 0,
  activeFarmers: 0,
  ordersInTransit: 0,
  regionsCovered: 0,
};

const toNumber = (value: unknown, fallback = 0) => {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
};

// Show only the 9 most-used categories on the homepage; link to /marketplace for the full list
const HOME_CATEGORIES = MARKETPLACE_CATEGORIES.filter((c) =>
  ['ALL', 'VEGETABLES', 'FRUITS', 'GRAINS', 'TUBERS', 'LEGUMES', 'POULTRY', 'DAIRY', 'CASH_CROPS'].includes(c.id)
);

export default function Home() {
  const [stats, setStats] = useState<StatsState>(EMPTY_STATS);
  const [statsLoaded, setStatsLoaded] = useState(false);
  const [statsError, setStatsError] = useState(false);

  const [marketTrends, setMarketTrends] = useState<MarketTrend[]>([]);
  const [marketLoaded, setMarketLoaded] = useState(false);
  const [marketError, setMarketError] = useState(false);

  const [featuredProducts, setFeaturedProducts] = useState<FeaturedProduct[]>([]);
  const [productsLoaded, setProductsLoaded] = useState(false);
  const [productsError, setProductsError] = useState(false);

  const [news, setNews] = useState<NewsItem[]>([]);
  const [newsLoaded, setNewsLoaded] = useState(false);
  const [newsError, setNewsError] = useState(false);
  const addCartItem = useCartStore((state) => state.addItem);
  const openCartDrawer = useCartStore((state) => state.openDrawer);

  const loadAll = useCallback(async (isCancelled: () => boolean = () => false) => {
    const loadStats = async () => {
      try {
        const res = await api.get('/insights/homepage-stats');
        if (isCancelled()) return;
        const d = (res.data ?? {}) as Partial<StatsState>;
        setStats({
          totalListings: toNumber(d.totalListings),
          activeFarmers: toNumber(d.activeFarmers),
          ordersInTransit: toNumber(d.ordersInTransit),
          regionsCovered: toNumber(d.regionsCovered),
        });
        setStatsError(false);
      } catch (error) {
        console.warn('Failed to fetch homepage stats:', error);
        if (!isCancelled()) setStatsError(true);
      } finally {
        if (!isCancelled()) setStatsLoaded(true);
      }
    };

    const loadMarket = async () => {
      try {
        const res = await api.get('/insights/market');
        if (isCancelled()) return;
        setMarketTrends(Array.isArray(res.data?.marketTrends) ? res.data.marketTrends : []);
        setMarketError(false);
      } catch (error) {
        console.warn('Failed to fetch market trends:', error);
        if (!isCancelled()) setMarketError(true);
      } finally {
        if (!isCancelled()) setMarketLoaded(true);
      }
    };

    const loadProducts = async () => {
      try {
        const res = await api.get('/products?available=true&limit=6');
        if (isCancelled()) return;
        setFeaturedProducts(Array.isArray(res.data) ? res.data : []);
        setProductsError(false);
      } catch (error) {
        console.warn('Failed to fetch featured products:', error);
        if (!isCancelled()) setProductsError(true);
      } finally {
        if (!isCancelled()) setProductsLoaded(true);
      }
    };

    const loadNews = async () => {
      try {
        const res = await api.get('/agric-news?limit=4');
        if (isCancelled()) return;
        setNews(Array.isArray(res.data?.news) ? res.data.news : []);
        setNewsError(false);
      } catch (error) {
        console.warn('Failed to fetch news:', error);
        if (!isCancelled()) setNewsError(true);
      } finally {
        if (!isCancelled()) setNewsLoaded(true);
      }
    };

    await Promise.all([loadStats(), loadMarket(), loadProducts(), loadNews()]);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void loadAll(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [loadAll]);

  const askFarmAi = (prompt: string) => {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(new CustomEvent('farmlink:open-ai', { detail: { prompt } }));
  };

  return (
    <div className="hm-page">
      {/* 1. HERO SECTION */}
      <section className="hm-hero">
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: 0.15,
            pointerEvents: 'none',
            background:
              'radial-gradient(circle at 70% 30%, var(--primary-color), transparent 50%), radial-gradient(circle at 30% 70%, #3b82f6, transparent 50%)',
          }}
        />

        <div className="hm-hero-grid">
          <div className="hm-hero-copy">
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '6px 12px',
                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                border: '1px solid rgba(16, 185, 129, 0.2)',
                borderRadius: '30px',
                color: 'var(--primary-color)',
                fontSize: '0.82rem',
                fontWeight: 600,
                marginBottom: '1.75rem',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              <Globe2 size={14} /> Ghana's agricultural marketplace
            </div>

            <h1
              style={{
                fontSize: 'clamp(2.1rem, 4.8vw, 4.35rem)',
                fontWeight: 800,
                lineHeight: 1.1,
                letterSpacing: '-0.02em',
                marginBottom: '1.5rem',
                background: 'linear-gradient(to right, #fff, #a7f3d0)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              Farm to market. Direct.
            </h1>

            <p
              style={{
                fontSize: 'clamp(1.02rem, 1.5vw, 1.25rem)',
                color: 'var(--text-muted)',
                maxWidth: '600px',
                marginBottom: '2.5rem',
                lineHeight: 1.6,
              }}
            >
              FarmLink connects Ghanaian farmers with buyers and carriers. No middlemen, no guesswork.
            </p>

            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <Link href="/register" className="hm-cta-primary">
                <Tractor size={20} /> Start Selling
              </Link>
              <Link href="/marketplace" className="hm-cta-secondary">
                <ShoppingCart size={20} /> Browse Produce
              </Link>
            </div>

            {/* Trust stats row */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', marginTop: '2.5rem', paddingTop: '2rem', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
              {[
                { value: '2,400+', label: 'Active farmers' },
                { value: '16', label: 'Regions covered' },
                { value: 'GHS 12M+', label: 'Traded on platform' },
              ].map((s) => (
                <div key={s.label}>
                  <p style={{ margin: 0, fontSize: 'clamp(1.25rem, 2vw, 1.6rem)', fontWeight: 800, color: 'var(--text-main)' }}>{s.value}</p>
                  <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 500 }}>{s.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="hm-hero-visual">
            <div
              style={{
                position: 'absolute',
                inset: '-20px',
                background: 'linear-gradient(135deg, var(--primary-color), #3b82f6)',
                opacity: 0.2,
                filter: 'blur(40px)',
                borderRadius: '50%',
              }}
            />
            <div
              style={{
                position: 'relative',
                width: '100%',
                maxWidth: '600px',
                height: 'clamp(300px, 42vw, 540px)',
                borderRadius: '30px',
                overflow: 'hidden',
                border: '1px solid rgba(255,255,255,0.1)',
                boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)',
              }}
            >
              <Image
                src="/images/hero-agriculture.jpg"
                alt="Farming in Ghana"
                fill
                priority
                sizes="(max-width: 900px) 100vw, 600px"
                style={{ objectFit: 'cover' }}
              />

              <div
                style={{
                  position: 'absolute',
                  bottom: '1.5rem',
                  left: '1rem',
                  right: '1rem',
                  backgroundColor: 'rgba(13, 17, 16, 0.85)',
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                  padding: '0.9rem 1.25rem',
                  borderRadius: '18px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
                }}
              >
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    backgroundColor: 'rgba(16, 185, 129, 0.2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <CheckCircle2 color="var(--primary-color)" size={20} />
                </div>
                <div>
                  <p
                    style={{
                      color: 'var(--text-muted)',
                      fontSize: '0.75rem',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      fontWeight: 600,
                      margin: 0,
                    }}
                  >
                    Sourcing
                  </p>
                  <p style={{ color: 'white', fontWeight: 700, fontSize: '1.05rem', margin: 0 }}>
                    Straight from the farm
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <HomeDiscountBanner />

      {/* 2. LIVE MARKET SNAPSHOT */}
      <section className="hm-snapshot-section">
          <div
            className="glass-card"
            style={{
              padding: 'clamp(1.25rem, 3vw, 2rem)',
              borderRadius: '24px',
              backgroundColor: 'rgba(13, 17, 16, 0.75)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255,255,255,0.06)',
              boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
            }}
          >
            {/* Ticker */}
            <div
              style={{
                display: 'flex',
                gap: '1.5rem',
                overflowX: 'auto',
                paddingBottom: '1.25rem',
                borderBottom: '1px solid rgba(255,255,255,0.06)',
                scrollbarWidth: 'none',
                alignItems: 'center',
              }}
              className="hide-scrollbar"
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  color: 'var(--primary-color)',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  whiteSpace: 'nowrap',
                  paddingRight: '1.5rem',
                  borderRight: '1px solid rgba(255,255,255,0.1)',
                }}
              >
                <Activity size={18} /> Live Market
              </div>
              {!marketLoaded ? (
                <div style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <Activity size={14} className="animate-spin" /> Synchronizing market prices...
                </div>
              ) : marketError ? (
                <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  Can't reach market prices right now.
                  <button type="button" onClick={() => void loadAll()} className="hm-retry-btn">
                    Retry
                  </button>
                </div>
              ) : marketTrends.length > 0 ? (
                marketTrends.map((item, i) => (
                  <div
                    key={`${item.crop}-${i}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      whiteSpace: 'nowrap',
                      padding: '0 0.75rem',
                      borderRight: i < marketTrends.length - 1 ? '1px solid rgba(255,255,255,0.1)' : 'none',
                    }}
                  >
                    <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{item.crop}</span>
                    <span style={{ color: 'var(--text-muted)' }}>
                      GHS {toNumber(item.averagePrice).toLocaleString()}/MT
                    </span>
                    <span
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        color:
                          item.demandSignal === 'HIGH'
                            ? '#f59e0b'
                            : item.demandSignal === 'LOW'
                              ? '#9ca3af'
                              : 'var(--text-muted)',
                        backgroundColor: item.demandSignal === 'HIGH' ? 'rgba(245,158,11,0.12)' : 'transparent',
                        padding: '2px 8px',
                        borderRadius: '12px',
                      }}
                    >
                      {item.demandSignal === 'HIGH'
                        ? 'High Demand'
                        : item.demandSignal === 'LOW'
                          ? 'Low Demand'
                          : 'Steady Demand'}
                    </span>
                  </div>
                ))
              ) : (
                <div style={{ color: 'var(--text-muted)' }}>No live market data yet.</div>
              )}
            </div>

            {/* Stats Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: '1.5rem', paddingTop: '1.5rem' }}>
              {[
                { label: 'Active Listings', value: stats.totalListings, color: 'var(--primary-color)' },
                { label: 'Active Farmers', value: stats.activeFarmers, color: 'var(--primary-color)' },
                { label: 'Orders in Transit', value: stats.ordersInTransit, color: '#3b82f6' },
                { label: 'Regions Covered', value: stats.regionsCovered, color: '#8b5cf6' },
              ].map((stat) => (
                <div key={stat.label} style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', alignItems: 'center', textAlign: 'center' }}>
                  <span style={{ fontSize: 'clamp(1.9rem, 3vw, 2.5rem)', fontWeight: 800, color: stat.color, lineHeight: 1 }}>
                    {!statsLoaded ? '...' : statsError ? '—' : stat.value.toLocaleString()}
                  </span>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem', fontWeight: 500 }}>
                    {stat.label}
                  </span>
                </div>
              ))}
            </div>
            {statsError && statsLoaded && (
              <p style={{ marginTop: '1rem', marginBottom: 0, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                Live stats unavailable.
                <button type="button" onClick={() => void loadAll()} className="hm-retry-btn">
                  Retry
                </button>
              </p>
            )}
            <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'flex-end' }}>
              <Link
                href="/market-prices"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--primary-color)', fontSize: '0.88rem', fontWeight: 700, textDecoration: 'none' }}
              >
                Open Wholesale Price Board <ArrowRight size={15} />
              </Link>
            </div>
          </div>
      </section>

      {/* 3. SHOP BY CATEGORY */}
      <section className="hm-section" style={{ paddingTop: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.5rem' }}>
              Browse by Category
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '1.05rem', margin: 0 }}>What are you looking for today?</p>
          </div>
          <Link href="/marketplace" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-main)', borderBottom: '1px solid var(--text-muted)', paddingBottom: '4px', fontWeight: 600, textDecoration: 'none' }}>
            View All Listings <ArrowRight size={18} />
          </Link>
        </div>

        <div className="hm-cat-grid">
          {HOME_CATEGORIES.map((cat) => (
              <Link
                key={cat.id}
                href={cat.id === 'ALL' ? '/marketplace' : `/marketplace?category=${cat.id}`}
                className="hm-cat-card"
              >
                <div className="hm-cat-media" aria-hidden="true">
                  <CategoryIllustration category={cat.id} size={72} className="hm-cat-photo" />
                </div>
                <span style={{ fontSize: '0.9rem', fontWeight: 600, textAlign: 'center', color: 'var(--text-main)' }}>{cat.label}</span>
              </Link>
            ))}
        </div>
      </section>

      {/* 5. FEATURED PRODUCE */}
      <section style={{ padding: 'clamp(3rem, 5vw, 5rem) clamp(1.25rem, 5vw, 8rem)', position: 'relative' }}>
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '1px', background: 'linear-gradient(to right, transparent, rgba(255,255,255,0.1), transparent)' }} />
        <div style={{ maxWidth: '1600px', margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '2rem', flexWrap: 'wrap', gap: '1.5rem' }}>
            <div>
              <h2 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.5rem' }}>
                On the market now
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '1.05rem', margin: 0 }}>
                Updated as farmers list produce.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              {[
                { label: 'All Produce', query: '' },
                { label: 'Price: Low to High', query: '?sort=price_asc' },
                { label: 'Available Now', query: '?available=true' },
                { label: 'Organic Only', query: '?isOrganic=true' },
              ].map((filter) => (
                <Link key={filter.label} href={`/marketplace${filter.query}`} className="hm-filter-chip">
                  {filter.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="hm-products-grid">
            {!productsLoaded ? (
              [1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="glass-card"
                  style={{ height: '400px', backgroundColor: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '20px' }}
                />
              ))
            ) : productsError ? (
              <div className="glass-card" style={{ gridColumn: '1 / -1', padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                Unable to load featured listings right now.{' '}
                <Link href="/marketplace" style={{ color: 'var(--primary-color)', textDecoration: 'underline' }}>
                  Browse marketplace
                </Link>
                <button type="button" onClick={() => void loadAll()} className="hm-retry-btn">
                  Retry
                </button>
              </div>
            ) : featuredProducts.length > 0 ? (
              featuredProducts.map((p) => (
                <div
                  key={p.id}
                  className="glass-card hm-product-card"
                  style={{
                    padding: '0',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    borderRadius: '20px',
                    border: '1px solid rgba(255,255,255,0.08)',
                  }}
                >
                  <Link href={`/products/${p.id}`} style={{ height: '220px', width: '100%', position: 'relative', display: 'block' }}>
                    <Image
                      src={p.imageUrls?.[0] || '/images/hero-agriculture.jpg'}
                      alt={p.name}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      style={{ objectFit: 'cover' }}
                    />
                    {p.farmer?.isVerified && (
                      <div
                        style={{
                          position: 'absolute',
                          top: '1rem',
                          left: '1rem',
                          padding: '6px 12px',
                          backgroundColor: 'rgba(13,17,16,0.8)',
                          backdropFilter: 'blur(8px)',
                          color: 'white',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          borderRadius: '8px',
                          border: '1px solid rgba(16,185,129,0.3)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        <ShieldCheck size={14} color="var(--primary-color)" /> Verified Farmer
                      </div>
                    )}
                    {/* Deal badge on image */}
                    {p.flashSalePrice != null && p.flashSaleEndsAt && new Date(p.flashSaleEndsAt) > new Date() && (
                      <div style={{ position: 'absolute', top: p.farmer?.isVerified ? '3rem' : '1rem', left: '1rem', display: 'flex', alignItems: 'center', gap: 4, padding: '4px 10px', borderRadius: 7, background: 'rgba(239,68,68,0.85)', color: '#fff', fontSize: '0.68rem', fontWeight: 700 }}>
                        <Zap size={10} /> FLASH SALE
                      </div>
                    )}
                    {p.bulkDiscountPrice != null && !(p.flashSalePrice != null && p.flashSaleEndsAt && new Date(p.flashSaleEndsAt) > new Date()) && (
                      <div style={{ position: 'absolute', top: p.farmer?.isVerified ? '3rem' : '1rem', left: '1rem', display: 'flex', alignItems: 'center', gap: 4, padding: '4px 10px', borderRadius: 7, background: 'rgba(59,130,246,0.85)', color: '#fff', fontSize: '0.68rem', fontWeight: 700 }}>
                        <Layers size={10} /> BULK DEAL
                      </div>
                    )}
                    {toNumber(p.farmer?.rating, 0) > 0 && (
                      <div
                        style={{
                          position: 'absolute',
                          bottom: '0.75rem',
                          right: '0.75rem',
                          padding: '4px 10px',
                          backgroundColor: 'rgba(13,17,16,0.88)',
                          border: '1px solid rgba(255,255,255,0.12)',
                          borderRadius: '20px',
                          color: '#fbbf24',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        ★ {toNumber(p.farmer?.rating, 0).toFixed(1)}
                      </div>
                    )}
                  </Link>

                  <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', flex: 1, backgroundColor: 'rgba(0,0,0,0.2)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>
                      <MapPin size={14} color="var(--primary-color)" /> {p.region}
                      {p.category && (
                        <span
                          style={{
                            marginLeft: 'auto',
                            padding: '3px 9px',
                            borderRadius: '6px',
                            backgroundColor: 'rgba(59,130,246,0.12)',
                            border: '1px solid rgba(59,130,246,0.3)',
                            color: '#93c5fd',
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            textTransform: 'uppercase',
                            letterSpacing: '0.04em',
                          }}
                        >
                          {formatCategory(p.category)}
                        </span>
                      )}
                    </div>
                    <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '1.2rem' }}>
                      <Link href={`/products/${p.id}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                        {p.name}
                      </Link>
                    </h3>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', paddingBottom: '1.25rem', borderBottom: '1px solid rgba(255,255,255,0.06)', marginBottom: '1.25rem' }}>
                      <div>
                        {/* Flash sale price */}
                        {p.flashSalePrice != null && p.flashSaleEndsAt && new Date(p.flashSaleEndsAt) > new Date() ? (
                          <>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '0.2rem' }}>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px', borderRadius: 5, background: 'rgba(239,68,68,0.15)', color: '#fca5a5', fontSize: '0.65rem', fontWeight: 700, textTransform: 'uppercase' }}>
                                <Zap size={9} /> Flash Sale
                              </span>
                              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textDecoration: 'line-through' }}>
                                GHS {toNumber(p.price).toLocaleString()}
                              </span>
                            </div>
                            <p style={{ fontSize: '1.35rem', fontWeight: 800, color: '#f87171', margin: 0 }}>
                              GHS {toNumber(p.flashSalePrice).toLocaleString()}
                              <span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-muted)' }}>/MT</span>
                              <span style={{ marginLeft: 8, fontSize: '0.72rem', fontWeight: 700, color: '#fca5a5', background: 'rgba(239,68,68,0.12)', padding: '2px 7px', borderRadius: 5 }}>
                                -{Math.round(((p.price - p.flashSalePrice) / p.price) * 100)}%
                              </span>
                            </p>
                          </>
                        ) : p.bulkDiscountPrice != null && p.bulkDiscountMinMT != null ? (
                          <>
                            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.3rem', letterSpacing: '0.05em' }}>Price</p>
                            <p style={{ fontSize: '1.35rem', fontWeight: 800, color: 'white', margin: '0 0 0.2rem' }}>
                              GHS {toNumber(p.price).toLocaleString()}
                              <span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-muted)' }}>/MT</span>
                            </p>
                            <p style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.72rem', color: '#60a5fa', margin: 0 }}>
                              <Layers size={11} /> Bulk ≥{p.bulkDiscountMinMT} MT: GHS {toNumber(p.bulkDiscountPrice).toLocaleString()}
                              <span style={{ fontWeight: 700, color: '#93c5fd' }}>(-{Math.round(((p.price - p.bulkDiscountPrice) / p.price) * 100)}%)</span>
                            </p>
                          </>
                        ) : (
                          <>
                            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.3rem', letterSpacing: '0.05em' }}>Price</p>
                            <p style={{ fontSize: '1.35rem', fontWeight: 800, color: 'white', margin: 0 }}>
                              GHS {toNumber(p.price).toLocaleString()}
                              <span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-muted)' }}>/MT</span>
                            </p>
                          </>
                        )}
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.3rem', letterSpacing: '0.05em' }}>Available</p>
                        <p style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-main)', margin: 0 }}>
                          {toNumber(p.availableQuantity).toLocaleString()} MT
                        </p>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '0.6rem', marginTop: 'auto', flexWrap: 'wrap' }}>
                      <Link
                        href={`/products/${p.id}`}
                        style={{
                          flex: '1 1 100px',
                          padding: '0.72rem 0.65rem',
                          textAlign: 'center',
                          backgroundColor: 'rgba(255,255,255,0.05)',
                          border: '1px solid rgba(255,255,255,0.1)',
                          color: 'white',
                          fontWeight: 600,
                          fontSize: '0.88rem',
                          borderRadius: '12px',
                          textDecoration: 'none',
                        }}
                      >
                        Details
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          addCartItem({
                            productId: p.id,
                            name: p.name,
                            price: p.price,
                            imageUrl: p.imageUrls?.[0],
                            category: p.category,
                            region: p.region,
                            farmerName: p.farmer?.name,
                            minOrderQuantity: 1,
                            availableQuantity: toNumber(p.availableQuantity, 1),
                            qualityGrade: p.qualityGrade,
                          });
                          openCartDrawer();
                        }}
                        style={{
                          flex: '1 1 115px',
                          padding: '0.72rem 0.65rem',
                          textAlign: 'center',
                          backgroundColor: 'rgba(16,185,129,0.14)',
                          border: '1px solid rgba(16,185,129,0.35)',
                          color: '#34d399',
                          fontWeight: 600,
                          fontSize: '0.88rem',
                          borderRadius: '12px',
                          cursor: 'pointer',
                        }}
                      >
                        Add to Cart
                      </button>
                      <Link
                        href={`/checkout/${p.id}`}
                        style={{
                          flex: '1 1 105px',
                          padding: '0.72rem 0.65rem',
                          textAlign: 'center',
                          backgroundColor: 'var(--primary-color)',
                          color: 'white',
                          fontWeight: 600,
                          fontSize: '0.88rem',
                          borderRadius: '12px',
                          textDecoration: 'none',
                          boxShadow: '0 4px 15px rgba(16,185,129,0.3)',
                        }}
                      >
                        Buy Now
                      </Link>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="glass-card" style={{ gridColumn: '1 / -1', padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                Nothing listed yet.{' '}
                <Link href="/register" style={{ color: 'var(--primary-color)', textDecoration: 'underline' }}>
                  Add the first listing
                </Link>
              </div>
            )}
          </div>

          <div style={{ textAlign: 'center', marginTop: '2.75rem' }}>
            <Link
              href="/marketplace"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                color: 'var(--text-main)',
                borderBottom: '1px solid var(--primary-color)',
                paddingBottom: '4px',
                fontWeight: 600,
                textDecoration: 'none',
              }}
            >
              Browse All Listings <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* 6. DEALS SPOTLIGHT */}
      <DealsSpotlight />

      {/* 7. HOW IT WORKS */}
      <section className="hm-section">
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h2 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.85rem' }}>
            Three steps, that's it
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '1.05rem', maxWidth: '600px', margin: '0 auto' }}>
            Farmers list, buyers order, and carriers deliver.
          </p>
        </div>

        <div className="hm-steps-grid">
          {[
            { step: '1', title: 'List your produce', desc: 'Set a price, grade and quantity. Your listing goes live immediately.', icon: <Tractor size={30} /> },
            { step: '2', title: 'Buyers place orders', desc: 'Payment is held in escrow until you confirm delivery.', icon: <ShoppingCart size={30} /> },
            { step: '3', title: 'Carrier picks up', desc: 'Book transport through Logistics or use your own arrangement.', icon: <Truck size={30} /> },
          ].map((item) => (
            <div key={item.step} className="hm-step-card">
              <div className="hm-step-num">{item.step}</div>
              <div
                style={{
                  width: '74px',
                  height: '74px',
                  borderRadius: '22px',
                  backgroundColor: 'var(--bg-color)',
                  border: '1px solid rgba(16,185,129,0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '1.25rem',
                  color: 'var(--primary-color)',
                  boxShadow: '0 10px 30px rgba(16,185,129,0.1) inset',
                }}
              >
                {item.icon}
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.75rem' }}>{item.title}</h3>
              <p style={{ color: 'var(--text-muted)', lineHeight: 1.6, margin: 0 }}>{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 8. UNIFIED PLATFORM */}
      <section className="hm-section">
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h2 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.85rem' }}>
            Built for everyone in the chain
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '1.05rem', maxWidth: '600px', margin: '0 auto' }}>
            Whether you grow it, buy it, or move it, FarmLink has a dashboard for you.
          </p>
        </div>

        <div className="hm-stakeholders-grid">
          <div className="glass-card" style={{ padding: 'clamp(1.75rem, 3vw, 2.75rem)', borderRadius: '24px', border: '1px solid rgba(16,185,129,0.2)', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: 0, right: 0, width: '150px', height: '150px', background: 'radial-gradient(circle, rgba(16,185,129,0.1), transparent 70%)', borderRadius: '50%', transform: 'translate(30%, -30%)' }} />
            <Tractor size={44} color="#10b981" style={{ marginBottom: '1.5rem' }} />
            <h3 style={{ fontSize: '1.65rem', fontWeight: 800, color: 'white', marginBottom: '1.25rem' }}>For Farmers</h3>
            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 2rem 0', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {['List crops in minutes', 'Set your own price', 'Reach buyers across Ghana'].map((t) => (
                <li key={t} style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', color: 'var(--text-muted)', fontSize: '1rem' }}>
                  <CheckCircle2 size={18} color="#10b981" /> {t}
                </li>
              ))}
            </ul>
            <Link href="/register" style={{ display: 'inline-flex', padding: '0.8rem 1.5rem', backgroundColor: 'rgba(16,185,129,0.1)', color: '#10b981', fontWeight: 600, borderRadius: '8px', textDecoration: 'none' }}>
              Join as Farmer &rarr;
            </Link>
          </div>

          <div className="glass-card" style={{ padding: 'clamp(1.75rem, 3vw, 2.75rem)', borderRadius: '24px', border: '1px solid rgba(59,130,246,0.2)', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: 0, right: 0, width: '150px', height: '150px', background: 'radial-gradient(circle, rgba(59,130,246,0.1), transparent 70%)', borderRadius: '50%', transform: 'translate(30%, -30%)' }} />
            <ShoppingCart size={44} color="#3b82f6" style={{ marginBottom: '1.5rem' }} />
            <h3 style={{ fontSize: '1.65rem', fontWeight: 800, color: 'white', marginBottom: '1.25rem' }}>For Buyers</h3>
            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 2rem 0', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {['Farmers with verified profiles', 'Bulk and recurring orders', 'Escrow-protected checkout'].map((t) => (
                <li key={t} style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', color: 'var(--text-muted)', fontSize: '1rem' }}>
                  <CheckCircle2 size={18} color="#3b82f6" /> {t}
                </li>
              ))}
            </ul>
            <Link href="/marketplace" style={{ display: 'inline-flex', padding: '0.8rem 1.5rem', backgroundColor: 'rgba(59,130,246,0.1)', color: '#60a5fa', fontWeight: 600, borderRadius: '8px', textDecoration: 'none' }}>
              Start Buying &rarr;
            </Link>
          </div>

          <div className="glass-card" style={{ padding: 'clamp(1.75rem, 3vw, 2.75rem)', borderRadius: '24px', border: '1px solid rgba(139,92,246,0.2)', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: 0, right: 0, width: '150px', height: '150px', background: 'radial-gradient(circle, rgba(139,92,246,0.1), transparent 70%)', borderRadius: '50%', transform: 'translate(30%, -30%)' }} />
            <Truck size={44} color="#8b5cf6" style={{ marginBottom: '1.5rem' }} />
            <h3 style={{ fontSize: '1.65rem', fontWeight: 800, color: 'white', marginBottom: '1.25rem' }}>For Logistics</h3>
            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 2rem 0', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {['Pick up open delivery requests', 'Quote your own price', 'Manage active shipments'].map((t) => (
                <li key={t} style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', color: 'var(--text-muted)', fontSize: '1rem' }}>
                  <CheckCircle2 size={18} color="#8b5cf6" /> {t}
                </li>
              ))}
            </ul>
            <Link href="/logistics" style={{ display: 'inline-flex', padding: '0.8rem 1.5rem', backgroundColor: 'rgba(139,92,246,0.1)', color: '#a78bfa', fontWeight: 600, borderRadius: '8px', textDecoration: 'none' }}>
              Manage Fleet &rarr;
            </Link>
          </div>
        </div>
      </section>

      <HomeFarmerPromotionBanner />

      <HomeLogisticsBanner />

      {/* 10. AI ASSISTANCE */}
      <section
        style={{
          padding: 'clamp(3.5rem, 6vw, 6rem) clamp(1.25rem, 5vw, 8rem)',
          backgroundColor: 'rgba(0,0,0,0.4)',
          position: 'relative',
          overflow: 'hidden',
          borderTop: '1px solid rgba(255,255,255,0.05)',
          borderBottom: '1px solid rgba(255,255,255,0.05)',
        }}
      >
        <div style={{ position: 'absolute', right: '-10%', top: '-20%', width: '40vw', height: '40vw', background: 'radial-gradient(circle, rgba(59,130,246,0.05), transparent 70%)', borderRadius: '50%', pointerEvents: 'none' }} />
        <div className="hm-ai-wrap">
          <div className="hm-ai-col">
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 16px', backgroundColor: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.2)', borderRadius: '30px', color: '#60a5fa', fontSize: '0.85rem', fontWeight: 600, marginBottom: '1.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              <Activity size={14} /> Built-in farm assistant
            </div>
            <h2 style={{ fontSize: 'clamp(1.9rem, 3.5vw, 3rem)', fontWeight: 800, color: 'white', marginBottom: '1.25rem', lineHeight: 1.1 }}>
              Ask anything about the marketplace.
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '1.12rem', marginBottom: '2.5rem', lineHeight: 1.6 }}>
              Nana is FarmLink's chat assistant. She knows the live listings, prices and your orders — not just generic farming advice.
            </p>

            <div className="hm-ai-features">
              {[
                { title: 'ASK FARM AI', desc: 'Chat about prices, storage, escrow, and how to use FarmLink — from the button on any page.', icon: <Bot size={22} color="#60a5fa" /> },
                { title: 'Live Price Trends', desc: 'Average traded prices and demand, calculated from real orders on the platform.', icon: <TrendingUp size={22} color="#60a5fa" /> },
                { title: 'Regional Supply', desc: 'Active listing volumes mapped by region so you know where produce is available.', icon: <MapPin size={22} color="#60a5fa" /> },
                { title: 'Agri News Digest', desc: 'Automated summaries of Ghana & West Africa agricultural news.', icon: <Newspaper size={22} color="#60a5fa" /> },
              ].map((feat) => (
                <div key={feat.title} style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  <div style={{ width: '44px', height: '44px', borderRadius: '12px', backgroundColor: 'rgba(59,130,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {feat.icon}
                  </div>
                  <h4 style={{ color: 'white', fontWeight: 700, fontSize: '1.05rem', margin: 0 }}>{feat.title}</h4>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.5, margin: 0 }}>{feat.desc}</p>
                </div>
              ))}
            </div>

            <Link href="/agric-news" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.95rem 1.75rem', backgroundColor: 'rgba(59,130,246,0.1)', color: '#60a5fa', border: '1px solid rgba(59,130,246,0.3)', fontWeight: 600, borderRadius: '12px', textDecoration: 'none' }}>
              Read Agri News <ArrowRight size={18} />
            </Link>
          </div>

          <div className="hm-ai-col" style={{ display: 'flex', justifyContent: 'center' }}>
            <div className="glass-card" style={{ width: '100%', maxWidth: '600px', padding: 'clamp(1.5rem, 3vw, 2rem)', borderRadius: '24px', border: '1px solid rgba(59,130,246,0.2)', boxShadow: '0 30px 60px rgba(0,0,0,0.6), 0 0 40px rgba(59,130,246,0.1)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                <div style={{ width: '44px', height: '44px', borderRadius: '50%', backgroundColor: 'rgba(59,130,246,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Bot size={22} color="#60a5fa" />
                </div>
                <div>
                  <p style={{ color: 'white', fontWeight: 700, margin: 0 }}>ASK FARM AI</p>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', margin: 0 }}>FarmLink&apos;s chat assistant</p>
                </div>
              </div>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '1.5rem' }}>
                Click any prompt below or use the chat button at the bottom-right corner of any page. Answers about listings and prices are grounded in FarmLink&apos;s live marketplace data.
              </p>
              <p style={{ color: '#60a5fa', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.75rem' }}>
                Try asking
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {['Current marketplace prices', 'How does escrow work?', 'Best maize storage tips'].map((q) => (
                  <button key={q} type="button" onClick={() => askFarmAi(q)} className="hm-ai-prompt-btn">
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 11. AGRICULTURE NEWS */}
      <section className="hm-section">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.5rem' }}>
              Agriculture news
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '1.05rem', margin: 0 }}>
              Ghana and West Africa farming news, updated automatically.
            </p>
          </div>
          <Link href="/agric-news" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-main)', borderBottom: '1px solid var(--text-muted)', paddingBottom: '4px', fontWeight: 600, textDecoration: 'none' }}>
            Open Full Digest <ArrowRight size={18} />
          </Link>
        </div>

        <div className="hm-news-grid">
          {!newsLoaded ? (
            [1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="glass-card"
                style={{ padding: '1.5rem', minHeight: '110px', backgroundColor: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '16px' }}
              />
            ))
          ) : newsError ? (
            <div className="glass-card" style={{ gridColumn: '1 / -1', padding: '1.5rem', color: 'var(--text-muted)', textAlign: 'center' }}>
              Market news is temporarily unavailable.
              <button type="button" onClick={() => void loadAll()} className="hm-retry-btn">
                Retry
              </button>
            </div>
          ) : news.length > 0 ? (
            news.map((n) => (
              <Link key={n.id} href={`/agric-news/${n.id}`} className="hm-news-card">
                <div style={{ padding: '10px', backgroundColor: 'rgba(59, 130, 246, 0.1)', borderRadius: '12px', flexShrink: 0 }}>
                  <Globe2 size={20} color="#3b82f6" />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.45rem', flexWrap: 'wrap' }}>
                    <span style={{ color: '#3b82f6', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      {n.category}
                    </span>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                      • {new Date(n.published_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                    </span>
                  </div>
                  <h4 style={{ fontSize: '1rem', fontWeight: 600, color: 'white', lineHeight: 1.5, margin: 0 }}>{n.title}</h4>
                </div>
              </Link>
            ))
          ) : (
            <div className="glass-card" style={{ gridColumn: '1 / -1', padding: '1.5rem', color: 'var(--text-muted)', textAlign: 'center' }}>
              No market news yet.
            </div>
          )}
        </div>
      </section>

      {/* 12. DOWNLOAD APP */}
      <section className="hm-section" style={{ paddingTop: '1.5rem', paddingBottom: '3.5rem' }}>
        <div className="hm-mobile-banner">
          <div style={{ flex: '1 1 min(100%, 380px)' }}>
            <h2 style={{ fontSize: 'clamp(1.85rem, 3.5vw, 3rem)', fontWeight: 800, color: 'white', marginBottom: '1.25rem', lineHeight: 1.1 }}>
              FarmLink on your phone.
            </h2>
            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 2rem 0', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <li style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 700 }}>
                Planned for the mobile app — not released yet
              </li>
              {[
                'Push notifications for new orders',
                'Chat with buyers and sellers in real-time',
                'Offline mode for remote farm access',
              ].map((item) => (
                <li key={item} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'rgba(255,255,255,0.85)', fontSize: '1.02rem' }}>
                  <CheckCircle2 size={18} color="var(--primary-color)" /> {item}
                </li>
              ))}
            </ul>

            <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.85rem', padding: '0.85rem 1.5rem', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.2)', backdropFilter: 'blur(10px)' }}>
                <Smartphone size={22} color="white" />
                <div style={{ color: 'white', fontWeight: 600, fontSize: '0.95rem' }}>iOS Coming Soon</div>
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.85rem', padding: '0.85rem 1.5rem', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.2)', backdropFilter: 'blur(10px)' }}>
                <SmartphoneNfc size={22} color="white" />
                <div style={{ color: 'white', fontWeight: 600, fontSize: '0.95rem' }}>Android Coming Soon</div>
              </div>
            </div>
          </div>

          <div style={{ flex: '1 1 min(100%, 280px)', display: 'flex', justifyContent: 'center' }}>
            <div style={{ width: 'min(280px, 100%)', height: '520px', backgroundColor: 'var(--bg-color)', borderRadius: '38px', border: '10px solid #222', position: 'relative', overflow: 'hidden', boxShadow: '20px 20px 60px rgba(0,0,0,0.6)' }}>
              <div style={{ position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)', width: '110px', height: '22px', backgroundColor: '#222', borderBottomLeftRadius: '14px', borderBottomRightRadius: '14px', zIndex: 10 }} />

              <div style={{ padding: '2.75rem 1.25rem 1.25rem', height: '100%', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <h4 style={{ color: 'white', fontWeight: 700, fontSize: '1.15rem', margin: 0 }}>FarmLink Mobile</h4>
                <div style={{ width: '100%', height: '110px', background: 'linear-gradient(135deg, rgba(16,185,129,0.2), rgba(59,130,246,0.2))', borderRadius: '16px', border: '1px solid rgba(16,185,129,0.2)', padding: '1rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Marketplace activity</span>
                  <span style={{ color: 'white', fontSize: '1.15rem', fontWeight: 800 }}>Track orders on the go</span>
                </div>
                <div style={{ color: 'white', fontWeight: 600, marginTop: '0.5rem' }}>Pending Orders</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {[1, 2, 3].map((i) => (
                    <div key={i} style={{ width: '100%', padding: '0.85rem', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                      <div style={{ width: '36px', height: '36px', borderRadius: '8px', backgroundColor: 'rgba(255,255,255,0.1)', flexShrink: 0 }} />
                      <div style={{ flex: 1 }}>
                        <div style={{ width: '65%', height: '11px', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: '4px', marginBottom: '7px' }} />
                        <div style={{ width: '42%', height: '9px', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '4px' }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   DEALS SPOTLIGHT — fetches /products/deals and renders up to
   4 items from whichever bucket has the most to show.
───────────────────────────────────────────────────────────── */

interface DealProduct {
  id: string;
  name: string;
  price: number;
  availableQuantity: number;
  minOrderQuantity?: number;
  category?: string;
  region: string;
  imageUrls?: string[];
  isOrganic?: boolean;
  flashSalePrice?: number | null;
  flashSaleEndsAt?: string | null;
  bulkDiscountPrice?: number | null;
  bulkDiscountMinMT?: number | null;
  isPromoted?: boolean;
  farmer: { id: string; name: string; isVerified?: boolean };
}

interface DealsData {
  flashSales: DealProduct[];
  bulkDeals: DealProduct[];
  promoted: DealProduct[];
  seasonal: DealProduct[];
}

function DealCountdown({ endsAt }: { endsAt: string }) {
  const [label, setLabel] = useState('');
  useEffect(() => {
    const tick = () => {
      const diff = new Date(endsAt).getTime() - Date.now();
      if (diff <= 0) { setLabel(''); return; }
      const h = Math.floor(diff / 3_600_000);
      const m = Math.floor((diff % 3_600_000) / 60_000);
      const s = Math.floor((diff % 60_000) / 1_000);
      setLabel(h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`);
    };
    tick();
    const id = setInterval(tick, 1_000);
    return () => clearInterval(id);
  }, [endsAt]);
  if (!label) return null;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.7rem', fontWeight: 700, color: '#fca5a5' }}>
      <Timer size={10} /> {label}
    </span>
  );
}

function DealsSpotlight() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const addCartItem = useCartStore((s) => s.addItem);
  const openCartDrawer = useCartStore((s) => s.openDrawer);
  const wishlist = useWishlistStore((s) => s.productIds);
  const toggleWishlist = useWishlistStore((s) => s.toggleWishlist);

  const [deals, setDeals] = useState<DealsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    api.get<DealsData>('/products/deals')
      .then((r) => { if (!cancelled) { setDeals(r.data); setLoading(false); } })
      .catch(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  if (loading || !deals) return null;

  // Pick whichever bucket has items, in priority order; merge up to 8 unique products
  const seen = new Set<string>();
  const items: (DealProduct & { bucket: 'flash' | 'bulk' | 'promoted' | 'seasonal' })[] = [];
  const push = (list: DealProduct[], bucket: 'flash' | 'bulk' | 'promoted' | 'seasonal') => {
    for (const p of list) {
      if (!seen.has(p.id) && items.length < 8) { seen.add(p.id); items.push({ ...p, bucket }); }
    }
  };
  push(deals.flashSales, 'flash');
  push(deals.bulkDeals, 'bulk');
  push(deals.promoted, 'promoted');
  push(deals.seasonal, 'seasonal');

  if (items.length === 0) return null;

  const BUCKET_META = {
    flash:    { label: 'Flash Sale', color: '#f87171', bg: 'rgba(239,68,68,0.15)',    icon: <Zap size={10} /> },
    bulk:     { label: 'Bulk Deal',  color: '#60a5fa', bg: 'rgba(59,130,246,0.15)',   icon: <Layers size={10} /> },
    promoted: { label: 'Featured',   color: '#c4b5fd', bg: 'rgba(139,92,246,0.15)',   icon: <Star size={10} /> },
    seasonal: { label: 'Fresh',      color: '#34d399', bg: 'rgba(16,185,129,0.15)',   icon: <Leaf size={10} /> },
  };

  return (
    <section style={{ padding: 'clamp(3rem,5vw,5rem) clamp(1.25rem,5vw,8rem)', position: 'relative' }}>
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 1, background: 'linear-gradient(to right,transparent,rgba(255,255,255,0.08),transparent)' }} />
      <div style={{ maxWidth: 1600, margin: '0 auto' }}>

        {/* heading */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 12px', borderRadius: 999, background: 'rgba(251,191,36,0.1)', border: '1px solid rgba(251,191,36,0.25)', color: '#fbbf24', fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.75rem' }}>
              <BadgePercent size={12} /> Today&apos;s Deals
            </div>
            <h2 style={{ fontSize: 'clamp(1.75rem,3vw,2.5rem)', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.5rem' }}>
              Best deals right now
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '1.05rem', margin: 0 }}>
              Flash sales, bulk discounts, and freshly harvested produce.
            </p>
          </div>
          <Link href="/deals" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-main)', borderBottom: '1px solid var(--text-muted)', paddingBottom: 4, fontWeight: 600, textDecoration: 'none' }}>
            All deals <ArrowRight size={18} />
          </Link>
        </div>

        {/* grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(min(100%,270px),1fr))', gap: '1.25rem' }}>
          {items.map((p) => {
            const meta = BUCKET_META[p.bucket];
            const dealPrice = p.bucket === 'flash' ? p.flashSalePrice : p.bucket === 'bulk' ? p.bulkDiscountPrice : null;
            const savingsPct = dealPrice != null ? Math.round(((p.price - dealPrice) / p.price) * 100) : 0;
            const isWished = wishlist.includes(p.id);

            return (
              <div
                key={p.id}
                className="glass-card"
                style={{ padding: 0, overflow: 'hidden', cursor: 'pointer', display: 'flex', flexDirection: 'column', borderRadius: 20, border: '1px solid rgba(255,255,255,0.08)' }}
                onClick={() => router.push(`/products/${p.id}`)}
              >
                {/* image */}
                <div style={{ height: 180, background: 'rgba(0,0,0,0.3)', position: 'relative', flexShrink: 0 }}>
                  {p.imageUrls?.[0] ? (
                    <Image src={p.imageUrls[0]} alt={p.name} fill sizes="300px" style={{ objectFit: 'cover' }} />
                  ) : (
                    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                      <Leaf size={36} />
                    </div>
                  )}

                  {/* bucket badge */}
                  <span style={{ position: 'absolute', top: 10, left: 10, display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 9px', borderRadius: 6, background: meta.bg, color: meta.color, fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase' }}>
                    {meta.icon} {meta.label}
                  </span>

                  {/* savings badge */}
                  {savingsPct > 0 && (
                    <span style={{ position: 'absolute', top: 10, right: 42, padding: '3px 8px', borderRadius: 6, background: 'rgba(239,68,68,0.85)', color: '#fff', fontSize: '0.68rem', fontWeight: 700 }}>
                      -{savingsPct}%
                    </span>
                  )}

                  {/* wishlist */}
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); void toggleWishlist(p.id, isAuthenticated); }}
                    style={{ position: 'absolute', top: 8, right: 8, width: 30, height: 30, borderRadius: '50%', background: 'rgba(13,17,16,0.75)', border: '1px solid rgba(255,255,255,0.12)', color: isWished ? '#ef4444' : 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                  >
                    <Heart size={13} fill={isWished ? 'currentColor' : 'none'} />
                  </button>

                  {/* flash countdown */}
                  {p.bucket === 'flash' && p.flashSaleEndsAt && new Date(p.flashSaleEndsAt) > new Date() && (
                    <span style={{ position: 'absolute', bottom: 8, left: 10, padding: '3px 9px', borderRadius: 7, background: 'rgba(13,17,16,0.85)', border: '1px solid rgba(239,68,68,0.35)' }}>
                      <DealCountdown endsAt={p.flashSaleEndsAt} />
                    </span>
                  )}
                </div>

                {/* body */}
                <div style={{ padding: '0.9rem 1rem 0.85rem', display: 'flex', flexDirection: 'column', flex: 1 }}>
                  <Link href={`/farmers/${p.farmer.id}`} onClick={(e) => e.stopPropagation()} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.4rem', textDecoration: 'none' }}>
                    <span style={{ width: 18, height: 18, borderRadius: '50%', background: 'rgba(16,185,129,0.2)', color: 'var(--primary-color)', fontSize: '0.65rem', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      {p.farmer.name.charAt(0)}
                    </span>
                    {p.farmer.name}
                    {p.farmer.isVerified && <ShieldCheck size={11} color="var(--primary-color)" />}
                  </Link>

                  <p style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-main)', margin: '0 0 0.3rem', lineHeight: 1.3, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {p.name}
                  </p>

                  <p style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.72rem', color: 'var(--text-muted)', margin: '0 0 0.75rem' }}>
                    <MapPin size={11} /> {p.region}
                  </p>

                  <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                    <div>
                      {dealPrice != null ? (
                        <>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textDecoration: 'line-through' }}>{p.price.toLocaleString()} GHS</div>
                          <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#f87171', lineHeight: 1 }}>
                            {dealPrice.toLocaleString()} <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--text-muted)' }}>GHS/MT</span>
                          </div>
                        </>
                      ) : (
                        <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--primary-color)', lineHeight: 1 }}>
                          {p.price.toLocaleString()} <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--text-muted)' }}>GHS/MT</span>
                        </div>
                      )}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textAlign: 'right' }}>
                      <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{p.availableQuantity} MT</div>
                      avail.
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: 'auto' }}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        addCartItem({ productId: p.id, name: p.name, price: dealPrice ?? p.price, imageUrl: p.imageUrls?.[0], category: p.category, region: p.region, farmerId: p.farmer.id, farmerName: p.farmer.name, minOrderQuantity: p.minOrderQuantity ?? 1, availableQuantity: p.availableQuantity, isOrganic: p.isOrganic });
                        openCartDrawer();
                      }}
                      style={{ flex: 1, padding: '0.55rem 0', borderRadius: 10, background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.3)', color: '#34d399', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
                    >
                      <ShoppingCart size={13} /> Cart
                    </button>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); router.push(`/checkout/${p.id}`); }}
                      style={{ flex: 1, padding: '0.55rem 0', borderRadius: 10, background: 'var(--primary-color)', border: 'none', color: '#fff', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer' }}
                    >
                      Buy Now
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
