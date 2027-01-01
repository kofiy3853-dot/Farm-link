'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Newspaper, Rss, Clock, Tag, AlertTriangle, CloudSun, ChevronRight, WifiOff } from 'lucide-react';
import api from '@/lib/api';
import Link from 'next/link';
import './agric-news.css';

const CATEGORIES = ['All', 'Crops', 'Livestock', 'Market Prices', 'Weather', 'Pest & Disease', 'Government Policies', 'Agri Technology'];

interface NewsItem {
    id: string;
    title: string;
    summary: string;
    source: string;
    image: string | null;
    url: string;
    category: string;
    region: string | null;
    published_at: string;
}

/** Strip HTML tags from scraped content so raw markup never shows as text. */
function stripHtml(str: string) {
    return str.replace(/<[^>]*>/g, '');
}

function AgricNewsContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const categoryParam = searchParams.get('category');

    const [news, setNews] = useState<NewsItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [activeCategory, setActiveCategory] = useState(
        categoryParam && CATEGORIES.includes(categoryParam) ? categoryParam : 'All'
    );

    const fetchNews = useCallback(async (category: string) => {
        setIsLoading(true);
        setError(null);
        try {
            const endpoint = category === 'All'
                ? '/agric-news/latest'
                : `/agric-news/category/${encodeURIComponent(category)}`;
            const res = await api.get(endpoint);
            setNews(res.data.news || []);
        } catch {
            setError('Could not load news. Please check your connection and try again.');
            setNews([]);
        } finally {
            setIsLoading(false);
        }
    }, []);

    // Sync active category from URL on navigation
    useEffect(() => {
        const cat = categoryParam && CATEGORIES.includes(categoryParam) ? categoryParam : 'All';
        setActiveCategory(cat);
    }, [categoryParam]);

    useEffect(() => {
        void fetchNews(activeCategory);
    }, [activeCategory, fetchNews]);

    const handleCategoryClick = (cat: string) => {
        // Update URL and state together so they stay in sync
        const params = new URLSearchParams(searchParams.toString());
        if (cat === 'All') {
            params.delete('category');
        } else {
            params.set('category', cat);
        }
        router.push(`/agric-news?${params.toString()}`);
        setActiveCategory(cat);
    };

    const isUrgent = (category: string) => ['Pest & Disease', 'Weather'].includes(category);

    return (
        <div className="an-page animate-fade-in">
            <div className="an-inner">

                {/* Header */}
                <header style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '2rem', marginBottom: '2.5rem' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 12px', backgroundColor: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: '30px', color: 'var(--primary-color)', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', alignSelf: 'flex-start' }}>
                            Agriculture Intelligence
                        </div>
                        <h1 className="heading-1" style={{ fontSize: 'clamp(2.5rem, 5vw, 4rem)' }}>Agric-News Hub</h1>
                        <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', maxWidth: '700px', lineHeight: 1.6 }}>
                            Agricultural updates summarized for farmers — covering markets, pest alerts, government policy, and more.
                        </p>
                    </div>
                    <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 20px', borderRadius: '20px' }}>
                        <div className="an-live-dot" />
                        <span style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-main)', marginRight: '8px' }}>News Feed</span>
                        <Rss color="var(--primary-color)" size={18} />
                    </div>
                </header>

                {/* Category pills */}
                <div className="an-pills">
                    {CATEGORIES.map(cat => (
                        <button
                            key={cat}
                            onClick={() => handleCategoryClick(cat)}
                            className={`an-pill${activeCategory === cat ? ' active' : ''}`}
                        >
                            {cat}
                        </button>
                    ))}
                </div>

                {/* States */}
                {isLoading ? (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '6rem 2rem', gap: '1.5rem' }}>
                        <Newspaper size={40} color="var(--primary-color)" style={{ animation: 'spin 1.2s linear infinite' }} />
                        <p style={{ color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', fontSize: '0.85rem' }}>
                            Loading articles...
                        </p>
                    </div>
                ) : error ? (
                    <div className="glass-card" style={{ padding: '4rem 2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', maxWidth: '500px', margin: '4rem auto', gap: '1rem' }}>
                        <WifiOff size={48} color="var(--text-muted)" style={{ opacity: 0.5 }} />
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-main)' }}>Failed to load news</h2>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: 1.6 }}>{error}</p>
                        <button onClick={() => void fetchNews(activeCategory)} className="btn-primary" style={{ padding: '10px 24px', marginTop: '0.5rem' }}>
                            Try Again
                        </button>
                    </div>
                ) : news.length === 0 ? (
                    <div className="glass-card" style={{ padding: '4rem 2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', maxWidth: '600px', margin: '4rem auto' }}>
                        <CloudSun size={64} color="var(--primary-color)" style={{ marginBottom: '1.5rem', opacity: 0.5 }} />
                        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.5rem' }}>No articles yet</h2>
                        <p style={{ color: 'var(--text-muted)', fontSize: '1rem', lineHeight: 1.5 }}>
                            No articles found for &ldquo;{activeCategory}&rdquo;. Check back soon.
                        </p>
                    </div>
                ) : (
                    <div className="an-grid">
                        {news.map(item => {
                            const urgent = isUrgent(item.category);
                            return (
                                <Link
                                    key={item.id}
                                    href={`/agric-news/${item.id}`}
                                    className="glass-card an-card"
                                    style={{ borderColor: urgent ? 'rgba(249,115,22,0.4)' : 'var(--glass-border)' }}
                                >
                                    {/* Image */}
                                    <div className="an-card-img-wrap">
                                        <div className="an-card-img-overlay" />
                                        {item.image ? (
                                            <img
                                                src={item.image}
                                                alt=""
                                                className="an-card-img"
                                                loading="lazy"
                                                decoding="async"
                                            />
                                        ) : (
                                            <div className="an-card-img-placeholder">
                                                <Newspaper size={64} color="var(--border-color)" />
                                            </div>
                                        )}
                                        <div className="an-card-badge">
                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '5px 12px', fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', borderRadius: '10px', backgroundColor: urgent ? '#f97316' : 'rgba(13,17,16,0.8)', color: urgent ? '#fff' : 'var(--primary-color)', border: urgent ? 'none' : '1px solid rgba(16,185,129,0.3)', backdropFilter: 'blur(4px)' }}>
                                                {urgent && <AlertTriangle size={12} />}
                                                {item.category}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Body */}
                                    <div className="an-card-body">
                                        <h3 className="an-card-title">{item.title}</h3>

                                        <div className="an-card-summary-box">
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '6px', fontSize: '0.68rem', fontWeight: 800, color: 'rgba(16,185,129,0.9)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                                Summary
                                            </div>
                                            <p style={{ color: 'var(--text-muted)', lineHeight: 1.6, fontSize: '0.88rem', margin: 0, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                                {stripHtml(item.summary)}
                                            </p>
                                        </div>

                                        <div className="an-card-footer">
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                                                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                                    <Tag size={11} /> {item.source}
                                                </div>
                                                <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.35)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                                    <Clock size={11} /> {new Date(item.published_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                                                </div>
                                            </div>
                                            <div className="an-card-chevron">
                                                <ChevronRight size={16} />
                                            </div>
                                        </div>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}

export default function AgricNewsPage() {
    return (
        <Suspense fallback={<div style={{ padding: '4rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div>}>
            <AgricNewsContent />
        </Suspense>
    );
}
