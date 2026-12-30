/* eslint-disable react/no-unescaped-entities */
'use client';

import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, TrendingUp, TrendingDown, Tractor, ShoppingCart, Truck, Activity, ShieldCheck, MapPin, Smartphone, SmartphoneNfc, Globe2, CheckCircle2, Bot, Newspaper } from 'lucide-react';
import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { MARKETPLACE_CATEGORIES, formatCategory } from '@/lib/productCategories';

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

const HOME_CATEGORIES = MARKETPLACE_CATEGORIES;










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

  useEffect(() => {
    let cancelled = false;

    const loadStats = async () => {
      try {
        const res = await api.get('/insights/homepage-stats');
        if (cancelled) return;
        const d = (res.data ?? {}) as Partial<StatsState>;
        setStats({
          totalListings: toNumber(d.totalListings),
          activeFarmers: toNumber(d.activeFarmers),
          ordersInTransit: toNumber(d.ordersInTransit),
          regionsCovered: toNumber(d.regionsCovered),
        });
        setStatsError(false);
      } catch (error) {
        console.error('Failed to fetch homepage stats:', error);
        if (!cancelled) setStatsError(true);
      } finally {
        if (!cancelled) setStatsLoaded(true);
      }
    };

    const loadMarket = async () => {
      try {
        const res = await api.get('/insights/market');
        if (cancelled) return;
        setMarketTrends(Array.isArray(res.data?.marketTrends) ? res.data.marketTrends : []);
        setMarketError(false);
      } catch (error) {
        console.error('Failed to fetch market trends:', error);
        if (!cancelled) setMarketError(true);
      } finally {
        if (!cancelled) setMarketLoaded(true);
      }
    };

    const loadProducts = async () => {
      try {
        const res = await api.get('/products?limit=6');
        if (cancelled) return;
        setFeaturedProducts(Array.isArray(res.data) ? res.data : []);
        setProductsError(false);
      } catch (error) {
        console.error('Failed to fetch featured products:', error);
        if (!cancelled) setProductsError(true);
      } finally {
        if (!cancelled) setProductsLoaded(true);
      }
    };

    const loadNews = async () => {
      try {
        const res = await api.get('/agric-news?limit=4');
        if (cancelled) return;
        setNews(Array.isArray(res.data?.news) ? res.data.news : []);
        setNewsError(false);
      } catch (error) {
        console.error('Failed to fetch news:', error);
        if (!cancelled) setNewsError(true);
      } finally {
        if (!cancelled) setNewsLoaded(true);
      }
    };

    void Promise.all([loadStats(), loadMarket(), loadProducts(), loadNews()]);
    return () => { cancelled = true; };
  }, []);


  return (
    <div style={{ width: "100%", overflowX: 'hidden' }}>

      {/* 1. HERO SECTION */}
      <section style={{
        position: 'relative',
        minHeight: 'calc(100vh - 80px)',
        display: 'flex',
        alignItems: 'center',
        padding: '6rem clamp(2rem, 5vw, 8rem)',
        overflow: 'hidden'
      }}>
        {/* Background Gradient Overlay */}
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0.15, pointerEvents: 'none', background: 'radial-gradient(circle at 70% 30%, var(--primary-color), transparent 50%), radial-gradient(circle at 30% 70%, #3b82f6, transparent 50%)' }} />

        <div style={{ maxWidth: '1600px', margin: '0 auto', width: '100%', position: 'relative', zIndex: 10, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4rem' }}>

          {/* Text Left */}
          <div style={{ flex: '1 1 500px' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 12px', backgroundColor: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.2)', borderRadius: '30px', color: 'var(--primary-color)', fontSize: '0.85rem', fontWeight: 600, marginBottom: '2rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              <Globe2 size={14} /> Building the future of agricultural trade in Ghana
            </div>

            <h1 style={{ fontSize: 'clamp(2rem, 5vw, 4.5rem)', fontWeight: 800, lineHeight: 1.1, letterSpacing: '-0.02em', marginBottom: '1.5rem', background: 'linear-gradient(to right, #fff, #a7f3d0)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Connecting Farmers, Buyers & Logistics Across Ghana.
            </h1>

            <p style={{ fontSize: 'clamp(1.1rem, 1.5vw, 1.3rem)', color: 'var(--text-muted)', maxWidth: '600px', marginBottom: '3rem', lineHeight: 1.6 }}>
              Buy, sell, transport, finance and track agricultural produce in one powerful ecosystem. Join the revolution today.
            </p>

            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <Link href="/register" style={{
                display: 'flex', alignItems: 'center', gap: '0.5rem',
                padding: '1rem 2rem', fontSize: '1.1rem', fontWeight: 600,
                backgroundColor: 'var(--primary-color)', color: 'white',
                borderRadius: '12px', textDecoration: 'none', boxShadow: '0 4px 20px rgba(16, 185, 129, 0.4)'
              }}>
                <Tractor size={20} /> Sell Produce
              </Link>
              <Link href="/marketplace" style={{
                display: 'flex', alignItems: 'center', gap: '0.5rem',
                padding: '1rem 2rem', fontSize: '1.1rem', fontWeight: 600,
                backgroundColor: 'rgba(255,255,255,0.05)', color: 'white', border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '12px', textDecoration: 'none'
              }}>
                <ShoppingCart size={20} /> Buy Produce
              </Link>
            </div>
          </div>

          {/* Image Right */}
          <div style={{ flex: '1 1 400px', display: 'flex', justifyContent: 'center', position: 'relative' }}>
            <div style={{ position: 'absolute', inset: '-20px', background: 'linear-gradient(135deg, var(--primary-color), #3b82f6)', opacity: 0.2, filter: 'blur(40px)', borderRadius: '50%' }} />
            <div style={{ position: 'relative', width: '100%', maxWidth: '600px', height: '550px', borderRadius: '30px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)' }}>
              <Image src="/images/hero-agriculture.jpg" alt="Farming in Ghana" fill priority sizes="(max-width: 900px) 100vw, 600px" style={{ objectFit: 'cover' }} />

              {/* Floating Badge */}
              <div style={{ position: 'absolute', bottom: '2rem', left: '1rem', right: '1rem', backgroundColor: 'rgba(13, 17, 16, 0.85)', backdropFilter: 'blur(10px)', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '1rem 1.5rem', borderRadius: '20px', display: 'flex', alignItems: 'center', gap: '12px', boxShadow: '0 10px 30px rgba(0,0,0,0.3)' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'rgba(16, 185, 129, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <CheckCircle2 color="var(--primary-color)" size={20} />
                </div>
                <div>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>Sourcing</p>
                  <p style={{ color: 'white', fontWeight: 700, fontSize: '1.1rem' }}>Straight from the farm</p>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 2. LIVE MARKET SNAPSHOT */}
      <section style={{ padding: '0 clamp(2rem, 5vw, 8rem) 4rem', marginTop: '-3rem', position: 'relative', zIndex: 20 }}>
        <div style={{ maxWidth: '1600px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '2rem' }}>

          {/* Ticker & Stats in Glass Panel */}
          <div className="glass-card" style={{ padding: '2rem', borderRadius: '24px', backgroundColor: 'rgba(13, 17, 16, 0.7)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.05)', boxShadow: '0 20px 40px rgba(0,0,0,0.5)' }}>

            {/* Ticker */}
            <div style={{ display: 'flex', gap: '2rem', overflowX: 'auto', paddingBottom: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.05)', scrollbarWidth: 'none' }} className="hide-scrollbar">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--primary-color)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap', paddingRight: '2rem', borderRight: '1px solid rgba(255,255,255,0.1)' }}>
                <Activity size={18} /> Live Market
              </div>
              {!marketLoaded ? (
                <div style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <Activity size={14} className="animate-spin" /> Synchronizing market prices...
                </div>
              ) : marketError ? (
                <div style={{ color: 'var(--text-muted)' }}>Market prices are temporarily unavailable.</div>
              ) : marketTrends.length > 0 ? (
                marketTrends.map((item, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', whiteSpace: 'nowrap', padding: '0 1rem', borderRight: i < marketTrends.length - 1 ? '1px solid rgba(255,255,255,0.1)' : 'none' }}>
                    <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{item.crop}</span>
                    <span style={{ color: 'var(--text-muted)' }}>GHS {item.averagePrice}/MT</span>
                    <span style={{
                      display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.85rem', fontWeight: 600,
                      color: item.demandSignal === 'HIGH' ? '#f59e0b' : item.demandSignal === 'LOW' ? '#6b7280' : 'var(--text-muted)',
                      backgroundColor: item.demandSignal === 'HIGH' ? 'rgba(245,158,11,0.1)' : 'transparent',
                      padding: '2px 8px', borderRadius: '12px'
                    }}>
                      {item.demandSignal === 'HIGH' ? 'High Demand' : item.demandSignal === 'LOW' ? 'Low Demand' : 'Steady Demand'}
                    </span>
                  </div>
                ))
              ) : (
                <div style={{ color: 'var(--text-muted)' }}>No live market data yet.</div>
              )}
            </div>

            {/* Stats Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '2rem', paddingTop: '1.5rem' }}>
              {[
                { label: 'Active Listings', value: stats.totalListings, color: 'var(--primary-color)' },
                { label: 'Active Farmers', value: stats.activeFarmers, color: 'var(--primary-color)' },
                { label: 'Orders in Transit', value: stats.ordersInTransit, color: '#3b82f6' },
                { label: 'Regions Covered', value: stats.regionsCovered, color: '#8b5cf6' },
              ].map((stat, i) => (
                <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', alignItems: 'center', textAlign: 'center' }}>
                  <span style={{ fontSize: '2.5rem', fontWeight: 800, color: stat.color, lineHeight: 1 }}>
                    {!statsLoaded ? '...' : statsError ? '—' : stat.value.toLocaleString()}
                  </span>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>{stat.label}</span>
                </div>
              ))}
            </div>
            {statsError && statsLoaded && (
              <p style={{ marginTop: '1rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                Live stats are temporarily unavailable.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* 3. SHOP BY CATEGORY */}
      <section style={{ padding: '0 clamp(2rem, 5vw, 8rem) 5rem', maxWidth: '1600px', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.5rem' }}>Shop by Category</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '1.05rem' }}>Find the produce you need, faster.</p>
          </div>
          <Link href="/marketplace" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-main)', borderBottom: '1px solid var(--text-muted)', paddingBottom: '4px', fontWeight: 600, textDecoration: 'none' }}>
            View All Listings <ArrowRight size={18} />
          </Link>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '1rem' }}>
          {HOME_CATEGORIES.map((cat) => (
            <Link
              key={cat.id}
              href={cat.id === 'ALL' ? '/marketplace' : `/marketplace?category=${cat.id}`}
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '0.6rem', padding: '1.4rem 1rem', borderRadius: '16px', textDecoration: 'none', color: 'var(--text-main)', backgroundColor: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', transition: 'border-color 0.2s, background 0.2s' }}
            >
              <span style={{ fontSize: '1.9rem', lineHeight: 1 }}>{cat.icon}</span>
              <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>{cat.label}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. HOW IT WORKS */}
      <section style={{ padding: '5rem clamp(2rem, 5vw, 8rem) 6rem', maxWidth: '1600px', margin: '0 auto', position: 'relative' }}>
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h2 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', fontWeight: 800, color: 'var(--text-main)', marginBottom: '1rem' }}>How FarmLink Works</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', maxWidth: '600px', margin: '0 auto' }}>Farmers list, buyers order, and logistics partners deliver — all in one place.</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '3rem', position: 'relative' }}>
          {[
            { step: '1', title: 'Farmers List Produce', desc: 'Post the commodity, price, grade, and available quantity from your dashboard.', icon: <Tractor size={32} /> },
            { step: '2', title: 'Buyers Order in Bulk', desc: 'Compare listings and check out with escrow-protected payment.', icon: <ShoppingCart size={32} /> },
            { step: '3', title: 'Logistics Delivers', desc: 'Assigned logistics partners update pickup, transit, and delivery status.', icon: <Truck size={32} /> },
          ].map((item, i) => (
            <div key={i} style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', backgroundColor: 'rgba(255,255,255,0.02)', padding: '2rem', borderRadius: '24px', border: '1px solid rgba(255,255,255,0.05)' }}>
              <div style={{ width: '80px', height: '80px', borderRadius: '24px', backgroundColor: 'var(--bg-color)', border: '1px solid rgba(16,185,129,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.5rem', color: 'var(--primary-color)', boxShadow: '0 10px 30px rgba(16,185,129,0.1) inset' }}>
                {item.icon}
              </div>
              <div style={{ position: 'absolute', top: '-15px', right: '-15px', width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'var(--primary-color)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: 800, boxShadow: '0 4px 10px rgba(16,185,129,0.4)' }}>{item.step}</div>
              <h3 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '1rem' }}>{item.title}</h3>
              <p style={{ color: 'var(--text-muted)', lineHeight: 1.6 }}>{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. FEATURED PRODUCE */}
      <section style={{ padding: '5rem clamp(2rem, 5vw, 8rem) 6rem', position: 'relative' }}>
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '1px', background: 'linear-gradient(to right, transparent, rgba(255,255,255,0.1), transparent)' }} />
        <div style={{ maxWidth: '1600px', margin: '0 auto' }}>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '2rem', flexWrap: 'wrap', gap: '2rem' }}>
            <div>
              <h2 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.5rem' }}>Live Marketplace</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>Sourced directly from verified Ghanaian cooperatives.</p>
            </div>

            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              {[
                { label: 'All Produce', query: '' },
                { label: 'Price: Low to High', query: '?sort=price_asc' },
                { label: 'Available Now', query: '?available=true' },
                { label: 'Organic Only', query: '?isOrganic=true' }
              ].map((filter) => (
                <Link
                  key={filter.label}
                  href={`/marketplace${filter.query}`}
                  style={{ padding: '8px 16px', backgroundColor: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '20px', color: 'var(--text-muted)', fontSize: '0.85rem', cursor: 'pointer', transition: 'all 0.2s', textDecoration: 'none' }}
                >
                  {filter.label}
                </Link>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '2rem' }}>
            {!productsLoaded ? (
              [1, 2, 3, 4, 5, 6].map(i => (
                <div key={i} className="glass-card" style={{ height: '400px', backgroundColor: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '20px' }} />
              ))
            ) : productsError ? (
              <div className="glass-card" style={{ gridColumn: '1 / -1', padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                Unable to load featured listings right now. <Link href="/marketplace" style={{ color: 'var(--primary-color)', textDecoration: 'underline' }}>Browse marketplace</Link>
              </div>
            ) : featuredProducts.length > 0 ? (
              featuredProducts.map((p) => (
                <div key={p.id} className="glass-card" style={{ padding: '0', overflow: 'hidden', display: 'flex', flexDirection: 'column', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.08)' }}>
                  <div style={{ height: '220px', width: '100%', position: 'relative' }}>
                    <Image src={p.imageUrls?.[0] || '/images/hero-agriculture.jpg'} alt={p.name} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" style={{ objectFit: 'cover' }} />
                    {p.farmer?.isVerified && (
                      <div style={{ position: 'absolute', top: '1rem', left: '1rem', padding: '6px 12px', backgroundColor: 'rgba(13,17,16,0.8)', backdropFilter: 'blur(8px)', color: 'white', fontSize: '0.75rem', fontWeight: 700, borderRadius: '8px', border: '1px solid rgba(16,185,129,0.3)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <ShieldCheck size={14} color="var(--primary-color)" /> Verified Farmer
                      </div>
                    )}
                    {toNumber(p.farmer?.rating, 0) > 0 && (
                      <div style={{ position: 'absolute', bottom: '-15px', right: '1rem', padding: '6px 12px', backgroundColor: 'var(--bg-color)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '20px', color: '#fbbf24', fontSize: '0.85rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px', zIndex: 10 }}>★ {toNumber(p.farmer?.rating, 0).toFixed(1)}</div>
                    )}
                  </div>

                  <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', flex: 1, backgroundColor: 'rgba(0,0,0,0.2)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>
                      <MapPin size={14} color="var(--primary-color)" /> {p.region}
                      {p.category && (
                        <span style={{ marginLeft: 'auto', padding: '3px 9px', borderRadius: '6px', backgroundColor: 'rgba(59,130,246,0.12)', border: '1px solid rgba(59,130,246,0.3)', color: '#93c5fd', fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          {formatCategory(p.category)}
                        </span>
                      )}
                    </div>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '1.2rem' }}>{p.name}</h3>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', paddingBottom: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.05)', marginBottom: '1.5rem' }}>
                      <div>
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.3rem', letterSpacing: '0.05em' }}>Price</p>
                        <p style={{ fontSize: '1.4rem', fontWeight: 800, color: 'white' }}>GHS {toNumber(p.price).toLocaleString()}<span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-muted)' }}>/MT</span></p>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.3rem', letterSpacing: '0.05em' }}>Available</p>
                        <p style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-main)' }}>{toNumber(p.availableQuantity).toLocaleString()} MT</p>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '1rem', marginTop: 'auto' }}>
                      <Link href={`/products/${p.id}`} style={{ flex: 1, padding: '0.75rem', textAlign: 'center', backgroundColor: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', fontWeight: 600, borderRadius: '12px', textDecoration: 'none' }}>
                        View Details
                      </Link>
                      <Link href={`/checkout/${p.id}`} style={{ flex: 1, padding: '0.75rem', textAlign: 'center', backgroundColor: 'var(--primary-color)', color: 'white', fontWeight: 600, borderRadius: '12px', textDecoration: 'none', boxShadow: '0 4px 15px rgba(16,185,129,0.3)' }}>
                        Buy Now
                      </Link>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="glass-card" style={{ gridColumn: '1 / -1', padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                No listings available yet. <Link href="/register" style={{ color: 'var(--primary-color)', textDecoration: 'underline' }}>Be the first to list produce</Link>
              </div>
            )}
          </div>

          <div style={{ textAlign: 'center', marginTop: '3rem' }}>
            <Link href="/marketplace" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-main)', borderBottom: '1px solid var(--primary-color)', paddingBottom: '4px', fontWeight: 600, textDecoration: 'none' }}>
              Browse All Listings <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* 6. UNIFIED PLATFORM */}
      <section style={{ padding: '5rem clamp(2rem, 5vw, 8rem) 6rem', maxWidth: '1600px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h2 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', fontWeight: 800, color: 'var(--text-main)', marginBottom: '1rem' }}>One Unified Platform</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', maxWidth: '600px', margin: '0 auto' }}>Tailored tools for every stakeholder in the agricultural supply chain.</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem' }}>

          {/* For Farmers */}
          <div className="glass-card" style={{ padding: '3rem 2.5rem', borderRadius: '24px', border: '1px solid rgba(16,185,129,0.2)', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: 0, right: 0, width: '150px', height: '150px', background: 'radial-gradient(circle, rgba(16,185,129,0.1), transparent 70%)', borderRadius: '50%', transform: 'translate(30%, -30%)' }} />
            <Tractor size={48} color="#10b981" style={{ marginBottom: '2rem' }} />
            <h3 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'white', marginBottom: '1.5rem' }}>For Farmers</h3>
            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 2.5rem 0', display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              {['List crops easily', 'Transparent pricing', 'Access buyers nationwide'].map((t, i) => (
                <li key={i} style={{ display: 'flex', alignItems: 'center', gap: '1rem', color: 'var(--text-muted)', fontSize: '1.05rem' }}>
                  <CheckCircle2 size={20} color="#10b981" /> {t}
                </li>
              ))}
            </ul>
            <Link href="/register" style={{ display: 'inline-flex', padding: '0.8rem 1.5rem', backgroundColor: 'rgba(16,185,129,0.1)', color: '#10b981', fontWeight: 600, borderRadius: '8px', textDecoration: 'none' }}>
              Join as Farmer &rarr;
            </Link>
          </div>

          {/* For Buyers */}
          <div className="glass-card" style={{ padding: '3rem 2.5rem', borderRadius: '24px', border: '1px solid rgba(59,130,246,0.2)', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: 0, right: 0, width: '150px', height: '150px', background: 'radial-gradient(circle, rgba(59,130,246,0.1), transparent 70%)', borderRadius: '50%', transform: 'translate(30%, -30%)' }} />
            <ShoppingCart size={48} color="#3b82f6" style={{ marginBottom: '2rem' }} />
            <h3 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'white', marginBottom: '1.5rem' }}>For Buyers</h3>
            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 2.5rem 0', display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              {['Verified farmers', 'Bulk order support', 'Secure payments'].map((t, i) => (
                <li key={i} style={{ display: 'flex', alignItems: 'center', gap: '1rem', color: 'var(--text-muted)', fontSize: '1.05rem' }}>
                  <CheckCircle2 size={20} color="#3b82f6" /> {t}
                </li>
              ))}
            </ul>
            <Link href="/marketplace" style={{ display: 'inline-flex', padding: '0.8rem 1.5rem', backgroundColor: 'rgba(59,130,246,0.1)', color: '#60a5fa', fontWeight: 600, borderRadius: '8px', textDecoration: 'none' }}>
              Start Buying &rarr;
            </Link>
          </div>

          {/* For Logistics */}
          <div className="glass-card" style={{ padding: '3rem 2.5rem', borderRadius: '24px', border: '1px solid rgba(139,92,246,0.2)', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: 0, right: 0, width: '150px', height: '150px', background: 'radial-gradient(circle, rgba(139,92,246,0.1), transparent 70%)', borderRadius: '50%', transform: 'translate(30%, -30%)' }} />
            <Truck size={48} color="#8b5cf6" style={{ marginBottom: '2rem' }} />
            <h3 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'white', marginBottom: '1.5rem' }}>For Logistics</h3>
            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 2.5rem 0', display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              {['Delivery scheduling', 'Route optimization', 'Cold chain tracking'].map((t, i) => (
                <li key={i} style={{ display: 'flex', alignItems: 'center', gap: '1rem', color: 'var(--text-muted)', fontSize: '1.05rem' }}>
                  <CheckCircle2 size={20} color="#8b5cf6" /> {t}
                </li>
              ))}
            </ul>
            <Link href="/logistics" style={{ display: 'inline-flex', padding: '0.8rem 1.5rem', backgroundColor: 'rgba(139,92,246,0.1)', color: '#a78bfa', fontWeight: 600, borderRadius: '8px', textDecoration: 'none' }}>
              Manage Fleet &rarr;
            </Link>
          </div>

        </div>
      </section>

      {/* 7. AI ASSISTANCE */}
      <section style={{ padding: '6rem clamp(2rem, 5vw, 8rem)', backgroundColor: 'rgba(0,0,0,0.4)', position: 'relative', overflow: 'hidden', borderTop: '1px solid rgba(255,255,255,0.05)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <div style={{ position: 'absolute', right: '-10%', top: '-20%', width: '40vw', height: '40vw', background: 'radial-gradient(circle, rgba(59,130,246,0.05), transparent 70%)', borderRadius: '50%', pointerEvents: 'none' }} />
        <div style={{ maxWidth: '1600px', margin: '0 auto', display: 'flex', flexWrap: 'wrap', gap: '3rem', alignItems: 'center' }}>

          {/* Text Content */}
          <div style={{ flex: '1 1 500px' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 16px', backgroundColor: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.2)', borderRadius: '30px', color: '#60a5fa', fontSize: '0.85rem', fontWeight: 600, marginBottom: '2rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              <Activity size={14} /> AI Assistance
            </div>
            <h2 style={{ fontSize: 'clamp(2rem, 3.5vw, 3rem)', fontWeight: 800, color: 'white', marginBottom: '1.5rem', lineHeight: 1.1 }}>Ask FARM AI. Get Grounded Answers.</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '1.2rem', marginBottom: '3rem', lineHeight: 1.6 }}>
              FarmLink's assistant is grounded in the marketplace itself — live listings, real traded prices, and your role on the platform.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '3rem' }}>
              {[
                { title: 'ASK FARM AI', desc: 'Chat about prices, storage, escrow, and how to use FarmLink — from the button on any page.', icon: <Bot size={24} color="#60a5fa" /> },
                { title: 'Live Price Trends', desc: 'Average traded prices and demand, calculated from real orders on the platform.', icon: <TrendingUp size={24} color="#60a5fa" /> },
                { title: 'Regional Supply', desc: 'Active listing volumes mapped by region so you know where produce is available.', icon: <MapPin size={24} color="#60a5fa" /> },
                { title: 'Agri News Digest', desc: 'Automated summaries of Ghana & West Africa agricultural news.', icon: <Newspaper size={24} color="#60a5fa" /> }
              ].map((feat, i) => (
                <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div style={{ width: '48px', height: '48px', borderRadius: '12px', backgroundColor: 'rgba(59,130,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {feat.icon}
                  </div>
                  <h4 style={{ color: 'white', fontWeight: 700, fontSize: '1.1rem' }}>{feat.title}</h4>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.5 }}>{feat.desc}</p>
                </div>
              ))}
            </div>

            <Link href="/agric-news" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '1rem 2rem', backgroundColor: 'rgba(59,130,246,0.1)', color: '#60a5fa', border: '1px solid rgba(59,130,246,0.3)', fontWeight: 600, borderRadius: '12px', textDecoration: 'none' }}>
              Read Agri News <ArrowRight size={18} />
            </Link>
          </div>

          {/* ASK FARM AI promo */}
          <div style={{ flex: '1 1 500px', display: 'flex', justifyContent: 'center' }}>
            <div className="glass-card" style={{ width: '100%', maxWidth: '600px', padding: '2rem', borderRadius: '24px', border: '1px solid rgba(59,130,246,0.2)', boxShadow: '0 30px 60px rgba(0,0,0,0.6), 0 0 40px rgba(59,130,246,0.1)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                <div style={{ width: '44px', height: '44px', borderRadius: '50%', backgroundColor: 'rgba(59,130,246,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Bot size={22} color="#60a5fa" />
                </div>
                <div>
                  <p style={{ color: 'white', fontWeight: 700, margin: 0 }}>ASK FARM AI</p>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', margin: 0 }}>FarmLink's chat assistant</p>
                </div>
              </div>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '1.5rem' }}>
                Open it with the chat button at the bottom-right corner of any page. Answers about listings and prices are grounded in FarmLink's live marketplace data.
              </p>
              <p style={{ color: '#60a5fa', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.75rem' }}>Try asking</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {['Current marketplace prices', 'How does escrow work?', 'Best maize storage tips'].map((q) => (
                  <span key={q} style={{ padding: '0.4rem 0.85rem', borderRadius: '999px', border: '1px solid rgba(59,130,246,0.3)', backgroundColor: 'rgba(59,130,246,0.08)', color: '#93c5fd', fontSize: '0.8rem' }}>
                    {q}
                  </span>
                ))}
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 8. LIVE MARKET INTELLIGENCE DASHBOARD */}
      <section style={{ padding: '5rem clamp(2rem, 5vw, 8rem) 6rem', maxWidth: '1600px', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '2.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.5rem' }}>Live Market Intelligence</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>News and updates affecting the agriculture sector, refreshed periodically.</p>
          </div>
          <Link href="/agric-news" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-main)', borderBottom: '1px solid var(--text-muted)', paddingBottom: '4px', fontWeight: 600, textDecoration: 'none' }}>
            Open Full Dashboard <ArrowRight size={18} />
          </Link>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
          {!newsLoaded ? (
            [1, 2, 3, 4].map((i) => (
              <div key={i} className="glass-card" style={{ padding: '1.5rem', minHeight: '110px', backgroundColor: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '16px' }} />
            ))
          ) : newsError ? (
            <div className="glass-card" style={{ gridColumn: '1 / -1', padding: '1.5rem', color: 'var(--text-muted)', textAlign: 'center' }}>
              Market news is temporarily unavailable.
            </div>
          ) : news.length > 0 ? (
            news.map((n) => (
              <div key={n.id} className="glass-card" style={{ padding: '1.5rem', backgroundColor: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '16px', display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                <div style={{ padding: '10px', backgroundColor: 'rgba(59, 130, 246, 0.1)', borderRadius: '12px' }}>
                  <Globe2 size={20} color="#3b82f6" />
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                    <span style={{ color: '#3b82f6', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{n.category}</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>• {new Date(n.published_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
                  </div>
                  <h4 style={{ fontSize: '1.05rem', fontWeight: 600, color: 'white', lineHeight: 1.5 }}>
                    <a href={n.url} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>
                      {n.title}
                    </a>
                  </h4>
                </div>
              </div>
            ))
          ) : (
            <div className="glass-card" style={{ gridColumn: '1 / -1', padding: '1.5rem', color: 'var(--text-muted)', textAlign: 'center' }}>
              No market news yet.
            </div>
          )}
        </div>
      </section>

      {/* 9. DOWNLOAD APP */}
      <section style={{ padding: '3rem clamp(2rem, 5vw, 8rem) 6rem', maxWidth: '1600px', margin: '0 auto' }}>
        <div style={{ padding: '3rem 4rem', background: 'linear-gradient(135deg, var(--bg-dark) 0%, #064e3b 100%)', borderRadius: '32px', display: 'flex', flexWrap: 'wrap', gap: '3rem', alignItems: 'center', justifyContent: 'space-between', border: '1px solid rgba(16, 185, 129, 0.3)', boxShadow: '0 30px 60px rgba(0,0,0,0.5)' }}>
          <div style={{ flex: '1 1 400px' }}>
            <h2 style={{ fontSize: 'clamp(2rem, 3.5vw, 3rem)', fontWeight: 800, color: 'white', marginBottom: '1.5rem', lineHeight: 1.1 }}>Take the Marketplace Everywhere.</h2>
            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 2.5rem 0', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <li style={{ color: 'rgba(255,255,255,0.55)', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 700 }}>
                Planned for the mobile app — not released yet
              </li>
              {['Push notifications for new orders', 'Chat with buyers and sellers in real-time', 'Offline mode for remote farm access'].map((item, i) => (
                <li key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'rgba(255,255,255,0.8)', fontSize: '1.1rem' }}>
                  <CheckCircle2 size={20} color="var(--primary-color)" /> {item}
                </li>
              ))}
            </ul>

            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '1rem', padding: '1rem 2rem', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.2)', backdropFilter: 'blur(10px)' }}>
                <Smartphone size={24} color="white" />
                <div style={{ color: 'white', fontWeight: 600, fontSize: '1rem' }}>iOS Coming Soon</div>
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '1rem', padding: '1rem 2rem', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.2)', backdropFilter: 'blur(10px)' }}>
                <SmartphoneNfc size={24} color="white" />
                <div style={{ color: 'white', fontWeight: 600, fontSize: '1rem' }}>Android Coming Soon</div>
              </div>
            </div>
          </div>

          <div style={{ flex: '1 1 300px', display: 'flex', justifyContent: 'center' }}>
            {/* Phone Mockup Design */}
            <div style={{ width: '280px', height: '560px', backgroundColor: 'var(--bg-color)', borderRadius: '40px', border: '12px solid #222', position: 'relative', overflow: 'hidden', boxShadow: '20px 20px 60px rgba(0,0,0,0.6)' }}>
              {/* Notch */}
              <div style={{ position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)', width: '120px', height: '25px', backgroundColor: '#222', borderBottomLeftRadius: '16px', borderBottomRightRadius: '16px', zIndex: 10 }} />

              <div style={{ padding: '3rem 1.5rem 1.5rem', height: '100%', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <h4 style={{ color: 'white', fontWeight: 700, fontSize: '1.2rem' }}>FarmLink Mobile</h4>
                <div style={{ width: '100%', height: '120px', background: 'linear-gradient(135deg, rgba(16,185,129,0.2), rgba(59,130,246,0.2))', borderRadius: '16px', border: '1px solid rgba(16,185,129,0.2)', padding: '1rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Marketplace activity</span>
                  <span style={{ color: 'white', fontSize: '1.2rem', fontWeight: 800 }}>Track orders on the go</span>
                </div>
                <div style={{ color: 'white', fontWeight: 600, marginTop: '1rem' }}>Pending Orders</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {[1, 2, 3].map(i => (
                    <div key={i} style={{ width: '100%', padding: '1rem', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: 'rgba(255,255,255,0.1)' }} />
                      <div style={{ flex: 1 }}>
                        <div style={{ width: '60%', height: '12px', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: '4px', marginBottom: '8px' }} />
                        <div style={{ width: '40%', height: '10px', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '4px' }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 10. FOOTER */}
      <footer style={{ borderTop: '1px solid rgba(255,255,255,0.05)', padding: '5rem clamp(2rem, 5vw, 8rem)', backgroundColor: 'rgba(0,0,0,0.4)' }}>
        <div style={{ maxWidth: '1600px', margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '4rem', marginBottom: '4rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
              <div className="logo-icon" style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: 'var(--primary-color)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Tractor size={18} color="white" />
              </div>
              <span className="logo-text" style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>FarmLink.</span>
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.6 }}>The digital infrastructure empowering Africa's agricultural supply chain from farm gate to factory gate.</p>
          </div>
          <div>
            <h4 style={{ fontWeight: 600, color: 'var(--text-main)', marginBottom: '1.5rem' }}>Platform</h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <li><Link href="/marketplace" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '0.9rem' }}>Marketplace</Link></li>
              <li><Link href="/register" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '0.9rem' }}>For Farmers</Link></li>
              <li><Link href="/logistics" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '0.9rem' }}>For Logistics</Link></li>
            </ul>
          </div>
          <div>
            <h4 style={{ fontWeight: 600, color: 'var(--text-main)', marginBottom: '1.5rem' }}>Company</h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <li><Link href="/about" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '0.9rem' }}>About Us</Link></li>
              <li><span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Contact support (coming soon)</span></li>
            </ul>
          </div>
          <div>
            <h4 style={{ fontWeight: 600, color: 'var(--text-main)', marginBottom: '1.5rem' }}>Legal</h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <li><span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Privacy policy (coming soon)</span></li>
              <li><span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Terms of service (coming soon)</span></li>
            </ul>
          </div>
        </div>
        <div style={{ maxWidth: '1600px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '2rem' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>&copy; 2026 FarmLink Technologies Limited. All rights reserved.</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            <Globe2 size={16} /> Region: <strong style={{ color: 'var(--text-main)' }}>Ghana</strong>
          </div>
        </div>
      </footer>
    </div>
  );
}
