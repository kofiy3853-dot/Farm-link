/* eslint-disable @next/next/no-img-element */
'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Clock, Tag, AlertTriangle, ExternalLink, Newspaper, Share2, BookOpen } from 'lucide-react';
import api from '@/lib/api';
import Link from 'next/link';

const CATEGORIES = ['Crops', 'Livestock', 'Market Prices', 'Weather', 'Pest & Disease', 'Government Policies', 'Agri Technology'];

interface NewsArticle {
    id: string;
    title: string;
    summary: string;
    content: string | null;
    source: string;
    image: string | null;
    url: string;
    category: string;
    region: string | null;
    published_at: string;
    created_at: string;
}

interface RelatedItem {
    id: string;
    title: string;
    image: string | null;
    category: string;
    source: string;
    published_at: string;
}

export default function AgricNewsArticlePage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const [article, setArticle] = useState<NewsArticle | null>(null);
    const [related, setRelated] = useState<RelatedItem[]>([]);
    const [notFound, setNotFound] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [copied, setCopied] = useState(false);
    const router = useRouter();

    useEffect(() => {
        fetchArticle();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    const fetchArticle = async () => {
        try {
            const res = await api.get(`/agric-news/${id}`);
            const a: NewsArticle = res.data.article;
            setArticle(a);
            fetchRelated(a.category, id);
        } catch (err: any) { // eslint-disable-line @typescript-eslint/no-explicit-any
            if (err?.response?.status === 404) setNotFound(true);
            else router.push('/agric-news');
        } finally {
            setIsLoading(false);
        }
    };

    const fetchRelated = async (category: string, excludeId: string) => {
        try {
            const res = await api.get(`/agric-news/category/${encodeURIComponent(category)}?limit=4`);
            const items: RelatedItem[] = (res.data.news || []).filter((n: RelatedItem) => n.id !== excludeId).slice(0, 3);
            setRelated(items);
        } catch { /* silent */ }
    };

    const handleShare = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch { /* ignore */ }
    };

    const isUrgent = (cat: string) => ['Pest & Disease', 'Weather'].includes(cat);

    // ── Loading ──
    if (isLoading) return (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '8rem', gap: '1rem' }}>
            <Newspaper size={32} color="var(--primary-color)" style={{ animation: 'spin 1s linear infinite' }} />
            <span style={{ color: 'var(--text-muted)' }}>Loading article...</span>
        </div>
    );

    // ── 404 ──
    if (notFound) return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '6rem 2rem', gap: '1.5rem', textAlign: 'center' }}>
            <Newspaper size={48} color="var(--text-muted)" style={{ opacity: 0.4 }} />
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-main)' }}>Article not found</h2>
            <p style={{ color: 'var(--text-muted)' }}>This article may have been removed.</p>
            <Link href="/agric-news" className="btn-primary" style={{ padding: '10px 24px' }}>Back to News</Link>
        </div>
    );

    if (!article) return null;

    const urgent = isUrgent(article.category);

    return (
        <div style={{ padding: '2rem clamp(1.5rem, 5vw, 6rem) 5rem', maxWidth: '1400px', margin: '0 auto', width: '100%' }}>

            {/* Breadcrumb */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1.5rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                <Link href="/agric-news" style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-muted)', transition: 'color 0.2s', textDecoration: 'none' }}
                    onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-main)')}
                    onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-muted)')}>
                    <ChevronLeft size={15} /> Agric-News
                </Link>
                <span>/</span>
                <span style={{ color: 'var(--primary-color)' }}>{article.category}</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 320px', gap: '2rem', alignItems: 'start' }}>

                {/* ── MAIN ARTICLE ── */}
                <article>
                    {/* Category & urgency badge */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '1rem' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '5px 14px', fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', borderRadius: '10px', backgroundColor: urgent ? '#f97316' : 'rgba(16,185,129,0.1)', color: urgent ? '#fff' : 'var(--primary-color)', border: urgent ? 'none' : '1px solid rgba(16,185,129,0.25)' }}>
                            {urgent && <AlertTriangle size={12} />}
                            {article.category}
                        </span>
                        {article.region && article.region !== 'Overall' && (
                            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', background: 'var(--glass-bg)', border: '1px solid var(--glass-border)', padding: '4px 10px', borderRadius: '20px' }}>
                                📍 {article.region}
                            </span>
                        )}
                    </div>

                    {/* Title */}
                    <h1 style={{ fontSize: 'clamp(1.6rem, 3.5vw, 2.4rem)', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.3, marginBottom: '1rem' }}>
                        {article.title}
                    </h1>

                    {/* Meta */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                            <Tag size={13} /> {article.source}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                            <Clock size={13} /> {new Date(article.published_at).toLocaleDateString(undefined, { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' })}
                        </div>
                        <button onClick={handleShare}
                            style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.82rem', color: copied ? 'var(--primary-color)' : 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', transition: 'color 0.2s', marginLeft: 'auto' }}>
                            <Share2 size={13} /> {copied ? 'Copied!' : 'Share'}
                        </button>
                    </div>

                    {/* Hero image */}
                    {article.image && (
                        <div style={{ borderRadius: '16px', overflow: 'hidden', marginBottom: '2rem', maxHeight: '420px' }}>
                            <img src={article.image} alt={article.title} style={{ width: '100%', height: '420px', objectFit: 'cover', display: 'block' }} />
                        </div>
                    )}

                    {/* Summary */}
                    <div style={{ background: 'rgba(16,185,129,0.05)', border: '1px solid rgba(16,185,129,0.18)', borderRadius: '14px', padding: '1.25rem 1.5rem', marginBottom: '2rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '0.6rem', fontSize: '0.72rem', fontWeight: 800, color: 'var(--primary-color)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                            Summary
                        </div>
                        <p style={{ color: 'var(--text-main)', lineHeight: 1.75, fontSize: '1rem', margin: 0, fontStyle: 'italic' }}>
                            "{article.summary}"
                        </p>
                    </div>

                    {/* Full article content */}
                    {article.content ? (
                        <div style={{ background: 'var(--glass-bg)', border: '1px solid var(--glass-border)', borderRadius: '14px', padding: '1.5rem 2rem', marginBottom: '2rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '1rem', fontSize: '0.72rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                                <BookOpen size={13} /> Full Article
                            </div>
                            <p style={{ color: 'var(--text-muted)', lineHeight: 1.85, fontSize: '0.98rem', margin: 0, whiteSpace: 'pre-line' }}>
                                {article.content}
                            </p>
                        </div>
                    ) : null}

                    {/* Read original */}
                    {!article.url.startsWith('https://farmlink.example') && (
                        <a href={article.url} target="_blank" rel="noopener noreferrer"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 24px', background: 'transparent', border: '1px solid var(--glass-border)', borderRadius: '12px', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.9rem', textDecoration: 'none', transition: 'all 0.2s' }}
                            onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--primary-color)'; e.currentTarget.style.color = 'var(--primary-color)'; }}
                            onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--glass-border)'; e.currentTarget.style.color = 'var(--text-muted)'; }}>
                            <ExternalLink size={15} /> Read original article on {article.source}
                        </a>
                    )}
                </article>

                {/* ── SIDEBAR ── */}
                <aside style={{ display: 'flex', flexDirection: 'column', gap: '1rem', position: 'sticky', top: '100px' }}>

                    {/* Browse categories */}
                    <div className="glass-card" style={{ padding: '1.25rem' }}>
                        <p style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.75rem' }}>Browse by Category</p>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            {CATEGORIES.map(cat => (
                                <Link key={cat} href={`/agric-news?category=${encodeURIComponent(cat)}`}
                                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px', borderRadius: '8px', fontSize: '0.85rem', color: article.category === cat ? 'var(--primary-color)' : 'var(--text-muted)', background: article.category === cat ? 'rgba(16,185,129,0.08)' : 'transparent', textDecoration: 'none', fontWeight: article.category === cat ? 700 : 400, transition: 'all 0.15s' }}
                                    onMouseEnter={e => { if (article.category !== cat) e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; }}
                                    onMouseLeave={e => { if (article.category !== cat) e.currentTarget.style.background = 'transparent'; }}>
                                    {cat}
                                    {article.category === cat && <span style={{ fontSize: '0.65rem', background: 'var(--primary-color)', color: '#fff', padding: '2px 7px', borderRadius: '20px' }}>current</span>}
                                </Link>
                            ))}
                        </div>
                    </div>

                    {/* Related articles */}
                    {related.length > 0 && (
                        <div className="glass-card" style={{ padding: '1.25rem' }}>
                            <p style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.75rem' }}>Related Articles</p>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                {related.map(item => (
                                    <Link key={item.id} href={`/agric-news/${item.id}`}
                                        style={{ display: 'flex', gap: '10px', textDecoration: 'none', padding: '8px', borderRadius: '10px', transition: 'background 0.15s' }}
                                        onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.04)')}
                                        onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                                        <div style={{ width: '56px', height: '56px', borderRadius: '8px', overflow: 'hidden', flexShrink: 0, background: 'var(--surface-color)' }}>
                                            {item.image ? (
                                                <img src={item.image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                            ) : (
                                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                                                    <Newspaper size={20} color="var(--border-color)" />
                                                </div>
                                            )}
                                        </div>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <p style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-main)', margin: '0 0 4px', lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                                {item.title}
                                            </p>
                                            <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', margin: 0 }}>
                                                {new Date(item.published_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                            </p>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Back link */}
                    <Link href="/agric-news"
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '7px', padding: '11px', background: 'transparent', border: '1px solid var(--glass-border)', borderRadius: '12px', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.88rem', textDecoration: 'none', transition: 'all 0.2s' }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--primary-color)'; e.currentTarget.style.color = 'var(--primary-color)'; }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--glass-border)'; e.currentTarget.style.color = 'var(--text-muted)'; }}>
                        <ChevronLeft size={15} /> All News
                    </Link>
                </aside>
            </div>
        </div>
    );
}
