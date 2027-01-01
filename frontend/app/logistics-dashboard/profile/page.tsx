/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useState } from 'react';
import { useAuthStore } from '@/lib/store';
import { Save, Truck, MapPin, ShieldCheck, CheckCircle2, Phone, Building2, User, Navigation, RefreshCw } from 'lucide-react';
import api from '@/lib/api';
import toast, { Toaster } from 'react-hot-toast';
import { GHANA_REGIONS } from '@/lib/ghanaRegions';
import { VEHICLE_TYPES } from '@/lib/vehicleTypes';

export default function LogisticsProfile() {
    const { user, login } = useAuthStore();
    const [isLoading, setIsLoading] = useState(false);
    const [avatarUploading, setAvatarUploading] = useState(false);

    const [form, setForm] = useState(() => ({
        name: user?.name || '',
        phone: user?.phone || '',
        businessName: user?.businessName || '',
        fleetSize: String(user?.fleetSize || 1),
        region: user?.region || '',
        district: user?.district || '',
        community: user?.community || '',
        vehicleTypes: Array.isArray(user?.vehicleTypes) ? user.vehicleTypes : [],
        serviceRegions: Array.isArray(user?.serviceRegions) ? user.serviceRegions : [],
    }));

    const toggleArrayItem = (key: 'vehicleTypes' | 'serviceRegions', item: string) => {
        setForm((prev) => ({
            ...prev,
            [key]: prev[key].includes(item) ? prev[key].filter((i) => i !== item) : [...prev[key], item],
        }));
    };

    const handleSaveProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.businessName.trim()) return toast.error('Company/operator name is required.');
        if (!form.phone.trim()) return toast.error('Phone number is required.');
        if (!form.region || !form.district.trim()) return toast.error('Base region and district are required.');
        if (form.vehicleTypes.length === 0) return toast.error('Select at least one vehicle type.');
        if (form.serviceRegions.length === 0) return toast.error('Select at least one service region.');

        const parsedFleetSize = Math.max(1, Number.parseInt(form.fleetSize || '1', 10) || 1);

        setIsLoading(true);
        try {
            await api.put('/users/profile/logistics', {
                name: form.name.trim(),
                phone: form.phone.trim(),
                businessName: form.businessName.trim(),
                fleetSize: parsedFleetSize,
                region: form.region,
                district: form.district.trim(),
                community: form.community.trim() || undefined,
                vehicleTypes: form.vehicleTypes,
                serviceRegions: form.serviceRegions,
            });

            const me = await api.get('/auth/me');
            login(me.data, localStorage.getItem('token') || undefined);
            toast.success('Logistics profile updated successfully!');
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Failed to update profile');
        } finally {
            setIsLoading(false);
        }
    };

    const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) { toast.error('Please select an image file'); return; }
        if (file.size > 5 * 1024 * 1024) { toast.error('Image must be under 5 MB'); return; }
        setAvatarUploading(true);
        try {
            const fd = new FormData();
            fd.append('avatar', file);
            await api.post('/users/profile/avatar', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
            const me = await api.get('/auth/me');
            login(me.data, localStorage.getItem('token') || undefined);
            toast.success('Profile photo updated!');
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Failed to upload photo');
        } finally {
            setAvatarUploading(false);
            e.target.value = '';
        }
    };

    const sectionStyle: React.CSSProperties = { padding: '1.5rem' };
    const labelStyle: React.CSSProperties = { display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.4rem' };

    return (
        <div className="logistics-page animate-fade-in" style={{ maxWidth: 1100 }}>
            <Toaster position="top-right" />
            <div className="logistics-header">
                <div>
                    <p className="logistics-eyebrow">Logistics Dashboard</p>
                    <h1 className="logistics-title">Logistics Profile &amp; Verification</h1>
                    <p className="logistics-subtitle">Complete these details so farmers and buyers can trust and dispatch to you.</p>
                </div>
                <div style={{ padding: '0.55rem 0.9rem', borderRadius: 10, background: user?.isVerified ? 'rgba(16,185,129,0.12)' : 'rgba(245,158,11,0.12)', border: '1px solid rgba(255,255,255,0.08)', color: user?.isVerified ? '#34d399' : '#fbbf24', fontSize: '0.82rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                    {user?.isVerified ? <CheckCircle2 size={15} /> : <ShieldCheck size={15} />}
                    {user?.isVerified ? 'Verified logistics partner' : 'Pending verification'}
                </div>
            </div>

            <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div className="glass-card" style={sectionStyle}>
                    <h2 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--text-main)' }}>
                        <Building2 color="#10b981" size={20} /> Operator details
                    </h2>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', marginBottom: '1.25rem', paddingBottom: '1.25rem', borderBottom: '1px solid rgba(255,255,255,0.07)', flexWrap: 'wrap' }}>
                        <div style={{ position: 'relative', flexShrink: 0 }}>
                            <div style={{ width: 84, height: 84, borderRadius: '50%', overflow: 'hidden', background: 'linear-gradient(135deg,#10b981,#059669)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem', fontWeight: 800, color: '#fff', border: '3px solid rgba(16,185,129,0.3)' }}>
                                {user?.avatarUrl
                                    ? <img src={user.avatarUrl} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                    : (user?.name?.charAt(0).toUpperCase() || 'L')}
                            </div>
                            {avatarUploading && (
                                <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <RefreshCw size={18} color="#fff" className="animate-spin" />
                                </div>
                            )}
                        </div>
                        <div>
                            <p style={{ fontWeight: 600, fontSize: '0.9rem', margin: '0 0 0.25rem', color: 'var(--text-main)' }}>Profile photo</p>
                            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '0 0 0.75rem' }}>Shown on your public transporter profile. JPG, PNG or WebP, max 5 MB.</p>
                            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.45rem 1rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.15)', background: 'rgba(255,255,255,0.04)', cursor: avatarUploading ? 'not-allowed' : 'pointer', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-main)' }}>
                                {avatarUploading ? 'Uploading...' : 'Upload photo'}
                                <input type="file" accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }} onChange={handleAvatarChange} disabled={avatarUploading} />
                            </label>
                        </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '1rem' }}>
                        <div>
                            <label htmlFor="name" style={labelStyle}>Contact person name</label>
                            <div className="input-wrapper">
                                <User className="input-icon" size={18} />
                                <input id="name" type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field with-icon" placeholder="e.g. Kofi Mensah" />
                            </div>
                        </div>
                        <div>
                            <label htmlFor="phone" style={labelStyle}>Phone number (MoMo / WhatsApp) *</label>
                            <div className="input-wrapper">
                                <Phone className="input-icon" size={18} />
                                <input id="phone" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field with-icon" placeholder="e.g. 024 123 4567" />
                            </div>
                        </div>
                        <div>
                            <label htmlFor="business-name" style={labelStyle}>Company / operator name *</label>
                            <input id="business-name" type="text" value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} className="input-field" placeholder="e.g. Swift Haul Logistics" />
                        </div>
                        <div>
                            <label htmlFor="fleet-size" style={labelStyle}>Active fleet size *</label>
                            <input id="fleet-size" type="number" min={1} value={form.fleetSize} onChange={(e) => setForm({ ...form, fleetSize: e.target.value })} className="input-field" />
                        </div>
                    </div>
                </div>

                <div className="glass-card" style={sectionStyle}>
                    <h2 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--text-main)' }}>
                        <MapPin color="#60a5fa" size={20} /> Base location
                    </h2>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '1rem' }}>
                        <div>
                            <label htmlFor="base-region" style={labelStyle}>Region *</label>
                            <select id="base-region" value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} className="input-field">
                                <option value="">Select region</option>
                                {GHANA_REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="base-district" style={labelStyle}>District / municipality *</label>
                            <input id="base-district" type="text" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className="input-field" placeholder="e.g. Ga West" />
                        </div>
                        <div>
                            <label htmlFor="base-community" style={labelStyle}>Community / town (optional)</label>
                            <input id="base-community" type="text" value={form.community} onChange={(e) => setForm({ ...form, community: e.target.value })} className="input-field" placeholder="e.g. Amasaman" />
                        </div>
                    </div>
                </div>

                <div className="glass-card" style={sectionStyle}>
                    <h2 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--text-main)' }}>
                        <Truck color="#f59e0b" size={20} /> Vehicle types you operate *
                    </h2>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1rem' }}>Select all that apply. This helps match the right loads to you.</p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
                        {VEHICLE_TYPES.map((t) => {
                            const active = form.vehicleTypes.includes(t);
                            return (
                                <button
                                    key={t}
                                    type="button"
                                    onClick={() => toggleArrayItem('vehicleTypes', t)}
                                    style={{
                                        padding: '0.55rem 0.9rem',
                                        borderRadius: 10,
                                        border: `1px solid ${active ? 'rgba(245,158,11,0.45)' : 'rgba(255,255,255,0.1)'}`,
                                        background: active ? 'rgba(245,158,11,0.12)' : 'rgba(255,255,255,0.03)',
                                        color: active ? '#fbbf24' : 'var(--text-muted)',
                                        fontWeight: active ? 700 : 500,
                                        cursor: 'pointer',
                                        fontSize: '0.85rem',
                                    }}
                                >
                                    {t}
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div className="glass-card" style={sectionStyle}>
                    <h2 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--text-main)' }}>
                        <Navigation color="#a78bfa" size={20} /> Service regions *
                    </h2>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1rem' }}>Where can you pick up or deliver? Select all regions you cover.</p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
                        {GHANA_REGIONS.map((r) => {
                            const active = form.serviceRegions.includes(r);
                            return (
                                <button
                                    key={r}
                                    type="button"
                                    onClick={() => toggleArrayItem('serviceRegions', r)}
                                    style={{
                                        padding: '0.5rem 0.8rem',
                                        borderRadius: 10,
                                        border: `1px solid ${active ? 'rgba(167,139,250,0.45)' : 'rgba(255,255,255,0.1)'}`,
                                        background: active ? 'rgba(167,139,250,0.12)' : 'rgba(255,255,255,0.03)',
                                        color: active ? '#c4b5fd' : 'var(--text-muted)',
                                        fontWeight: active ? 700 : 500,
                                        cursor: 'pointer',
                                        fontSize: '0.8rem',
                                    }}
                                >
                                    {r}
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div className="glass-card" style={{ ...sectionStyle, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                        <span style={{ color: 'var(--text-main)', fontWeight: 600 }}>Tip:</span> Keep your phone number and service regions up to date to receive the right dispatches.
                    </div>
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="btn-primary"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', minWidth: 180, justifyContent: 'center', background: 'linear-gradient(135deg,#8b5cf6,#7c3aed)', boxShadow: '0 4px 14px rgba(139,92,246,0.25)', opacity: isLoading ? 0.7 : 1 }}
                    >
                        {isLoading ? 'Saving…' : <><Save size={16} /> Save Profile</>}
                    </button>
                </div>
            </form>
        </div>
    );
}
