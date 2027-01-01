/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useState, useEffect, useCallback } from 'react';
import { Truck, Plus, CheckCircle, Anchor, Trash2, X, Snowflake, Camera, RefreshCw } from 'lucide-react';
import api from '@/lib/api';
import toast, { Toaster } from 'react-hot-toast';
import { VEHICLE_TYPES } from '@/lib/vehicleTypes';

interface Vehicle {
    id: string;
    licensePlate: string;
    vehicleType: string;
    capacityMT: number;
    isColdStorage: boolean;
    insuranceExpiry?: string;
    imageUrl?: string | null;
    status: string;
}

export default function FleetManagementPage() {
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [busyVehicleId, setBusyVehicleId] = useState<string | null>(null);
    const [uploadingVehicleId, setUploadingVehicleId] = useState<string | null>(null);

    const [licensePlate, setLicensePlate] = useState('');
    const [vehicleType, setVehicleType] = useState<string>(VEHICLE_TYPES[2]);
    const [capacityMT, setCapacityMT] = useState('');
    const [isColdStorage, setIsColdStorage] = useState(false);
    const [insuranceExpiry, setInsuranceExpiry] = useState('');

    const fetchVehicles = useCallback(async () => {
        try {
            const res = await api.get('/vehicles/me');
            setVehicles(Array.isArray(res.data) ? res.data : []);
        } catch {
            toast.error('Failed to load fleet data');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        let alive = true;
        api.get('/vehicles/me')
            .then((res) => {
                if (alive) setVehicles(Array.isArray(res.data) ? res.data : []);
            })
            .catch(() => {
                if (alive) toast.error('Failed to load fleet data');
            })
            .finally(() => {
                if (alive) setIsLoading(false);
            });
        return () => { alive = false; };
    }, []);

    const handleAddVehicle = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            await api.post('/vehicles', {
                licensePlate: licensePlate.trim().toUpperCase(),
                vehicleType,
                capacityMT: parseFloat(capacityMT),
                isColdStorage,
                ...(insuranceExpiry ? { insuranceExpiry } : {}),
            });
            toast.success('Vehicle added to fleet!');
            setIsAddModalOpen(false);
            setLicensePlate('');
            setVehicleType(VEHICLE_TYPES[2]);
            setCapacityMT('');
            setIsColdStorage(false);
            setInsuranceExpiry('');
            await fetchVehicles();
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Failed to add vehicle');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm('Are you sure you want to remove this vehicle from your fleet?')) return;
        setBusyVehicleId(id);
        try {
            await api.delete(`/vehicles/${id}`);
            toast.success('Vehicle removed');
            await fetchVehicles();
        } catch {
            toast.error('Failed to delete vehicle');
        } finally {
            setBusyVehicleId(null);
        }
    };

    const handleUpdateStatus = async (id: string, currentStatus: string) => {
        if (currentStatus === 'IN_TRANSIT') {
            toast.error('Vehicle is currently in transit on an active route.');
            return;
        }
        const nextStatus = currentStatus === 'AVAILABLE' ? 'MAINTENANCE' : 'AVAILABLE';
        setBusyVehicleId(id);
        try {
            await api.put(`/vehicles/${id}`, { status: nextStatus });
            toast.success(`Vehicle status updated to ${nextStatus.replace('_', ' ')}`);
            await fetchVehicles();
        } catch {
            toast.error('Failed to update status');
        } finally {
            setBusyVehicleId(null);
        }
    };

    const handleVehicleImage = async (id: string, file?: File) => {
        if (!file) return;
        if (!file.type.startsWith('image/')) { toast.error('Please select an image file'); return; }
        if (file.size > 5 * 1024 * 1024) { toast.error('Image must be under 5 MB'); return; }
        setUploadingVehicleId(id);
        try {
            const fd = new FormData();
            fd.append('image', file);
            await api.post(`/vehicles/${id}/image`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
            toast.success('Vehicle photo uploaded');
            await fetchVehicles();
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Failed to upload vehicle photo');
        } finally {
            setUploadingVehicleId(null);
        }
    };

    if (isLoading) {
        return (
            <div className="logistics-page" style={{ padding: '3rem', textAlign: 'center' }}>
                <div style={{ width: 40, height: 40, border: '4px solid rgba(139,92,246,0.2)', borderTopColor: '#8b5cf6', borderRadius: '50%', margin: '0 auto' }} className="animate-spin" />
                <p style={{ color: 'var(--text-muted)', marginTop: '1rem' }}>Loading fleet…</p>
            </div>
        );
    }

    const totalCapacity = vehicles.reduce((sum, v) => sum + v.capacityMT, 0);
    const availableCount = vehicles.filter((v) => v.status === 'AVAILABLE').length;

    const statCards = [
        { label: 'Total Vehicles', value: String(vehicles.length), icon: <Truck size={20} color="#60a5fa" />, bg: 'rgba(96,165,250,0.12)' },
        { label: 'Available for Dispatch', value: String(availableCount), icon: <CheckCircle size={20} color="#10b981" />, bg: 'rgba(16,185,129,0.12)' },
        { label: 'Total Capacity', value: `${totalCapacity.toFixed(1)} MT`, icon: <Anchor size={20} color="#a78bfa" />, bg: 'rgba(167,139,250,0.12)' },
    ];

    const statusStyle = (status: string) => {
        if (status === 'AVAILABLE') return { bg: 'rgba(16,185,129,0.12)', color: '#10b981' };
        if (status === 'IN_TRANSIT') return { bg: 'rgba(96,165,250,0.12)', color: '#60a5fa' };
        return { bg: 'rgba(245,158,11,0.12)', color: '#f59e0b' };
    };

    return (
        <div className="logistics-page animate-fade-in">
            <Toaster position="top-right" />

            <div className="logistics-header">
                <div>
                    <p className="logistics-eyebrow">Logistics Dashboard</p>
                    <h1 className="logistics-title">Fleet &amp; Vehicles</h1>
                    <p className="logistics-subtitle">Manage your delivery vehicles, capacities, and availability.</p>
                </div>
                <button
                    type="button"
                    onClick={() => setIsAddModalOpen(true)}
                    className="btn-primary"
                    style={{ gap: '0.5rem', background: 'linear-gradient(135deg,#8b5cf6,#7c3aed)', boxShadow: '0 4px 14px rgba(139,92,246,0.25)' }}
                >
                    <Plus size={16} /> Add Vehicle
                </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '1rem', marginBottom: '1.75rem' }}>
                {statCards.map((card) => (
                    <div key={card.label} className="glass-card" style={{ padding: '1.25rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{card.label}</span>
                            <div style={{ width: 40, height: 40, borderRadius: 12, background: card.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{card.icon}</div>
                        </div>
                        <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.1 }}>{card.value}</div>
                    </div>
                ))}
            </div>

            <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                    <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>Registered Vehicles</h2>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {vehicles.length} vehicle{vehicles.length === 1 ? '' : 's'} · Click status pill to toggle maintenance
                    </span>
                </div>
                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 680 }}>
                        <thead>
                            <tr style={{ background: 'rgba(255,255,255,0.02)' }}>
                                {['Vehicle', 'Type', 'Capacity', 'Insurance Expiry', 'Status', 'Actions'].map((h) => (
                                    <th key={h} style={{ padding: '0.9rem 1rem', textAlign: h === 'Actions' ? 'right' : 'left', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {vehicles.length === 0 ? (
                                <tr>
                                    <td colSpan={6} style={{ padding: '3rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                                        <Truck size={34} style={{ margin: '0 auto 0.75rem', opacity: 0.35, display: 'block' }} />
                                        No vehicles in your fleet yet. Add one to start receiving dispatches.
                                    </td>
                                </tr>
                            ) : vehicles.map((vehicle) => {
                                const st = statusStyle(vehicle.status);
                                const busy = busyVehicleId === vehicle.id;
                                const uploading = uploadingVehicleId === vehicle.id;
                                return (
                                    <tr key={vehicle.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                                        <td style={{ padding: '1rem' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                                <div style={{ width: 56, height: 42, borderRadius: 10, overflow: 'hidden', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, position: 'relative' }}>
                                                    {vehicle.imageUrl ? (
                                                        <img src={vehicle.imageUrl} alt={vehicle.vehicleType} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                    ) : (
                                                        <Truck size={18} color="var(--text-muted)" />
                                                    )}
                                                    {uploading && (
                                                        <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                            <RefreshCw size={14} color="#fff" className="animate-spin" />
                                                        </div>
                                                    )}
                                                </div>
                                                <div>
                                                    <div style={{ fontWeight: 700, color: 'var(--text-main)', letterSpacing: '0.03em' }}>{vehicle.licensePlate}</div>
                                                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{vehicle.imageUrl ? 'Photo added' : 'No photo yet'}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td style={{ padding: '1rem', color: 'var(--text-main)' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                                                <span>{vehicle.vehicleType}</span>
                                                {vehicle.isColdStorage && (
                                                    <span style={{ padding: '0.15rem 0.45rem', borderRadius: 6, fontSize: '0.65rem', fontWeight: 800, background: 'rgba(96,165,250,0.12)', color: '#60a5fa', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                                        <Snowflake size={10} /> COLD
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td style={{ padding: '1rem', color: 'var(--text-muted)' }}>{vehicle.capacityMT} MT</td>
                                        <td style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                                            {vehicle.insuranceExpiry ? new Date(vehicle.insuranceExpiry).toLocaleDateString() : '—'}
                                        </td>
                                        <td style={{ padding: '1rem' }}>
                                            <button
                                                type="button"
                                                disabled={busy}
                                                onClick={() => void handleUpdateStatus(vehicle.id, vehicle.status)}
                                                style={{
                                                    padding: '0.3rem 0.7rem',
                                                    borderRadius: 999,
                                                    fontSize: '0.68rem',
                                                    fontWeight: 800,
                                                    border: 'none',
                                                    cursor: vehicle.status === 'IN_TRANSIT' ? 'not-allowed' : 'pointer',
                                                    background: st.bg,
                                                    color: st.color,
                                                    opacity: busy ? 0.6 : 1,
                                                }}
                                                title={vehicle.status === 'IN_TRANSIT' ? 'In transit on an active route' : `Change status from ${vehicle.status}`}
                                            >
                                                {vehicle.status.replace('_', ' ')}
                                            </button>
                                        </td>
                                        <td style={{ padding: '1rem', textAlign: 'right' }}>
                                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                                                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.45rem 0.65rem', borderRadius: 8, border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.03)', color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 600, cursor: uploading ? 'not-allowed' : 'pointer' }} title="Upload vehicle photo">
                                                    <Camera size={14} />
                                                    {vehicle.imageUrl ? 'Change' : 'Photo'}
                                                    <input type="file" accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }} disabled={uploading} onChange={(e) => { void handleVehicleImage(vehicle.id, e.target.files?.[0]); e.target.value = ''; }} />
                                                </label>
                                                <button
                                                    type="button"
                                                    disabled={busy}
                                                    onClick={() => void handleDelete(vehicle.id)}
                                                    style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: busy ? 'not-allowed' : 'pointer', padding: '0.4rem', borderRadius: 8 }}
                                                    title="Remove Vehicle"
                                                >
                                                    <Trash2 size={17} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {isAddModalOpen && (
                <div
                    style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)', padding: '1rem' }}
                    onClick={(e) => { if (e.target === e.currentTarget && !isSubmitting) setIsAddModalOpen(false); }}
                >
                    <div className="glass-card animate-fade-in" style={{ width: '100%', maxWidth: 520, padding: '1.75rem', position: 'relative', background: 'rgba(20,26,24,0.98)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', gap: '1rem' }}>
                            <div>
                                <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>Register Vehicle</h2>
                                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '0.25rem', marginBottom: 0 }}>Add a vehicle to your active fleet.</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsAddModalOpen(false)}
                                disabled={isSubmitting}
                                aria-label="Close modal"
                                style={{ background: 'rgba(255,255,255,0.06)', border: 'none', color: 'var(--text-muted)', width: 34, height: 34, borderRadius: 8, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleAddVehicle} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div>
                                <label htmlFor="license-plate" style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.4rem' }}>License Plate</label>
                                <input id="license-plate" type="text" required className="input-field" placeholder="e.g. GR-1234-24" value={licensePlate} onChange={(e) => setLicensePlate(e.target.value)} style={{ textTransform: 'uppercase' }} />
                            </div>
                            <div className="logistics-modal-grid">
                                <div>
                                    <label htmlFor="vehicle-type" style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.4rem' }}>Vehicle Type</label>
                                    <select id="vehicle-type" className="input-field" value={vehicleType} onChange={(e) => setVehicleType(e.target.value)}>
                                        {VEHICLE_TYPES.map((type) => (
                                            <option key={type} value={type}>{type}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="capacity" style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.4rem' }}>Capacity (MT)</label>
                                    <input id="capacity" type="number" required min="0.1" step="0.1" className="input-field" placeholder="e.g. 5.5" value={capacityMT} onChange={(e) => setCapacityMT(e.target.value)} />
                                </div>
                            </div>
                            <div>
                                <label htmlFor="insurance-expiry" style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.4rem' }}>Insurance Expiry (optional)</label>
                                <input id="insurance-expiry" type="date" className="input-field" value={insuranceExpiry} onChange={(e) => setInsuranceExpiry(e.target.value)} />
                            </div>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.9rem 1rem', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, cursor: 'pointer', color: 'var(--text-main)', fontSize: '0.9rem' }}>
                                <input type="checkbox" checked={isColdStorage} onChange={(e) => setIsColdStorage(e.target.checked)} style={{ width: 18, height: 18, accentColor: '#10b981' }} />
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}><Snowflake size={15} color="#60a5fa" /> Cold storage capable</span>
                            </label>
                            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                                <button type="button" onClick={() => setIsAddModalOpen(false)} disabled={isSubmitting} className="btn-outline" style={{ flex: 1 }}>Cancel</button>
                                <button type="submit" disabled={isSubmitting} className="btn-primary" style={{ flex: 1, background: 'linear-gradient(135deg,#8b5cf6,#7c3aed)', opacity: isSubmitting ? 0.7 : 1 }}>
                                    {isSubmitting ? 'Saving…' : 'Save Vehicle'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
