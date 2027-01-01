/* eslint-disable react/no-unescaped-entities */
'use client';

import { Heart, Globe, Shield, Award } from 'lucide-react';
import Link from 'next/link';

export default function AboutPage() {
    return (
        <div className="animate-fade-in" style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto', width: '100%' }}>

            <div style={{ textAlign: 'center', marginBottom: '4rem', marginTop: '2rem' }}>
                <h1 className="heading-1" style={{ marginBottom: '1.5rem', color: 'var(--primary-color)' }}>Why we built this</h1>
                <p className="text-muted" style={{ maxWidth: '800px', margin: '0 auto', fontSize: '1.5rem', lineHeight: '1.6', fontWeight: 300 }}>
                    To cut out the middlemen and make sure Ghanaian farmers keep more of what buyers pay.
                </p>
            </div>

            <div className="glass-card" style={{ padding: '4rem 3rem', marginBottom: '4rem', display: 'flex', flexWrap: 'wrap', gap: '3rem', alignItems: 'center' }}>
                <div style={{ flex: '1 1 400px' }}>
                    <h2 className="heading-2" style={{ marginBottom: '1.5rem' }}>The Problem</h2>
                    <p style={{ color: 'var(--text-muted)', lineHeight: '1.8', marginBottom: '1.5rem', fontSize: '1.05rem' }}>
                        Most Ghanaian farmers sell through traders who set prices and take a cut at every level. By the time produce reaches a buyer, the farmer has often received a fraction of the sale price — and buyers have paid over the odds for it.
                    </p>
                    <p style={{ color: 'var(--text-muted)', lineHeight: '1.8', fontSize: '1.05rem' }}>
                        On top of that, produce travels further than it needs to, spoils on the way, and the people who grew it have no visibility into what it's selling for.
                    </p>
                </div>
                <div style={{ flex: '1 1 400px' }}>
                    <h2 className="heading-2" style={{ marginBottom: '1.5rem' }}>The FarmLink Solution</h2>
                    <p style={{ color: 'var(--text-muted)', lineHeight: '1.8', marginBottom: '1.5rem', fontSize: '1.05rem' }}>
                        FarmLink is a direct marketplace. Farmers list produce, set prices, and get paid when buyers confirm delivery. No trader in between.
                    </p>
                    <p style={{ color: 'var(--text-muted)', lineHeight: '1.8', fontSize: '1.05rem' }}>
                        Farmers keep the full sale price minus a small platform commission. Buyers get fresh produce at better prices because there's no chain of middlemen inflating it.
                    </p>
                </div>
            </div>

            <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
                <h2 className="heading-2">What we stand for</h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '2rem', marginBottom: '5rem' }}>
                <div className="glass-card" style={{ padding: '2rem', textAlign: 'center' }}>
                    <Heart size={32} color="#ef4444" style={{ margin: '0 auto 1.5rem' }} />
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '1rem' }}>Community First</h3>
                    <p style={{ color: 'var(--text-muted)', lineHeight: '1.6' }}>Ghanaian farming communities come first. We're not here to extract from the system, we're here to fix it.</p>
                </div>

                <div className="glass-card" style={{ padding: '2rem', textAlign: 'center' }}>
                    <Globe size={32} color="#3b82f6" style={{ margin: '0 auto 1.5rem' }} />
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '1rem' }}>Sustainability</h3>
                    <p style={{ color: 'var(--text-muted)', lineHeight: '1.6' }}>Food that travels shorter distances is fresher, cheaper to move, and lighter on the environment.</p>
                </div>

                <div className="glass-card" style={{ padding: '2rem', textAlign: 'center' }}>
                    <Shield size={32} color="var(--primary-color)" style={{ margin: '0 auto 1.5rem' }} />
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '1rem' }}>Transparency</h3>
                    <p style={{ color: 'var(--text-muted)', lineHeight: '1.6' }}>No hidden fees. What you see on a listing is what the farmer set. Commission is deducted on completion.</p>
                </div>

                <div className="glass-card" style={{ padding: '2rem', textAlign: 'center' }}>
                    <Award size={32} color="#f59e0b" style={{ margin: '0 auto 1.5rem' }} />
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '1rem' }}>Premium Quality</h3>
                    <p style={{ color: 'var(--text-muted)', lineHeight: '1.6' }}>Most produce is listed within 24 hours of harvest. It doesn't sit in a warehouse while traders decide the price.</p>
                </div>
            </div>

            <div style={{ textAlign: 'center', padding: '4rem 0', borderTop: '1px solid var(--border-color)' }}>
                <h2 className="heading-2" style={{ marginBottom: '2rem' }}>See it for yourself.</h2>
                <Link href="/register" className="btn-primary" style={{ padding: '14px 40px', fontSize: '1.1rem', borderRadius: '30px' }}>Create an account</Link>
            </div>
        </div>
    );
}
