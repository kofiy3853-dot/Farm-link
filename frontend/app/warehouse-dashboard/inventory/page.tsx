/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { Suspense, useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Archive, Filter, LogOut, X, Plus, Calendar, RefreshCw } from 'lucide-react';
import api from '@/lib/api';
import toast, { Toaster } from 'react-hot-toast';

interface InventoryOwner {
    id: string;
    name?: string;
    email?: string;
}

interface InventoryItem {
    id: string;
    warehouseId: string;
    ownerId: string;
    owner?: InventoryOwner;
    productName: string;
    quantityMT: number;
    storedAt: string;
    expiryDate?: string | null;
    status: 'STORED' | 'DISPATCHED';
}

interface WarehouseHub {
    id: string;
    name: string;
    totalCapacityMT: number;
    usedCapacityMT: number;
    inventories?: InventoryItem[];
}

export default function InventoryLogsPage() {
    return (
        <Suspense
            fallback={
                <div className="wh-page" style={{ padding: '3rem', textAlign: 'center' }}>
                    <div style={{ width: 40, height: 40, border: '4px solid rgba(59,130,246,0.2)', borderTopColor: '#3b82f6', borderRadius: '50%', margin: '0 auto' }} className="animate-spin" />
                    <p style={{ color: 'var(--text-muted)', marginTop: '1rem' }}>Loading inventory…</p>
                </div>
            }
        >
            <InventoryLogsContent />
        </Suspense>
    );
}

