/* eslint-disable @next/next/no-img-element */
'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import {
    ShoppingCart, Leaf, ChevronLeft, ChevronRight, Store, ShieldCheck, MapPin,
    Truck, AlertCircle, Star, Package, Calendar,
    Award, Tag, Sprout, BarChart2, MessageSquare, ArrowUpRight,
    CheckCircle, Clock, Layers, ZoomIn, Info, Thermometer, Droplets,
    UtensilsCrossed, FlameKindling, Heart, ClipboardList, UserCheck,
    Zap, Timer,
} from 'lucide-react';
import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { useCartStore } from '@/lib/cartStore';
import { useWishlistStore } from '@/lib/wishlistStore';
import { GHANA_REGIONS } from '@/lib/ghanaRegions';
import { formatCategory } from '@/lib/productCategories';
import { CategoryIllustration, CropIllustration } from '@/components/AgriIllustrations';
import ProductReviews, { type ReviewSummary } from '@/components/ProductReviews';
import toast, { Toaster } from 'react-hot-toast';
import Link from 'next/link';

/* ── flash sale countdown ── */
function useCountdown(endsAt: string | null | undefined): string {
    const [label, setLabel] = useState('');
    useEffect(() => {
        if (!endsAt) { setLabel(''); return; }
        const tick = () => {
            const diff = new Date(endsAt).getTime() - Date.now();
            if (diff <= 0) { setLabel('Expired'); return; }
            const h = Math.floor(diff / 3_600_000);
            const m = Math.floor((diff % 3_600_000) / 60_000);
            const s = Math.floor((diff % 60_000) / 1_000);
            setLabel(h > 0
                ? `${h}h ${String(m).padStart(2, '0')}m left`
                : `${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s left`
            );
        };
        tick();
        const id = setInterval(tick, 1_000);
        return () => clearInterval(id);
    }, [endsAt]);
    return label;
}

function FlashBanner({ endsAt }: { endsAt: string }) {
    const countdown = useCountdown(endsAt);
    if (!countdown || countdown === 'Expired') return null;
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '7px 12px', borderRadius: '9px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', marginBottom: '1rem' }}>
            <Zap size={14} color="#f87171" />
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#fca5a5' }}>Flash Sale</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', marginLeft: 'auto', fontSize: '0.72rem', color: '#fca5a5' }}>
                <Timer size={11} /> {countdown}
            </span>
        </div>
    );
}

const LOGISTICS_PARTNERS = [
    { value: 'FarmLink Fleet',          label: 'FarmLink Fleet',          detail: 'Door delivery',     rate: 1.2 },
    { value: 'Third-Party Transporter', label: 'Third-Party Transporter', detail: 'Courier delivery',  rate: 0.9 },
    { value: 'Self-Pickup',             label: 'Self-Pickup',             detail: 'Collect at farm',   rate: 0   },
] as const;

type LogisticsPartner = typeof LOGISTICS_PARTNERS[number]['value'];

function estimateDeliveryCost(productRegion: string, deliveryRegion: string, partner: LogisticsPartner, quantity: number): number {
    const p = LOGISTICS_PARTNERS.find(x => x.value === partner);
    if (!p || p.rate === 0) return 0;
    const sameRegion = productRegion.trim().toLowerCase() === deliveryRegion.trim().toLowerCase();
    return Math.round((sameRegion ? 50 : 150) * quantity * p.rate * 100) / 100;
}

const formatLabel = (value?: string) =>
    value ? value.charAt(0).toUpperCase() + value.slice(1).toLowerCase() : '';

interface CropInfo {
    tagline: string;
    nutrition: { label: string; value: string }[];
    uses: string[];
    storage: string;
    handling: string;
    season: string;
    funFact: string;
}

