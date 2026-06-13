'use client';

import { useState } from 'react';
import { Settings, Save, Server, Shield, Globe, Database } from 'lucide-react';
import toast from 'react-hot-toast';

const inputStyle = {
    width: '100%',
    padding: '12px 16px',
    backgroundColor: 'rgba(255,255,255,0.04)',
    border: '1px solid var(--border-color)',
    borderRadius: '10px',
    color: 'var(--text-main)',
    fontSize: '0.95rem',
    fontFamily: 'inherit',
    outline: 'none',
};

const labelStyle = {
    display: 'block',
    fontSize: '0.85rem',
    fontWeight: 600,
    color: 'var(--text-muted)',
    marginBottom: '0.5rem',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.04em',
};

export default function AdminSettingsPage() {
    const [isSaving, setIsSaving] = useState(false);

    const [settings, setSettings] = useState({
        platformFee: 5.0,
        maintenanceMode: false,
        autoApproveProducts: false,
        maxFileSize: 5,
        defaultCurrency: 'USD',
        apiRateLimit: 100,
        requireKyc: true,
        enableAI: true,
    });

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        setTimeout(() => {
            toast.success('Platform configuration saved successfully!');
            setIsSaving(false);
        }, 800);
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target as HTMLInputElement;
        setSettings(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked :
                type === 'number' ? parseFloat(value) : value
        }));
    };

    const ToggleSwitch = ({ name, checked, color = '#3b82f6' }: { name: string; checked: boolean; color?: string }) => (
        <div style={{ position: 'relative', width: '44px', height: '24px', flexShrink: 0 }}>
            <input id={name} type="checkbox" name={name} checked={checked} onChange={handleChange} style={{ opacity: 0, width: 0, height: 0, position: 'absolute' }} title={name} />
            <span
                onClick={() => handleChange({ target: { name, type: 'checkbox', checked: !checked } } as any)}
                style={{ position: 'absolute', inset: 0, cursor: 'pointer', borderRadius: '999px', backgroundColor: checked ? color : 'rgba(255,255,255,0.1)', transition: 'background-color 0.3s' }}
            >
                <span style={{ position: 'absolute', width: '16px', height: '16px', borderRadius: '50%', backgroundColor: 'white', top: '4px', left: checked ? '24px' : '4px', transition: 'left 0.3s' }} />
            </span>
        </div>
    );

    return (
        <div className="animate-fade-in" style={{ padding: '2rem', maxWidth: '1400px', margin: '0 auto', width: '100%' }}>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '3rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <Settings size={36} color="var(--primary-color)" />
                    <div>
                        <h1 className="heading-2">System Configuration</h1>
                        <p className="text-muted" style={{ marginTop: '0.25rem' }}>Manage global platform parameters, fee structures, and feature flags.</p>
                    </div>
                </div>

                <button
                    onClick={handleSave}
                    disabled={isSaving}
                    title="Save Configuration"
                    style={{
                        display: 'flex', alignItems: 'center', gap: '0.5rem',
                        padding: '0.75rem 1.5rem', backgroundColor: 'var(--primary-color)',
                        color: 'white', border: 'none', borderRadius: '8px',
                        fontWeight: 600, cursor: isSaving ? 'not-allowed' : 'pointer',
                        opacity: isSaving ? 0.7 : 1, transition: 'all 0.2s', fontFamily: 'inherit',
                    }}
                >
                    {isSaving ? (
                        <div style={{ width: '18px', height: '18px', border: '2px solid rgba(255,255,255,0.3)', borderTop: '2px solid white', borderRadius: '50%' }} className="animate-spin" />
                    ) : <Save size={18} />}
                    {isSaving ? 'Saving...' : 'Save Configuration'}
                </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>

                {/* Financial */}
                <div className="glass-card" style={{ padding: '2rem' }}>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <Globe size={20} color="#10b981" /> Financial Infrastructure
                    </h3>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
                        <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                                <label htmlFor="platformFee" style={labelStyle}>Platform Commission Fee (%)</label>
                                <span style={{ color: 'var(--primary-color)', fontWeight: 700 }}>{settings.platformFee}%</span>
                            </div>
                            <input id="platformFee" type="number" name="platformFee" value={settings.platformFee} onChange={handleChange} style={inputStyle} min="0" max="100" step="0.5" />
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>Base percentage deducted from all completed transactions.</p>
                        </div>
                        <div>
                            <label htmlFor="defaultCurrency" style={labelStyle}>Default Operating Currency</label>
                            <select id="defaultCurrency" name="defaultCurrency" value={settings.defaultCurrency} onChange={handleChange} style={{ ...inputStyle, cursor: 'pointer', appearance: 'none' as const }}>
                                <option value="USD">USD ($)</option>
                                <option value="EUR">EUR (€)</option>
                                <option value="GHS">GHS (₵)</option>
                                <option value="NGN">NGN (₦)</option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* Security */}
                <div className="glass-card" style={{ padding: '2rem' }}>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <Shield size={20} color="#3b82f6" /> Security & Access Controls
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {[
                            {
                                name: 'requireKyc', checked: settings.requireKyc,
                                title: 'Strict KYC Enforcement',
                                desc: 'Require all new buyers and farmers to pass identity verification before participating in the marketplace.'
                            },
                            {
                                name: 'autoApproveProducts', checked: settings.autoApproveProducts,
                                title: 'Auto-Approve Listings',
                                desc: 'Automatically bypass manual review for all incoming product commodities.'
                            },
                            {
                                name: 'enableAI', checked: settings.enableAI,
                                title: 'AI Sub-systems',
                                desc: 'Enable AI analytics for price anomalies, crop yield predictions, and automated risk scoring.',
                                badge: 'Experimental'
                            },
                        ].map(item => (
                            <div key={item.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1.25rem', backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '12px', border: `1px solid ${(settings as any)[item.name] ? '#3b82f6' : 'rgba(255,255,255,0.05)'}`, transition: 'border-color 0.2s', gap: '1rem' }}>
                                <div>
                                    <h4 style={{ fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        {item.title}
                                        {item.badge && <span style={{ fontSize: '0.7rem', padding: '2px 8px', borderRadius: '4px', backgroundColor: 'rgba(59,130,246,0.1)', color: '#60a5fa', fontWeight: 600 }}>{item.badge}</span>}
                                    </h4>
                                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>{item.desc}</p>
                                </div>
                                <ToggleSwitch name={item.name} checked={(settings as any)[item.name]} />
                            </div>
                        ))}
                    </div>
                </div>

                {/* Infrastructure */}
                <div className="glass-card" style={{ padding: '2rem' }}>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <Server size={20} color="#8b5cf6" /> Server Infrastructure
                    </h3>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
                        <div>
                            <label htmlFor="apiRateLimit" style={labelStyle}>API Rate Limit (Req/Min)</label>
                            <input id="apiRateLimit" type="number" name="apiRateLimit" value={settings.apiRateLimit} onChange={handleChange} style={inputStyle} min="10" max="10000" step="10" />
                        </div>
                        <div>
                            <label htmlFor="maxFileSize" style={labelStyle}>Max File Upload Size (MB)</label>
                            <input id="maxFileSize" type="number" name="maxFileSize" value={settings.maxFileSize} onChange={handleChange} style={inputStyle} min="1" max="100" step="1" />
                        </div>
                    </div>

                    {/* Danger Zone */}
                    <div style={{ padding: '1.5rem', backgroundColor: 'rgba(239,68,68,0.05)', borderRadius: '12px', border: '1px solid rgba(239,68,68,0.2)' }}>
                        <h4 style={{ fontWeight: 700, color: '#ef4444', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Database size={18} /> Danger Zone
                        </h4>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.25rem', lineHeight: 1.5 }}>
                            Initiating maintenance mode restricts all non-admin traffic and takes the marketplace completely offline.
                        </p>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                            <ToggleSwitch name="maintenanceMode" checked={settings.maintenanceMode} color="#ef4444" />
                            <span style={{ fontWeight: 600, color: settings.maintenanceMode ? '#ef4444' : 'var(--text-main)', transition: 'color 0.2s' }}>
                                Enable Global Maintenance Mode
                            </span>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
}
