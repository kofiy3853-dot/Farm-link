'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle, MessageSquare, Star, Trash2, AlertCircle } from 'lucide-react';
import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import toast, { Toaster } from 'react-hot-toast';

export interface ReviewSummary {
    totalReviews: number;
    averageRating: number | null;
    distribution: Record<number, number>;
}

interface ProductReview {
    id: string;
    productId: string;
    rating: number;
    comment: string | null;
    createdAt: string;
    reviewer: { id: string; name: string };
    verifiedPurchase: boolean;
    isMine: boolean;
}

interface ReviewResponse {
    summary: ReviewSummary;
    reviews: ProductReview[];
}

interface ProductReviewsProps {
    productId: string;
    onSummaryChange?: (summary: ReviewSummary) => void;
    showToaster?: boolean;
}

function Stars({ value, size = 15 }: { value: number; size?: number }) {
    return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }} aria-label={`${value} out of 5 stars`}>
            {[1, 2, 3, 4, 5].map((n) => (
                <Star
                    key={n}
                    size={size}
                    color={n <= value ? '#fbbf24' : 'rgba(148,163,184,0.35)'}
                    fill={n <= value ? '#fbbf24' : 'none'}
                />
            ))}
        </span>
    );
}

export default function ProductReviews({ productId, onSummaryChange, showToaster = true }: ProductReviewsProps) {
    const { isAuthenticated, user } = useAuthStore();
    const [data, setData] = useState<ReviewResponse | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [rating, setRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);
    const [comment, setComment] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const onSummaryChangeRef = useRef(onSummaryChange);
    onSummaryChangeRef.current = onSummaryChange;

    const refresh = useCallback(async () => {
        try {
            const res = await api.get<ReviewResponse>(`/reviews/products/${productId}`);
            setData(res.data);
            setError('');
            onSummaryChangeRef.current?.(res.data.summary);
            const mine = res.data.reviews.find((r) => r.isMine);
            if (mine) {
                setRating(mine.rating);
                setComment(mine.comment ?? '');
            } else {
                setRating(0);
                setComment('');
            }
        } catch {
            setError('Could not load reviews.');
        } finally {
            setIsLoading(false);
        }
    }, [productId]);

    useEffect(() => {
        setIsLoading(true);
        void refresh();
    }, [refresh, user?.id]);

    const canReview = isAuthenticated && user?.role === 'CUSTOMER';
    const myReview = data?.reviews.find((r) => r.isMine);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (rating < 1 || rating > 5) {
            toast.error('Select a star rating from 1 to 5');
            return;
        }
        setIsSubmitting(true);
        try {
            await api.post(`/reviews/products/${productId}`, {
                rating,
                comment: comment.trim() || undefined,
            });
            toast.success(myReview ? 'Review updated' : 'Review submitted');
            await refresh();
        } catch (err: any) { // eslint-disable-line @typescript-eslint/no-explicit-any
            toast.error(err?.response?.data?.error || 'Could not save your review');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async (reviewId: string) => {
        if (!window.confirm('Delete your review? This cannot be undone.')) return;
        try {
            await api.delete(`/reviews/${reviewId}`);
            toast.success('Review deleted');
            await refresh();
        } catch (err: any) { // eslint-disable-line @typescript-eslint/no-explicit-any
            toast.error(err?.response?.data?.error || 'Could not delete review');
        }
    };

    const summary = data?.summary;
    const reviews = data?.reviews ?? [];

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {showToaster && <Toaster position="top-right" toastOptions={{ style: { background: '#1e2522', color: '#fff' } }} />}

            <div>
                <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <MessageSquare size={18} color="var(--primary-color)" /> Buyer Reviews
                </h2>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: '0.35rem 0 0' }}>
                    Ratings and comments come from buyer accounts. “Verified purchase” means the buyer has a delivered or completed order for this listing.
                </p>
            </div>

            {isLoading ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>Loading reviews…</p>
            ) : error ? (
                <p style={{ color: '#ef4444', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <AlertCircle size={15} /> {error}
                </p>
            ) : (
                <>
                    {/* Summary */}
                    <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center', flexWrap: 'wrap', padding: '1.25rem', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', borderRadius: 12 }}>
                        <div style={{ textAlign: 'center', minWidth: 110 }}>
                            <div style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1 }}>
                                {summary?.averageRating !== null && summary?.averageRating !== undefined
                                    ? summary.averageRating.toFixed(1)
                                    : '—'}
                            </div>
                            <div style={{ marginTop: '0.4rem' }}>
                                <Stars value={Math.round(summary?.averageRating ?? 0)} size={14} />
                            </div>
                            <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', margin: '0.35rem 0 0' }}>
                                {summary?.totalReviews ? `${summary.totalReviews} review${summary.totalReviews === 1 ? '' : 's'}` : 'No reviews yet'}
                            </p>
                        </div>
                        {summary && summary.totalReviews > 0 && (
                            <div style={{ flex: 1, minWidth: 180, display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                                {[5, 4, 3, 2, 1].map((star) => {
                                    const count = summary.distribution?.[star] ?? 0;
                                    const pct = Math.round((count / summary.totalReviews) * 100);
                                    return (
                                        <div key={star} style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                                            <span style={{ width: 28 }}>{star} ★</span>
                                            <div style={{ flex: 1, height: 6, borderRadius: 999, background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
                                                <div style={{ width: `${pct}%`, height: '100%', background: '#fbbf24', borderRadius: 999 }} />
                                            </div>
                                            <span style={{ width: 20, textAlign: 'right' }}>{count}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Review form */}
                    {canReview ? (
                        <form onSubmit={handleSubmit} style={{ padding: '1.25rem', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', borderRadius: 12, display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                                <p style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-main)', margin: 0 }}>
                                    {myReview ? 'Update your review' : 'Write a review'}
                                </p>
                                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>One review per buyer per listing</span>
                            </div>
                            <div>
                                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.4rem' }}>Your rating *</label>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                                    {[1, 2, 3, 4, 5].map((n) => {
                                        const active = n <= (hoverRating || rating);
                                        return (
                                            <button
                                                key={n}
                                                type="button"
                                                aria-label={`Rate ${n} stars`}
                                                onMouseEnter={() => setHoverRating(n)}
                                                onMouseLeave={() => setHoverRating(0)}
                                                onClick={() => setRating(n)}
                                                style={{ background: 'none', border: 'none', padding: 2, cursor: 'pointer', display: 'flex' }}
                                            >
                                                <Star size={24} color={active ? '#fbbf24' : 'rgba(148,163,184,0.4)'} fill={active ? '#fbbf24' : 'none'} />
                                            </button>
                                        );
                                    })}
                                    {rating > 0 && <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginLeft: '0.4rem' }}>{rating} / 5</span>}
                                </div>
                            </div>
                            <div>
                                <label htmlFor="review-comment" style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.4rem' }}>Comment (optional)</label>
                                <textarea
                                    id="review-comment"
                                    className="input-field"
                                    rows={3}
                                    maxLength={1000}
                                    value={comment}
                                    onChange={(e) => setComment(e.target.value)}
                                    placeholder="Share your experience with this produce, delivery or packaging…"
                                    style={{ resize: 'vertical' }}
                                />
                            </div>
                            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                                <button type="submit" disabled={isSubmitting} className="btn-primary" style={{ opacity: isSubmitting ? 0.7 : 1 }}>
                                    {isSubmitting ? 'Saving…' : myReview ? 'Update Review' : 'Submit Review'}
                                </button>
                                {myReview && (
                                    <button
                                        type="button"
                                        onClick={() => handleDelete(myReview.id)}
                                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 600 }}
                                    >
                                        <Trash2 size={14} /> Delete my review
                                    </button>
                                )}
                            </div>
                        </form>
                    ) : (
                        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0 }}>
                            {isAuthenticated
                                ? 'Only buyer accounts can leave reviews on product listings.'
                                : 'Sign in with a buyer account to leave a review.'}
                        </p>
                    )}

                    {/* Review list */}
                    {reviews.length === 0 ? (
                        <div style={{ padding: '1.5rem', textAlign: 'center', background: 'rgba(255,255,255,0.02)', border: '1px dashed var(--glass-border)', borderRadius: 12, color: 'var(--text-muted)' }}>
                            <MessageSquare size={26} style={{ margin: '0 auto 0.5rem', opacity: 0.4, display: 'block' }} />
                            <p style={{ margin: 0, fontSize: '0.88rem' }}>No reviews submitted for this listing yet.</p>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            {reviews.map((review) => (
                                <div key={review.id} style={{ padding: '1rem 1.15rem', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', borderRadius: 12 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                            <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'rgba(16,185,129,0.14)', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.85rem', flexShrink: 0 }}>
                                                {review.reviewer.name?.charAt(0) || 'B'}
                                            </div>
                                            <div>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                                                    <span style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-main)' }}>
                                                        {review.reviewer.name}{review.isMine ? ' (You)' : ''}
                                                    </span>
                                                    {review.verifiedPurchase && (
                                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.68rem', fontWeight: 700, color: '#10b981', background: 'rgba(16,185,129,0.1)', padding: '0.15rem 0.5rem', borderRadius: 999 }}>
                                                            <CheckCircle size={11} /> Verified purchase
                                                        </span>
                                                    )}
                                                </div>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginTop: '0.2rem' }}>
                                                    <Stars value={review.rating} size={13} />
                                                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                                                        {new Date(review.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        {review.isMine && (
                                            <button type="button" onClick={() => handleDelete(review.id)} title="Delete review"
                                                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4 }}>
                                                <Trash2 size={15} />
                                            </button>
                                        )}
                                    </div>
                                    {review.comment && (
                                        <p style={{ color: 'var(--text-main)', fontSize: '0.87rem', lineHeight: 1.6, margin: '0.75rem 0 0', whiteSpace: 'pre-wrap' }}>
                                            {review.comment}
                                        </p>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
