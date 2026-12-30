/* eslint-disable @next/next/no-img-element */
'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Newspaper, Rss, Clock, Tag, AlertTriangle, CloudSun, ChevronRight, WifiOff } from 'lucide-react';
import api from '@/lib/api';
import Link from 'next/link';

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

function AgricNewsContent() {
    const searchParams = useSearchParams();
    const categoryParam = searchParams.get('category');
    const [news, setNews] = useState<NewsItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [activeCategory, setActiveCategory] = useState(
        categoryParam && CATEGORIES.includes(categoryParam) ? categoryParam : 'All'
    );

    useEffect(() => {
        const cat = categoryParam && CATEGORIES.includes(categoryParam) ? categoryParam : 'All';
        setActiveCategory(cat);
    }, [categoryParam]);

    useEffect(() => {
        fetchNews(activeCategory);
    }, [activeCategory]);

    const fetchNews = async (category: string) => {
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
    };

    const isUrgent = (category: string) => ['Pest & Disease', 'Weather'].includes(category);

    return (
        <div style={{ minHeight: '100vh', width: '100%', padding: '2rem 1rem 6rem' }} className="animate-fade-in">
            <div style={{ maxWidth: '1400px', margin: '0 auto' }}>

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
                        <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: 'var(--primary-color)', boxShadow: '0 0 10px var(--primary-color)', animation: 'farmPulse 2s infinite' }} />
                        <span style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-main)', marginRight: '8px' }}>News Feed</span>
                        <Rss color="var(--primary-color)" size={18} />
                    </div>
                </header>

                {/* Category pills */}
                <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '1rem', marginBottom: '2rem', scrollbarWidth: 'none' }}>
                    {CATEGORIES.map(cat => (
                        <button key={cat} onClick={() => setActiveCategory(cat)}
                            style={{ padding: '10px 20px', borderRadius: '999px', fontWeight: 600, fontSize: '0.88rem', whiteSpace: 'nowrap', cursor: 'pointer', transition: 'all 0.2s', border: activeCategory === cat ? '1px solid transparent' : '1px solid var(--border-color)', background: activeCategory === cat ? 'var(--primary-color)' : 'var(--glass-bg)', color: activeCategory === cat ? '#fff' : 'var(--text-muted)', fontFamily: 'inherit' }}>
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
                        <button onClick={() => fetchNews(activeCategory)} className="btn-primary" style={{ padding: '10px 24px', marginTop: '0.5rem' }}>
                            Try Again
                        </button>
                    </div>
                ) : news.length === 0 ? (
                    <div className="glass-card" style={{ padding: '4rem 2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', maxWidth: '600px', margin: '4rem auto' }}>
                        <CloudSun size={64} color="var(--primary-color)" style={{ marginBottom: '1.5rem', opacity: 0.5 }} />
                        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.5rem' }}>No articles yet</h2>
                        <p style={{ color: 'var(--text-muted)', fontSize: '1rem', lineHeight: 1.5 }}>
                            No articles found for "{activeCategory}". Check back soon.
                        </p>
                    </div>
                ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '1.75rem' }}>
                        {news.map(item => {
                            const urgent = isUrgent(item.category);
                            return (
                                <Link key={item.id} href={`/agric-news/${item.id}`}
                                    className="glass-card news-card"
                                    style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: 0, textDecoration: 'none', borderColor: urgent ? 'rgba(249,115,22,0.4)' : 'var(--glass-border)', borderRadius: '20px' }}>

                                    {/* Image */}
                                    <div style={{ height: '210px', position: 'relative', overflow: 'hidden', backgroundColor: 'var(--surface-color)', flexShrink: 0 }}>
                                        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, var(--surface-color) 0%, transparent 60%)', zIndex: 1 }} />
                                        {item.image ? (
                                            <img src={item.image} alt={item.title}
                                                style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.85, transition: 'transform 0.4s ease' }}
                                                className="news-card-img" />
                                        ) : (
                                            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                <Newspaper size={64} color="var(--border-color)" />
                                            </div>
                                        )}
                                        {/* Category badge */}
                                        <div style={{ position: 'absolute', top: '16px', left: '16px', zIndex: 2 }}>
                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '5px 12px', fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', borderRadius: '10px', backgroundColor: urgent ? '#f97316' : 'rgba(13,17,16,0.8)', color: urgent ? '#fff' : 'var(--primary-color)', border: urgent ? 'none' : '1px solid rgba(16,185,129,0.3)', backdropFilter: 'blur(4px)' }}>
                                                {urgent && <AlertTriangle size={12} />}
                                                {item.category}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Body */}
                                    <div style={{ padding: '1.25rem 1.5rem 1.5rem', display: 'flex', flexDirection: 'column', flex: 1, gap: '0.75rem' }}>
                                        <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', lineHeight: 1.45, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', margin: 0 }}>
                                            {item.title}
                                        </h3>

                                        {/* Summary */}
                                        <div style={{ background: 'rgba(16,185,129,0.04)', border: '1px solid rgba(16,185,129,0.12)', borderRadius: '10px', padding: '10px 12px', flex: 1 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '6px', fontSize: '0.68rem', fontWeight: 800, color: 'rgba(16,185,129,0.9)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                                Summary
                                            </div>
                                            <p style={{ color: 'var(--text-muted)', lineHeight: 1.6, fontSize: '0.88rem', margin: 0, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                                {item.summary}
                                            </p>
                                        </div>

                                        {/* Footer */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.75rem', borderTop: '1px solid var(--border-color)' }}>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                                                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                                    <Tag size={11} /> {item.source}
                                                </div>
                                                <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.35)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                                    <Clock size={11} /> {new Date(item.published_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                                                </div>
                                            </div>
                                            <div style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: 'var(--surface-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', border: '1px solid var(--border-color)', flexShrink: 0, transition: 'all 0.2s' }} className="news-chevron">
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

            <style dangerouslySetInnerHTML={{ __html: `
                @keyframes farmPulse {
                    0%   { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(16,185,129,0.7); }
                    70%  { transform: scale(1);    box-shadow: 0 0 0 10px rgba(16,185,129,0); }
                    100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(16,185,129,0); }
                }
                .news-card:hover { border-color: rgba(16,185,129,0.4) !important; }
                .news-card:hover h3 { color: var(--primary-color) !important; }
                .news-card:hover .news-card-img { transform: scale(1.05); }
                .news-card:hover .news-chevron { background-color: var(--primary-color) !important; color: #fff !important; border-color: var(--primary-color) !important; }
            ` }} />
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