const CROP_KNOWLEDGE: Record<string, CropInfo> = {
    yam: {
        tagline: "Ghana's most traded root crop — energy-dense, versatile, and culturally iconic.",
        nutrition: [
            { label: 'Carbohydrates', value: '~27g / 100g' },
            { label: 'Dietary Fibre', value: '~4g / 100g' },
            { label: 'Potassium',     value: '~816mg / 100g' },
            { label: 'Vitamin C',     value: '~17mg / 100g' },
            { label: 'Protein',       value: '~1.5g / 100g' },
        ],
        uses: ['Fufu', 'Yam chips / crisps', 'Boiled & fried yam', 'Yam porridge', 'Pounded yam', 'Flour for export'],
        storage: 'Store in a cool, dry, well-ventilated area (15–20°C). Avoid direct sunlight and damp floors. Properly cured yam lasts 4–6 months.',
        handling: 'Handle carefully to avoid bruising — damaged tubers rot quickly. Grade and inspect before dispatch. Peel only before cooking.',
        season: 'Main harvest: June–August. Minor season: November–December. Cured tubers keep for months in cool, ventilated storage.',
        funFact: "Ghana is among the world's top 5 yam producers. The Yam Festival (Homowo/Odwira) celebrates the harvest as a cultural cornerstone.",
    },
    cassava: {
        tagline: 'Drought-resistant starch powerhouse — the backbone of West African food security.',
        nutrition: [
            { label: 'Carbohydrates', value: '~38g / 100g' },
            { label: 'Dietary Fibre', value: '~1.8g / 100g' },
            { label: 'Calcium',       value: '~16mg / 100g' },
            { label: 'Vitamin C',     value: '~20mg / 100g' },
        ],
        uses: ['Fufu', 'Gari (fermented)', 'Kokonte', 'Starch for industry', 'Animal feed', 'Ethanol production'],
        storage: 'Fresh cassava perishes within 2–3 days. Process into gari or dry chips for long-term storage. Waxed tubers extend shelf life up to 1 month.',
        handling: 'Harvest carefully to prevent bruising. Remove excess soil before transport. Keep cool and moist in transit.',
        season: 'Planted year-round; harvest at 9–24 months. No strict season — a major advantage over other staples.',
        funFact: 'Cassava is the third-largest source of food carbohydrates in the tropics, after rice and maize.',
    },
    maize: {
        tagline: "Ghana's number-one cereal crop — feeds families, fuels industry, and drives trade.",
        nutrition: [
            { label: 'Carbohydrates', value: '~74g / 100g (dry)' },
            { label: 'Protein',       value: '~9g / 100g' },
            { label: 'Fibre',         value: '~7g / 100g' },
            { label: 'Iron',          value: '~2.7mg / 100g' },
        ],
        uses: ['Kenkey', 'Banku', 'Porridge (koko)', 'Animal feed', 'Starch & glucose syrups', 'Poultry & livestock industry'],
        storage: 'Dry to <13% moisture before storage. Use hermetic bags or metal silos to prevent weevil damage. Properly stored grain lasts 12+ months.',
        handling: 'Thresh carefully to avoid grain damage. Sun-dry immediately after harvest. Treat with approved grain protectants for long-term storage.',
        season: 'Major season: March–July. Minor season: August–November (bimodal in southern Ghana).',
        funFact: 'Ghana produces over 2 million MT of maize annually. Northern Ghana accounts for the majority of commercial production.',
    },
    tomato: {
        tagline: 'The most commercially traded vegetable in Ghana — fresh, paste, or preserved.',
        nutrition: [
            { label: 'Vitamin C',  value: '~14mg / 100g' },
            { label: 'Lycopene',   value: '~2.6mg / 100g' },
            { label: 'Potassium',  value: '~237mg / 100g' },
            { label: 'Calories',   value: '~18 kcal / 100g' },
        ],
        uses: ['Fresh market', 'Tomato paste processing', 'Stew base', 'Salads', 'Canning & export', 'Sun-drying'],
        storage: 'Store unripe tomatoes at room temperature. Ripe tomatoes last 3–5 days at room temp or up to 2 weeks refrigerated. Never freeze fresh.',
        handling: 'Harvest at breaker or pink stage for transport. Use padded crates to avoid bruising. Cool chain is critical for export-grade produce.',
        season: 'Main season: November–March (dry season, Brong Ahafo / Upper East). Year-round with irrigation.',
        funFact: 'Ghana imports significant volumes of tomato paste due to post-harvest losses — an opportunity for local processing investment.',
    },
    plantain: {
        tagline: 'A West African staple eaten at every stage of ripeness — green to overripe.',
        nutrition: [
            { label: 'Carbohydrates', value: '~31g / 100g' },
            { label: 'Potassium',     value: '~499mg / 100g' },
            { label: 'Vitamin B6',    value: '~0.3mg / 100g' },
            { label: 'Fibre',         value: '~2.3g / 100g' },
        ],
        uses: ['Kelewele (spiced fried)', 'Boiled plantain', 'Chips (crisps)', 'Fufu substitute', 'Drying & flour', 'Baby food'],
        storage: 'Green plantains ripen at room temperature in 5–7 days. Ripe plantains can be refrigerated for 1–2 weeks. Freeze peeled overripe for later use.',
        handling: 'Harvest in full green stage for transport. Handle bunches carefully to avoid latex staining and bruising. Separate hands for retail.',
        season: 'Available year-round. Peak supply: June–September in Ashanti and Brong Ahafo.',
        funFact: 'Plantain is distinct from banana — it must be cooked before eating and has a starchier, less sweet profile when unripe.',
    },
    pepper: {
        tagline: 'The spice engine of Ghanaian cuisine — fresh, dried, or ground into powder.',
        nutrition: [
            { label: 'Vitamin C',  value: '~144mg / 100g' },
            { label: 'Capsaicin',  value: 'High (varies by cultivar)' },
            { label: 'Vitamin A',  value: '~952 IU / 100g' },
            { label: 'Calories',   value: '~40 kcal / 100g' },
        ],
        uses: ['Stew & soups', 'Shito (black pepper sauce)', 'Dried & ground powder', 'Hot sauce', 'Export — Europe & diaspora markets'],
        storage: 'Fresh peppers last 2–3 weeks refrigerated. Dry immediately after harvest for 6-month+ shelf life. Store dried in airtight containers.',
        handling: 'Harvest when fully coloured. Sort and grade before sale. Wear gloves when handling large quantities of hot varieties.',
        season: 'Year-round with irrigation. Dry season (Nov–Feb) produces the most concentrated capsaicin.',
        funFact: "Shito — Ghana's beloved black pepper sauce — is now exported globally and has a loyal diaspora market in the UK, US, and Canada.",
    },
    onion: {
        tagline: 'Essential for every Ghanaian kitchen — high demand, strong margins for bulk traders.',
        nutrition: [
            { label: 'Quercetin',         value: 'Rich source' },
            { label: 'Vitamin C',         value: '~7mg / 100g' },
            { label: 'Fibre',             value: '~1.7g / 100g' },
            { label: 'Sulphur compounds', value: 'Antibacterial benefits' },
        ],
        uses: ['Cooking base (stew, soups)', 'Salads', 'Pickling', 'Dehydrated flakes', 'Processed condiments'],
        storage: 'Store in a cool, dry, well-ventilated mesh bag. Never store with potatoes. Cured onions last 1–8 months depending on variety.',
        handling: 'Cure for 2–4 weeks after harvest to toughen skins. Avoid bruising during transport. Grade by size for premium markets.',
        season: 'Main production: Upper East & Upper West Ghana, November–February. Some year-round production in Brong Ahafo.',
        funFact: 'Ghana imports large volumes of onions from Burkina Faso and Niger, creating a price opportunity for locally grown bulbs.',
    },
};

function getCropInfo(productName: string): { key: string; info: CropInfo } | null {
    const name = productName.toLowerCase();
    for (const [key, info] of Object.entries(CROP_KNOWLEDGE)) {
        if (name.includes(key)) return { key, info };
    }
    return null;
}

