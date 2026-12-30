/* eslint-disable react/no-unescaped-entities */
'use client';

import Link from 'next/link';
import { Truck, MapPin, Clock, BarChart, ArrowRight } from 'lucide-react';

export default function LogisticsPage() {
    return (
        <div className="animate-fade-in" style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto', width: '100%' }}>

            <div style={{ textAlign: 'center', marginBottom: '4rem', marginTop: '2rem' }}>
                <h1 className="heading-1" style={{ marginBottom: '1.5rem' }}>Delivery Routes</h1>
                <p className="text-muted" style={{ maxWidth: '700px', margin: '0 auto', fontSize: '1.25rem', lineHeight: '1.6' }}>
                    FarmLink records every delivery route from pickup to drop-off, so farmers, buyers and drivers work from the same status history.
                </p>
                <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap', marginTop: '1.5rem' }}>
                    <Link href="/logistics-dashboard" className="btn-primary" style={{ padding: '12px 28px', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                        <Truck size={18} /> Launch Fleet Terminal <ArrowRight size={16} />
                    </Link>
                    <Link href="/marketplace" className="btn-outline" style={{ padding: '12px 28px', textDecoration: 'none' }}>
                        Explore Marketplace
                    </Link>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem', marginBottom: '4rem' }}>
                {/* Feature 1 */}
                <div className="glass-card group" style={{ padding: '2rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
                        <div style={{ padding: '12px', backgroundColor: 'rgba(16, 185, 129, 0.1)', borderRadius: '12px', color: 'var(--primary-color)' }}>
                            <Clock size={24} />
                        </div>
                        <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-main)' }}>Dispatch to Door</h3>
                    </div>
                    <p style={{ color: 'var(--text-muted)', lineHeight: '1.6' }}>Drivers move each route through pickup, transit and delivery. Every status change is written to the order, so both sides see the same progress.</p>
                </div>

                {/* Feature 2 */}
                <div className="glass-card group" style={{ padding: '2rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
                        <div style={{ padding: '12px', backgroundColor: 'rgba(16, 185, 129, 0.1)', borderRadius: '12px', color: 'var(--primary-color)' }}>
                            <Truck size={24} />
                        </div>
                        <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-main)' }}>Your Choice of Carrier</h3>
                    </div>
                    <p style={{ color: 'var(--text-muted)', lineHeight: '1.6' }}>Pick FarmLink Fleet, a third-party transporter or self-pickup when you place the order. The partner you choose is stored against the route and shown to the buyer.</p>
                </div>

                {/* Feature 3 */}
                <div className="glass-card group" style={{ padding: '2rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
                        <div style={{ padding: '12px', backgroundColor: 'rgba(16, 185, 129, 0.1)', borderRadius: '12px', color: 'var(--primary-color)' }}>
                            <MapPin size={24} />
                        </div>
                        <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-main)' }}>Route on the Map</h3>
                    </div>
                    <p style={{ color: 'var(--text-muted)', lineHeight: '1.6' }}>Buyers see the route and its latest reported status on the map. Positions update when a driver reports a change — there is no continuous GPS feed.</p>
                </div>
            </div>

            <div className="glass-card" style={{ padding: '3rem', display: 'flex', flexDirection: 'column', alignItems: 'center', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                <BarChart size={40} color="var(--primary-color)" style={{ marginBottom: '1rem' }} />
                <h3 className="heading-2" style={{ marginBottom: '1rem', textAlign: 'center' }}>How Routes Are Assigned</h3>
                <p className="text-muted" style={{ textAlign: 'center', maxWidth: '600px', lineHeight: '1.6' }}>
                    Each order becomes one route with a pickup, a drop-off and a status history. Drivers accept available routes from the fleet terminal. There is no automated consolidation or carbon optimisation — dispatch happens one route at a time.
                </p>
            </div>
        </div>
    );
}
