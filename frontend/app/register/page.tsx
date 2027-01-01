/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { User, Mail, Lock, UserPlus, Sprout, Truck, Phone, MapPin, Tractor, Building2, CheckCircle2, GraduationCap } from 'lucide-react';
import api from '@/lib/api';
import { getDashboardPath, useAuthStore } from '@/lib/store';
import toast, { Toaster } from 'react-hot-toast';
import { GHANA_REGIONS } from '@/lib/ghanaRegions';
import { VEHICLE_TYPES } from '@/lib/vehicleTypes';

const PRODUCT_OPTIONS = ['Maize', 'Cassava', 'Yam', 'Plantain', 'Tomatoes', 'Pepper', 'Onion', 'Rice', 'Cocoa', 'Poultry', 'Vegetables', 'Fruits', 'Other'];
const BUYER_TYPES = ['Retailer', 'Restaurant / Hospitality', 'Agro-Processor', 'Exporter', 'Wholesaler / Distributor', 'Institution / School', 'Individual Buyer'];
const EXPERTISE_OPTIONS = ['Crop production', 'Soil health', 'Pest & disease control', 'Irrigation & water management', 'Post-harvest handling', 'Livestock', 'Agribusiness & pricing', 'Farm machinery', 'Organic farming', 'Food safety', 'Other'];

const initialFarmer = {
    farmName: '',
    farmType: 'INDIVIDUAL',
    farmSize: '',
    farmSizeUnit: 'ACRES',
    experienceYears: '',
    primaryProducts: [] as string[],
    pickupLocation: '',
};

const initialBuyer = {
    businessName: '',
    industryType: 'Retailer',
    businessLicense: '',
};

const initialLogistics = {
    businessName: '',
    fleetSize: '1',
    vehicleTypes: [] as string[],
    serviceRegions: [] as string[],
};

const initialExpert = {
    expertiseAreas: [] as string[],
    availabilityNote: '',
    bio: '',
};

