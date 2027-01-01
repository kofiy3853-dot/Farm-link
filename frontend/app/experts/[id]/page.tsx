/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, BadgeCheck, Clock, MapPin, MessageSquare, Send } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';

const asList = (value: unknown): string[] => Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];

export default function ExpertDetailPage() {
    const params = useParams();
    const router = useRouter();
    const id = typeof params?.id === 'string' ? params.id : '';
    const { user, isAuthenticated } = useAuthStore();
    const [expert, setExpert] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [subject, setSubject] = useState('');
    const [message, setMessage] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!id) return;
        api.get(`/users/${id}`)
            .then((res) => {
                if (res.data?.role !== 'EXPERT') setExpert(null);
                else setExpert(res.data);
            })
            .catch(() => setExpert(null))
            .finally(() => setLoading(false));
    }, [id]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!isAuthenticated) {
            toast.error('Log in to request advice.');
            router.push(`/login?redirect=${encodeURIComponent(`/experts/${id}`)}`);
            return;
        }
        if (subject.trim().length < 5 || message.trim().length < 10) {
            toast.error('Please add a clear subject and message.');
            return;
        }
        setSubmitting(true);
        try {
            await api.post('/advice', { expertId: id, subject: subject.trim(), message: message.trim() });
            toast.success('Advice request sent.');
            setSubject('');
            setMessage('');
            router.push('/expert-requests');
        } catch (err: any) {
            toast.error(err?.response?.data?.error || 'Could not send request.');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return <div style={{ display: 'flex', justifyContent: 'center', padding: '5rem' }}><div className="logo-icon animate-pulse" style={{ width: 40, height: 40, borderRadius: '50%', backgroundColor: 'var(--primary-color)' }} /></div>;
    }

    if (!expert) {
        return (
            <div style={{ padding: '3rem', textAlign: 'center' }}>
                <h1 className="heading-2">Expert not found</h1>
                <p className="text-muted">This profile may not exist or is not an expert account.</p>
                <Link href="/experts" className="btn-primary" style={{ display: 'inline-flex', marginTop: '1rem', textDecoration: 'none' }}>Back to experts</Link>
            </div>
        );
    }

    const areas = asList(expert.expertiseAreas);
    const isOwn = user?.id === expert.id;

    return (
        <div className="animate-fade-in" style={{ maxWidth: 1100, margin: '0 auto', padding: '2rem', width: '100%' }}>
            <Toaster position="top-right" />
            <Link href="/experts" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)', textDecoration: 'none', marginBottom: '1.25rem' }}>
                <ArrowLeft size={16} /> Back to experts
            </Link>

            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.2fr) minmax(0, 0.8fr)', gap: '1.5rem', alignItems: 'start' }}>
                <div className="glass-card" style={{ padding: '2rem' }}>
                    <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>
                        <div style={{ width: 96, height: 96, borderRadius: '50%', background: 'rgba(139,92,246,0.12)', border: '3px solid rgba(139,92,246,0.28)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', color: '#a78bfa', fontWeight: 800, fontSize: '2rem', flexShrink: 0 }}>
                            {expert.avatarUrl ? <img src={expert.avatarUrl} alt={expert.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : expert.name?.charAt(0)?.toUpperCase() || 'E'}
                        </div>
                        <div style={{ flex: 1, minWidth: 220 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                                <h1 style={{ margin: 0, fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)' }}>{expert.name}</h1>
                                {expert.isVerified && <span title="Verified account" style={{ color: '#10b981', display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.8rem', fontWeight: 700 }}><BadgeCheck size={18} /> Verified</span>}
                            </div>
                            <p style={{ margin: '0.5rem 0 0', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                                <MapPin size={15} /> {expert.district ? `${expert.district}, ` : ''}{expert.region || 'Location not set'}
                            </p>
                            <p style={{ margin: '0.35rem 0 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>Agricultural expert profile</p>
                        </div>
                    </div>

                    <div style={{ marginTop: '1.75rem' }}>
                        <p style={{ margin: '0 0 0.65rem', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>Areas of expertise</p>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                            {areas.length > 0 ? areas.map((area) => (
                                <span key={area} style={{ padding: '0.35rem 0.75rem', borderRadius: 999, background: 'rgba(139,92,246,0.1)', border: '1px solid rgba(139,92,246,0.25)', color: '#c4b5fd', fontSize: '0.82rem', fontWeight: 600 }}>{area}</span>
                            )) : <span style={{ color: 'var(--text-muted)' }}>No expertise areas listed.</span>}
                        </div>
                    </div>

                    <div style={{ marginTop: '1.5rem' }}>
                        <p style={{ margin: '0 0 0.5rem', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>About</p>
                        <p style={{ margin: 0, color: 'var(--text-main)', lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>{expert.bio || 'This expert has not added a bio yet.'}</p>
                    </div>

                    <div style={{ marginTop: '1.5rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                        <div style={{ padding: '0.85rem 1rem', borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', minWidth: 220 }}>
                            <p style={{ margin: 0, fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em' }}>Availability</p>
                            <p style={{ margin: '0.35rem 0 0', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 8 }}><Clock size={15} color="#a78bfa" /> {expert.availabilityNote || 'No availability note provided.'}</p>
                        </div>
                    </div>
                </div>

                <div className="glass-card" style={{ padding: '1.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
                        <MessageSquare size={18} color="#a78bfa" />
                        <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>Request advice</h2>
                    </div>
                    <p className="text-muted" style={{ margin: '0 0 1rem', fontSize: '0.85rem', lineHeight: 1.6 }}>
                        Send a real advice request. FarmLink records the request and shows its status; it does not take payment for advice.
                    </p>

                    {isOwn ? (
                        <div style={{ padding: '1rem', borderRadius: 10, background: 'rgba(255,255,255,0.03)', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                            This is your expert profile. You can respond to incoming requests from your Expert Dashboard.
                            <div style={{ marginTop: '0.75rem' }}>
                                <Link href="/expert-dashboard" className="btn-primary" style={{ display: 'inline-flex', textDecoration: 'none' }}>Open Expert Dashboard</Link>
                            </div>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                            <div className="input-group">
                                <label>Subject *</label>
                                <input className="input-field" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Tomato leaf yellowing" maxLength={120} required />
                            </div>
                            <div className="input-group">
                                <label>What do you need help with? *</label>
                                <textarea className="input-field" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Describe your crop/issue, location, and what you've tried." rows={6} maxLength={2000} required style={{ resize: 'vertical', minHeight: 140, padding: '0.85rem 1rem' }} />
                            </div>
                            {!isAuthenticated && (
                                <p style={{ margin: 0, fontSize: '0.8rem', color: '#fbbf24' }}>You?ll need to log in before sending this request.</p>
                            )}
                            <button type="submit" className="btn-primary" disabled={submitting} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                                <Send size={16} /> {submitting ? 'Sending...' : 'Send request'}
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}
