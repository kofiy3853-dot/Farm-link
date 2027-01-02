/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @next/next/no-img-element */
/* eslint-disable react/no-unescaped-entities */
'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
    Plus, Package, Edit, Trash2, Leaf, Wallet, ArrowDownRight, ArrowUpRight,
    ShieldCheck, Landmark, CloudRain, Sun, Wind, Thermometer, Bot, AlertTriangle,
    Send, Users, MapPin, TrendingUp, BarChart2, Settings, Home,
    ChevronRight, RefreshCw, X, Star, CheckCircle, Clock, Boxes, Truck,
    Zap, Layers, BadgePercent, Timer,
} from 'lucide-react';import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import toast, { Toaster } from 'react-hot-toast';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
    ResponsiveContainer, PieChart as RechartsPieChart, Pie, Cell,
} from 'recharts';
import { GHANA_REGIONS } from '@/lib/ghanaRegions';
import { PRODUCT_CATEGORIES, formatCategory } from '@/lib/productCategories';
import { useFarmAiChat } from '@/lib/useFarmAiChat';
import AiMessageContent from '@/components/AiMessageContent';
import FarmerCustomers from '@/components/FarmerCustomers';

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#ef4444', '#64748b'];

const NAV_TABS = [
    { id: 'OVERVIEW',   label: 'Overview',    icon: Home,         planned: false },
    { id: 'INVENTORY',  label: 'Inventory',   icon: Boxes,        planned: false },
    { id: 'DEALS',      label: 'Deals',       icon: BadgePercent, planned: false },
    { id: 'ANALYTICS',  label: 'Analytics',   icon: BarChart2,    planned: false },
    { id: 'FINANCE',    label: 'Finance',     icon: Wallet,       planned: false },
    { id: 'ADVISORY',   label: 'AI Advisory', icon: Bot,          planned: false },
    { id: 'INSIGHTS',   label: 'Insights',    icon: TrendingUp,   planned: false },
    { id: 'COMMUNITY',  label: 'Community',   icon: Users,        planned: true  },
    { id: 'CUSTOMERS',  label: 'Customers',   icon: Users,        planned: false },
    { id: 'PROFILE',    label: 'Profile',     icon: Settings,     planned: false },
];

