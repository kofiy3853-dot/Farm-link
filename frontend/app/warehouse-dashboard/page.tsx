/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useState, useEffect, useCallback } from 'react';
import {
    Warehouse,
    Plus,
    LayoutDashboard,
    Anchor,
    Store,
    MapPin,
    Snowflake,
    Clock,
    Edit,
    X,
    ArrowRight,
} from 'lucide-react';
import api from '@/lib/api';
import toast, { Toaster } from 'react-hot-toast';
import Link from 'next/link';

interface WarehouseData {
    id: string;
    name: string;
    location: string;
    totalCapacityMT: number;
    usedCapacityMT: number;
    hasColdStorage: boolean;
    operatingHours?: string | null;
    pricingPerMT: number;
    inventories?: any[];
}

export default function WarehouseDashboardPage() {
    const [warehouses, setWarehouses] = useState<WarehouseData[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingHub, setEditingHub] = useState<WarehouseData | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Form State
    const [name, setName] = useState('');
    const [location, setLocation] = useState('');
    const [totalCapacityMT, setTotalCapacityMT] = useState('');
    const [pricingPerMT, setPricingPerMT] = useState('');
    const [operatingHours, setOperatingHours] = useState('');
    const [hasColdStorage, setHasColdStorage] = useState(false);

    const fetchWarehouses = useCallback(async () => {
        try {
            const res = await api.get('/warehouses/me');
            setWarehouses(Array.isArray(res.data) ? res.data : []);
        } catch {
            toast.error('Failed to load warehouse data');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        let alive = true;
        api.get('/warehouses/me')
            .then((res) => {
                if (alive) setWarehouses(Array.isArray(res.data) ? res.data : []);
            })
            .catch(() => {
                if (alive) toast.error('Failed to load warehouse data');
            })
            .finally(() => {
                if (alive) setIsLoading(false);
            });
        return () => { alive = false; };
    }, []);

    const openCreateModal = () => {
        setEditingHub(null);
        setName('');
        setLocation('');
        setTotalCapacityMT('');
        setPricingPerMT('');
        setOperatingHours('');
        setHasColdStorage(false);
        setIsModalOpen(true);
    };

    const openEditModal = (hub: WarehouseData) => {
        setEditingHub(hub);
        setName(hub.name);
        setLocation(hub.location);
        setTotalCapacityMT(String(hub.totalCapacityMT));
        setPricingPerMT(String(hub.pricingPerMT ?? 0));
        setOperatingHours(hub.operatingHours || '');
        setHasColdStorage(Boolean(hub.hasColdStorage));
        setIsModalOpen(true);
    };

    const closeModal = () => {
        if (isSubmitting) return;
        setIsModalOpen(false);
        setEditingHub(null);
    };

    const handleSaveWarehouse = async (e: React.FormEvent) => {
        e.preventDefault();
        const cap = parseFloat(totalCapacityMT);
        const price = pricingPerMT.trim() === '' ? 0 : parseFloat(pricingPerMT);
        if (!Number.isFinite(cap) || cap <= 0) {
            toast.error('Enter a valid total capacity.');
            return;
        }
        if (!Number.isFinite(price) || price < 0) {
            toast.error('Enter a valid daily price per MT.');
            return;
        }

        setIsSubmitting(true);
        try {
            const payload = {
                name: name.trim(),
                location: location.trim(),
                totalCapacityMT: cap,
                pricingPerMT: price,
                hasColdStorage,
                ...(operatingHours.trim() ? { operatingHours: operatingHours.trim() } : {}),
            };

            if (editingHub) {
                await api.put(`/warehouses/${editingHub.id}`, payload);
                toast.success('Storage hub updated!');
            } else {
                await api.post('/warehouses', payload);
                toast.success('Storage hub registered!');
            }

            setIsModalOpen(false);
            setEditingHub(null);
            await fetchWarehouses();
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Failed to save warehouse');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isLoading) {
        return (
            <div className="wh-page" style={{ padding: '3rem', textAlign: 'center' }}>
                <div style={{ width: 40, height: 40, border: '4px solid rgba(59,130,246,0.2)', borderTopColor: '#3b82f6', borderRadius: '50%', margin: '0 auto' }} className="animate-spin" />
                <p style={{ color: 'var(--text-muted)', marginTop: '1rem' }}>Loading StorageOS hubs…</p>
            </div>
        );
    }

    const absoluteCapacity = warehouses.reduce((sum, w) => sum + (w.totalCapacityMT || 0), 0);
    const absoluteUsed = warehouses.reduce((sum, w) => sum + (w.usedCapacityMT || 0), 0);
    const utilizationPct = absoluteCapacity > 0 ? Math.min(100, Math.round((absoluteUsed / absoluteCapacity) * 100)) : 0;

    const statCards = [
        {
            label: 'Active Hubs',
            value: String(warehouses.length),
            sub: `${warehouses.filter((w) => w.hasColdStorage).length} cold-storage enabled`,
            icon: <Store size={20} color="#60a5fa" />,
            bg: 'rgba(96,165,250,0.12)',
        },
        {
            label: 'Total Network Capacity',
            value: `${absoluteCapacity.toFixed(1)} MT`,
            sub: 'Across all registered hubs',
            icon: <Anchor size={20} color="#a78bfa" />,
            bg: 'rgba(167,139,250,0.12)',
        },
        {
            label: 'Utilized Space',
            value: `${absoluteUsed.toFixed(1)} MT`,
            sub: `${utilizationPct}% network utilization`,
            icon: <LayoutDashboard size={20} color="#10b981" />,
            bg: 'rgba(16,185,129,0.12)',
        },
    ];

    return (
        <div className="wh-page animate-fade-in">
            <Toaster position="top-right" />

            <div className="wh-header">
                <div>
                    <p className="wh-eyebrow">StorageOS</p>
                    <h1 className="wh-title">StorageOS Capacity</h1>
                    <p className="wh-subtitle">Manage your hubs, storage silos, and cold rooms.</p>
                </div>
                <button
                    type="button"
                    onClick={openCreateModal}
                    className="btn-primary"
                    style={{ gap: '0.5rem', background: 'linear-gradient(135deg,#3b82f6,#4f46e5)', boxShadow: '0 4px 14px rgba(59,130,246,0.28)' }}
                >
                    <Plus size={18} /> Register Hub
                </button>
            </div>

            {/* Quick Stats */}
            <div className="wh-kpi-grid">
                {statCards.map((card) => (
                    <div key={card.label} className="glass-card" style={{ padding: '1.25rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.9rem' }}>
                            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                {card.label}
                            </span>
                            <div style={{ width: 40, height: 40, borderRadius: 12, background: card.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                {card.icon}
                            </div>
                        </div>
                        <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.1 }}>
                            {card.value}
                        </div>
                        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.45rem', marginBottom: 0 }}>
                            {card.sub}
                        </p>
                    </div>
                ))}
            </div>

            {/* Warehouse List */}
            {warehouses.length === 0 ? (
                <div className="glass-card" style={{ padding: '3.5rem 1.5rem', textAlign: 'center' }}>
                    <Warehouse size={44} color="var(--text-muted)" style={{ margin: '0 auto 0.9rem', opacity: 0.45, display: 'block' }} />
                    <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', margin: '0 0 0.4rem' }}>No storage hubs registered</h2>
                    <p style={{ color: 'var(--text-muted)', margin: '0 0 1.25rem', fontSize: '0.9rem' }}>
                        Register your first warehouse or cold room to start checking in inventory lots.
                    </p>
                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="btn-primary"
                        style={{ gap: '0.5rem', background: 'linear-gradient(135deg,#3b82f6,#4f46e5)' }}
                    >
                        <Plus size={16} /> Register First Hub
                    </button>
                </div>
            ) : (
                <div className="wh-hub-grid">
                    {warehouses.map((warehouse) => {
                        const rawPct = warehouse.totalCapacityMT > 0
                            ? (warehouse.usedCapacityMT / warehouse.totalCapacityMT) * 100
                            : 0;
                        const clampedPct = Math.min(100, Math.max(0, rawPct));
                        const activeLogs = (warehouse.inventories ?? []).filter((i) => i.status === 'STORED').length;
                        const nearFull = clampedPct > 90;

                        return (
                            <div key={warehouse.id} className="glass-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                                    <div style={{ minWidth: 0 }}>
                                        <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                                            {warehouse.name}
                                        </h2>
                                        <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', margin: '0.3rem 0 0', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                                            <MapPin size={13} color="#60a5fa" />
                                            <span>{warehouse.location}</span>
                                        </p>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
                                        {warehouse.hasColdStorage && (
                                            <span style={{ padding: '0.2rem 0.55rem', borderRadius: 6, fontSize: '0.68rem', fontWeight: 800, background: 'rgba(6,182,212,0.14)', color: '#22d3ee', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                                                <Snowflake size={11} /> COLD
                                            </span>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => openEditModal(warehouse)}
                                            aria-label={`Edit ${warehouse.name}`}
                                            title="Edit hub"
                                            style={{ width: 30, height: 30, borderRadius: 8, border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.03)', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                                        >
                                            <Edit size={13} />
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: '0.45rem' }}>
                                        <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Space Used</span>
                                        <span style={{ fontWeight: 800, color: nearFull ? '#f87171' : '#60a5fa' }}>{rawPct.toFixed(1)}%</span>
                                    </div>
                                    <div style={{ width: '100%', height: 9, borderRadius: 999, background: 'rgba(255,255,255,0.07)', overflow: 'hidden' }}>
                                        <div
                                            style={{
                                                width: `${clampedPct}%`,
                                                height: '100%',
                                                borderRadius: 999,
                                                background: nearFull ? '#ef4444' : 'linear-gradient(90deg, #3b82f6, #6366f1)',
                                                transition: 'width 0.3s ease',
                                            }}
                                        />
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.4rem' }}>
                                        <span>{warehouse.usedCapacityMT.toFixed(1)} MT used</span>
                                        <span>{warehouse.totalCapacityMT.toFixed(1)} MT total</span>
                                    </div>
                                </div>

                                <div style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
                                        <span style={{ color: 'var(--text-muted)' }}>Storage Fee / Day</span>
                                        <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>GH₵ {(warehouse.pricingPerMT ?? 0).toFixed(2)} / MT</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
                                        <span style={{ color: 'var(--text-muted)' }}>Active Inventories</span>
                                        <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>{activeLogs} Lot{activeLogs === 1 ? '' : 's'}</span>
                                    </div>
                                    {warehouse.operatingHours && (
                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem' }}>
                                            <span style={{ color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                                                <Clock size={12} /> Hours
                                            </span>
                                            <span style={{ color: 'var(--text-main)' }}>{warehouse.operatingHours}</span>
                                        </div>
                                    )}

                                    <Link
                                        href={`/warehouse-dashboard/inventory?hub=${warehouse.id}`}
                                        className="btn-secondary"
                                        style={{ width: '100%', marginTop: '0.5rem', textDecoration: 'none', color: '#93c5fd', borderColor: 'rgba(59,130,246,0.3)', background: 'rgba(59,130,246,0.08)' }}
                                    >
                                        View Inventory <ArrowRight size={15} />
                                    </Link>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Add / Edit Modal */}
            {isModalOpen && (
                <div
                    className="wh-modal-backdrop"
                    onClick={(e) => { if (e.target === e.currentTarget) closeModal(); }}
                >
                    <div className="wh-modal animate-fade-in">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', gap: '1rem' }}>
                            <div>
                                <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                                    {editingHub ? 'Edit Storage Hub' : 'Register Storage Hub'}
                                </h2>
                                <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', margin: '0.25rem 0 0' }}>
                                    {editingHub ? 'Update capacity, pricing, or facility details.' : 'Add a warehouse, silo, or cold room to StorageOS.'}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={closeModal}
                                disabled={isSubmitting}
                                aria-label="Close modal"
                                style={{ background: 'rgba(255,255,255,0.06)', border: 'none', color: 'var(--text-muted)', width: 34, height: 34, borderRadius: 8, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleSaveWarehouse} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div>
                                <label htmlFor="hub-name" className="wh-label">Hub Name *</label>
                                <input
                                    id="hub-name"
                                    type="text"
                                    required
                                    minLength={2}
                                    className="input-field"
                                    placeholder="e.g. Tema Terminal 1"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                />
                            </div>

                            <div>
                                <label htmlFor="hub-location" className="wh-label">Location / Address *</label>
                                <input
                                    id="hub-location"
                                    type="text"
                                    required
                                    minLength={2}
                                    className="input-field"
                                    placeholder="e.g. Block A, Industrial Area, Tema"
                                    value={location}
                                    onChange={(e) => setLocation(e.target.value)}
                                />
                            </div>

                            <div className="wh-modal-grid">
                                <div>
                                    <label htmlFor="hub-capacity" className="wh-label">Total Capacity (MT) *</label>
                                    <input
                                        id="hub-capacity"
                                        type="number"
                                        required
                                        min={editingHub ? Math.max(0.5, editingHub.usedCapacityMT) : 0.5}
                                        step="0.5"
                                        className="input-field"
                                        placeholder="e.g. 500"
                                        value={totalCapacityMT}
                                        onChange={(e) => setTotalCapacityMT(e.target.value)}
                                    />
                                </div>
                                <div>
                                    <label htmlFor="hub-price" className="wh-label">Price per MT / Day (GH₵)</label>
                                    <input
                                        id="hub-price"
                                        type="number"
                                        required
                                        min="0"
                                        step="0.01"
                                        className="input-field"
                                        placeholder="e.g. 25.50"
                                        value={pricingPerMT}
                                        onChange={(e) => setPricingPerMT(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div>
                                <label htmlFor="hub-hours" className="wh-label">Operating Hours (optional)</label>
                                <input
                                    id="hub-hours"
                                    type="text"
                                    className="input-field"
                                    placeholder="e.g. Mon–Sat, 6:00 AM – 6:00 PM"
                                    value={operatingHours}
                                    onChange={(e) => setOperatingHours(e.target.value)}
                                />
                            </div>

                            <label
                                htmlFor="coldStorage"
                                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.9rem 1rem', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, cursor: 'pointer', color: 'var(--text-main)', fontSize: '0.9rem' }}
                            >
                                <input
                                    type="checkbox"
                                    id="coldStorage"
                                    checked={hasColdStorage}
                                    onChange={(e) => setHasColdStorage(e.target.checked)}
                                    style={{ width: 18, height: 18, accentColor: '#3b82f6' }}
                                />
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                                    <Snowflake size={15} color="#22d3ee" /> Include Cold Storage Capability
                                </span>
                            </label>

                            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem', paddingTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                                <button type="button" onClick={closeModal} disabled={isSubmitting} className="btn-outline" style={{ flex: 1 }}>
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="btn-primary"
                                    style={{ flex: 1, background: 'linear-gradient(135deg,#3b82f6,#4f46e5)', opacity: isSubmitting ? 0.7 : 1 }}
                                >
                                    {isSubmitting ? 'Saving…' : editingHub ? 'Save Changes' : 'Register Hub'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