export default function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const [product, setProduct] = useState<any>(null); // eslint-disable-line @typescript-eslint/no-explicit-any
    const [related, setRelated] = useState<any[]>([]); // eslint-disable-line @typescript-eslint/no-explicit-any
    const [notFound, setNotFound] = useState(false);
    const [quantity, setQuantity] = useState(1);
    const [isLoading, setIsLoading] = useState(true);
    const [deliveryRegion, setDeliveryRegion] = useState('Greater Accra');
    const [logisticsPartner, setLogisticsPartner] = useState<LogisticsPartner>('FarmLink Fleet');
    const [activeImageIndex, setActiveImageIndex] = useState(0);
    const [previewImage, setPreviewImage] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<'details' | 'crop' | 'farmer' | 'reviews'>('details');
    const [reviewSummary, setReviewSummary] = useState<ReviewSummary | null>(null);

    const { isAuthenticated, user } = useAuthStore();
    const wishlist = useWishlistStore((state) => state.productIds);
    const toggleWishlistStore = useWishlistStore((state) => state.toggleWishlist);
    const addCartItem = useCartStore((state) => state.addItem);
    const openCartDrawer = useCartStore((state) => state.openDrawer);
    const router = useRouter();

    const getProxiedUrl = (url?: string) => {
        if (!url) return '';
        return url.replace('https://res.cloudinary.com', '/media');
    };

    const fetchRelated = async (category: string, excludeId: string) => {
        try {
            const res = await api.get(`/products?category=${category}&limit=6`);
            const items = Array.isArray(res.data) ? res.data.filter((p: any) => p.id !== excludeId).slice(0, 4) : []; // eslint-disable-line @typescript-eslint/no-explicit-any
            setRelated(items);
        } catch { /* silent */ }
    };

    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            try {
                const res = await api.get(`/products/${id}`);
                if (cancelled) return;
                const p = res.data;
                setProduct(p);
                setActiveImageIndex(0);
                setActiveTab('details');
                if (p?.minOrderQuantity) setQuantity(p.minOrderQuantity);
                void fetchRelated(p.category, p.id);
            } catch (err: any) { // eslint-disable-line @typescript-eslint/no-explicit-any
                if (cancelled) return;
                if (err?.response?.status === 404) setNotFound(true);
                else { toast.error('Failed to load product'); router.push('/marketplace'); }
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        };
        void load();
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    const toggleWishlist = async () => {
        const result = await toggleWishlistStore(id, isAuthenticated);
        if (result === 'error') {
            toast.error('Failed to sync wishlist');
        } else if (result === 'added') {
            toast.success(isAuthenticated ? 'Saved to synced wishlist' : 'Saved to browser wishlist');
        } else {
            toast.success('Removed from wishlist');
        }
    };

    const deliveryCost = product ? estimateDeliveryCost(product.region || 'Greater Accra', deliveryRegion, logisticsPartner, quantity) : 0;
    const totalCost = product ? Math.round((quantity * product.price + deliveryCost) * 100) / 100 : 0;

    const goToCheckout = () => {
        if (!isAuthenticated) { toast.error('Please login to place an order'); router.push('/login'); return; }
        if (user?.role !== 'CUSTOMER') { toast.error('Only buyer accounts can place orders'); return; }
        const minQty = product?.minOrderQuantity || 1;
        const maxQty = product?.availableQuantity || 0;
        if (quantity < minQty) { toast.error(`Minimum order is ${minQty} MT`); return; }
        if (quantity > maxQty) { toast.error(`Only ${maxQty} MT available`); return; }
        const query = new URLSearchParams({
            quantity: String(quantity),
            deliveryRegion,
            logisticsPartner,
        });
        router.push(`/checkout/${product.id}?${query.toString()}`);
    };

    if (isLoading) return (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '8rem', gap: '1rem' }}>
            <Leaf size={32} color="var(--primary-color)" className="animate-spin" />
            <span style={{ color: 'var(--text-muted)' }}>Loading product...</span>
        </div>
    );

    if (notFound) return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '6rem 2rem', gap: '1.5rem', textAlign: 'center' }}>
            <AlertCircle size={48} color="var(--text-muted)" />
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-main)' }}>Product not found</h2>
            <p style={{ color: 'var(--text-muted)' }}>This listing may have been removed or sold out.</p>
            <Link href="/marketplace" className="btn-primary" style={{ padding: '10px 24px' }}>Back to Marketplace</Link>
        </div>
    );

    if (!product) return null;

    const farmer = product.farmer || {};
    const certifications: string[] = Array.isArray(farmer.certifications) ? farmer.certifications : [];
    const selectedPartner = LOGISTICS_PARTNERS.find(p => p.value === logisticsPartner)!;
    const crop = getCropInfo(product.name);
    const cropInfo = crop?.info ?? null;
    const tabs = [
        { id: 'details' as const, label: 'Product Details', icon: <ClipboardList size={14} /> },
        ...(crop ? [{ id: 'crop' as const, label: `About ${formatLabel(crop.key)}`, icon: <CropIllustration crop={crop.key} size={16} /> }] : []),
        { id: 'farmer' as const, label: 'Farmer Profile', icon: <UserCheck size={14} /> },
        { id: 'reviews' as const, label: reviewSummary?.totalReviews ? `Reviews (${reviewSummary.totalReviews})` : 'Reviews', icon: <MessageSquare size={14} /> },
    ];
    const isWishlisted = wishlist.includes(id);

    return (
        <div style={{ padding: '2rem clamp(1.5rem, 5vw, 6rem) 4rem', maxWidth: '1400px', margin: '0 auto', width: '100%' }}>
            <Toaster position="top-right" toastOptions={{ style: { background: '#1e2522', color: '#fff' } }} />

            {/* BREADCRUMB */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1.5rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                <Link href="/marketplace" style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-muted)', transition: 'color 0.2s' }}
                    onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-main)')}
                    onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-muted)')}>
                    <ChevronLeft size={15} /> Marketplace
                </Link>
                <span>/</span>
                <span>{formatCategory(product.category)}</span>
                <span>/</span>
                <span style={{ color: 'var(--primary-color)' }}>{product.name}</span>
            </div>

            <div className="product-detail-grid">

                {/* LEFT COLUMN */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

                    {/* IMAGE GALLERY */}
                    <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
                        <div style={{ position: 'relative', height: '420px', background: 'rgba(0,0,0,0.3)' }}>
                            {product.imageUrls?.length > 0 ? (
                                <>
                                    <img src={getProxiedUrl(product.imageUrls[activeImageIndex])} alt={product.name}
                                        style={{ width: '100%', height: '100%', objectFit: 'cover', cursor: 'zoom-in' }}
                                        onClick={() => setPreviewImage(product.imageUrls[activeImageIndex])} />
                                    {product.imageUrls.length > 1 && (
                                        <>
                                            <button onClick={() => setActiveImageIndex(i => (i - 1 + product.imageUrls.length) % product.imageUrls.length)}
                                                style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', width: '36px', height: '36px', borderRadius: '50%', background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.15)', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                <ChevronLeft size={18} />
                                            </button>
                                            <button onClick={() => setActiveImageIndex(i => (i + 1) % product.imageUrls.length)}
                                                style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', width: '36px', height: '36px', borderRadius: '50%', background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.15)', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                <ChevronRight size={18} />
                                            </button>
                                            <div style={{ position: 'absolute', bottom: '12px', left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: '6px' }}>
                                                {product.imageUrls.map((_: string, i: number) => (
                                                    <button key={i} onClick={() => setActiveImageIndex(i)}
                                                        style={{ width: activeImageIndex === i ? '20px' : '7px', height: '7px', borderRadius: '999px', background: activeImageIndex === i ? 'var(--primary-color)' : 'rgba(255,255,255,0.4)', border: 'none', padding: 0, cursor: 'pointer', transition: 'all 0.2s' }} />
                                                ))}
                                            </div>
                                        </>
                                    )}
                                    <div style={{ position: 'absolute', bottom: '12px', right: '12px', display: 'flex', alignItems: 'center', gap: '5px', background: 'rgba(0,0,0,0.5)', color: 'rgba(255,255,255,0.6)', fontSize: '0.72rem', padding: '4px 10px', borderRadius: '20px', pointerEvents: 'none' }}>
                                        <ZoomIn size={11} /> Click to zoom
                                    </div>
                                </>
                            ) : (
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                                    {crop ? (
                                        <CropIllustration crop={crop.key} size={96} />
                                    ) : (
                                        <CategoryIllustration category={product.category} size={96} />
                                    )}
                                </div>
                            )}
                            <div style={{ position: 'absolute', top: '1rem', left: '1rem', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                {product.isOrganic && <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '5px 12px', background: '#10b981', color: '#fff', fontSize: '0.72rem', fontWeight: 700, borderRadius: '6px', textTransform: 'uppercase' }}><Leaf size={12} /> Organic</span>}
                                {product.qualityGrade && <span style={{ padding: '5px 12px', background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(8px)', color: '#fff', fontSize: '0.72rem', fontWeight: 600, borderRadius: '6px', border: '1px solid rgba(255,255,255,0.12)' }}>{product.qualityGrade} Grade</span>}
                                {product.isSoldOut && <span style={{ padding: '5px 12px', background: 'rgba(239,68,68,0.85)', color: '#fff', fontSize: '0.72rem', fontWeight: 700, borderRadius: '6px' }}>Sold Out</span>}
                            </div>
                        </div>

                        {product.imageUrls?.length > 1 && (
                            <div style={{ display: 'flex', gap: '8px', padding: '10px 12px', overflowX: 'auto', background: 'rgba(0,0,0,0.25)' }}>
                                {product.imageUrls.map((url: string, idx: number) => (
                                    <button key={idx} onClick={() => setActiveImageIndex(idx)}
                                        style={{ width: '68px', height: '68px', borderRadius: '8px', overflow: 'hidden', border: activeImageIndex === idx ? '2px solid var(--primary-color)' : '2px solid rgba(255,255,255,0.08)', padding: 0, cursor: 'pointer', flexShrink: 0, opacity: activeImageIndex === idx ? 1 : 0.6, transition: 'all 0.2s' }}>
                                        <img src={getProxiedUrl(url)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                    </button>
                                ))}
                            </div>
                        )}

                        {product.videoUrl && (
                            <div style={{ padding: '0 1rem 1rem' }}>
                                <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 700, margin: '0.75rem 0 0.5rem' }}>Product Video</p>
                                <video src={getProxiedUrl(product.videoUrl)} controls style={{ width: '100%', borderRadius: '8px', display: 'block', border: '1px solid rgba(255,255,255,0.08)' }} poster={getProxiedUrl(product.imageUrls?.[0])} />
                            </div>
                        )}
                    </div>

                    {/* TABS */}
                    <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
                        <div style={{ display: 'flex', borderBottom: '1px solid var(--border-color)', overflowX: 'auto' }}>
                            {tabs.map(tab => (
                                <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                                    style={{ flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '14px 8px', background: 'none', border: 'none', borderBottom: activeTab === tab.id ? '2px solid var(--primary-color)' : '2px solid transparent', color: activeTab === tab.id ? 'var(--primary-color)' : 'var(--text-muted)', fontWeight: 600, fontSize: '0.82rem', cursor: 'pointer', fontFamily: 'inherit', transition: 'color 0.2s', marginBottom: '-1px', whiteSpace: 'nowrap' }}>
                                    {tab.icon}
                                    <span>{tab.label}</span>
                                </button>
                            ))}
                        </div>

                        <div style={{ padding: '1.5rem' }}>
                            {activeTab === 'details' && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                    {product.description && (
                                        <div>
                                            <p style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.5rem' }}>About this Listing</p>
                                            <p style={{ color: 'var(--text-main)', lineHeight: 1.75, fontSize: '0.95rem' }}>{product.description}</p>
                                        </div>
                                    )}
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: '0.75rem' }}>
                                        {[
                                            { icon: <Tag size={14} />,      label: 'Category',      value: <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><CategoryIllustration category={product.category} size={18} /> {formatCategory(product.category)}</span> },
                                            { icon: <MapPin size={14} />,   label: 'Source Region', value: product.region || '—' },
                                            { icon: <Package size={14} />,  label: 'Available',     value: `${product.availableQuantity} MT` },
                                            { icon: <Layers size={14} />,   label: 'Min Order',     value: `${product.minOrderQuantity} MT` },
                                            { icon: <Award size={14} />,    label: 'Quality Grade', value: product.qualityGrade || 'Standard' },
                                            { icon: <Calendar size={14} />, label: 'Harvest Date',  value: product.harvestDate ? new Date(product.harvestDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—' },
                                            { icon: <Sprout size={14} />,   label: 'Organic',       value: product.isOrganic ? 'Yes' : 'No' },
                                            { icon: <Clock size={14} />,    label: 'Listed',        value: new Date(product.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) },
                                        ].map((spec, i) => (
                                            <div key={i} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', borderRadius: '10px', padding: '12px 14px' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                                                    <span style={{ color: 'var(--primary-color)' }}>{spec.icon}</span>
                                                    <span style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)' }}>{spec.label}</span>
                                                </div>
                                                <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-main)' }}>{spec.value}</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {activeTab === 'crop' && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                    {cropInfo ? (
                                        <>
                                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', padding: '14px', background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: '10px' }}>
                                                <CropIllustration crop={crop?.key || product.name} size={36} />
                                                <p style={{ color: 'var(--text-main)', lineHeight: 1.65, fontSize: '0.95rem', margin: 0 }}>{cropInfo.tagline}</p>
                                            </div>
                                            <div>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '0.75rem' }}>
                                                    <FlameKindling size={15} color="var(--accent-color)" />
                                                    <p style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', margin: 0 }}>Nutritional Profile</p>
                                                </div>
                                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '0.6rem' }}>
                                                    {cropInfo.nutrition.map((n, i) => (
                                                        <div key={i} style={{ background: 'rgba(251,191,36,0.06)', border: '1px solid rgba(251,191,36,0.15)', borderRadius: '8px', padding: '10px 12px' }}>
                                                            <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '2px' }}>{n.label}</div>
                                                            <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--accent-color)' }}>{n.value}</div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                            <div>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '0.75rem' }}>
                                                    <UtensilsCrossed size={15} color="var(--primary-color)" />
                                                    <p style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', margin: 0 }}>Common Uses & Applications</p>
                                                </div>
                                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                                    {cropInfo.uses.map((use, i) => (
                                                        <span key={i} style={{ padding: '5px 12px', background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: '20px', fontSize: '0.8rem', color: 'var(--primary-color)', fontWeight: 500 }}>{use}</span>
                                                    ))}
                                                </div>
                                            </div>
                                            <div className="product-crop-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                                                {[
                                                    { icon: <Thermometer size={15} />, label: 'Storage',              text: cropInfo.storage,  color: '#3b82f6' },
                                                    { icon: <Droplets size={15} />,    label: 'Handling & Transport', text: cropInfo.handling, color: '#06b6d4' },
                                                    { icon: <Calendar size={15} />,    label: 'Season & Availability',text: cropInfo.season,   color: '#10b981' },
                                                    { icon: <Info size={15} />,         label: 'Did You Know?',        text: cropInfo.funFact,  color: '#f59e0b' },
                                                ].map((item, i) => (
                                                    <div key={i} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', borderRadius: '10px', padding: '14px' }}>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px', color: item.color }}>
                                                            {item.icon}
                                                            <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{item.label}</span>
                                                        </div>
                                                        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.65, margin: 0 }}>{item.text}</p>
                                                    </div>
                                                ))}
                                            </div>
                                        </>
                                    ) : (
                                        <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                                            <Leaf size={32} style={{ marginBottom: '0.75rem', opacity: 0.3 }} />
                                            <p>Detailed crop information not yet available for this product.</p>
                                        </div>
                                    )}
                                </div>
                            )}

                            {activeTab === 'farmer' && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                        <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'linear-gradient(135deg, var(--primary-color), var(--secondary-color))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem', fontWeight: 800, color: '#0d1110', flexShrink: 0 }}>
                                            {farmer.name?.charAt(0) || 'F'}
                                        </div>
                                        <div style={{ flex: 1 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <span style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-main)' }}>{farmer.name || 'Unknown Farmer'}</span>
                                                {farmer.isVerified && <ShieldCheck size={16} color="var(--primary-color)" />}
                                            </div>
                                            {farmer.farmName && <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: 0 }}>{farmer.farmName}</p>}
                                            {farmer.district && <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', margin: 0 }}><MapPin size={11} style={{ display: 'inline', marginRight: '3px' }} />{farmer.district}</p>}
                                        </div>
                                        {farmer.id && (
                                            <Link href={`/farmers/${farmer.id}`} style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.8rem', color: 'var(--primary-color)', fontWeight: 600, padding: '7px 12px', border: '1px solid rgba(16,185,129,0.3)', borderRadius: '8px', textDecoration: 'none' }}>
                                                View Profile <ArrowUpRight size={13} />
                                            </Link>
                                        )}
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
                                        {[
                                            { icon: <Star size={14} />,     label: 'Rating',       value: farmer.rating && farmer.rating > 0 ? `${farmer.rating.toFixed(1)} / 5` : 'No ratings' },
                                            { icon: <BarChart2 size={14} />, label: 'Total Sales',  value: farmer.totalSales ? farmer.totalSales.toLocaleString() : 'No sales yet' },
                                            { icon: <Store size={14} />,    label: 'Member Since', value: farmer.createdAt ? new Date(farmer.createdAt).getFullYear().toString() : '—' },
                                        ].map((stat, i) => (
                                            <div key={i} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
                                                <div style={{ color: 'var(--primary-color)', display: 'flex', justifyContent: 'center', marginBottom: '4px' }}>{stat.icon}</div>
                                                <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)' }}>{stat.value}</div>
                                                <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{stat.label}</div>
                                            </div>
                                        ))}
                                    </div>
                                    {certifications.length > 0 && (
                                        <div>
                                            <p style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.5rem' }}>Certifications</p>
                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                                {certifications.map((cert: string, i: number) => (
                                                    <span key={i} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '5px 12px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)', borderRadius: '20px', fontSize: '0.78rem', color: 'var(--primary-color)', fontWeight: 600 }}>
                                                        <CheckCircle size={11} /> {cert}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    {farmer.bio && (
                                        <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', borderRadius: '10px', padding: '1rem' }}>
                                            <p style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.4rem' }}>About the Farmer</p>
                                            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.65, margin: 0 }}>{farmer.bio}</p>
                                        </div>
                                    )}
                                    <button onClick={() => router.push(`/messages?productId=${product.id}${farmer.id ? `&supplierId=${farmer.id}` : ''}`)}
                                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '12px', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--glass-border)', borderRadius: '10px', color: 'var(--text-main)', fontWeight: 600, fontSize: '0.88rem', cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.2s' }}
                                        onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--primary-color)'; e.currentTarget.style.background = 'rgba(16,185,129,0.06)'; }}
                                        onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--glass-border)'; e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; }}>
                                        <MessageSquare size={16} /> Message Farmer
                                    </button>
                                </div>
                            )}

                            <div hidden={activeTab !== 'reviews'}>
                                <ProductReviews productId={id} onSummaryChange={setReviewSummary} showToaster={false} />
                            </div>
                        </div>
                    </div>

                    {/* SIMILAR PRODUCTS */}
                    {related.length > 0 && (
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                                    Similar {formatCategory(product.category)} Listings
                                </h3>
                                <Link href={`/marketplace?category=${product.category}`} style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', color: 'var(--primary-color)', fontWeight: 600, textDecoration: 'none' }}>
                                    See all <ArrowUpRight size={13} />
                                </Link>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1rem' }}>
                                {related.map((item: any) => ( // eslint-disable-line @typescript-eslint/no-explicit-any
                                    <div key={item.id} onClick={() => router.push(`/products/${item.id}`)} className="glass-card"
                                        style={{ padding: 0, overflow: 'hidden', cursor: 'pointer', transition: 'transform 0.2s' }}
                                        onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-3px)'; }}
                                        onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.transform = 'translateY(0)'; }}>
                                        <div style={{ height: '130px', background: 'rgba(0,0,0,0.3)', position: 'relative', overflow: 'hidden' }}>
                                            {item.imageUrls?.[0] ? (
                                                <img src={getProxiedUrl(item.imageUrls[0])} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                            ) : (
                                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                                                    <CategoryIllustration category={item.category} size={48} />
                                                </div>
                                            )}
                                            {item.isOrganic && <span style={{ position: 'absolute', top: '8px', left: '8px', padding: '2px 8px', background: '#10b981', color: '#fff', fontSize: '0.65rem', fontWeight: 700, borderRadius: '4px' }}>Organic</span>}
                                        </div>
                                        <div style={{ padding: '10px 12px' }}>
                                            <p style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-main)', margin: '0 0 2px' }}>{item.name}</p>
                                            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '0 0 6px' }}>{item.farmer?.name} · {item.region}</p>
                                            <p style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--primary-color)', margin: 0 }}>
                                                GHS {item.price?.toLocaleString()} <span style={{ fontSize: '0.7rem', fontWeight: 400, color: 'var(--text-muted)' }}>/ MT</span>
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* RIGHT COLUMN — ORDER PANEL */}
                <div className="product-order-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

                    {/* Price card */}
                    <div className="glass-card" style={{ padding: '1.5rem' }}>
                        {/* Flash sale banner */}
                        {product.flashSalePrice != null && product.flashSaleEndsAt && new Date(product.flashSaleEndsAt) > new Date() && (
                            <FlashBanner endsAt={product.flashSaleEndsAt} />
                        )}

                        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                            <div>
                                {product.flashSalePrice != null && product.flashSaleEndsAt && new Date(product.flashSaleEndsAt) > new Date() ? (
                                    <>
                                        <p style={{ fontSize: '0.72rem', fontWeight: 700, color: '#f87171', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 4px' }}>Flash Sale Price</p>
                                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', flexWrap: 'wrap' }}>
                                            <div style={{ fontSize: '2.5rem', fontWeight: 800, color: '#f87171', lineHeight: 1 }}>
                                                {product.flashSalePrice.toLocaleString()}
                                                <span style={{ fontSize: '0.95rem', fontWeight: 500, color: 'var(--text-muted)', marginLeft: '6px' }}>GHS / MT</span>
                                            </div>
                                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                <span style={{ fontSize: '0.88rem', color: 'var(--text-muted)', textDecoration: 'line-through' }}>
                                                    {product.price.toLocaleString()} GHS
                                                </span>
                                                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#fca5a5', background: 'rgba(239,68,68,0.12)', padding: '2px 7px', borderRadius: '5px', marginTop: '2px' }}>
                                                    -{Math.round(((product.price - product.flashSalePrice) / product.price) * 100)}%
                                                </span>
                                            </div>
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <p style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 4px' }}>Wholesale Price</p>
                                        <div style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--primary-color)', lineHeight: 1 }}>
                                            {product.price?.toLocaleString()}
                                            <span style={{ fontSize: '0.95rem', fontWeight: 500, color: 'var(--text-muted)', marginLeft: '6px' }}>GHS / MT</span>
                                        </div>
                                    </>
                                )}
                            </div>
                            <button onClick={toggleWishlist} title={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                                style={{ width: '38px', height: '38px', borderRadius: '50%', border: `1px solid ${isWishlisted ? 'rgba(239,68,68,0.4)' : 'var(--glass-border)'}`, background: isWishlisted ? 'rgba(239,68,68,0.12)' : 'transparent', color: isWishlisted ? '#ef4444' : 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s', flexShrink: 0 }}>
                                <Heart size={16} fill={isWishlisted ? '#ef4444' : 'none'} />
                            </button>
                        </div>

                        {/* Bulk discount note */}
                        {product.bulkDiscountPrice != null && product.bulkDiscountMinMT != null && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '7px 12px', borderRadius: '9px', background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)', marginTop: '0.85rem' }}>
                                <Layers size={13} color="#60a5fa" />
                                <span style={{ fontSize: '0.78rem', color: '#93c5fd' }}>
                                    Order ≥ <strong>{product.bulkDiscountMinMT} MT</strong> for bulk price:&nbsp;
                                    <strong>{product.bulkDiscountPrice.toLocaleString()} GHS/MT</strong>
                                    &nbsp;(save {Math.round(((product.price - product.bulkDiscountPrice) / product.price) * 100)}%)
                                </span>
                            </div>
                        )}

                        {/* Promoted badge */}
                        {product.isPromoted && (
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', marginTop: '0.75rem', padding: '4px 10px', borderRadius: '7px', background: 'rgba(139,92,246,0.1)', border: '1px solid rgba(139,92,246,0.25)', fontSize: '0.72rem', fontWeight: 700, color: '#c4b5fd' }}>
                                <Star size={11} fill="currentColor" /> Featured listing
                            </div>
                        )}

                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border-color)', fontSize: '0.82rem', color: 'var(--text-muted)', flexWrap: 'wrap' }}>
                            <span><strong style={{ color: 'var(--text-main)' }}>{product.availableQuantity} MT</strong> available</span>
                            <span>·</span>
                            <span>Min <strong style={{ color: 'var(--text-main)' }}>{product.minOrderQuantity} MT</strong></span>
                            <span>·</span>
                            <button type="button" onClick={() => setActiveTab('reviews')}
                                style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: 'var(--text-muted)', fontFamily: 'inherit', fontSize: 'inherit' }}>
                                <Star size={13} color={reviewSummary?.averageRating != null ? '#fbbf24' : 'rgba(148,163,184,0.35)'} fill={reviewSummary?.averageRating != null ? '#fbbf24' : 'none'} />
                                {reviewSummary?.averageRating != null
                                    ? <><strong style={{ color: 'var(--text-main)' }}>{reviewSummary.averageRating.toFixed(1)}</strong> ({reviewSummary.totalReviews} review{reviewSummary.totalReviews === 1 ? '' : 's'})</>
                                    : 'No reviews yet'}
                            </button>
                        </div>
                    </div>

                      {/* Order form */}
                    <div className="glass-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div>
                            <label htmlFor="quantity" style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.4rem' }}>Quantity (MT)</label>
                            <input id="quantity" type="number" min={product.minOrderQuantity || 1} max={product.availableQuantity}
                                value={quantity} onChange={e => {
                                    const parsed = parseInt(e.target.value);
                                    setQuantity(Number.isNaN(parsed) ? 0 : parsed);
                                }}
                                onBlur={() => {
                                    const min = product.minOrderQuantity || 1;
                                    const max = product.availableQuantity || min;
                                    setQuantity(q => Math.min(Math.max(q || min, min), max));
                                }}
                                className="input-field" style={{ padding: '10px 14px', fontSize: '1.1rem', fontWeight: 700 }} />
                        </div>

                        <div>
                            <label htmlFor="deliveryRegion" style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.4rem' }}>
                                <MapPin size={11} /> Delivery Region
                            </label>
                            <select id="deliveryRegion" className="input-field" style={{ padding: '10px 14px' }} value={deliveryRegion} onChange={e => setDeliveryRegion(e.target.value)}>
                                {GHANA_REGIONS.map(region => (
                                    <option key={region} value={region}>{region}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.4rem' }}>
                                <Truck size={11} /> Logistics
                            </label>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                {LOGISTICS_PARTNERS.map(p => (
                                    <label key={p.value} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', borderRadius: '10px', border: `1px solid ${logisticsPartner === p.value ? 'var(--primary-color)' : 'var(--glass-border)'}`, background: logisticsPartner === p.value ? 'rgba(16,185,129,0.08)' : 'transparent', cursor: 'pointer', transition: 'all 0.2s' }}>
                                        <input type="radio" name="logistics" value={p.value} checked={logisticsPartner === p.value} onChange={() => setLogisticsPartner(p.value)} style={{ accentColor: '#10b981' }} />
                                        <div style={{ flex: 1 }}>
                                            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-main)' }}>{p.label}</div>
                                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{p.detail}</div>
                                        </div>
                                        <span style={{ fontSize: '0.78rem', fontWeight: 700, color: p.rate === 0 ? '#10b981' : 'var(--text-muted)', flexShrink: 0 }}>
                                            {p.rate === 0 ? 'Free' : `${estimateDeliveryCost(product.region || 'Greater Accra', deliveryRegion, p.value as LogisticsPartner, quantity).toLocaleString()} GHS`}
                                        </span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        <div style={{ background: 'rgba(0,0,0,0.2)', borderRadius: '10px', padding: '12px', border: '1px solid var(--glass-border)', fontSize: '0.82rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', marginBottom: '6px' }}>
                                <span>Produce ({quantity} MT × {product.price?.toLocaleString()} GHS)</span>
                                <span>{(quantity * product.price).toLocaleString()} GHS</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', marginBottom: '8px', paddingBottom: '8px', borderBottom: '1px solid var(--border-color)' }}>
                                <span>Delivery ({selectedPartner.label})</span>
                                <span>{deliveryCost > 0 ? `${deliveryCost.toLocaleString()} GHS` : 'Free'}</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '1rem' }}>
                                <span style={{ color: 'var(--text-main)' }}>Estimated Total</span>
                                <span style={{ color: 'var(--primary-color)' }}>{totalCost.toLocaleString()} GHS</span>
                            </div>
                            <div style={{ marginTop: '6px', fontSize: '0.72rem', color: 'var(--text-muted)', textAlign: 'right' }}>Confirmed at checkout</div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 12px', background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: '10px', fontSize: '0.8rem', color: '#10b981', fontWeight: 600 }}>
                            <ShieldCheck size={15} /> Escrow protection available at checkout
                        </div>

                        <button
                            type="button"
                            onClick={() => {
                                addCartItem(
                                    {
                                        productId: product.id,
                                        name: product.name,
                                        price: product.price,
                                        imageUrl: product.imageUrls?.[0],
                                        category: product.category,
                                        region: product.region || 'Greater Accra',
                                        farmerId: farmer.id,
                                        farmerName: farmer.name,
                                        minOrderQuantity: product.minOrderQuantity || 1,
                                        availableQuantity: product.availableQuantity || 1,
                                        isOrganic: product.isOrganic,
                                        qualityGrade: product.qualityGrade,
                                    },
                                    quantity
                                );
                                toast.success(`${product.name} (${quantity} MT) added to cart`);
                                openCartDrawer();
                            }}
                            disabled={product.isSoldOut}
                            className="btn-secondary"
                            style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', padding: '12px', fontSize: '0.95rem', opacity: product.isSoldOut ? 0.5 : 1 }}
                        >
                            <Package size={17} />
                            Add to Cart ({quantity} MT)
                        </button>
                        <button onClick={goToCheckout} disabled={product.isSoldOut} className="btn-primary"
                            style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', padding: '14px', fontSize: '1rem', opacity: product.isSoldOut ? 0.5 : 1 }}>
                            <ShoppingCart size={18} />
                            {product.isSoldOut ? 'Sold Out' : 'Continue to Checkout'}
                        </button>
                        <button onClick={() => router.push(`/messages?productId=${product.id}${farmer.id ? `&supplierId=${farmer.id}` : ''}`)}
                            style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', padding: '12px', background: 'transparent', border: '1px solid var(--glass-border)', borderRadius: '12px', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.9rem', cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.2s' }}
                            onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--primary-color)'; e.currentTarget.style.color = 'var(--primary-color)'; }}
                            onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--glass-border)'; e.currentTarget.style.color = 'var(--text-muted)'; }}>
                            <MessageSquare size={16} /> Message Farmer
                        </button>
                    </div>

                    {/* Farmer mini card */}
                    {farmer.id && (
                        <div className="glass-card" style={{ padding: '1rem' }}>
                            <Link href={`/farmers/${farmer.id}`} style={{ display: 'flex', alignItems: 'center', gap: '12px', textDecoration: 'none', color: 'inherit' }}>
                                <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'linear-gradient(135deg, var(--primary-color), var(--secondary-color))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: '#0d1110', flexShrink: 0 }}>
                                    {farmer.name?.charAt(0) || 'F'}
                                </div>
                                <div style={{ flex: 1 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <span style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-main)' }}>{farmer.name}</span>
                                        {farmer.isVerified && <ShieldCheck size={13} color="var(--primary-color)" />}
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                        {farmer.rating && farmer.rating > 0 ? (
                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', color: '#fbbf24', fontWeight: 600 }}>
                                                <Star size={12} fill="#fbbf24" color="#fbbf24" /> {farmer.rating.toFixed(1)}
                                            </span>
                                        ) : 'No ratings'}
                                        {' · '}
                                        {farmer.totalSales ? `${farmer.totalSales} sales` : 'No sales yet'}
                                    </div>
                                </div>
                                <ArrowUpRight size={14} color="var(--text-muted)" />
                            </Link>
                        </div>
                    )}
                </div>
            </div>

            {/* LIGHTBOX */}
            {previewImage && (
                <div onClick={() => setPreviewImage(null)}
                    style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.95)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'zoom-out', backdropFilter: 'blur(12px)' }}>
                    <img src={getProxiedUrl(previewImage)} alt="Preview"
                        style={{ maxWidth: '90vw', maxHeight: '88vh', borderRadius: '12px', boxShadow: '0 0 60px rgba(0,0,0,0.5)', objectFit: 'contain' }} />
                    {product.imageUrls?.length > 1 && (
                        <>
                            <button onClick={e => { e.stopPropagation(); const prev = (product.imageUrls.indexOf(previewImage) - 1 + product.imageUrls.length) % product.imageUrls.length; setPreviewImage(product.imageUrls[prev]); setActiveImageIndex(prev); }}
                                style={{ position: 'fixed', left: '1.5rem', top: '50%', transform: 'translateY(-50%)', background: 'rgba(0,0,0,0.6)', border: '1px solid rgba(255,255,255,0.15)', color: '#fff', borderRadius: '50%', width: '44px', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                                <ChevronLeft size={22} />
                            </button>
                            <button onClick={e => { e.stopPropagation(); const next = (product.imageUrls.indexOf(previewImage) + 1) % product.imageUrls.length; setPreviewImage(product.imageUrls[next]); setActiveImageIndex(next); }}
                                style={{ position: 'fixed', right: '1.5rem', top: '50%', transform: 'translateY(-50%)', background: 'rgba(0,0,0,0.6)', border: '1px solid rgba(255,255,255,0.15)', color: '#fff', borderRadius: '50%', width: '44px', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                                <ChevronRight size={22} />
                            </button>
                        </>
                    )}
                    <button onClick={e => { e.stopPropagation(); setPreviewImage(null); }}
                        style={{ position: 'fixed', top: '1.5rem', right: '1.5rem', background: 'rgba(0,0,0,0.6)', border: '1px solid rgba(255,255,255,0.15)', color: 'white', cursor: 'pointer', borderRadius: '50%', width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem' }}>
                        ×
                    </button>
                    {product.imageUrls?.length > 1 && (
                        <div style={{ position: 'fixed', bottom: '1.5rem', left: '50%', transform: 'translateX(-50%)', background: 'rgba(0,0,0,0.6)', color: 'rgba(255,255,255,0.7)', fontSize: '0.82rem', padding: '5px 14px', borderRadius: '20px' }}>
                            {product.imageUrls.indexOf(previewImage) + 1} / {product.imageUrls.length}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