function RegisterForm() {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        role: 'CUSTOMER',
        phone: '',
        region: '',
        district: '',
        community: '',
        termsAccepted: false,
    });
    const [farmer, setFarmer] = useState(initialFarmer);
    const [buyer, setBuyer] = useState(initialBuyer);
    const [logistics, setLogistics] = useState(initialLogistics);
    const [expert, setExpert] = useState(initialExpert);
    const [isLoading, setIsLoading] = useState(false);
    const router = useRouter();
    const searchParams = useSearchParams();
    const login = useAuthStore((state) => state.login);

    useEffect(() => {
        const role = (searchParams.get('role') || '').toUpperCase();
        const allowed = new Set(['CUSTOMER', 'FARMER', 'LOGISTICS', 'EXPERT']);
        if (role && allowed.has(role)) {
            setFormData((prev) => ({ ...prev, role }));
        }
    }, [searchParams]);

    const isFarmer = formData.role === 'FARMER';
    const isBuyer = formData.role === 'CUSTOMER';
    const isLogistics = formData.role === 'LOGISTICS';
    const isExpert = formData.role === 'EXPERT';

    const toggle = (list: string[], value: string) => list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

    const canSubmit = useMemo(() => {
        if (!formData.name.trim() || !formData.email.trim() || formData.password.length < 8) return false;
        if (!formData.phone.trim() || !formData.termsAccepted) return false;
        if (!formData.region || !formData.district.trim()) return false;
        if (isFarmer) {
            return Boolean(farmer.farmName.trim() && farmer.primaryProducts.length > 0);
        }
        if (isBuyer) {
            return Boolean(buyer.businessName.trim() && buyer.industryType.trim());
        }
        if (isLogistics) {
            return Boolean(logistics.businessName.trim() && logistics.vehicleTypes.length > 0 && logistics.serviceRegions.length > 0);
        }
        if (isExpert) {
            return Boolean(expert.expertiseAreas.length > 0 && expert.bio.trim().length >= 10);
        }
        return true;
    }, [formData, farmer, buyer, logistics, expert, isFarmer, isBuyer, isLogistics, isExpert]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!canSubmit) {
            toast.error('Please complete all required fields.');
            return;
        }
        setIsLoading(true);
        try {
            const payload: any = {
                name: formData.name.trim(),
                email: formData.email.trim(),
                password: formData.password,
                role: formData.role,
                phone: formData.phone.trim(),
                region: formData.region,
                district: formData.district.trim(),
                termsAccepted: formData.termsAccepted,
            };
            if (formData.community.trim()) payload.community = formData.community.trim();

            if (isFarmer) {
                payload.farmName = farmer.farmName.trim();
                payload.farmType = farmer.farmType;
                if (farmer.farmSize) payload.farmSize = Number(farmer.farmSize);
                payload.farmSizeUnit = farmer.farmSizeUnit;
                if (farmer.experienceYears) payload.experienceYears = Number(farmer.experienceYears);
                payload.primaryProducts = farmer.primaryProducts;
                if (farmer.pickupLocation.trim()) payload.pickupLocation = farmer.pickupLocation.trim();
            }

            if (isBuyer) {
                payload.businessName = buyer.businessName.trim();
                payload.industryType = buyer.industryType;
                if (buyer.businessLicense.trim()) payload.businessLicense = buyer.businessLicense.trim();
            }

            if (isLogistics) {
                payload.businessName = logistics.businessName.trim();
                payload.fleetSize = Number(logistics.fleetSize || 1);
                payload.vehicleTypes = logistics.vehicleTypes;
                payload.serviceRegions = logistics.serviceRegions;
            }
            if (isExpert) {
                payload.expertiseAreas = expert.expertiseAreas;
                payload.availabilityNote = expert.availabilityNote.trim() || undefined;
                payload.bio = expert.bio.trim();
            }

            const { data } = await api.post('/auth/register', payload);
            login(data.user, data.token);
            const roleMsg = isFarmer ? 'Farmer account created!' : isLogistics ? 'Logistics account created!' : isExpert ? 'Expert account created!' : 'Buyer account created!';
            toast.success(roleMsg);
            router.push(getDashboardPath(data.user.role));
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Registration failed.');
        } finally {
            setIsLoading(false);
        }
    };

    const roleLabel = isFarmer ? 'farmer' : isLogistics ? 'logistics partner' : isExpert ? 'agricultural expert' : 'buyer';

    return (
        <div className="auth-container animate-fade-in">
            <Toaster position="top-right" toastOptions={{ style: { background: '#1e2522', color: '#fff' } }} />
            <div className="glass-card auth-card" style={{ maxWidth: 1040 }}>
                <div className="auth-header">
                    <h1 className="heading-2">Create Account</h1>
                    <p className="text-muted">Create a {roleLabel} account with the details needed to get started on FarmLink.</p>
                </div>

                <form onSubmit={handleSubmit} className="auth-form">
                    <div className="role-selector">
                        <button type="button" className={`role-btn ${formData.role === 'CUSTOMER' ? 'active' : ''}`} onClick={() => setFormData({ ...formData, role: 'CUSTOMER' })}>
                            <User size={24} />
                            <span>Buyer</span>
                        </button>
                        <button type="button" className={`role-btn ${formData.role === 'FARMER' ? 'active' : ''}`} onClick={() => setFormData({ ...formData, role: 'FARMER' })}>
                            <Sprout size={24} />
                            <span>Farmer</span>
                        </button>
                        <button type="button" className={`role-btn ${formData.role === 'LOGISTICS' ? 'active' : ''}`} onClick={() => setFormData({ ...formData, role: 'LOGISTICS' })}>
                            <Truck size={24} />
                            <span>Logistics</span>
                        </button>
                        <button type="button" className={`role-btn ${formData.role === 'EXPERT' ? 'active' : ''}`} onClick={() => setFormData({ ...formData, role: 'EXPERT' })}>
                            <GraduationCap size={24} />
                            <span>Expert</span>
                        </button>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
                        <div className="glass-card" style={{ padding: '1.25rem', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}>
                            <p style={{ fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: 8 }}><User size={16} color="var(--primary-color)" /> Account details</p>
                            <div className="auth-form" style={{ gap: '1rem' }}>
                                <div className="input-group">
                                    <label>Full name *</label>
                                    <div className="input-wrapper">
                                        <User className="input-icon" size={20} />
                                        <input type="text" className="input-field with-icon" placeholder="e.g. Ama Serwaa" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} required />
                                    </div>
                                </div>
                                <div className="input-group">
                                    <label>Email *</label>
                                    <div className="input-wrapper">
                                        <Mail className="input-icon" size={20} />
                                        <input type="email" className="input-field with-icon" placeholder="you@example.com" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} required />
                                    </div>
                                </div>
                                <div className="input-group">
                                    <label>Phone number (MoMo / WhatsApp) *</label>
                                    <div className="input-wrapper">
                                        <Phone className="input-icon" size={20} />
                                        <input type="tel" className="input-field with-icon" placeholder="e.g. 024 123 4567" value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} required />
                                    </div>
                                </div>
                                <div className="input-group">
                                    <label>Password *</label>
                                    <div className="input-wrapper">
                                        <Lock className="input-icon" size={20} />
                                        <input type="password" className="input-field with-icon" placeholder="At least 8 characters" minLength={8} value={formData.password} onChange={e => setFormData({ ...formData, password: e.target.value })} required />
                                    </div>
                                    <p className="text-muted" style={{ marginTop: '0.4rem', fontSize: '0.8rem' }}>Use at least 8 characters.</p>
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                    <div className="input-group">
                                        <label>Region *</label>
                                        <select className="input-field" value={formData.region} onChange={e => setFormData({ ...formData, region: e.target.value })} required>
                                            <option value="">Select region</option>
                                            {GHANA_REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                                        </select>
                                    </div>
                                    <div className="input-group">
                                        <label>District / town *</label>
                                        <div className="input-wrapper">
                                            <MapPin className="input-icon" size={20} />
                                            <input type="text" className="input-field with-icon" placeholder="e.g. Ejisu" value={formData.district} onChange={e => setFormData({ ...formData, district: e.target.value })} required />
                                        </div>
                                    </div>
                                </div>
                                <div className="input-group">
                                    <label>Community / landmark (optional)</label>
                                    <input type="text" className="input-field" placeholder="Nearby landmark" value={formData.community} onChange={e => setFormData({ ...formData, community: e.target.value })} />
                                </div>
                            </div>
                        </div>

                        <div className="glass-card" style={{ padding: '1.25rem', background: isFarmer ? 'rgba(16,185,129,0.04)' : isLogistics ? 'rgba(59,130,246,0.04)' : 'rgba(245,158,11,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                            <p style={{ fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                                {isFarmer ? <Tractor size={16} color="var(--primary-color)" /> : isLogistics ? <Truck size={16} color="#60a5fa" /> : <Building2 size={16} color="#f59e0b" />}
                                {isFarmer ? 'Farm details (required to sell)' : isLogistics ? 'Logistics details (required to receive dispatches)' : 'Buyer details (required to source)'}
                            </p>

                            {isFarmer && (
                                <div className="auth-form" style={{ gap: '1rem' }}>
                                    <div className="input-group">
                                        <label>Farm / business name *</label>
                                        <div className="input-wrapper">
                                            <Sprout className="input-icon" size={20} />
                                            <input type="text" className="input-field with-icon" placeholder="e.g. Ama Serwaa Farms" value={farmer.farmName} onChange={e => setFarmer({ ...farmer, farmName: e.target.value })} required />
                                        </div>
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                        <div className="input-group">
                                            <label>Farmer type</label>
                                            <select className="input-field" value={farmer.farmType} onChange={e => setFarmer({ ...farmer, farmType: e.target.value })}>
                                                <option value="INDIVIDUAL">Individual farmer</option>
                                                <option value="COOPERATIVE">Cooperative / group</option>
                                                <option value="AGRIBUSINESS">Agribusiness</option>
                                            </select>
                                        </div>
                                        <div className="input-group">
                                            <label>Years of experience</label>
                                            <input type="number" min={0} max={100} className="input-field" placeholder="e.g. 5" value={farmer.experienceYears} onChange={e => setFarmer({ ...farmer, experienceYears: e.target.value })} />
                                        </div>
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                        <div className="input-group">
                                            <label>Farm size</label>
                                            <input type="number" min={0} step="0.1" className="input-field" placeholder="e.g. 3" value={farmer.farmSize} onChange={e => setFarmer({ ...farmer, farmSize: e.target.value })} />
                                        </div>
                                        <div className="input-group">
                                            <label>Unit</label>
                                            <select className="input-field" value={farmer.farmSizeUnit} onChange={e => setFarmer({ ...farmer, farmSizeUnit: e.target.value })}>
                                                <option value="ACRES">Acres</option>
                                                <option value="HECTARES">Hectares</option>
                                            </select>
                                        </div>
                                    </div>
                                    <div className="input-group">
                                        <label>What do you grow/sell? *</label>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                                            {PRODUCT_OPTIONS.map((product) => {
                                                const active = farmer.primaryProducts.includes(product);
                                                return (
                                                    <button key={product} type="button" onClick={() => setFarmer({ ...farmer, primaryProducts: toggle(farmer.primaryProducts, product) })}
                                                        style={{ padding: '0.45rem 0.8rem', borderRadius: 999, border: '1px solid', borderColor: active ? 'var(--primary-color)' : 'rgba(255,255,255,0.12)', background: active ? 'rgba(16,185,129,0.15)' : 'rgba(255,255,255,0.03)', color: active ? 'var(--primary-color)' : 'var(--text-muted)', cursor: 'pointer', fontSize: '0.85rem' }}>
                                                        {active ? '✓ ' : ''}{product}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                    <div className="input-group">
                                        <label>Pickup location / instructions (optional)</label>
                                        <input type="text" className="input-field" placeholder="Where should buyers/logistics pick up produce?" value={farmer.pickupLocation} onChange={e => setFarmer({ ...farmer, pickupLocation: e.target.value })} />
                                    </div>
                                </div>
                            )}

                            {isBuyer && (
                                <div className="auth-form" style={{ gap: '1rem' }}>
                                    <div className="input-group">
                                        <label>Business / buyer name *</label>
                                        <div className="input-wrapper">
                                            <Building2 className="input-icon" size={20} />
                                            <input type="text" className="input-field with-icon" placeholder="e.g. Fresh Foods Market" value={buyer.businessName} onChange={e => setBuyer({ ...buyer, businessName: e.target.value })} required />
                                        </div>
                                    </div>
                                    <div className="input-group">
                                        <label>Buyer type *</label>
                                        <select className="input-field" value={buyer.industryType} onChange={e => setBuyer({ ...buyer, industryType: e.target.value })} required>
                                            {BUYER_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                                        </select>
                                    </div>
                                    <div className="input-group">
                                        <label>Business license / registration URL (optional)</label>
                                        <input type="url" className="input-field" placeholder="https://..." value={buyer.businessLicense} onChange={e => setBuyer({ ...buyer, businessLicense: e.target.value })} />
                                        <p className="text-muted" style={{ marginTop: '0.4rem', fontSize: '0.8rem' }}>You can add verification documents later from your dashboard.</p>
                                    </div>
                                    <div className="p-3 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                                        Buyers get sourcing, escrow checkout, order tracking, and trust metrics after signup.
                                    </div>
                                </div>
                            )}

                            {isLogistics && (
                                <div className="auth-form" style={{ gap: '1rem' }}>
                                    <div className="input-group">
                                        <label>Company / operator name *</label>
                                        <div className="input-wrapper">
                                            <Truck className="input-icon" size={20} />
                                            <input type="text" className="input-field with-icon" placeholder="e.g. Swift Haul Logistics" value={logistics.businessName} onChange={e => setLogistics({ ...logistics, businessName: e.target.value })} required />
                                        </div>
                                    </div>
                                    <div className="input-group">
                                        <label>Active fleet size *</label>
                                        <input type="number" min={1} max={10000} className="input-field" value={logistics.fleetSize} onChange={e => setLogistics({ ...logistics, fleetSize: e.target.value })} required />
                                    </div>
                                    <div className="input-group">
                                        <label>Vehicle types *</label>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                                            {VEHICLE_TYPES.map((type) => {
                                                const active = logistics.vehicleTypes.includes(type);
                                                return (
                                                    <button key={type} type="button" onClick={() => setLogistics({ ...logistics, vehicleTypes: toggle(logistics.vehicleTypes, type) })}
                                                        style={{ padding: '0.45rem 0.8rem', borderRadius: 999, border: '1px solid', borderColor: active ? '#60a5fa' : 'rgba(255,255,255,0.12)', background: active ? 'rgba(59,130,246,0.15)' : 'rgba(255,255,255,0.03)', color: active ? '#93c5fd' : 'var(--text-muted)', cursor: 'pointer', fontSize: '0.85rem' }}>
                                                        {active ? '✓ ' : ''}{type}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                    <div className="input-group">
                                        <label>Service regions *</label>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                                            {GHANA_REGIONS.map((region) => {
                                                const active = logistics.serviceRegions.includes(region);
                                                return (
                                                    <button key={region} type="button" onClick={() => setLogistics({ ...logistics, serviceRegions: toggle(logistics.serviceRegions, region) })}
                                                        style={{ padding: '0.4rem 0.7rem', borderRadius: 999, border: '1px solid', borderColor: active ? '#34d399' : 'rgba(255,255,255,0.12)', background: active ? 'rgba(16,185,129,0.12)' : 'rgba(255,255,255,0.03)', color: active ? '#6ee7b7' : 'var(--text-muted)', cursor: 'pointer', fontSize: '0.78rem' }}>
                                                        {active ? '✓ ' : ''}{region}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {isExpert && (
                                <div className="auth-form" style={{ gap: '1rem' }}>
                                    <div className="input-group">
                                        <label>Areas of expertise *</label>
                                        <p className="text-muted" style={{ margin: '0 0 0.5rem', fontSize: '0.78rem' }}>Select the topics you can give real advice on.</p>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                                            {EXPERTISE_OPTIONS.map((area) => {
                                                const active = expert.expertiseAreas.includes(area);
                                                return (
                                                    <button key={area} type="button" onClick={() => setExpert({ ...expert, expertiseAreas: toggle(expert.expertiseAreas, area) })}
                                                        style={{ padding: '0.45rem 0.75rem', borderRadius: 999, border: '1px solid', borderColor: active ? '#8b5cf6' : 'rgba(255,255,255,0.12)', background: active ? 'rgba(139,92,246,0.12)' : 'rgba(255,255,255,0.03)', color: active ? '#c4b5fd' : 'var(--text-muted)', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600 }}>
                                                        {active ? '? ' : ''}{area}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                    <div className="input-group">
                                        <label>Professional bio *</label>
                                        <textarea className="input-field" rows={4} placeholder="Describe your agricultural background, qualifications, and the kind of advice you offer." value={expert.bio} onChange={e => setExpert({ ...expert, bio: e.target.value })} required={isExpert} style={{ resize: 'vertical', minHeight: 100, padding: '0.85rem 1rem' }} />
                                        <p className="text-muted" style={{ margin: '0.35rem 0 0', fontSize: '0.75rem' }}>Shown on your public expert profile. Be honest and specific.</p>
                                    </div>
                                    <div className="input-group">
                                        <label>Availability note (optional)</label>
                                        <input type="text" className="input-field" placeholder="e.g. Weekdays 9am-4pm, replies within 48 hours" value={expert.availabilityNote} onChange={e => setExpert({ ...expert, availabilityNote: e.target.value })} />
                                    </div>
                                    <div style={{ padding: '0.85rem 1rem', borderRadius: 10, background: 'rgba(139,92,246,0.06)', border: '1px solid rgba(139,92,246,0.18)', color: 'var(--text-muted)', fontSize: '0.8rem', lineHeight: 1.6 }}>
                                        FarmLink does not process payments for advice requests. Requests are recorded so farmers and buyers can contact you and you can respond honestly.
                                    </div>
                                </div>
                            )}

                            <label style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start', fontSize: '0.9rem', color: 'var(--text-muted)', cursor: 'pointer', marginTop: '1rem' }}>
                                <input type="checkbox" checked={formData.termsAccepted} onChange={e => setFormData({ ...formData, termsAccepted: e.target.checked })} style={{ marginTop: 3 }} required />
                                <span>I confirm these details are accurate. *</span>
                            </label>
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start', padding: '0.9rem 1rem', borderRadius: 12, background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)', color: '#bfdbfe', fontSize: '0.9rem' }}>
                        <CheckCircle2 size={18} style={{ marginTop: 2, flexShrink: 0 }} />
                        <span>Your account is created now. You can complete verification/KYC and payout or compliance documents from your dashboard when ready.</span>
                    </div>

                    <button type="submit" className="btn-primary w-full" disabled={isLoading || !canSubmit}>
                        {isLoading ? 'Creating Account...' : (
                            <>
                                <UserPlus size={20} />
                                <span>{isFarmer ? 'Create Farmer Account' : isLogistics ? 'Create Logistics Account' : isExpert ? 'Create Expert Account' : 'Create Buyer Account'}</span>
                            </>
                        )}
                    </button>
                </form>

                <div className="auth-footer">
                    <p>Already have an account? <Link href="/login" className="auth-link">Log in</Link></p>
                </div>
            </div>
        </div>
    );
}

export default function RegisterPage() {
    return (
        <Suspense fallback={<div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: 'var(--text-muted)' }}>Loading...</div>}>
            <RegisterForm />
        </Suspense>
    );
}