/* ─── tiny reusable stat card ─────────────────────────────────────────── */
function StatCard({ label, value, sub, accent, icon: Icon }: {
    label: string; value: string | number; sub?: string;
    accent?: string; icon: React.ElementType;
}) {
    return (
        <div style={{
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '16px',
            padding: '1.5rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem',
        }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>{label}</span>
                <span style={{ width: 32, height: 32, borderRadius: '10px', background: accent ? `${accent}18` : 'rgba(16,185,129,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={16} color={accent ?? 'var(--primary-color)'} />
                </span>
            </div>
            <div style={{ fontSize: '1.9rem', fontWeight: 800, color: accent ?? 'var(--text-main)', lineHeight: 1 }}>{value}</div>
            {sub && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{sub}</div>}
        </div>
    );
}

/* ─── section heading ──────────────────────────────────────────────────── */
function SectionHead({ title, action }: { title: string; action?: React.ReactNode }) {
    return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>{title}</h2>
            {action}
        </div>
    );
}

export default function DashboardPage() {
    type ImageItem = { id: string; type: 'existing' | 'new'; url: string; file?: File };

    const [products, setProducts] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('OVERVIEW');
    const [sidebarOpen, setSidebarOpen] = useState(false);

    /* modal */
    const [isModalOpen, setIsModalOpen]       = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingProductId, setEditingProductId] = useState<string | null>(null);
    const [imageItems, setImageItems]         = useState<ImageItem[]>([]);
    const [videoFile, setVideoFile]           = useState<File | null>(null);
    const [isSubmitting, setIsSubmitting]     = useState(false);
    const [previewImage, setPreviewImage]     = useState<string | null>(null);
    const [formData, setFormData] = useState({
        name: '', price: '', description: '', category: 'VEGETABLES',
        region: 'Greater Accra', availableQuantity: 10, minOrderQuantity: 1,
        qualityGrade: 'Standard', isOrganic: false,
        harvestDate: new Date().toISOString().split('T')[0],
    });

    /* data */
    const [profileData, setProfileData] = useState({
        farmName: '', farmType: 'INDIVIDUAL', farmSize: '', farmSizeUnit: 'ACRES',
        experienceYears: '', primaryProducts: '', region: '', district: '',
        community: '', pickupLocation: '', phone: '',
    });
    const [isSavingProfile, setIsSavingProfile] = useState(false);
    const [avatarUploading, setAvatarUploading] = useState(false);
    const [analytics, setAnalytics]           = useState<any>(null);
    const [analyticsError, setAnalyticsError] = useState(false);
    const [wallet, setWallet]                 = useState<any>(null);
    const [walletError, setWalletError]       = useState(false);
    const [marketInsights, setMarketInsights] = useState<any>(null);
    const [marketInsightsLoading, setMarketInsightsLoading] = useState(false);
    const [withdrawAmount, setWithdrawAmount] = useState('');
    const [momoNumber, setMomoNumber]         = useState('');
    const [isWithdrawing, setIsWithdrawing]   = useState(false);

    /* deals */
    const [dealProductId, setDealProductId]   = useState<string | null>(null);
    const [dealForm, setDealForm] = useState({
        flashSalePrice: '',
        flashSaleEndsAt: '',
        bulkDiscountPrice: '',
        bulkDiscountMinMT: '',
        isPromoted: false,
        promotedUntil: '',
    });
    const [isSavingDeal, setIsSavingDeal]     = useState(false);

    /* chat */
    const {
        messages: chatMessages,
        input: chatInput,
        setInput: setChatInput,
        isLoading: isChatLoading,
        sendMessage: sendAdvisoryMessage,
        resetChat: resetAdvisoryChat,
    } = useFarmAiChat("Hello! I'm ASK FARM AI — your Agri-Advisor. How can I help optimize your farm today?");
    const chatEndRef = useRef<HTMLDivElement>(null);

    const { user, isAuthenticated, isLoading: authLoading } = useAuthStore();
    const router = useRouter();

    /* ── auth guard ── */
    useEffect(() => {
        if (authLoading) return;
        if (!isAuthenticated) { router.push('/login'); return; }
        if (user?.role !== 'FARMER') {
            if (user?.role === 'EXPERT') { router.push('/expert-dashboard'); return; }
            if (user?.role === 'LOGISTICS') { router.push('/logistics-dashboard'); return; }
            if (user?.role === 'ADMIN') { router.push('/admin'); return; }
            router.push('/buyer-dashboard');
            return;
        }
        fetchMyProducts();
        if (user) {
            setProfileData({
                farmName: user.farmName || '',
                farmType: (user as any).farmType || 'INDIVIDUAL',
                farmSize: user.farmSize?.toString() || '',
                farmSizeUnit: (user as any).farmSizeUnit || 'ACRES',
                experienceYears: user.experienceYears?.toString() || '',
                primaryProducts: Array.isArray((user as any).primaryProducts)
                    ? (user as any).primaryProducts.join(', ')
                    : ((user as any).primaryProducts || ''),
                region: (user as any).region || (user as any).district || '',
                district: user.district || '',
                community: (user as any).community || '',
                pickupLocation: (user as any).pickupLocation || '',
                phone: (user as any).phone || '',
            });
            fetchAnalytics();
            fetchWallet();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [authLoading, isAuthenticated, user, router]);

    useEffect(() => {
        if (activeTab === 'INSIGHTS' && !marketInsights && !marketInsightsLoading) fetchMarketInsights();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeTab]);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [chatMessages, isChatLoading]);

    /* ── data fetchers ── */
    const fetchMyProducts = async () => {
        try {
            const r = await api.get('/products/mine');
            setProducts(Array.isArray(r.data) ? r.data : []);
        } catch { toast.error('Failed to load products'); }
        finally { setIsLoading(false); }
    };

    const fetchAnalytics = async () => {
        try {
            const r = await api.get('/users/analytics/farmer');
            setAnalytics(r.data); setAnalyticsError(false);
        } catch (e: any) {
            setAnalyticsError(true);
            if (!e.response && e.code === 'ERR_NETWORK') toast.error('Analytics server unreachable.');
        }
    };

    const fetchWallet = async () => {
        try {
            const r = await api.get('/wallet');
            setWallet(r.data.wallet ? { ...r.data.wallet, transactions: r.data.transactions } : r.data);
            setWalletError(false);
        } catch { setWalletError(true); }
    };

    const fetchMarketInsights = async () => {
        setMarketInsightsLoading(true);
        try {
            const [mkt, hmp] = await Promise.all([api.get('/insights/market'), api.get('/insights/heatmap')]);
            setMarketInsights({ market: mkt.data, heatmap: hmp.data });
        } catch { toast.error('Failed to load market insights'); }
        finally { setMarketInsightsLoading(false); }
    };

    /* ── handlers ── */
    const handleWithdraw = async (e: React.FormEvent) => {
        e.preventDefault(); setIsWithdrawing(true);
        try {
            await api.post('/wallet/withdraw', { amount: parseFloat(withdrawAmount), reference: momoNumber });
            toast.success('Withdrawal requested. It stays pending until a payout is processed.');
            await fetchWallet(); setWithdrawAmount('');
        } catch (e: any) { toast.error(e.response?.data?.error || 'Failed to process withdrawal'); }
        finally { setIsWithdrawing(false); }
    };

    const openDealModal = (p: any) => {
        setDealProductId(p.id);
        setDealForm({
            flashSalePrice: p.flashSalePrice != null ? String(p.flashSalePrice) : '',
            flashSaleEndsAt: p.flashSaleEndsAt
                ? new Date(p.flashSaleEndsAt).toISOString().slice(0, 16)
                : '',
            bulkDiscountPrice: p.bulkDiscountPrice != null ? String(p.bulkDiscountPrice) : '',
            bulkDiscountMinMT: p.bulkDiscountMinMT != null ? String(p.bulkDiscountMinMT) : '',
            isPromoted: Boolean(p.isPromoted),
            promotedUntil: p.promotedUntil
                ? new Date(p.promotedUntil).toISOString().slice(0, 16)
                : '',
        });
    };

    const closeDealModal = () => { setDealProductId(null); };

    const handleSaveDeal = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!dealProductId) return;
        setIsSavingDeal(true);
        try {
            const payload: any = {
                flashSalePrice: dealForm.flashSalePrice !== '' ? parseFloat(dealForm.flashSalePrice) : null,
                flashSaleEndsAt: dealForm.flashSaleEndsAt || null,
                bulkDiscountPrice: dealForm.bulkDiscountPrice !== '' ? parseFloat(dealForm.bulkDiscountPrice) : null,
                bulkDiscountMinMT: dealForm.bulkDiscountMinMT !== '' ? parseFloat(dealForm.bulkDiscountMinMT) : null,
                isPromoted: dealForm.isPromoted,
                promotedUntil: dealForm.promotedUntil || null,
            };
            const r = await api.put(`/products/${dealProductId}`, payload);
            setProducts(ps => ps.map(p => p.id === dealProductId ? { ...p, ...r.data } : p));
            toast.success('Deal settings saved!');
            closeDealModal();
        } catch (e: any) { toast.error(e.response?.data?.error || 'Failed to save deal'); }
        finally { setIsSavingDeal(false); }
    };

    const clearDeal = async (productId: string) => {
        if (!window.confirm('Remove all deal settings from this product?')) return;
        try {
            const r = await api.put(`/products/${productId}`, {
                flashSalePrice: null, flashSaleEndsAt: null,
                bulkDiscountPrice: null, bulkDiscountMinMT: null,
                isPromoted: false, promotedUntil: null,
            });
            setProducts(ps => ps.map(p => p.id === productId ? { ...p, ...r.data } : p));
            toast.success('Deal removed');
        } catch { toast.error('Failed to clear deal'); }
    };

    const handleSendChat = (e: React.FormEvent) => {
        e.preventDefault();
        void sendAdvisoryMessage();
    };

    /* honest chat status: reflects real conversation state, not a fake "Online" */
    const lastChatMessage = chatMessages[chatMessages.length - 1];
    const chatStatusText = isChatLoading ? 'Thinking...' : lastChatMessage?.isError ? 'Unavailable' : 'Ready';
    const chatStatusColor = !isChatLoading && lastChatMessage?.isError ? '#ef4444' : '#10b981';

    const handleSaveProfile = async (e: React.FormEvent) => {
        e.preventDefault(); setIsSavingProfile(true);
        try {
            const payload: any = {
                ...profileData,
                farmSize: profileData.farmSize ? Number(profileData.farmSize) : undefined,
                experienceYears: profileData.experienceYears ? Number(profileData.experienceYears) : undefined,
                primaryProducts: profileData.primaryProducts
                    ? String(profileData.primaryProducts).split(',').map((v: string) => v.trim()).filter(Boolean)
                    : [],
            };
            await api.put('/users/profile', payload);
            const me = await api.get('/auth/me');
            useAuthStore.getState().login(me.data, localStorage.getItem('token') || '');
            toast.success('Profile updated!');
        } catch (e: any) { toast.error(e.response?.data?.error || 'Failed to update profile'); }
        finally { setIsSavingProfile(false); }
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
            useAuthStore.getState().login(me.data, localStorage.getItem('token') || '');
            toast.success('Profile picture updated!');
        } catch (e: any) { toast.error(e.response?.data?.error || 'Failed to upload avatar'); }
        finally { setAvatarUploading(false); e.target.value = ''; }
    };

    const toggleSoldOut = async (id: string, cur: boolean) => {
        try {
            const r = await api.put(`/products/${id}`, { isSoldOut: !cur });
            setProducts(ps => ps.map(p => p.id === id ? { ...p, isSoldOut: r.data.isSoldOut } : p));
            toast.success(`Marked as ${!cur ? 'Sold Out' : 'Available'}`);
        } catch { toast.error('Failed to update status'); }
    };

    const handleDeleteProduct = async (id: string) => {
        if (!window.confirm('Delete this product?')) return;
        try {
            await api.delete(`/products/${id}`);
            setProducts(ps => ps.filter(p => p.id !== id));
            toast.success('Product deleted');
        } catch { toast.error('Failed to delete product'); }
    };

    /* ── image helpers ── */
    const getProxiedUrl = (url?: string) => url ? url.replace('https://res.cloudinary.com', '/media') : '';

    const compressImage = (file: File): Promise<File> => new Promise(resolve => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = ev => {
            const img = new Image(); img.src = ev.target?.result as string;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let w = img.width, h = img.height; const max = 1200;
                if (w > h) { if (w > max) { h *= max / w; w = max; } }
                else { if (h > max) { w *= max / h; h = max; } }
                canvas.width = w; canvas.height = h;
                canvas.getContext('2d')?.drawImage(img, 0, 0, w, h);
                canvas.toBlob(b => {
                    if (b) resolve(new File([b], file.name.replace(/\.[^/.]+$/, '') + '.jpg', { type: 'image/jpeg' }));
                    else resolve(file);
                }, 'image/jpeg', 0.8);
            };
        };
    });

    const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files) return;
        const files = Array.from(e.target.files);
        const remaining = 10 - imageItems.length;
        if (remaining <= 0) { toast.error('Max 10 images'); return; }
        const toProcess = files.slice(0, remaining);
        if (files.length > remaining) toast.error(`Only ${remaining} more images allowed.`);
        for (const f of toProcess) {
            const c = await compressImage(f);
            setImageItems(prev => [...prev, { id: Math.random().toString(36).substr(2, 9), type: 'new', url: URL.createObjectURL(c), file: c }]);
        }
    };

    const moveImage = (i: number, dir: 'up' | 'down') => {
        const ni = dir === 'up' ? i - 1 : i + 1;
        if (ni < 0 || ni >= imageItems.length) return;
        const a = [...imageItems]; [a[i], a[ni]] = [a[ni], a[i]]; setImageItems(a);
    };

    const setPrimaryImage = (i: number) => {
        const a = [...imageItems]; const [t] = a.splice(i, 1); a.unshift(t); setImageItems(a);
    };

    const closeModal = () => {
        setIsModalOpen(false); setIsEditModalOpen(false); setEditingProductId(null);
        setImageItems([]); setVideoFile(null);
        setFormData({ name: '', price: '', description: '', category: 'VEGETABLES', region: 'Greater Accra', availableQuantity: 10, minOrderQuantity: 1, qualityGrade: 'Standard', isOrganic: false, harvestDate: new Date().toISOString().split('T')[0] });
    };

    const handleEditClick = (p: any) => {
        setEditingProductId(p.id);
        setImageItems((p.imageUrls || []).map((u: string) => ({ id: u, type: 'existing' as const, url: u })));
        setFormData({ name: p.name, price: p.price.toString(), description: p.description || '', category: p.category, region: p.region, availableQuantity: p.availableQuantity, minOrderQuantity: p.minOrderQuantity, qualityGrade: p.qualityGrade, isOrganic: p.isOrganic, harvestDate: new Date(p.harvestDate).toISOString().split('T')[0] });
        setIsEditModalOpen(true);
    };

    const handleCreateProduct = async (e: React.FormEvent) => {
        e.preventDefault();
        if (imageItems.length === 0) { toast.error('At least one image is required'); return; }
        if (formData.minOrderQuantity > formData.availableQuantity) { toast.error('Minimum order cannot exceed available quantity'); return; }
        const parsedPrice = parseFloat(formData.price);
        if (!formData.price || parsedPrice <= 0) { toast.error('Price must be greater than 0'); return; }
        if (parsedPrice < 10) { toast.error('Price looks too low. Prices must be per metric tonne (MT). If your price is per kg, multiply by 1,000.'); return; }
        setIsSubmitting(true);
        try {
            const fd = new FormData();
            Object.entries(formData).forEach(([k, v]) => fd.append(k, v.toString()));
            imageItems.forEach(item => { if (item.file) fd.append('images', item.file); });
            if (videoFile) fd.append('video', videoFile);
            const r = await api.post('/products', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
            setProducts(ps => [...ps, r.data]);
            toast.success('Product listed!'); closeModal();
        } catch (e: any) { toast.error(e.response?.data?.error || 'Failed to create product'); }
        finally { setIsSubmitting(false); }
    };

    const handleUpdateProduct = async (e: React.FormEvent) => {
        e.preventDefault();
        if (imageItems.length === 0) { toast.error('Product must have at least one image'); return; }
        if (formData.minOrderQuantity > formData.availableQuantity) { toast.error('Minimum order cannot exceed available quantity'); return; }
        const parsedPrice = parseFloat(formData.price);
        if (!formData.price || parsedPrice <= 0) { toast.error('Price must be greater than 0'); return; }
        if (parsedPrice < 10) { toast.error('Price looks too low. Prices must be per metric tonne (MT). If your price is per kg, multiply by 1,000.'); return; }
        setIsSubmitting(true);
        try {
            const fd = new FormData();
            Object.entries(formData).forEach(([k, v]) => fd.append(k, v.toString()));
            const existing = imageItems.filter(i => i.type === 'existing').map(i => i.url);
            fd.append('imageOrder', JSON.stringify(existing));
            imageItems.forEach(item => { if (item.type === 'new' && item.file) fd.append('images', item.file); });
            if (videoFile) fd.append('video', videoFile);
            const r = await api.put(`/products/${editingProductId}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
            setProducts(ps => ps.map(p => p.id === editingProductId ? r.data : p));
            toast.success('Product updated!'); closeModal();
        } catch (e: any) { toast.error(e.response?.data?.error || 'Failed to update product'); }
        finally { setIsSubmitting(false); }
    };

    if (isLoading || authLoading) return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '1rem' }}>
            <Leaf size={32} color="var(--primary-color)" className="animate-pulse" />
            <span style={{ color: 'var(--text-muted)' }}>Loading your portal...</span>
        </div>
    );

    /* ════════════════════════════════════════════════════════════════════
       RENDER
    ════════════════════════════════════════════════════════════════════ */
    return (
        <div style={{ display: 'flex', minHeight: 'calc(100vh - 80px)' }}>
            <Toaster position="top-right" toastOptions={{ style: { background: '#1e2522', color: '#fff' } }} />

            {/* ── LEFT SIDEBAR ── */}
            <>
                {/* Mobile overlay */}
                {sidebarOpen && (
                    <div
                        onClick={() => setSidebarOpen(false)}
                        style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 998, backdropFilter: 'blur(4px)' }}
                    />
                )}
                <aside style={{
                    width: 220,
                    flexShrink: 0,
                    background: 'rgba(15,20,18,0.95)',
                    borderRight: '1px solid rgba(255,255,255,0.06)',
                    display: 'flex',
                    flexDirection: 'column',
                    padding: '2rem 0',
                    position: 'sticky',
                    top: 80,
                    height: 'calc(100vh - 80px)',
                    overflowY: 'auto',
                    zIndex: 10,
                }}>
                    {/* Farm identity */}
                    <div style={{ padding: '0 1.25rem 1.5rem', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                            <div style={{ width: 40, height: 40, borderRadius: '12px', overflow: 'hidden', flexShrink: 0, background: 'linear-gradient(135deg,#10b981,#059669)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1.1rem', color: '#fff' }}>
                                {user?.avatarUrl
                                    ? <img src={user.avatarUrl} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                    : (user?.name?.charAt(0).toUpperCase() || 'F')
                                }
                            </div>
                            <div>
                                <p style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-main)', margin: 0, lineHeight: 1.3 }}>{profileData.farmName || user?.name || 'My Farm'}</p>
                                <p style={{ fontSize: '0.68rem', color: 'var(--text-muted)', margin: 0 }}>
                                    {user?.isVerified
                                        ? <span style={{ color: '#10b981' }}>✓ KYC Verified</span>
                                        : <span style={{ color: '#f59e0b' }}>⏳ Pending KYC</span>}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Nav items */}
                    <nav style={{ padding: '1rem 0.75rem', display: 'flex', flexDirection: 'column', gap: '0.25rem', flex: 1 }}>
                        {NAV_TABS.map(tab => {
                            const Icon = tab.icon;
                            const active = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    onClick={() => { setActiveTab(tab.id); setSidebarOpen(false); }}
                                    style={{
                                        display: 'flex', alignItems: 'center', gap: '0.65rem',
                                        padding: '0.6rem 0.75rem', borderRadius: '10px', border: 'none',
                                        cursor: 'pointer', fontSize: '0.875rem', fontWeight: active ? 700 : 500,
                                        background: active ? 'rgba(16,185,129,0.12)' : 'transparent',
                                        color: active ? 'var(--primary-color)' : 'var(--text-muted)',
                                        transition: 'all 0.15s',
                                        textAlign: 'left', width: '100%',
                                    }}
                                >
                                    <Icon size={16} />
                                    {tab.label}
                                    {tab.planned && (
                                        <span style={{
                                            marginLeft: 'auto', fontSize: '0.55rem', fontWeight: 700,
                                            padding: '1px 5px', borderRadius: '4px',
                                            background: 'rgba(59,130,246,0.15)', color: '#60a5fa',
                                            textTransform: 'uppercase', letterSpacing: '0.05em',
                                        }}>
                                            Soon
                                        </span>
                                    )}
                                    {!tab.planned && active && <ChevronRight size={12} style={{ marginLeft: 'auto' }} />}
                                </button>
                            );
                        })}
                    </nav>

                    {/* Quick action */}
                    <div style={{ padding: '0 0.75rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        <button
                            className="btn-primary"
                            style={{ width: '100%', gap: '0.5rem', fontSize: '0.85rem', padding: '0.65rem' }}
                            onClick={() => setIsModalOpen(true)}
                        >
                            <Plus size={16} /> New Listing
                        </button>
                        <button
                            type="button"
                            className="btn-secondary"
                            style={{ width: '100%', gap: '0.5rem', fontSize: '0.82rem', padding: '0.6rem' }}
                            onClick={() => router.push('/logistics/request')}
                        >
                            <Truck size={15} color="#10b981" /> Request Transport
                        </button>
                        <button
                            type="button"
                            className="btn-secondary"
                            style={{ width: '100%', gap: '0.5rem', fontSize: '0.82rem', padding: '0.6rem' }}
                            onClick={() => router.push('/logistics/deliveries')}
                        >
                            <Package size={15} color="#34d399" /> My Deliveries
                        </button>
                    </div>
                </aside>
            </>

            {/* ── MAIN CONTENT ── */}
            <main style={{ flex: 1, minWidth: 0, padding: 'clamp(1.5rem,3vw,2.5rem)', overflowX: 'hidden' }}>

                {/* ───── OVERVIEW ───── */}
                {activeTab === 'OVERVIEW' && (
                    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>

                        {/* Header */}
                        <div>
                            <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-main)', margin: '0 0 0.25rem' }}>
                                Good day, {user?.name?.split(' ')[0]} 👋
                            </h1>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0 }}>
                                Here's a snapshot of your farm operations.
                            </p>
                        </div>

                        {/* KYC action banner — only shown when not yet verified */}
                        {!user?.isVerified && (
                            <div style={{
                                display: 'flex', alignItems: 'flex-start', gap: '1rem',
                                padding: '1rem 1.25rem', borderRadius: '14px',
                                background: 'rgba(245,158,11,0.08)',
                                border: '1px solid rgba(245,158,11,0.3)',
                            }}>
                                <AlertTriangle size={20} color="#f59e0b" style={{ flexShrink: 0, marginTop: 2 }} />
                                <div style={{ flex: 1 }}>
                                    <p style={{ fontWeight: 700, fontSize: '0.9rem', color: '#fcd34d', margin: '0 0 0.3rem' }}>
                                        Identity verification pending
                                    </p>
                                    <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: '0 0 0.75rem', lineHeight: 1.5 }}>
                                        Verified accounts appear higher in search results and can accept larger orders.
                                        Complete your profile and upload your ID to start the review.
                                    </p>
                                    <button
                                        onClick={() => setActiveTab('PROFILE')}
                                        style={{
                                            display: 'inline-flex', alignItems: 'center', gap: '6px',
                                            padding: '7px 14px', borderRadius: '9px', border: 'none',
                                            background: 'rgba(245,158,11,0.18)', color: '#fcd34d',
                                            fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer',
                                            fontFamily: 'inherit',
                                        }}
                                    >
                                        <ShieldCheck size={14} /> Complete Verification →
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Stat row */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(min(170px,100%),1fr))', gap: '1rem' }}>
                            <StatCard label="Total Revenue" value={analytics?.totalRevenue ? `GH₵ ${analytics.totalRevenue.toLocaleString()}` : 'GH₵ 0'} sub="Last 30 days" icon={TrendingUp} />
                            <StatCard label="Completed Orders" value={analytics?.completedOrders ?? 0} sub="Fulfilled" icon={CheckCircle} accent="#10b981" />
                            <StatCard label="Active Orders" value={analytics?.activeOrders ?? 0} sub="In progress" icon={Clock} accent="#3b82f6" />
                            <StatCard label="Pending Orders" value={analytics?.pendingOrders ?? 0} sub="Needs action" icon={Package} accent="#f59e0b" />
                            <StatCard label="Listed Products" value={products.length} sub={`${products.filter(p => !p.isSoldOut).length} available`} icon={Boxes} />
                            <StatCard label="Wallet Balance" value={wallet ? `GH₵ ${wallet.balance?.toLocaleString('en-US', { minimumFractionDigits: 2 })}` : '—'} sub="Available to withdraw" icon={Wallet} accent="#8b5cf6" />
                        </div>

                        {/* Revenue chart */}
                        {analytics && (
                            <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', padding: '1.5rem' }}>
                                <SectionHead title="30-Day Revenue Trend" />
                                {(!analytics.revenueTrend || analytics.revenueTrend.length === 0) ? (
                                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 220, gap: '0.75rem', color: 'var(--text-muted)' }}>
                                        <TrendingUp size={36} style={{ opacity: 0.2 }} />
                                        <p style={{ margin: 0, fontSize: '0.88rem' }}>No revenue yet in the last 30 days.</p>
                                        <p style={{ margin: 0, fontSize: '0.78rem', opacity: 0.6 }}>Complete your first order and this chart will update automatically.</p>
                                    </div>
                                ) : (
                                <div style={{ height: 220 }}>
                                    <ResponsiveContainer width="100%" height="100%">
                                        <AreaChart data={analytics.revenueTrend} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                                            <defs>
                                                <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                                                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                                </linearGradient>
                                            </defs>
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.04)" />
                                            <XAxis dataKey="date" stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} tickFormatter={v => { const d = new Date(v); return `${d.getMonth()+1}/${d.getDate()}`; }} />
                                            <YAxis stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} tickFormatter={v => `₵${v}`} />
                                            <Tooltip contentStyle={{ backgroundColor: '#1e2522', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }} itemStyle={{ color: '#fff' }} formatter={(v: any) => [`GH₵${parseFloat(v).toFixed(2)}`, 'Revenue']} />
                                            <Area type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#rev)" />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                </div>
                                )}
                            </div>
                        )}

                        {/* Recent products */}
                        <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', padding: '1.5rem' }}>
                            <SectionHead
                                title="Recent Listings"
                                action={
                                    <button onClick={() => setActiveTab('INVENTORY')} style={{ background: 'none', border: 'none', color: 'var(--primary-color)', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        View all <ChevronRight size={14} />
                                    </button>
                                }
                            />
                            {products.length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                                    <Boxes size={32} style={{ margin: '0 auto 0.75rem', opacity: 0.3 }} />
                                    <p style={{ margin: 0, fontSize: '0.875rem' }}>No products yet. Add your first listing.</p>
                                </div>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                    {products.slice(0, 4).map(p => (
                                        <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.75rem', borderRadius: '10px', background: 'rgba(255,255,255,0.02)' }}>
                                            {p.imageUrls?.[0] ? (
                                                <img src={getProxiedUrl(p.imageUrls[0])} alt={p.name} style={{ width: 44, height: 44, borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }} />
                                            ) : (
                                                <div style={{ width: 44, height: 44, borderRadius: '8px', background: 'rgba(16,185,129,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                    <Leaf size={18} color="var(--primary-color)" />
                                                </div>
                                            )}
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <p style={{ fontWeight: 600, fontSize: '0.875rem', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</p>
                                                <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', margin: 0 }}>{p.availableQuantity} MT · {p.region}</p>
                                            </div>
                                            <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                                <p style={{ fontWeight: 700, color: 'var(--primary-color)', fontSize: '0.875rem', margin: 0 }}>GH₵ {p.price?.toLocaleString()}</p>
                                                {p.isSoldOut && <span style={{ fontSize: '0.65rem', color: '#ef4444', fontWeight: 700 }}>SOLD OUT</span>}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* ───── INVENTORY ───── */}
                {activeTab === 'INVENTORY' && (
                    <div className="animate-fade-in">
                        <SectionHead
                            title={`Inventory — ${products.length} listing${products.length !== 1 ? 's' : ''}`}
                            action={
                                <button className="btn-primary" style={{ gap: '0.5rem', fontSize: '0.85rem', padding: '0.6rem 1.1rem' }} onClick={() => setIsModalOpen(true)}>
                                    <Plus size={15} /> New Listing
                                </button>
                            }
                        />

                        {products.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '4rem 2rem', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.02)', borderRadius: '16px', border: '1px dashed rgba(255,255,255,0.1)' }}>
                                <Boxes size={48} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
                                <p style={{ marginBottom: '1rem' }}>You haven't listed any products yet.</p>
                                <button className="btn-primary" onClick={() => setIsModalOpen(true)} style={{ gap: '0.5rem' }}><Plus size={16} /> Add First Listing</button>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                {products.map(p => (
                                    <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem 1.25rem', borderRadius: '14px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', transition: 'border-color 0.15s' }}>
                                        {p.imageUrls?.[0] ? (
                                            <img src={getProxiedUrl(p.imageUrls[0])} alt={p.name} style={{ width: 56, height: 56, borderRadius: '10px', objectFit: 'cover', flexShrink: 0 }} />
                                        ) : (
                                            <div style={{ width: 56, height: 56, borderRadius: '10px', background: 'rgba(16,185,129,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                <Leaf size={22} color="var(--primary-color)" />
                                            </div>
                                        )}

                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.2rem' }}>
                                                <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>{p.name}</span>
                                                {p.isOrganic && <span style={{ background: 'rgba(16,185,129,0.15)', color: '#10b981', fontSize: '0.6rem', fontWeight: 800, padding: '2px 7px', borderRadius: '20px', textTransform: 'uppercase' }}>Organic</span>}
                                                {p.isSoldOut && <span style={{ background: 'rgba(239,68,68,0.15)', color: '#ef4444', fontSize: '0.6rem', fontWeight: 800, padding: '2px 7px', borderRadius: '20px', textTransform: 'uppercase' }}>Sold Out</span>}
                                            </div>
                                            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0 }}>
                                                {formatCategory(p.category, '—')} · {p.qualityGrade} · {p.availableQuantity} MT · {p.region}
                                            </p>
                                        </div>

                                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                            <p style={{ fontWeight: 800, color: 'var(--primary-color)', fontSize: '1rem', margin: '0 0 0.25rem' }}>GH₵ {p.price?.toLocaleString()}</p>
                                            <p style={{ fontSize: '0.68rem', color: 'var(--text-muted)', margin: 0 }}>per MT</p>
                                        </div>

                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                                            <button
                                                onClick={() => toggleSoldOut(p.id, p.isSoldOut)}
                                                style={{ fontSize: '0.72rem', padding: '5px 10px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.12)', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', fontWeight: 600, whiteSpace: 'nowrap' }}
                                            >
                                                {p.isSoldOut ? 'Mark Available' : 'Mark Sold Out'}
                                            </button>
                                            <button onClick={() => handleEditClick(p)} title="Edit" style={{ width: 34, height: 34, borderRadius: '8px', border: '1px solid rgba(255,255,255,0.08)', background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                                                <Edit size={15} />
                                            </button>
                                            <button onClick={() => handleDeleteProduct(p.id)} title="Delete" style={{ width: 34, height: 34, borderRadius: '8px', border: '1px solid rgba(239,68,68,0.2)', background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ef4444' }}>
                                                <Trash2 size={15} />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* ───── DEALS ───── */}
                {activeTab === 'DEALS' && (
                    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        <SectionHead
                            title="Deals & Promotions"
                            action={
                                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                    Set flash sales, bulk discounts, or promote listings
                                </span>
                            }
                        />

                        {/* Info strip */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: '1rem' }}>
                            {[
                                { icon: <Zap size={16} color="#f87171" />, title: 'Flash Sale', desc: 'Time-limited price cut. Expiry triggers a buyer countdown timer.' },
                                { icon: <Layers size={16} color="#60a5fa" />, title: 'Bulk Discount', desc: 'Lower per-MT price for orders above a minimum quantity.' },
                                { icon: <Star size={16} color="#a78bfa" />, title: 'Promote Listing', desc: 'Pin your listing to the Featured section on the Deals page.' },
                            ].map((item, i) => (
                                <div key={i} style={{ display: 'flex', gap: '0.75rem', padding: '0.9rem 1rem', borderRadius: '12px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}>
                                    <div style={{ marginTop: 2, flexShrink: 0 }}>{item.icon}</div>
                                    <div>
                                        <p style={{ fontWeight: 700, fontSize: '0.82rem', margin: '0 0 0.2rem', color: 'var(--text-main)' }}>{item.title}</p>
                                        <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>{item.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {products.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '4rem 2rem', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.02)', borderRadius: '16px', border: '1px dashed rgba(255,255,255,0.1)' }}>
                                <BadgePercent size={44} style={{ margin: '0 auto 1rem', opacity: 0.3, display: 'block' }} />
                                <p style={{ marginBottom: '1rem' }}>You have no products to run deals on.</p>
                                <button className="btn-primary" onClick={() => { setActiveTab('INVENTORY'); setIsModalOpen(true); }} style={{ gap: '0.5rem' }}>
                                    <Plus size={15} /> Add a Listing First
                                </button>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                {products.map(p => {
                                    const hasFlash   = p.flashSalePrice != null;
                                    const hasBulk    = p.bulkDiscountPrice != null;
                                    const hasPromo   = p.isPromoted;
                                    const hasAnyDeal = hasFlash || hasBulk || hasPromo;
                                    const flashExpired = hasFlash && p.flashSaleEndsAt && new Date(p.flashSaleEndsAt) <= new Date();

                                    return (
                                        <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem 1.25rem', borderRadius: '14px', background: 'rgba(255,255,255,0.02)', border: `1px solid ${hasAnyDeal ? 'rgba(251,191,36,0.2)' : 'rgba(255,255,255,0.06)'}` }}>
                                            {p.imageUrls?.[0] ? (
                                                <img src={getProxiedUrl(p.imageUrls[0])} alt={p.name} style={{ width: 52, height: 52, borderRadius: '10px', objectFit: 'cover', flexShrink: 0 }} />
                                            ) : (
                                                <div style={{ width: 52, height: 52, borderRadius: '10px', background: 'rgba(16,185,129,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                    <Leaf size={20} color="var(--primary-color)" />
                                                </div>
                                            )}

                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <p style={{ fontWeight: 700, fontSize: '0.9rem', margin: '0 0 0.3rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</p>
                                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                                                    {hasFlash && (
                                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.65rem', fontWeight: 700, padding: '2px 8px', borderRadius: '5px', background: flashExpired ? 'rgba(239,68,68,0.1)' : 'rgba(239,68,68,0.15)', color: flashExpired ? '#9ca3af' : '#fca5a5', textTransform: 'uppercase' }}>
                                                            <Zap size={10} /> Flash {flashExpired ? '(expired)' : `GH₵${p.flashSalePrice?.toLocaleString()}`}
                                                        </span>
                                                    )}
                                                    {hasBulk && (
                                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.65rem', fontWeight: 700, padding: '2px 8px', borderRadius: '5px', background: 'rgba(59,130,246,0.12)', color: '#93c5fd', textTransform: 'uppercase' }}>
                                                            <Layers size={10} /> Bulk ≥{p.bulkDiscountMinMT} MT @ GH₵{p.bulkDiscountPrice?.toLocaleString()}
                                                        </span>
                                                    )}
                                                    {hasPromo && (
                                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.65rem', fontWeight: 700, padding: '2px 8px', borderRadius: '5px', background: 'rgba(139,92,246,0.12)', color: '#c4b5fd', textTransform: 'uppercase' }}>
                                                            <Star size={10} /> Featured
                                                        </span>
                                                    )}
                                                    {!hasAnyDeal && (
                                                        <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>No active deal</span>
                                                    )}
                                                </div>
                                            </div>

                                            <div style={{ textAlign: 'right', flexShrink: 0, marginRight: '0.5rem' }}>
                                                <p style={{ fontWeight: 700, color: 'var(--primary-color)', fontSize: '0.875rem', margin: 0 }}>GH₵ {p.price?.toLocaleString()}</p>
                                                <p style={{ fontSize: '0.68rem', color: 'var(--text-muted)', margin: 0 }}>base price</p>
                                            </div>

                                            <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
                                                <button
                                                    onClick={() => openDealModal(p)}
                                                    style={{ fontSize: '0.78rem', padding: '6px 12px', borderRadius: '9px', border: '1px solid rgba(251,191,36,0.3)', background: 'rgba(251,191,36,0.07)', color: '#fcd34d', cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '5px', whiteSpace: 'nowrap' }}
                                                >
                                                    <BadgePercent size={13} /> {hasAnyDeal ? 'Edit Deal' : 'Add Deal'}
                                                </button>
                                                {hasAnyDeal && (
                                                    <button
                                                        onClick={() => clearDeal(p.id)}
                                                        style={{ width: 34, height: 34, borderRadius: '9px', border: '1px solid rgba(239,68,68,0.2)', background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ef4444' }}
                                                        title="Remove all deals"
                                                    >
                                                        <X size={14} />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {/* ── Deal edit modal ── */}
                        {dealProductId && (() => {
                            const p = products.find(x => x.id === dealProductId);
                            if (!p) return null;
                            return (
                                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(6px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
                                    <div style={{ background: '#151a18', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '20px', width: '100%', maxWidth: '520px', maxHeight: '90vh', overflowY: 'auto', padding: '1.75rem' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                                                <BadgePercent size={18} color="#fbbf24" />
                                                <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>Deal Settings — {p.name}</h3>
                                            </div>
                                            <button onClick={closeDealModal} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}>
                                                <X size={20} />
                                            </button>
                                        </div>

                                        <form onSubmit={handleSaveDeal} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                                            {/* Flash sale */}
                                            <div style={{ padding: '1rem', borderRadius: '12px', background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.15)' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '0.9rem' }}>
                                                    <Zap size={14} color="#f87171" />
                                                    <p style={{ fontWeight: 700, fontSize: '0.85rem', margin: 0 }}>Flash Sale</p>
                                                </div>
                                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                                                    <div>
                                                        <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                                                            Sale Price (GH₵) <span style={{ color: 'var(--text-muted)' }}>— leave blank to disable</span>
                                                        </label>
                                                        <input
                                                            type="number"
                                                            className="input-field"
                                                            placeholder={`< ${p.price}`}
                                                            value={dealForm.flashSalePrice}
                                                            min={0}
                                                            max={p.price - 0.01}
                                                            step="0.01"
                                                            onChange={e => setDealForm(f => ({ ...f, flashSalePrice: e.target.value }))}
                                                            style={{ padding: '9px 12px', fontSize: '0.88rem', width: '100%' }}
                                                            title="Flash sale price"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                                                            <Timer size={11} style={{ verticalAlign: 'middle' }} /> Ends At
                                                        </label>
                                                        <input
                                                            type="datetime-local"
                                                            className="input-field"
                                                            value={dealForm.flashSaleEndsAt}
                                                            min={new Date().toISOString().slice(0, 16)}
                                                            onChange={e => setDealForm(f => ({ ...f, flashSaleEndsAt: e.target.value }))}
                                                            style={{ padding: '9px 12px', fontSize: '0.88rem', width: '100%' }}
                                                            title="Flash sale end time"
                                                        />
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Bulk discount */}
                                            <div style={{ padding: '1rem', borderRadius: '12px', background: 'rgba(59,130,246,0.06)', border: '1px solid rgba(59,130,246,0.15)' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '0.9rem' }}>
                                                    <Layers size={14} color="#60a5fa" />
                                                    <p style={{ fontWeight: 700, fontSize: '0.85rem', margin: 0 }}>Bulk Discount</p>
                                                </div>
                                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                                                    <div>
                                                        <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Min. Order (MT)</label>
                                                        <input
                                                            type="number"
                                                            className="input-field"
                                                            placeholder="e.g. 50"
                                                            value={dealForm.bulkDiscountMinMT}
                                                            min={1}
                                                            onChange={e => setDealForm(f => ({ ...f, bulkDiscountMinMT: e.target.value }))}
                                                            style={{ padding: '9px 12px', fontSize: '0.88rem', width: '100%' }}
                                                            title="Minimum MT for bulk price"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Bulk Price (GH₵/MT)</label>
                                                        <input
                                                            type="number"
                                                            className="input-field"
                                                            placeholder={`< ${p.price}`}
                                                            value={dealForm.bulkDiscountPrice}
                                                            min={0}
                                                            max={p.price - 0.01}
                                                            step="0.01"
                                                            onChange={e => setDealForm(f => ({ ...f, bulkDiscountPrice: e.target.value }))}
                                                            style={{ padding: '9px 12px', fontSize: '0.88rem', width: '100%' }}
                                                            title="Bulk discount price"
                                                        />
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Promote */}
                                            <div style={{ padding: '1rem', borderRadius: '12px', background: 'rgba(139,92,246,0.06)', border: '1px solid rgba(139,92,246,0.15)' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '0.9rem' }}>
                                                    <Star size={14} color="#a78bfa" />
                                                    <p style={{ fontWeight: 700, fontSize: '0.85rem', margin: 0 }}>Featured Listing</p>
                                                </div>
                                                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', marginBottom: '0.75rem' }}>
                                                    <input
                                                        type="checkbox"
                                                        checked={dealForm.isPromoted}
                                                        onChange={e => setDealForm(f => ({ ...f, isPromoted: e.target.checked }))}
                                                        style={{ width: 16, height: 16, accentColor: '#a78bfa' }}
                                                        title="Pin to Featured"
                                                    />
                                                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-main)' }}>Pin to Featured section</span>
                                                </label>
                                                {dealForm.isPromoted && (
                                                    <div>
                                                        <label style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                                                            Promoted Until <span style={{ color: 'var(--text-muted)' }}>— blank = indefinite</span>
                                                        </label>
                                                        <input
                                                            type="datetime-local"
                                                            className="input-field"
                                                            value={dealForm.promotedUntil}
                                                            min={new Date().toISOString().slice(0, 16)}
                                                            onChange={e => setDealForm(f => ({ ...f, promotedUntil: e.target.value }))}
                                                            style={{ padding: '9px 12px', fontSize: '0.88rem', width: '100%' }}
                                                            title="Promotion end date"
                                                        />
                                                    </div>
                                                )}
                                            </div>

                                            <div style={{ display: 'flex', gap: '0.75rem' }}>
                                                <button type="button" onClick={closeDealModal} className="btn-outline" style={{ flex: 1 }}>Cancel</button>
                                                <button type="submit" className="btn-primary" style={{ flex: 2, gap: '0.5rem' }} disabled={isSavingDeal}>
                                                    {isSavingDeal ? 'Saving...' : <><BadgePercent size={15} /> Save Deal</>}
                                                </button>
                                            </div>
                                        </form>
                                    </div>
                                </div>
                            );
                        })()}
                    </div>
                )}

                {/* ───── ANALYTICS ───── */}
                {activeTab === 'ANALYTICS' && (
                    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        <SectionHead title="Sales Analytics" action={<button onClick={fetchAnalytics} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem' }}><RefreshCw size={13} /> Refresh</button>} />

                        {analyticsError && (
                            <div style={{ textAlign: 'center', padding: '3rem', background: 'rgba(255,255,255,0.02)', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.07)' }}>
                                <AlertTriangle size={36} color="#f59e0b" style={{ margin: '0 auto 1rem' }} />
                                <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>Could not load analytics.</p>
                                <button className="btn-primary" onClick={fetchAnalytics}>Retry</button>
                            </div>
                        )}

                        {!analyticsError && !analytics && (
                            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                                <Leaf size={28} color="var(--primary-color)" className="animate-pulse" style={{ margin: '0 auto 0.75rem' }} />
                                <p style={{ margin: 0 }}>Loading analytics...</p>
                            </div>
                        )}

                        {analytics && (
                            <>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: '1rem' }}>
                                    <StatCard label="Total Revenue" value={`GH₵ ${(analytics.totalRevenue || 0).toLocaleString()}`} icon={TrendingUp} />
                                    <StatCard label="Completed" value={analytics.completedOrders ?? 0} icon={CheckCircle} accent="#10b981" />
                                    <StatCard label="Active" value={analytics.activeOrders ?? 0} icon={Clock} accent="#3b82f6" />
                                    <StatCard label="Pending" value={analytics.pendingOrders ?? 0} icon={Package} accent="#f59e0b" />
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))', gap: '1.5rem' }}>
                                    <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', padding: '1.5rem', height: 320 }}>
                                        <p style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: '1rem' }}>30-Day Revenue</p>
                                        <ResponsiveContainer width="100%" height="85%">
                                            <AreaChart data={analytics.revenueTrend} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}>
                                                <defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#10b981" stopOpacity={0.25} /><stop offset="95%" stopColor="#10b981" stopOpacity={0} /></linearGradient></defs>
                                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.04)" />
                                                <XAxis dataKey="date" stroke="var(--text-muted)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={v => { const d = new Date(v); return `${d.getMonth()+1}/${d.getDate()}`; }} />
                                                <YAxis stroke="var(--text-muted)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={v => `₵${v}`} />
                                                <Tooltip contentStyle={{ backgroundColor: '#1e2522', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }} itemStyle={{ color: '#fff' }} formatter={(v: any) => [`GH₵${parseFloat(v).toFixed(2)}`, 'Revenue']} />
                                                <Area type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#ag)" />
                                            </AreaChart>
                                        </ResponsiveContainer>
                                    </div>

                                    <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', padding: '1.5rem', height: 320, display: 'flex', flexDirection: 'column' }}>
                                        <p style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: '1rem' }}>Top Buying Regions</p>
                                        {analytics.topRegions?.length > 0 ? (
                                            <div style={{ flex: 1, minHeight: 0 }}>
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <RechartsPieChart>
                                                        <Pie data={analytics.topRegions} cx="50%" cy="50%" innerRadius={70} outerRadius={105} paddingAngle={4} dataKey="value" label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`} labelLine={false}>
                                                            {analytics.topRegions.map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                                                        </Pie>
                                                        <Tooltip contentStyle={{ backgroundColor: '#1e2522', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }} itemStyle={{ color: '#fff' }} formatter={(v: any) => [`${v} Orders`]} />
                                                    </RechartsPieChart>
                                                </ResponsiveContainer>
                                            </div>
                                        ) : (
                                            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>No regional data yet.</div>
                                        )}
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                )}

                {/* ───── FINANCE ───── */}
                {activeTab === 'FINANCE' && (
                    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        <SectionHead title="Wallet & Finance" />

                        {walletError && (
                            <div style={{ textAlign: 'center', padding: '3rem', background: 'rgba(255,255,255,0.02)', borderRadius: '16px' }}>
                                <AlertTriangle size={36} color="#f59e0b" style={{ margin: '0 auto 1rem' }} />
                                <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>Could not load wallet.</p>
                                <button className="btn-primary" onClick={fetchWallet}>Retry</button>
                            </div>
                        )}

                        {!walletError && !wallet && (
                            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                                <Leaf size={28} color="var(--primary-color)" className="animate-pulse" style={{ margin: '0 auto 0.75rem' }} />
                                <p style={{ margin: 0 }}>Loading wallet...</p>
                            </div>
                        )}

                        {wallet && (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', gap: '1.5rem', alignItems: 'start' }}>
                                {/* Left col */}
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                    {/* Balance card */}
                                    <div style={{ borderRadius: '16px', padding: '1.75rem', background: 'linear-gradient(135deg,rgba(16,185,129,0.15),rgba(16,185,129,0.03))', border: '1px solid rgba(16,185,129,0.25)' }}>
                                        <p style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#6ee7b7', margin: '0 0 0.5rem' }}>Available Balance</p>
                                        <p style={{ fontSize: '2.5rem', fontWeight: 800, color: '#fff', margin: '0 0 0.25rem', lineHeight: 1 }}>
                                            <span style={{ fontSize: '1rem', color: '#6ee7b7', marginRight: '0.3rem', verticalAlign: 'top', lineHeight: 2.5 }}>GH₵</span>
                                            {wallet.balance?.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                        </p>
                                        <p style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.5)', margin: 0 }}>Escrow held: GH₵ {wallet.escrowBalance?.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
                                    </div>

                                    {/* Withdraw form */}
                                    <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', padding: '1.5rem' }}>
                                        <p style={{ fontSize: '0.85rem', fontWeight: 700, margin: '0 0 1rem', color: 'var(--text-main)' }}>Withdraw to MTN MoMo</p>
                                        <form onSubmit={handleWithdraw} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                                <label htmlFor="momo-num" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Phone Number</label>
                                                <input id="momo-num" type="text" className="input-field" placeholder="024 123 4567" value={momoNumber} onChange={e => setMomoNumber(e.target.value)} required title="MoMo number" style={{ padding: '10px 14px', fontSize: '0.9rem' }} />
                                            </div>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                                <label htmlFor="wd-amt" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Amount (GH₵)</label>
                                                <input id="wd-amt" type="number" className="input-field" placeholder="Enter amount" value={withdrawAmount} onChange={e => setWithdrawAmount(e.target.value)} max={wallet.balance} required title="Withdraw amount" style={{ padding: '10px 14px', fontSize: '0.9rem' }} />
                                            </div>
                                            <button type="submit" className="btn-primary" disabled={isWithdrawing || !withdrawAmount || parseFloat(withdrawAmount) > wallet.balance}>
                                                {isWithdrawing ? 'Processing...' : 'Withdraw Funds'}
                                            </button>
                                        </form>
                                    </div>

                                    {/* Financial services — not offered yet. These buttons used to
                                        toast "coming soon", which reads as a live product. */}
                                    <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                        <p style={{ fontSize: '0.85rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>Financial Services</p>
                                        <button className="btn-outline" disabled style={{ gap: '0.5rem', fontSize: '0.85rem', opacity: 0.6, cursor: 'not-allowed' }} title="Not available yet">
                                            <Landmark size={16} /> Apply for Agri-Loan
                                        </button>
                                        <button className="btn-outline" disabled style={{ gap: '0.5rem', fontSize: '0.85rem', opacity: 0.6, cursor: 'not-allowed' }} title="Not available yet">
                                            <ShieldCheck size={16} /> Enroll in Crop Insurance
                                        </button>
                                        <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>
                                            Loans and crop insurance are not offered on FarmLink yet.
                                        </p>
                                    </div>
                                </div>

                                {/* Transaction ledger */}
                                <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', padding: '1.5rem' }}>
                                    <p style={{ fontSize: '0.85rem', fontWeight: 700, margin: '0 0 1.25rem', color: 'var(--text-main)' }}>Transaction History</p>
                                    {wallet.transactions?.length > 0 ? (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                            {wallet.transactions.map((tx: any) => {
                                                const isCredit = tx.type === 'DEPOSIT' || tx.type === 'ESCROW_RELEASE' || tx.type === 'REFUND';
                                                return (
                                                    <div key={tx.id} style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.75rem', borderRadius: '10px', background: 'rgba(255,255,255,0.02)' }}>
                                                        <div style={{ width: 36, height: 36, borderRadius: '10px', background: isCredit ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                            {isCredit ? <ArrowDownRight size={16} color="#10b981" /> : <ArrowUpRight size={16} color="#ef4444" />}
                                                        </div>
                                                        <div style={{ flex: 1, minWidth: 0 }}>
                                                            <p style={{ fontWeight: 600, fontSize: '0.825rem', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{tx.description || tx.type.replace(/_/g, ' ')}</p>
                                                            <p style={{ fontSize: '0.68rem', color: 'var(--text-muted)', margin: 0 }} suppressHydrationWarning>
                                                                {new Date(tx.createdAt).toLocaleDateString()} &bull; {tx.status}
                                                            </p>
                                                        </div>
                                                        <p style={{ fontWeight: 700, fontSize: '0.875rem', margin: 0, color: isCredit ? '#10b981' : 'var(--text-main)', flexShrink: 0 }}>
                                                            {isCredit ? '+' : '-'}GH₵{Math.abs(tx.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                                        </p>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>No transactions yet.</div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* ───── AI ADVISORY ───── */}
                {activeTab === 'ADVISORY' && (
                    <div className="animate-fade-in" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', gap: '1.5rem', alignItems: 'start' }}>

                        {/* Seasonal guide */}
                        <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', padding: '1.5rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.25rem' }}>
                                <CloudRain size={18} color="#3b82f6" />
                                <p style={{ fontWeight: 700, fontSize: '0.875rem', margin: 0 }}>Ghana Seasonal Guide</p>
                                {profileData.region && <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginLeft: 'auto' }}>{profileData.region}</span>}
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                {[
                                    { icon: <Sun size={16} color="#f59e0b" />, label: 'Major Dry Season', period: 'Nov–Mar', tip: 'Ideal for onion, tomato, pepper. Irrigate early to reduce evaporation.' },
                                    { icon: <CloudRain size={16} color="#3b82f6" />, label: 'Major Rains', period: 'Apr–Jul', tip: 'Plant maize, cassava, plantain. Watch for fungal disease.' },
                                    { icon: <Wind size={16} color="#94a3b8" />, label: 'Minor Dry', period: 'Aug (Harmattan)', tip: 'Short dry spell in south. Good for land prep in Ashanti / Brong Ahafo.' },
                                    { icon: <Thermometer size={16} color="#10b981" />, label: 'Minor Rains', period: 'Sep–Oct', tip: 'Second planting of maize. Harvest and dry yam before December.' },
                                ].map((s, i) => (
                                    <div key={i} style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem', borderRadius: '10px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)' }}>
                                        <div style={{ marginTop: 2 }}>{s.icon}</div>
                                        <div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
                                                <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>{s.label}</span>
                                                <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.05)', padding: '1px 7px', borderRadius: '20px' }}>{s.period}</span>
                                            </div>
                                            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>{s.tip}</p>
                                        </div>
                                    </div>
                                ))}
                                <a href="https://www.meteo.gov.gh" target="_blank" rel="noopener noreferrer" style={{ color: '#3b82f6', fontSize: '0.75rem', textAlign: 'center', marginTop: '0.25rem' }}>
                                    Live forecasts &#8594; Ghana Met Agency
                                </a>
                            </div>
                        </div>

                        {/* AI Chat */}
                        <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', overflow: 'hidden', display: 'flex', flexDirection: 'column', height: 520 }}>
                            <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(0,0,0,0.2)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                    <div style={{ width: 36, height: 36, borderRadius: '10px', background: 'linear-gradient(135deg,var(--primary-color),#0ea5e9)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        <Bot size={18} color="#fff" />
                                    </div>
                                    <div>
                                        <p style={{ fontWeight: 700, fontSize: '0.875rem', margin: 0 }}>ASK FARM AI</p>
                                        <p style={{ fontSize: '0.68rem', color: chatStatusColor, margin: 0 }}>● {chatStatusText}</p>
                                    </div>
                                </div>
                                {chatMessages.length > 1 && (
                                    <button type="button" onClick={resetAdvisoryChat} disabled={isChatLoading} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '0.75rem', cursor: isChatLoading ? 'not-allowed' : 'pointer' }}>
                                        Clear
                                    </button>
                                )}
                            </div>
                            <div style={{ flex: 1, overflowY: 'auto', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                {chatMessages.map((msg) => (
                                    <div key={msg.id} style={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
                                        <div style={{
                                            maxWidth: '82%', padding: '0.65rem 0.9rem', borderRadius: '12px',
                                            fontSize: '0.85rem', lineHeight: 1.6,
                                            background: msg.role === 'user' ? 'var(--primary-color)' : msg.isError ? 'rgba(239,68,68,0.12)' : 'rgba(255,255,255,0.05)',
                                            border: msg.isError ? '1px solid rgba(239,68,68,0.35)' : 'none',
                                            color: msg.isError ? '#fca5a5' : '#fff',
                                            borderBottomRightRadius: msg.role === 'user' ? 4 : 12,
                                            borderBottomLeftRadius: msg.role === 'user' ? 12 : 4,
                                        }}>
                                            {msg.role === 'assistant' ? <AiMessageContent content={msg.content} /> : msg.content}
                                        </div>
                                    </div>
                                ))}
                                {isChatLoading && (
                                    <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                                        <div style={{ padding: '0.65rem 0.9rem', borderRadius: '12px', background: 'rgba(255,255,255,0.05)', color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                                            Generating advice...
                                        </div>
                                    </div>
                                )}
                                <div ref={chatEndRef} />
                            </div>
                            <form onSubmit={handleSendChat} style={{ padding: '0.75rem', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', gap: '0.5rem' }}>
                                <input id="ai-chat-in" type="text" className="input-field" maxLength={2000} disabled={isChatLoading} placeholder="Ask about crops, prices, soil..." value={chatInput} onChange={e => setChatInput(e.target.value)} title="AI chat" style={{ padding: '10px 14px', fontSize: '0.875rem', flex: 1 }} />
                                <button type="submit" disabled={!chatInput.trim() || isChatLoading} title="Send" style={{ width: 42, height: 42, borderRadius: '10px', border: 'none', background: chatInput.trim() && !isChatLoading ? 'var(--primary-color)' : 'rgba(255,255,255,0.08)', cursor: chatInput.trim() && !isChatLoading ? 'pointer' : 'not-allowed', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                    <Send size={16} color="#fff" />
                                </button>
                            </form>
                        </div>
                    </div>
                )}

                {/* ───── INSIGHTS ───── */}
                {activeTab === 'INSIGHTS' && (
                    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        <SectionHead title="Market Insights" action={<button onClick={fetchMarketInsights} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem' }}><RefreshCw size={13} /> Refresh</button>} />

                        {marketInsightsLoading && (
                            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                                <Leaf size={28} color="var(--primary-color)" className="animate-pulse" style={{ margin: '0 auto 0.75rem' }} />
                                <p style={{ margin: 0 }}>Fetching market data...</p>
                            </div>
                        )}

                        {!marketInsightsLoading && (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', gap: '1.5rem', alignItems: 'start' }}>
                                {/* Price trends */}
                                <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', padding: '1.5rem' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
                                        <TrendingUp size={16} color="var(--primary-color)" />
                                        <p style={{ fontWeight: 700, fontSize: '0.875rem', margin: 0 }}>Market Price Trends</p>
                                    </div>
                                    {marketInsights?.market?.marketTrends?.length > 0 ? (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                            {marketInsights.market.marketTrends.map((item: any, i: number) => (
                                                <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', borderRadius: '10px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)' }}>
                                                    <div>
                                                        <p style={{ fontWeight: 600, fontSize: '0.875rem', margin: 0 }}>{item.crop}</p>
                                                        <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', margin: 0 }}>{item.totalDemand} MT (30d)</p>
                                                    </div>
                                                    <div style={{ textAlign: 'right' }}>
                                                        <p style={{ fontWeight: 700, color: 'var(--primary-color)', fontSize: '0.875rem', margin: '0 0 0.2rem' }}>GH₵ {item.averagePrice?.toFixed(2)}/MT</p>
                                                        <span style={{ fontSize: '0.65rem', fontWeight: 800, padding: '2px 8px', borderRadius: '20px', background: item.trend === 'RISING' ? 'rgba(16,185,129,0.15)' : item.trend === 'FALLING' ? 'rgba(239,68,68,0.15)' : 'rgba(255,255,255,0.08)', color: item.trend === 'RISING' ? '#10b981' : item.trend === 'FALLING' ? '#ef4444' : '#94a3b8' }}>{item.trend}</span>
                                                    </div>
                                                </div>
                                            ))}
                                            <div style={{ marginTop: '0.5rem', padding: '0.75rem', borderRadius: '10px', background: 'rgba(255,255,255,0.02)', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                                Market: <strong style={{ color: 'var(--text-main)' }}>{marketInsights.market.overallSupplyVsDemand?.status}</strong>
                                                {' '}&mdash; Supply {marketInsights.market.overallSupplyVsDemand?.supply?.toLocaleString()} MT &nbsp;/&nbsp; Demand {marketInsights.market.overallSupplyVsDemand?.demand?.toLocaleString()} MT
                                            </div>
                                        </div>
                                    ) : (
                                        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', textAlign: 'center', padding: '2rem 0' }}>No trend data yet. Appears once orders are placed.</p>
                                    )}
                                </div>

                                {/* Regional heatmap */}
                                <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', padding: '1.5rem' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
                                        <MapPin size={16} color="#3b82f6" />
                                        <p style={{ fontWeight: 700, fontSize: '0.875rem', margin: 0 }}>Regional Supply</p>
                                    </div>
                                    {marketInsights?.heatmap?.heatmap?.length > 0 ? (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                            {[...marketInsights.heatmap.heatmap].sort((a: any, b: any) => b.supplyVolume - a.supplyVolume).map((item: any, i: number) => {
                                                const low = item.alertLevel === 'LOW_SUPPLY_WARNING';
                                                return (
                                                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem', borderRadius: '10px', background: 'rgba(255,255,255,0.02)' }}>
                                                        <MapPin size={13} color={low ? '#ef4444' : '#10b981'} style={{ flexShrink: 0 }} />
                                                        <span style={{ flex: 1, fontSize: '0.85rem', fontWeight: 500 }}>{item.region}</span>
                                                        <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>{item.supplyVolume?.toLocaleString()} MT</span>
                                                        <span style={{ fontSize: '0.65rem', fontWeight: 800, padding: '2px 8px', borderRadius: '20px', background: low ? 'rgba(239,68,68,0.12)' : 'rgba(16,185,129,0.1)', color: low ? '#ef4444' : '#10b981' }}>{low ? '⚠ Low' : '✓ OK'}</span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', textAlign: 'center', padding: '2rem 0' }}>No supply data yet.</p>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* ───── COMMUNITY ───── */}
                {activeTab === 'COMMUNITY' && (
                    <div className="animate-fade-in" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: '1.5rem', alignItems: 'start' }}>
                        {/* What exists today */}
                        <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                                <Users size={16} color="var(--primary-color)" />
                                <p style={{ fontWeight: 700, fontSize: '0.875rem', margin: 0 }}>Messaging</p>
                            </div>
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.6 }}>
                                Talk to buyers and other farmers one-to-one about your listings — offers, prices and delivery, all in one thread.
                            </p>
                            <button
                                onClick={() => router.push('/messages')}
                                style={{ marginTop: '0.5rem', padding: '0.7rem 1rem', borderRadius: '10px', border: 'none', background: 'var(--primary-color)', color: '#fff', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer', width: '100%' }}
                            >
                                Open Negotiation Hub
                            </button>
                        </div>

                        {/* Honest placeholder for what isn't built yet */}
                        <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px dashed rgba(255,255,255,0.14)', borderRadius: '16px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                                <Users size={16} color="var(--text-muted)" />
                                <p style={{ fontWeight: 700, fontSize: '0.875rem', margin: 0 }}>Cooperative Hubs</p>
                            </div>
                            <p style={{ fontWeight: 700, fontSize: '0.95rem', margin: 0 }}>Group chat is not available yet.</p>
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.6 }}>
                                Regional hubs for pooling transport and sharing local prices haven&rsquo;t been built. There are no other members
                                posting here right now — when hubs launch, they&rsquo;ll appear in this list.
                            </p>
                        </div>

                        {/* Customer records from real orders */}
                        <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                                <Users size={16} color="var(--primary-color)" />
                                <p style={{ fontWeight: 700, fontSize: '0.875rem', margin: 0 }}>Manage Customers</p>
                            </div>
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.6 }}>
                                View buyer profiles and purchase history built only from orders placed on your listings — search by name, business or region.
                            </p>
                            <button
                                onClick={() => setActiveTab('CUSTOMERS')}
                                style={{ marginTop: '0.5rem', padding: '0.7rem 1rem', borderRadius: '10px', border: 'none', background: 'var(--primary-color)', color: '#fff', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer', width: '100%' }}
                            >
                                Manage Customers
                            </button>
                        </div>
                    </div>
                )}

                {/* ───── CUSTOMERS ───── */}
                {activeTab === 'CUSTOMERS' && <FarmerCustomers />}

                {/* ───── PROFILE ───── */}
                {activeTab === 'PROFILE' && (
                    <div className="animate-fade-in" style={{ maxWidth: 760 }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
                            <div>
                                <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: '0 0 0.25rem' }}>Farm Profile &amp; Verification</h2>
                                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: 0 }}>This is what buyers and logistics see about you.</p>
                            </div>
                            <span style={{ padding: '5px 14px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700, background: user?.isVerified ? 'rgba(16,185,129,0.1)' : 'rgba(245,158,11,0.1)', color: user?.isVerified ? '#10b981' : '#f59e0b', border: `1px solid ${user?.isVerified ? 'rgba(16,185,129,0.3)' : 'rgba(245,158,11,0.3)'}`, flexShrink: 0 }}>
                                {user?.isVerified ? '✓ KYC Verified' : '⏳ Pending Verification'}
                            </span>
                        </div>

                        <form onSubmit={handleSaveProfile} style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

                            {/* ── Avatar upload ── */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', paddingBottom: '1.25rem', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
                                <div style={{ position: 'relative', flexShrink: 0 }}>
                                    <div style={{ width: 80, height: 80, borderRadius: '50%', overflow: 'hidden', background: 'linear-gradient(135deg,#10b981,#059669)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem', fontWeight: 800, color: '#fff', border: '3px solid rgba(16,185,129,0.3)' }}>
                                        {user?.avatarUrl
                                            ? <img src={user.avatarUrl} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                            : (user?.name?.charAt(0).toUpperCase() || 'F')
                                        }
                                    </div>
                                    {avatarUploading && (
                                        <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            <RefreshCw size={18} color="#fff" className="animate-spin" />
                                        </div>
                                    )}
                                </div>
                                <div>
                                    <p style={{ fontWeight: 600, fontSize: '0.875rem', margin: '0 0 0.25rem' }}>Profile Picture</p>
                                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '0 0 0.75rem' }}>JPG, PNG or WebP · Max 5 MB · Cropped to a square</p>
                                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.45rem 1rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.15)', background: 'rgba(255,255,255,0.04)', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-main)', transition: 'background 0.15s' }}
                                        onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.08)')}
                                        onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.04)')}
                                    >
                                        {avatarUploading ? 'Uploading...' : '↑ Upload Photo'}
                                        <input type="file" accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }} onChange={handleAvatarChange} disabled={avatarUploading} title="Upload profile picture" />
                                    </label>
                                </div>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: '1rem' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                    <label htmlFor="pf-name" style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>Farm / Cooperative Name *</label>
                                    <input id="pf-name" type="text" className="input-field" value={profileData.farmName} onChange={e => setProfileData({ ...profileData, farmName: e.target.value })} placeholder="e.g. Abena Farms Ltd" required style={{ padding: '10px 14px', fontSize: '0.9rem' }} />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                    <label htmlFor="pf-phone" style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>Phone (MoMo / WhatsApp) *</label>
                                    <input id="pf-phone" type="tel" className="input-field" value={profileData.phone} onChange={e => setProfileData({ ...profileData, phone: e.target.value })} placeholder="024 123 4567" style={{ padding: '10px 14px', fontSize: '0.9rem' }} />
                                </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: '1rem' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                    <label htmlFor="pf-type" style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>Farmer Type</label>
                                    <select id="pf-type" className="input-field" value={profileData.farmType} onChange={e => setProfileData({ ...profileData, farmType: e.target.value })} style={{ padding: '10px 14px', fontSize: '0.9rem' }}>
                                        <option value="INDIVIDUAL">Individual</option>
                                        <option value="COOPERATIVE">Cooperative</option>
                                        <option value="AGRIBUSINESS">Agribusiness</option>
                                    </select>
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                    <label htmlFor="pf-exp" style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>Years of Experience</label>
                                    <input id="pf-exp" type="number" min="0" max="100" className="input-field" value={profileData.experienceYears} onChange={e => setProfileData({ ...profileData, experienceYears: e.target.value })} placeholder="e.g. 10" style={{ padding: '10px 14px', fontSize: '0.9rem' }} />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                    <label htmlFor="pf-products" style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>Primary Products *</label>
                                    <input id="pf-products" type="text" className="input-field" value={profileData.primaryProducts} onChange={e => setProfileData({ ...profileData, primaryProducts: e.target.value })} placeholder="Maize, Tomatoes" style={{ padding: '10px 14px', fontSize: '0.9rem' }} />
                                </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: '1rem' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                    <label htmlFor="pf-size" style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>Farm Size</label>
                                    <input id="pf-size" type="number" min="0" step="0.1" className="input-field" value={profileData.farmSize} onChange={e => setProfileData({ ...profileData, farmSize: e.target.value })} placeholder="e.g. 5" style={{ padding: '10px 14px', fontSize: '0.9rem' }} />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                    <label htmlFor="pf-unit" style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>Unit</label>
                                    <select id="pf-unit" className="input-field" value={profileData.farmSizeUnit} onChange={e => setProfileData({ ...profileData, farmSizeUnit: e.target.value })} style={{ padding: '10px 14px', fontSize: '0.9rem' }}>
                                        <option value="ACRES">Acres</option>
                                        <option value="HECTARES">Hectares</option>
                                    </select>
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                    <label htmlFor="pf-region" style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>Region *</label>
                                    <select id="pf-region" className="input-field" value={profileData.region} onChange={e => setProfileData({ ...profileData, region: e.target.value })} style={{ padding: '10px 14px', fontSize: '0.9rem' }}>
                                        <option value="">Select region</option>
                                        {['Greater Accra','Ashanti','Western','Western North','Central','Eastern','Volta','Oti','Northern','Savannah','North East','Upper East','Upper West','Bono','Bono East','Ahafo'].map(r => <option key={r} value={r}>{r}</option>)}
                                    </select>
                                </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: '1rem' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                    <label htmlFor="pf-district" style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>District / Town *</label>
                                    <input id="pf-district" type="text" className="input-field" value={profileData.district} onChange={e => setProfileData({ ...profileData, district: e.target.value })} placeholder="e.g. Ejisu" style={{ padding: '10px 14px', fontSize: '0.9rem' }} />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                    <label htmlFor="pf-community" style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>Community / Landmark</label>
                                    <input id="pf-community" type="text" className="input-field" value={profileData.community} onChange={e => setProfileData({ ...profileData, community: e.target.value })} placeholder="Nearby landmark" style={{ padding: '10px 14px', fontSize: '0.9rem' }} />
                                </div>
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                <label htmlFor="pf-pickup" style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>Pickup Location / Instructions</label>
                                <input id="pf-pickup" type="text" className="input-field" value={profileData.pickupLocation} onChange={e => setProfileData({ ...profileData, pickupLocation: e.target.value })} placeholder="Where should buyers/logistics pick up produce?" style={{ padding: '10px 14px', fontSize: '0.9rem' }} />
                            </div>

                            <div style={{ padding: '0.85rem 1rem', borderRadius: '10px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)', fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                                <strong style={{ color: 'var(--text-main)' }}>Next step:</strong> add MoMo payout details and ID documents in the KYC verification flow to unlock full buyer trust and faster payouts.
                            </div>

                            <button type="submit" className="btn-primary" disabled={isSavingProfile} style={{ alignSelf: 'flex-start', padding: '0.65rem 1.75rem', fontSize: '0.9rem' }}>
                                {isSavingProfile ? 'Saving...' : 'Save Profile'}
                            </button>
                        </form>
                    </div>
                )}

            </main>

            {/* ════════════════════════════════════════════════════════════
                PRODUCT MODAL (create / edit)
            ════════════════════════════════════════════════════════════ */}
            {(isModalOpen || isEditModalOpen) && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(6px)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
                    <div style={{ background: '#161c1a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '20px', width: '100%', maxWidth: 540, maxHeight: '90vh', overflowY: 'auto', padding: '2rem', position: 'relative' }} className="animate-fade-in">
                        <button onClick={closeModal} title="Close" style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'rgba(255,255,255,0.05)', border: 'none', cursor: 'pointer', borderRadius: '8px', width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                            <X size={16} />
                        </button>

                        <h2 style={{ fontSize: '1.1rem', fontWeight: 800, margin: '0 0 1.5rem' }}>
                            {isEditModalOpen ? 'Edit Listing' : 'New Product Listing'}
                        </h2>

                        <form onSubmit={isEditModalOpen ? handleUpdateProduct : handleCreateProduct} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {/* Image upload */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>Product Images (max 10) *</label>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '0.5rem', padding: '0.75rem', borderRadius: '12px', border: '1px dashed rgba(255,255,255,0.12)', background: 'rgba(255,255,255,0.02)' }}>
                                    {imageItems.map((item, idx) => (
                                        <div key={item.id} style={{ position: 'relative', aspectRatio: '1', borderRadius: '8px', overflow: 'hidden', border: `2px solid ${idx === 0 ? 'var(--primary-color)' : 'rgba(255,255,255,0.08)'}`, cursor: 'zoom-in' }} onClick={() => setPreviewImage(item.url)}>
                                            <img src={getProxiedUrl(item.url)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                            {idx === 0 && <div style={{ position: 'absolute', top: 2, left: 2, background: 'var(--primary-color)', color: '#fff', fontSize: '0.5rem', fontWeight: 800, padding: '1px 5px', borderRadius: '4px' }}>PRIMARY</div>}
                                            <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '4px', opacity: 0, transition: 'all 0.15s' }}
                                                onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = 'rgba(0,0,0,0.6)'; (e.currentTarget as HTMLDivElement).style.opacity = '1'; }}
                                                onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = 'rgba(0,0,0,0)'; (e.currentTarget as HTMLDivElement).style.opacity = '0'; }}>
                                                <div style={{ display: 'flex', gap: '2px' }}>
                                                    <button type="button" onClick={ev => { ev.stopPropagation(); moveImage(idx, 'up'); }} disabled={idx === 0} style={{ width: 20, height: 20, borderRadius: '4px', border: 'none', background: 'rgba(255,255,255,0.8)', color: '#000', cursor: 'pointer', fontSize: '0.6rem', fontWeight: 800 }}>↑</button>
                                                    <button type="button" onClick={ev => { ev.stopPropagation(); moveImage(idx, 'down'); }} disabled={idx === imageItems.length - 1} style={{ width: 20, height: 20, borderRadius: '4px', border: 'none', background: 'rgba(255,255,255,0.8)', color: '#000', cursor: 'pointer', fontSize: '0.6rem', fontWeight: 800 }}>↓</button>
                                                </div>
                                                <button type="button" onClick={ev => { ev.stopPropagation(); setPrimaryImage(idx); }} style={{ fontSize: '0.5rem', fontWeight: 800, padding: '2px 5px', borderRadius: '4px', border: 'none', background: 'var(--primary-color)', color: '#fff', cursor: 'pointer' }}>⭐ PRIMARY</button>
                                                <button type="button" onClick={ev => { ev.stopPropagation(); setImageItems(imageItems.filter(i => i.id !== item.id)); }} style={{ fontSize: '0.5rem', fontWeight: 800, padding: '2px 5px', borderRadius: '4px', border: 'none', background: '#ef4444', color: '#fff', cursor: 'pointer' }}>REMOVE</button>
                                            </div>
                                        </div>
                                    ))}
                                    {imageItems.length < 10 && (
                                        <label style={{ aspectRatio: '1', borderRadius: '8px', border: '1px dashed rgba(255,255,255,0.15)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', background: 'rgba(255,255,255,0.02)', gap: '4px' }}>
                                            <span style={{ fontSize: '1.4rem', color: 'var(--primary-color)', lineHeight: 1 }}>+</span>
                                            <span style={{ fontSize: '0.55rem', color: 'var(--text-muted)' }}>Add Image</span>
                                            <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" style={{ display: 'none' }} onChange={handleImageChange} title="Upload images" />
                                        </label>
                                    )}
                                </div>
                                <p style={{ fontSize: '0.68rem', color: 'var(--text-muted)', margin: 0 }}>First image is primary. Hover to reorder or remove. Auto-compressed.</p>
                            </div>

                            {/* Video */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                <label htmlFor="ml-video" style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>Product Video (optional)</label>
                                <input id="ml-video" type="file" accept="video/mp4,video/webm,video/quicktime" className="input-field" style={{ padding: '10px 14px', fontSize: '0.85rem' }} onChange={e => e.target.files && setVideoFile(e.target.files[0])} title="Upload video" />
                            </div>

                            {/* Name */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                <label htmlFor="ml-name" style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>Product Name *</label>
                                <input id="ml-name" type="text" required className="input-field" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} placeholder="e.g. Premium White Maize" title="Product name" style={{ padding: '10px 14px', fontSize: '0.9rem' }} />
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                    <label htmlFor="ml-price" style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>Price / MT (GH₵) *</label>
                                    <input id="ml-price" type="number" required min="1" step="0.01" className="input-field" value={formData.price} onChange={e => setFormData({ ...formData, price: e.target.value })} placeholder="e.g. 1250" title="Price" style={{ padding: '10px 14px', fontSize: '0.9rem' }} />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                    <label htmlFor="ml-qty" style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>Available Qty (MT) *</label>
                                    <input id="ml-qty" type="number" required min="1" className="input-field" value={formData.availableQuantity} onChange={e => setFormData({ ...formData, availableQuantity: parseInt(e.target.value) || 0 })} title="Quantity" style={{ padding: '10px 14px', fontSize: '0.9rem' }} />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                    <label htmlFor="ml-min" style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>Min Order (MT) *</label>
                                    <input id="ml-min" type="number" required min="1" max={formData.availableQuantity} className="input-field" value={formData.minOrderQuantity} onChange={e => setFormData({ ...formData, minOrderQuantity: parseInt(e.target.value) || 0 })} title="Min order" style={{ padding: '10px 14px', fontSize: '0.9rem', borderColor: formData.minOrderQuantity > formData.availableQuantity ? '#ef4444' : undefined }} />
                                    {formData.minOrderQuantity > formData.availableQuantity && (
                                        <span style={{ fontSize: '0.68rem', color: '#ef4444' }}>Cannot exceed available quantity ({formData.availableQuantity} MT)</span>
                                    )}
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                    <label htmlFor="ml-harvest" style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>Harvest Date *</label>
                                    <input id="ml-harvest" type="date" required className="input-field" value={formData.harvestDate} onChange={e => setFormData({ ...formData, harvestDate: e.target.value })} title="Harvest date" style={{ padding: '10px 14px', fontSize: '0.9rem' }} />
                                </div>
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                <label htmlFor="ml-desc" style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>Description</label>
                                <textarea id="ml-desc" className="input-field" rows={3} value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} title="Description" style={{ padding: '10px 14px', fontSize: '0.875rem', resize: 'vertical' }} />
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                    <label htmlFor="ml-cat" style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>Category</label>
                                    <select id="ml-cat" className="input-field" value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })} title="Category" style={{ padding: '10px 14px', fontSize: '0.9rem' }}>
                                        {PRODUCT_CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                                    </select>
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                    <label htmlFor="ml-region" style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>Source Region</label>
                                    <select id="ml-region" className="input-field" value={formData.region} onChange={e => setFormData({ ...formData, region: e.target.value })} title="Region" style={{ padding: '10px 14px', fontSize: '0.9rem' }}>
                                        {GHANA_REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
                                    </select>
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                    <label htmlFor="ml-grade" style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>Quality Grade</label>
                                    <select id="ml-grade" className="input-field" value={formData.qualityGrade} onChange={e => setFormData({ ...formData, qualityGrade: e.target.value })} title="Grade" style={{ padding: '10px 14px', fontSize: '0.9rem' }}>
                                        {['Premium','Grade A','Grade B','Standard'].map(g => <option key={g} value={g}>{g}</option>)}
                                    </select>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', paddingTop: '1.5rem' }}>
                                    <label htmlFor="ml-organic" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.875rem' }}>
                                        <input id="ml-organic" type="checkbox" checked={formData.isOrganic} onChange={e => setFormData({ ...formData, isOrganic: e.target.checked })} style={{ width: 16, height: 16, accentColor: 'var(--primary-color)' }} title="Certified organic" />
                                        Certified Organic
                                    </label>
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                                <button type="button" className="btn-outline" style={{ flex: 1, fontSize: '0.9rem' }} onClick={closeModal}>Cancel</button>
                                <button type="submit" className="btn-primary" style={{ flex: 1, fontSize: '0.9rem' }} disabled={isSubmitting}>
                                    {isSubmitting ? 'Saving...' : isEditModalOpen ? 'Update Listing' : 'Publish Listing'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Image lightbox */}
            {previewImage && (
                <div onClick={() => setPreviewImage(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.9)', backdropFilter: 'blur(12px)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'zoom-out' }} className="animate-fade-in">
                    <button onClick={() => setPreviewImage(null)} title="Close" style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: 'rgba(255,255,255,0.1)', border: 'none', cursor: 'pointer', borderRadius: '10px', width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
                        <X size={20} />
                    </button>
                    <img src={getProxiedUrl(previewImage)} alt="Preview" style={{ maxWidth: '90vw', maxHeight: '90vh', borderRadius: '12px', objectFit: 'contain' }} onClick={e => e.stopPropagation()} />
                </div>
            )}
        </div>
    );
}