function InventoryLogsContent() {
    const searchParams = useSearchParams();
    const hubParam = searchParams.get('hub');

    const [warehouses, setWarehouses] = useState<WarehouseHub[]>([]);
    const [selectedHub, setSelectedHub] = useState<string>(hubParam || 'ALL');
    const [statusFilter, setStatusFilter] = useState<'ALL' | 'STORED' | 'DISPATCHED'>('ALL');
    const [inventories, setInventories] = useState<InventoryItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);

    const [isCheckingIn, setIsCheckingIn] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [busyItemId, setBusyItemId] = useState<string | null>(null);

    // Form fields for Check-in
    const [checkInHubId, setCheckInHubId] = useState('');
    const [ownerIdentifier, setOwnerIdentifier] = useState('');
    const [productName, setProductName] = useState('');
    const [quantityMT, setQuantityMT] = useState('');
    const [expiryDate, setExpiryDate] = useState('');

    const applyWarehousePayload = useCallback((data: WarehouseHub[], preferredHub?: string | null) => {
        setWarehouses(data);
        const allInventories = data
            .flatMap((w) => w.inventories ?? [])
            .sort((a, b) => new Date(b.storedAt).getTime() - new Date(a.storedAt).getTime());
        setInventories(allInventories);

        if (preferredHub && data.some((w) => w.id === preferredHub)) {
            setSelectedHub(preferredHub);
        }
    }, []);

    const fetchData = useCallback(async (quiet = false) => {
        if (quiet) setIsRefreshing(true);
        try {
            const res = await api.get('/warehouses/me');
            const data: WarehouseHub[] = Array.isArray(res.data) ? res.data : [];
            applyWarehousePayload(data);
        } catch {
            toast.error('Failed to load inventory data');
        } finally {
            setIsLoading(false);
            setIsRefreshing(false);
        }
    }, [applyWarehousePayload]);

    useEffect(() => {
        let alive = true;
        api.get('/warehouses/me')
            .then((res) => {
                if (!alive) return;
                const data: WarehouseHub[] = Array.isArray(res.data) ? res.data : [];
                applyWarehousePayload(data, hubParam);
            })
            .catch(() => {
                if (alive) toast.error('Failed to load inventory data');
            })
            .finally(() => {
                if (alive) setIsLoading(false);
            });
        return () => { alive = false; };
    }, [applyWarehousePayload, hubParam]);

    const openCheckInModal = () => {
        const defaultHub =
            selectedHub && selectedHub !== 'ALL'
                ? selectedHub
                : warehouses[0]?.id || '';
        setCheckInHubId(defaultHub);
        setOwnerIdentifier('');
        setProductName('');
        setQuantityMT('');
        setExpiryDate('');
        setIsCheckingIn(true);
    };

    const handleDispatch = async (warehouseId: string, inventoryId: string) => {
        if (!window.confirm('Confirm dispatch of this inventory lot? This will free up warehouse capacity.')) return;
        setBusyItemId(inventoryId);
        try {
            await api.put(`/warehouses/${warehouseId}/inventory/${inventoryId}/dispatch`);
            toast.success('Inventory dispatched successfully.');
            await fetchData(true);
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Failed to dispatch inventory');
        } finally {
            setBusyItemId(null);
        }
    };

    const handleCheckIn = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!checkInHubId) {
            toast.error('Select a storage hub first.');
            return;
        }
        const qty = parseFloat(quantityMT);
        if (!Number.isFinite(qty) || qty <= 0) {
            toast.error('Enter a valid quantity in MT.');
            return;
        }

        const trimmedOwner = ownerIdentifier.trim();
        const isObjectId = /^[0-9a-fA-F]{24}$/.test(trimmedOwner);
        const ownerPayload = trimmedOwner
            ? isObjectId
                ? { ownerId: trimmedOwner }
                : { ownerEmail: trimmedOwner }
            : {};

        setIsSubmitting(true);
        try {
            await api.post(`/warehouses/${checkInHubId}/inventory`, {
                ...ownerPayload,
                productName: productName.trim(),
                quantityMT: qty,
                ...(expiryDate ? { expiryDate } : {}),
            });
            toast.success('Inventory lot checked in!');
            setIsCheckingIn(false);
            await fetchData(true);
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Failed to check-in inventory');
        } finally {
            setIsSubmitting(false);
        }
    };

    const hubNames = useMemo(
        () => new Map(warehouses.map((w) => [w.id, w.name])),
        [warehouses]
    );

    const filteredInventories = useMemo(() => {
        return inventories.filter((item) => {
            if (selectedHub !== 'ALL' && item.warehouseId !== selectedHub) return false;
            if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
            return true;
        });
    }, [inventories, selectedHub, statusFilter]);

    if (isLoading) {
        return (
            <div className="wh-page" style={{ padding: '3rem', textAlign: 'center' }}>
                <div style={{ width: 40, height: 40, border: '4px solid rgba(59,130,246,0.2)', borderTopColor: '#3b82f6', borderRadius: '50%', margin: '0 auto' }} className="animate-spin" />
                <p style={{ color: 'var(--text-muted)', marginTop: '1rem' }}>Loading inventory…</p>
            </div>
        );
    }

    const currentHub = warehouses.find((w) => w.id === selectedHub);
    const checkInHub = warehouses.find((w) => w.id === checkInHubId);

    return (
        <div className="wh-page animate-fade-in">
            <Toaster position="top-right" />

            <div className="wh-header">
                <div>
                    <p className="wh-eyebrow">StorageOS</p>
                    <h1 className="wh-title">Inventory Logs</h1>
                    <p className="wh-subtitle">Track check-ins, dispatch statuses, and storage capacities.</p>
                </div>
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <button
                        type="button"
                        onClick={() => void fetchData(true)}
                        disabled={isRefreshing}
                        className="btn-secondary"
                    >
                        <RefreshCw size={15} className={isRefreshing ? 'animate-spin' : ''} />
                        {isRefreshing ? 'Refreshing…' : 'Refresh'}
                    </button>
                    <button
                        type="button"
                        onClick={openCheckInModal}
                        disabled={warehouses.length === 0}
                        className="btn-primary"
                        style={{ gap: '0.5rem', background: 'linear-gradient(135deg,#3b82f6,#4f46e5)', opacity: warehouses.length === 0 ? 0.5 : 1, cursor: warehouses.length === 0 ? 'not-allowed' : 'pointer' }}
                    >
                        <Plus size={17} /> Check-in Inventory Lot
                    </button>
                </div>
            </div>

            {warehouses.length === 0 ? (
                <div className="glass-card" style={{ padding: '3rem 1.5rem', textAlign: 'center' }}>
                    <Archive size={40} color="var(--text-muted)" style={{ margin: '0 auto 0.75rem', opacity: 0.45, display: 'block' }} />
                    <p style={{ color: 'var(--text-muted)', margin: '0 0 1.25rem' }}>
                        Register a storage hub before checking in inventory lots.
                    </p>
                    <Link href="/warehouse-dashboard" className="btn-primary" style={{ background: 'linear-gradient(135deg,#3b82f6,#4f46e5)' }}>
                        Go to Capacity Dashboard
                    </Link>
                </div>
            ) : (
                <>
                    {/* Filters */}
                    <div className="glass-card" style={{ padding: '1rem 1.25rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', flex: '1 1 260px' }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600 }}>
                                <Filter size={15} /> Hub:
                            </span>
                            <select
                                aria-label="Filter by Hub"
                                title="Filter by Hub"
                                className="input-field"
                                style={{ maxWidth: 260, padding: '0.55rem 0.85rem', fontSize: '0.88rem' }}
                                value={selectedHub}
                                onChange={(e) => setSelectedHub(e.target.value)}
                            >
                                <option value="ALL">All Hubs &amp; Silos ({warehouses.length})</option>
                                {warehouses.map((w) => (
                                    <option key={w.id} value={w.id}>{w.name}</option>
                                ))}
                            </select>

                            <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                                {(['ALL', 'STORED', 'DISPATCHED'] as const).map((status) => (
                                    <button
                                        key={status}
                                        type="button"
                                        onClick={() => setStatusFilter(status)}
                                        style={{
                                            padding: '0.35rem 0.75rem',
                                            borderRadius: 999,
                                            border: '1px solid rgba(255,255,255,0.1)',
                                            fontSize: '0.75rem',
                                            fontWeight: 700,
                                            cursor: 'pointer',
                                            background: statusFilter === status ? 'rgba(59,130,246,0.16)' : 'rgba(255,255,255,0.03)',
                                            color: statusFilter === status ? '#93c5fd' : 'var(--text-muted)',
                                        }}
                                    >
                                        {status === 'ALL' ? 'All' : status === 'STORED' ? 'Stored' : 'Dispatched'}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {currentHub && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', fontWeight: 600 }}>
                                <span style={{ color: 'var(--text-muted)' }}>Capacity:</span>
                                <span style={{ padding: '0.25rem 0.65rem', borderRadius: 999, background: 'rgba(59,130,246,0.14)', color: '#93c5fd' }}>
                                    {currentHub.usedCapacityMT.toFixed(1)} MT Used
                                </span>
                                <span style={{ color: 'var(--text-muted)' }}>/</span>
                                <span style={{ padding: '0.25rem 0.65rem', borderRadius: 999, background: 'rgba(255,255,255,0.06)', color: 'var(--text-main)' }}>
                                    {currentHub.totalCapacityMT.toFixed(1)} MT Total
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Inventory List */}
                    <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 740, textAlign: 'left' }}>
                                <thead>
                                    <tr style={{ background: 'rgba(255,255,255,0.02)' }}>
                                        {['Product / Owner', 'Hub', 'Volume', 'Stored / Expiry', 'Status', 'Actions'].map((h) => (
                                            <th key={h} style={{ padding: '0.9rem 1rem', textAlign: h === 'Actions' ? 'right' : 'left', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                                                {h}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredInventories.length === 0 ? (
                                        <tr>
                                            <td colSpan={6} style={{ padding: '3rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                                                No inventory records match the current filter.
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredInventories.map((item) => {
                                            const busy = busyItemId === item.id;
                                            const isStored = item.status === 'STORED';
                                            return (
                                                <tr key={item.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                                                    <td style={{ padding: '1rem' }}>
                                                        <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.92rem' }}>
                                                            {item.productName}
                                                        </div>
                                                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                                                            {item.owner?.name
                                                                ? `${item.owner.name}${item.owner.email ? ` (${item.owner.email})` : ''}`
                                                                : `Owner ID: ${item.ownerId.slice(0, 8)}…`}
                                                        </div>
                                                    </td>
                                                    <td style={{ padding: '1rem', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                                                        {hubNames.get(item.warehouseId) || 'Hub'}
                                                    </td>
                                                    <td style={{ padding: '1rem', fontWeight: 700, color: 'var(--text-main)' }}>
                                                        {item.quantityMT} MT
                                                    </td>
                                                    <td style={{ padding: '1rem', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                                                        <div>{new Date(item.storedAt).toLocaleDateString()}</div>
                                                        {item.expiryDate && (
                                                            <div style={{ fontSize: '0.72rem', color: '#fbbf24', marginTop: '0.15rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                                                                <Calendar size={11} /> Exp: {new Date(item.expiryDate).toLocaleDateString()}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td style={{ padding: '1rem' }}>
                                                        <span
                                                            style={{
                                                                padding: '0.25rem 0.65rem',
                                                                borderRadius: 999,
                                                                fontSize: '0.68rem',
                                                                fontWeight: 800,
                                                                textTransform: 'uppercase',
                                                                background: isStored ? 'rgba(59,130,246,0.14)' : 'rgba(255,255,255,0.06)',
                                                                color: isStored ? '#93c5fd' : 'var(--text-muted)',
                                                            }}
                                                        >
                                                            {isStored ? 'Stored' : 'Dispatched'}
                                                        </span>
                                                    </td>
                                                    <td style={{ padding: '1rem', textAlign: 'right' }}>
                                                        {isStored && (
                                                            <button
                                                                type="button"
                                                                disabled={busy}
                                                                onClick={() => void handleDispatch(item.warehouseId, item.id)}
                                                                className="btn-secondary"
                                                                style={{ padding: '0.45rem 0.85rem', fontSize: '0.8rem', color: '#93c5fd', borderColor: 'rgba(59,130,246,0.3)' }}
                                                            >
                                                                <LogOut size={13} />
                                                                {busy ? 'Dispatching…' : 'Dispatch'}
                                                            </button>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}

            {/* Check-in Modal */}
            {isCheckingIn && (
                <div
                    className="wh-modal-backdrop"
                    onClick={(e) => { if (e.target === e.currentTarget && !isSubmitting) setIsCheckingIn(false); }}
                >
                    <div className="wh-modal animate-fade-in">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', gap: '1rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                                <Archive size={20} color="#60a5fa" />
                                <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                                    Check In Inventory Lot
                                </h2>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsCheckingIn(false)}
                                disabled={isSubmitting}
                                aria-label="Close modal"
                                style={{ background: 'rgba(255,255,255,0.06)', border: 'none', color: 'var(--text-muted)', width: 34, height: 34, borderRadius: 8, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleCheckIn} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div>
                                <label htmlFor="ci-hub" className="wh-label">Target Storage Hub *</label>
                                <select
                                    id="ci-hub"
                                    required
                                    className="input-field"
                                    value={checkInHubId}
                                    onChange={(e) => setCheckInHubId(e.target.value)}
                                >
                                    {warehouses.map((w) => (
                                        <option key={w.id} value={w.id}>
                                            {w.name} ({Math.max(0, w.totalCapacityMT - w.usedCapacityMT).toFixed(1)} MT free)
                                        </option>
                                    ))}
                                </select>
                                {checkInHub && (
                                    <p style={{ fontSize: '0.75rem', color: '#93c5fd', margin: '0.35rem 0 0' }}>
                                        Available space: {Math.max(0, checkInHub.totalCapacityMT - checkInHub.usedCapacityMT).toFixed(1)} MT of {checkInHub.totalCapacityMT.toFixed(1)} MT
                                    </p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="ci-owner" className="wh-label">Owner Email or User ID (optional)</label>
                                <input
                                    id="ci-owner"
                                    type="text"
                                    className="input-field"
                                    placeholder="e.g. ama@gmail.com (leave blank for your own stock)"
                                    value={ownerIdentifier}
                                    onChange={(e) => setOwnerIdentifier(e.target.value)}
                                />
                                <p style={{ fontSize: '0.73rem', color: 'var(--text-muted)', margin: '0.3rem 0 0' }}>
                                    Enter the farmer or buyer&apos;s FarmLink email (or 24-char User ID). Leave blank to record under your operator account.
                                </p>
                            </div>

                            <div>
                                <label htmlFor="ci-product" className="wh-label">Commodity / Produce Name *</label>
                                <input
                                    id="ci-product"
                                    type="text"
                                    required
                                    minLength={2}
                                    className="input-field"
                                    placeholder="e.g. Maize (Yellow) - Grade A"
                                    value={productName}
                                    onChange={(e) => setProductName(e.target.value)}
                                />
                            </div>

                            <div className="wh-modal-grid">
                                <div>
                                    <label htmlFor="ci-qty" className="wh-label">Volume Deposited (MT) *</label>
                                    <input
                                        id="ci-qty"
                                        type="number"
                                        required
                                        min="0.1"
                                        step="0.01"
                                        className="input-field"
                                        placeholder="e.g. 15.5"
                                        value={quantityMT}
                                        onChange={(e) => setQuantityMT(e.target.value)}
                                    />
                                </div>
                                <div>
                                    <label htmlFor="ci-expiry" className="wh-label">Expiry Date (optional)</label>
                                    <input
                                        id="ci-expiry"
                                        type="date"
                                        className="input-field"
                                        value={expiryDate}
                                        onChange={(e) => setExpiryDate(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem', paddingTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                                <button type="button" onClick={() => setIsCheckingIn(false)} disabled={isSubmitting} className="btn-outline" style={{ flex: 1 }}>
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="btn-primary"
                                    style={{ flex: 1, background: 'linear-gradient(135deg,#3b82f6,#4f46e5)', opacity: isSubmitting ? 0.7 : 1 }}
                                >
                                    {isSubmitting ? 'Checking In…' : 'Confirm Check-In'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
