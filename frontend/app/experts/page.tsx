/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { MapPin, BadgeCheck, GraduationCap, Search } from 'lucide-react';
import api from '@/lib/api';

const asList = (value: unknown): string[] => Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];

export default function ExpertsPage() {
    const [experts, setExperts] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [search, setSearch] = useState('');

    useEffect(() => {
        api.get('/users/experts')
            .then((res) => setExperts(Array.isArray(res.data) ? res.data : []))
            .catch(() => setExperts([]))
            .finally(() => setIsLoading(false));
    }, []);

    const filtered = experts.filter((e) => {
        const q = search.trim().toLowerCase();
        if (!q) return true;
        const hay = [e.name, e.region, e.district, e.bio, ...asList(e.expertiseAreas)].join(' ').toLowerCase();
        return hay.includes(q);
    });

    return (
        <div className="animate-fade-in" style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
            <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
                <p style={{ color: 'var(--primary-color)', fontWeight: 700, fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.75rem' }}>Advice marketplace</p>
                <h1 className="heading-1" style={{ marginBottom: '1rem' }}>Agricultural Experts</h1>
                <p className="text-muted" style={{ maxWidth: '680px', margin: '0 auto', fontSize: '1.1rem', lineHeight: 1.7 }}>
                    Find agricultural experts on FarmLink and request advice. Profiles and requests shown here are real account data — no fake bookings or payments.
                </p>
            </div>

            <div className="glass-card" style={{ padding: '1rem', marginBottom: '1.5rem', display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                <Search size={18} color="var(--text-muted)" />
                <input
                    className="input-field"
                    aria-label="Search experts"
                    placeholder="Search by name, expertise, or location..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    style={{ margin: 0 }}
                />
            </div>

            {isLoading ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
                    <div className="logo-icon animate-pulse" style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'var(--primary-color)' }} />
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
                    {filtered.map((expert) => {
                        const areas = asList(expert.expertiseAreas);
                        return (
                            <div key={expert.id} className="glass-card" style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                                    <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'rgba(139,92,246,0.12)', border: '2px solid rgba(139,92,246,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', color: '#a78bfa', fontWeight: 800, fontSize: '1.4rem', flexShrink: 0 }}>
                                        {expert.avatarUrl ? <img src={expert.avatarUrl} alt={expert.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : expert.name?.charAt(0)?.toUpperCase() || 'E'}
                                    </div>
                                    <div style={{ minWidth: 0 }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                                            <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-main)' }}>{expert.name}</h3>
                                            {expert.isVerified && <span title="Verified account" style={{ color: '#10b981', display: 'inline-flex' }}><BadgeCheck size={16} /></span>}
                                        </div>
                                        <p style={{ margin: '0.2rem 0 0', color: 'var(--text-muted)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                                            <MapPin size={13} /> {expert.district ? `${expert.district}, ` : ''}{expert.region || 'Location not set'}
                                        </p>
                                    </div>
                                </div>

                                <div>
                                    <p style={{ margin: '0 0 0.5rem', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)' }}>Expertise</p>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                                        {areas.length > 0 ? areas.slice(0, 4).map((area) => (
                                            <span key={area} style={{ padding: '0.25rem 0.6rem', borderRadius: 999, background: 'rgba(139,92,246,0.1)', border: '1px solid rgba(139,92,246,0.25)', color: '#c4b5fd', fontSize: '0.75rem', fontWeight: 600 }}>{area}</span>
                                        )) : <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No expertise areas listed yet.</span>}
                                    </div>
                                </div>

                                {expert.bio && <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.6 }}>{String(expert.bio).slice(0, 140)}{String(expert.bio).length > 140 ? '…' : ''}</p>}

                                <Link href={`/experts/${expert.id}`} className="btn-outline" style={{ marginTop: 'auto', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', textDecoration: 'none' }}>
                                    <GraduationCap size={16} /> View profile & request advice
                                </Link>
                            </div>
                        );
                    })}

                    {!isLoading && filtered.length === 0 && (
                        <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }} className="glass-card">
                            <GraduationCap size={34} style={{ margin: '0 auto 0.75rem', opacity: 0.4, display: 'block' }} />
                            {experts.length === 0 ? 'No expert profiles yet. When agricultural experts register, they will appear here.' : 'No experts match your search.'}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
