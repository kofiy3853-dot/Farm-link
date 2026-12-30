'use client';

import { useState, useEffect } from 'react';
import { Settings, Save, Server, Shield, Globe, Database } from 'lucide-react';
import api from '@/lib/api';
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

interface PlatformSettings {
    platformFee: number;
    maintenanceMode: boolean;
    autoApproveProducts: boolean;
    maxFileSize: number;
    defaultCurrency: string;
    apiRateLimit: number;
    requireKyc: boolean;
    enableAI: boolean;
}

interface ToggleSwitchProps {
    name: string;
    checked: boolean;
    color?: string;
    onToggle: (name: keyof PlatformSettings, checked: boolean) => void;
}

const ToggleSwitch = ({ name, checked, color = '#3b82f6', onToggle }: ToggleSwitchProps) => (
    <div style={{ position: 'relative', width: '44px', height: '24px', flexShrink: 0 }}>
        <input
            id={name}
            type="checkbox"
            name={name}
            checked={checked}
            onChange={(e) => onToggle(name as keyof PlatformSettings, e.target.checked)}
            style={{ opacity: 0, width: 0, height: 0, position: 'absolute' }}
            title={name}
        />
        <span
            onClick={() => onToggle(name as keyof PlatformSettings, !checked)}
            style={{ position: 'absolute', inset: 0, cursor: 'pointer', borderRadius: '999px', backgroundColor: checked ? color : 'rgba(255,255,255,0.1)', transition: 'background-color 0.3s' }}
        >
            <span style={{ position: 'absolute', width: '16px', height: '16px', borderRadius: '50%', backgroundColor: 'white', top: '4px', left: checked ? '24px' : '4px', transition: 'left 0.3s' }} />
        </span>
    </div>
);

export default function AdminSettingsPage() {
    const [isSaving, setIsSaving] = useState(false);

    const [settings, setSettings] = useState<PlatformSettings>({
        platformFee: 5.0,
        maintenanceMode: false,
        autoApproveProducts: false,
        maxFileSize: 25,
        defaultCurrency: 'GHS',
        apiRateLimit: 300,
        requireKyc: true,
        enableAI: true,
    });

    // Load persisted settings on mount
    useEffect(() => {
        api.get('/admin/settings')
            .then(res => { if (res.data) setSettings(s => ({ ...s, ...res.data })); })
            .catch(() => { /* fall back to defaults silently */ });
    }, []);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        try {
            await api.put('/admin/settings', settings);
            toast.success('Platform configuration saved successfully!');
        } catch {
            toast.error('Failed to save configuration');
        } finally {
            setIsSaving(false);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target as HTMLInputElement;
        setSettings(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked :
                type === 'number' ? parseFloat(value) : value
        }));
    };

    const handleToggle = (name: keyof PlatformSettings, checked: boolean) => {
        setSettings(prev => ({
            ...prev,
            [name]: checked
        }));
    };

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

                {/* Honest scope note */}
                <div style={{ padding: '1rem 1.25rem', borderRadius: '12px', backgroundColor: 'rgba(59,130,246,0.07)', border: '1px solid rgba(59,130,246,0.25)', fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                    <strong style={{ color: 'var(--text-main)' }}>What these controls do:</strong>{' '}
                    Commission, maintenance mode, rate limit, upload size and the AI switch are enforced by the server and
                    persist across restarts. Items marked <span style={{ color: '#f59e0b', fontWeight: 600 }}>Planned</span>{' '}
                    are not enforced yet — they are shown for transparency and cannot be switched on.
                </div>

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
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>Applied to completed order value when calculating platform commission in Finance.</p>
                        </div>
                        <div>
                            <label htmlFor="defaultCurrency" style={{ ...labelStyle, opacity: 0.6 }}>Default Operating Currency</label>
                            <select id="defaultCurrency" name="defaultCurrency" value={settings.defaultCurrency} onChange={handleChange} disabled style={{ ...inputStyle, cursor: 'not-allowed', opacity: 0.6 }}>
                                <option value="GHS">GHS (₵)</option>
                            </select>
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                                <span style={{ color: '#f59e0b', fontWeight: 600 }}>Planned — </span>
                                pricing and payouts are fixed to GHS everywhere today, so this has no effect yet.
                            </p>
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
                                name: 'requireKyc' as const, checked: settings.requireKyc, planned: true,
                                title: 'Strict KYC Enforcement',
                                desc: 'Require identity verification before buyers and farmers can trade. Not enforced yet — KYC is not implemented in this build.'
                            },
                            {
                                name: 'autoApproveProducts' as const, checked: settings.autoApproveProducts, planned: true,
                                title: 'Listing Approval Workflow',
                                desc: 'Review listings before they go live. Not enforced yet — listings are published immediately because there is no approval step.'
                            },
                            {
                                name: 'enableAI' as const, checked: settings.enableAI,
                                title: 'ASK FARM AI Assistant',
                                desc: 'When off, the ASK FARM AI chat returns a clear "disabled" response instead of answering.',
                                badge: 'Live'
                            },
                        ].map(item => (
                            <div key={item.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1.25rem', backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '12px', border: `1px solid ${!item.planned && settings[item.name] ? '#3b82f6' : 'rgba(255,255,255,0.05)'}`, transition: 'border-color 0.2s', gap: '1rem' }}>
                                <div>
                                    <h4 style={{ fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        {item.title}
                                        {item.badge && <span style={{ fontSize: '0.7rem', padding: '2px 8px', borderRadius: '4px', backgroundColor: 'rgba(59,130,246,0.1)', color: '#60a5fa', fontWeight: 600 }}>{item.badge}</span>}
                                        {item.planned && <span style={{ fontSize: '0.7rem', padding: '2px 8px', borderRadius: '4px', backgroundColor: 'rgba(245,158,11,0.12)', color: '#f59e0b', fontWeight: 600 }}>Planned</span>}
                                    </h4>
                                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>{item.desc}</p>
                                </div>
                                {item.planned ? (
                                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Not enforced</span>
                                ) : (
                                    <ToggleSwitch name={item.name} checked={settings[item.name]} onToggle={handleToggle} />
                                )}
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
                            <label htmlFor="apiRateLimit" style={labelStyle}>API Rate Limit (requests / 15 min)</label>
                            <input id="apiRateLimit" type="number" name="apiRateLimit" value={settings.apiRateLimit} onChange={handleChange} style={inputStyle} min="10" max="100000" step="10" />
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>Applied to general API traffic. Takes effect immediately.</p>
                        </div>
                        <div>
                            <label htmlFor="maxFileSize" style={labelStyle}>Max File Upload Size (MB)</label>
                            <input id="maxFileSize" type="number" name="maxFileSize" value={settings.maxFileSize} onChange={handleChange} style={inputStyle} min="1" max="100" step="1" />
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>Enforced on product media and avatar uploads.</p>
                        </div>
                    </div>

                    {/* Danger Zone */}
                    <div style={{ padding: '1.5rem', backgroundColor: 'rgba(239,68,68,0.05)', borderRadius: '12px', border: '1px solid rgba(239,68,68,0.2)' }}>
                        <h4 style={{ fontWeight: 700, color: '#ef4444', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Database size={18} /> Danger Zone
                        </h4>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.25rem', lineHeight: 1.5 }}>
                            Rejects general API traffic with a 503 response. Health checks, sign-in and the admin API stay
                            reachable so you can switch it back off. Save to apply.
                        </p>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                            <ToggleSwitch name="maintenanceMode" checked={settings.maintenanceMode} color="#ef4444" onToggle={handleToggle} />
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
