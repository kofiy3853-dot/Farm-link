'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {
  Search, Zap, Layers, Leaf, Heart, ShieldCheck, MapPin,
  ShoppingCart, AlertCircle, RefreshCw, ArrowRight, Timer,
  BadgePercent, X, Tag, TrendingDown, Award, CheckCircle,
  Sprout, FlaskConical, Tractor, Droplets, Wheat, Bird, DollarSign,
  ChevronRight,
} from 'lucide-react';
import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { useCartStore } from '@/lib/cartStore';
import { useWishlistStore } from '@/lib/wishlistStore';
import { formatCategory } from '@/lib/productCategories';
import toast, { Toaster } from 'react-hot-toast';
import './deals.css';

/* ─────────────────────────────────────────────
   TYPES
───────────────────────────────────────────── */
interface DealFarmer {
  id: string;
  name: string;
  isVerified?: boolean;
  rating?: number;
  region?: string;
}

interface DealProduct {
  id: string;
  name: string;
  description?: string;
  price: number;
  availableQuantity: number;
  minOrderQuantity?: number;
  qualityGrade?: string;
  category?: string;
  region: string;
  imageUrls?: string[];
  isOrganic?: boolean;
  harvestDate?: string;
  isSoldOut?: boolean;
  flashSalePrice?: number | null;
  flashSaleEndsAt?: string | null;
  bulkDiscountPrice?: number | null;
  bulkDiscountMinMT?: number | null;
  isPromoted?: boolean;
  promotedUntil?: string | null;
  farmer: DealFarmer;
}

interface DealsData {
  flashSales: DealProduct[];
  bulkDeals: DealProduct[];
  promoted: DealProduct[];
  seasonal: DealProduct[];
}

type SortKey = 'recommended' | 'highest_discount' | 'lowest_price' | 'highest_price' | 'newest';
type MinDiscountFilter = 0 | 10 | 20 | 30 | 40;

/* ─────────────────────────────────────────────
   CATEGORY CONFIG
───────────────────────────────────────────── */
const DEAL_CATEGORIES = [
  { id: 'ALL',      label: 'All Deals',          icon: <BadgePercent size={14} /> },
  { id: 'INPUTS',   label: 'Seeds & Seedlings',   icon: <Sprout size={14} /> },
  { id: 'GRAINS',   label: 'Fertilizers & Grains',icon: <Wheat size={14} /> },
  { id: 'INPUTS2',  label: 'Farm Equipment',       icon: <Tractor size={14} />, match: ['INPUTS'] },
  { id: 'SPICES',   label: 'Agrochemicals',        icon: <FlaskConical size={14} /> },
  { id: 'FRESH',    label: 'Fresh Produce',        icon: <Leaf size={14} />, match: ['VEGETABLES','FRUITS','TUBERS','LEGUMES'] },
  { id: 'LIVESTOCK',label: 'Livestock & Poultry',  icon: <Bird size={14} />, match: ['LIVESTOCK','POULTRY','MEAT','DAIRY'] },
  { id: 'IRRIGATION',label: 'Irrigation',          icon: <Droplets size={14} />, match: ['OTHER'] },
] as const;

type CatId = typeof DEAL_CATEGORIES[number]['id'];

function catMatches(cat: CatId, productCategory?: string): boolean {
  if (cat === 'ALL') return true;
  const found = DEAL_CATEGORIES.find((c) => c.id === cat);
  if (!found) return false;
  const matches: string[] = (found as { match?: string[] }).match ?? [cat];
  return matches.includes((productCategory ?? '').toUpperCase());
}

/* ─────────────────────────────────────────────
   DISCOUNT UTILITIES
───────────────────────────────────────────── */

/** Formats a number as GH₵ with two decimal places. */
function formatGHS(amount: number): string {
  return `GH₵${amount.toLocaleString('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** Validates and calculates discount details. Returns zeros for invalid inputs. */
function calculateDiscount(originalPrice: number, discountedPrice: number) {
  if (
    originalPrice <= 0 ||
    discountedPrice <= 0 ||
    discountedPrice >= originalPrice
  ) {
    return { percentage: 0, amountSaved: 0 };
  }
  return {
    percentage: Math.round(((originalPrice - discountedPrice) / originalPrice) * 100),
    amountSaved: originalPrice - discountedPrice,
  };
}

/** Returns a human-readable expiry label, or null if no valid expiry exists. */
function expiryLabel(endsAt: string | null | undefined): string | null {
  if (!endsAt) return null;
  const now = new Date();
  const end = new Date(endsAt);
  if (end <= now) return null;
  const diffMs = end.getTime() - now.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return 'Ends Today';
  if (diffDays === 1) return 'Ends Tomorrow';
  return `${diffDays} Days Left`;
}

/* ─────────────────────────────────────────────
   HELPERS
───────────────────────────────────────────── */
function effectivePrice(p: DealProduct): number {
  if (p.flashSalePrice != null && p.flashSaleEndsAt && new Date(p.flashSaleEndsAt) > new Date()) {
    return p.flashSalePrice;
  }
  if (p.bulkDiscountPrice != null) return p.bulkDiscountPrice;
  return p.price;
}

function savingsPct(p: DealProduct): number {
  return calculateDiscount(p.price, effectivePrice(p)).percentage;
}

function bucketOf(p: DealProduct, deals: DealsData): 'flash' | 'bulk' | 'promoted' | 'seasonal' | null {
  if (deals.flashSales.some((x) => x.id === p.id)) return 'flash';
  if (deals.bulkDeals.some((x) => x.id === p.id)) return 'bulk';
  if (deals.promoted.some((x) => x.id === p.id)) return 'promoted';
  if (deals.seasonal.some((x) => x.id === p.id)) return 'seasonal';
  return null;
}

/* ─────────────────────────────────────────────
   COUNTDOWN HOOK & COMPONENT
───────────────────────────────────────────── */
function useCountdown(endsAt: string | null | undefined): string {
  const [label, setLabel] = useState('');
  useEffect(() => {
    if (!endsAt) { setLabel(''); return; }
    const tick = () => {
      const diff = new Date(endsAt).getTime() - Date.now();
      if (diff <= 0) { setLabel(''); return; }
      const h = Math.floor(diff / 3_600_000);
      const m = Math.floor((diff % 3_600_000) / 60_000);
      const s = Math.floor((diff % 60_000) / 1_000);
      setLabel(h > 0 ? `${h}h ${String(m).padStart(2, '0')}m left` : `${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s left`);
    };
    tick();
    const id = setInterval(tick, 1_000);
    return () => clearInterval(id);
  }, [endsAt]);
  return label;
}

function Countdown({ endsAt }: { endsAt: string }) {
  const label = useCountdown(endsAt);
  if (!label) return null;
  return (
    <div className="dp-countdown-bar">
      <Timer size={11} /> {label}
    </div>
  );
}

/* ─────────────────────────────────────────────
   PRODUCT DETAIL MODAL
───────────────────────────────────────────── */
function DetailModal({ product, deals, onClose, onCart }: {
  product: DealProduct;
  deals: DealsData;
  onClose: () => void;
  onCart: (p: DealProduct) => void;
}) {
  const router = useRouter();
  const ep = effectivePrice(product);
  const { percentage: pct, amountSaved } = calculateDiscount(product.price, ep);
  const bucket = bucketOf(product, deals);
  const isFlash = bucket === 'flash' && product.flashSalePrice != null && product.flashSaleEndsAt && new Date(product.flashSaleEndsAt) > new Date();

  return (
    <div className="dp-modal-overlay" onClick={onClose}>
      <div className="dp-modal" onClick={(e) => e.stopPropagation()}>
        {/* Image */}
        <div className="dp-modal-img">
          {product.imageUrls?.[0] ? (
            <Image src={product.imageUrls[0]} alt={product.name} fill sizes="700px" style={{ objectFit: 'cover' }} />
          ) : (
            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#ecfdf5', color: '#6ee7b7' }}>
              <Leaf size={56} />
            </div>
          )}
          {pct > 0 && <span className="dp-discount-badge">{pct}% OFF</span>}
          {isFlash && product.flashSaleEndsAt && <Countdown endsAt={product.flashSaleEndsAt} />}
        </div>

        <div className="dp-modal-body">
          <div className="dp-modal-header">
            <div>
              {product.category && <span className="dp-fcard-cat">{formatCategory(product.category)}</span>}
              <h2 className="dp-modal-name">{product.name}</h2>
              <div className="dp-modal-seller">
                <span className="dp-seller-dot">{product.farmer.name.charAt(0)}</span>
                {product.farmer.name}
                {product.farmer.isVerified && <ShieldCheck size={12} color="#10b981" />}
              </div>
            </div>
            <button className="dp-modal-close" onClick={onClose} title="Close" type="button">
              <X size={18} />
            </button>
          </div>

          {/* Prices */}
          <div className="dp-modal-prices">
            <span className="dp-modal-deal-price">
              {formatGHS(ep)}
              <span style={{ fontSize: '0.85rem', fontWeight: 500, color: '#9ca3af', marginLeft: 4 }}>/ MT</span>
            </span>
            {pct > 0 && (
              <>
                <span className="dp-modal-original">{formatGHS(product.price)}</span>
                <span className="dp-modal-save">{pct}% OFF</span>
              </>
            )}
          </div>
          {pct > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '1rem', padding: '0.6rem 0.85rem', background: '#f0fdf4', border: '1px solid #d1fae5', borderRadius: 9 }}>
              <span style={{ fontSize: '0.88rem', color: '#065f46' }}>
                You save <strong>{formatGHS(amountSaved)}</strong> on this deal
              </span>
              {expiryLabel(product.flashSaleEndsAt) && (
                <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.75rem', fontWeight: 700, color: '#dc2626' }}>
                  <Timer size={12} /> {expiryLabel(product.flashSaleEndsAt)}
                </span>
              )}
            </div>
          )}

          {/* Description */}
          {product.description && (
            <p className="dp-modal-desc">{product.description}</p>
          )}

          {/* Specs grid */}
          <div className="dp-modal-specs">
            {[
              { label: 'Available', value: `${product.availableQuantity} MT` },
              { label: 'Min Order', value: `${product.minOrderQuantity ?? 1} MT` },
              { label: 'Grade', value: product.qualityGrade ?? 'Standard' },
              { label: 'Region', value: product.region },
              { label: 'Organic', value: product.isOrganic ? 'Yes' : 'No' },
              ...(product.flashSaleEndsAt && new Date(product.flashSaleEndsAt) > new Date()
                ? [{ label: 'Offer Expires', value: new Date(product.flashSaleEndsAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) }]
                : []),
              ...(product.bulkDiscountMinMT != null
                ? [{ label: 'Bulk Min', value: `${product.bulkDiscountMinMT} MT` }]
                : []),
              { label: 'Availability', value: product.isSoldOut ? 'Sold Out' : 'In Stock' },
            ].map((spec) => (
              <div key={spec.label} className="dp-modal-spec">
                <div className="dp-modal-spec-label">{spec.label}</div>
                <div className="dp-modal-spec-val">{spec.value}</div>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="dp-modal-actions">
            <Link href={`/products/${product.id}`} className="dp-modal-btn-primary">
              <ArrowRight size={15} /> View Full Listing
            </Link>
            <button
              type="button"
              className="dp-modal-btn-outline"
              onClick={() => { onCart(product); onClose(); }}
            >
              <ShoppingCart size={15} /> Add to Cart
            </button>
            <button
              type="button"
              className="dp-modal-btn-outline"
              onClick={() => router.push(`/messages?productId=${product.id}&supplierId=${product.farmer.id}`)}
            >
              Contact Seller
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   FEATURED CARD
───────────────────────────────────────────── */
function FeaturedCard({ product, deals, wishlist, onWishlist, onCart, onDetail }: {
  product: DealProduct;
  deals: DealsData;
  wishlist: string[];
  onWishlist: (id: string) => void;
  onCart: (p: DealProduct) => void;
  onDetail: (p: DealProduct) => void;
}) {
  const ep = effectivePrice(product);
  const { percentage: pct, amountSaved } = calculateDiscount(product.price, ep);
  const bucket = bucketOf(product, deals);
  const isFlash = bucket === 'flash' && product.flashSalePrice != null && product.flashSaleEndsAt && new Date(product.flashSaleEndsAt) > new Date();
  const isWished = wishlist.includes(product.id);
  const expiry = expiryLabel(product.flashSaleEndsAt);

  const BUCKET_LABELS: Record<string, { label: string; cls: string }> = {
    flash:    { label: 'Flash Sale', cls: 'flash' },
    bulk:     { label: 'Bulk Deal',  cls: 'bulk' },
    promoted: { label: 'Featured',   cls: 'promo' },
    seasonal: { label: 'Fresh Harvest', cls: 'harvest' },
  };
  const bucketMeta = bucket ? BUCKET_LABELS[bucket] : null;

  return (
    <div className="dp-fcard" onClick={() => onDetail(product)}>
      <div className="dp-fcard-img">
        {product.imageUrls?.[0] ? (
          <Image src={product.imageUrls[0]} alt={product.name} fill sizes="320px" style={{ objectFit: 'cover' }} />
        ) : (
          <div className="dp-fcard-no-img"><Leaf size={40} /></div>
        )}
        {pct > 0 && <span className="dp-discount-badge">{pct}% OFF</span>}
        {bucketMeta && (
          <span className={`dp-type-badge ${bucketMeta.cls}`}>{bucketMeta.label}</span>
        )}
        {isFlash && product.flashSaleEndsAt && <Countdown endsAt={product.flashSaleEndsAt} />}
        <button
          type="button"
          style={{ position: 'absolute', bottom: isFlash ? 36 : 8, right: 8, width: 30, height: 30, borderRadius: '50%', background: '#fff', border: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: isWished ? '#ef4444' : '#9ca3af' }}
          onClick={(e) => { e.stopPropagation(); onWishlist(product.id); }}
          title="Save to wishlist"
        >
          <Heart size={13} fill={isWished ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="dp-fcard-body">
        <Link href={`/farmers/${product.farmer.id}`} onClick={(e) => e.stopPropagation()} className="dp-fcard-seller">
          <span className="dp-seller-dot">{product.farmer.name.charAt(0)}</span>
          {product.farmer.name}
          {product.farmer.isVerified && <ShieldCheck size={11} color="#10b981" />}
        </Link>

        {product.category && <span className="dp-fcard-cat">{formatCategory(product.category)}</span>}
        <h3 className="dp-fcard-name">{product.name}</h3>

        {/* Price block */}
        <div className="dp-price-row">
          <span className="dp-price-deal">{formatGHS(ep)}</span>
          <span className="dp-price-unit">/ MT</span>
          {pct > 0 && <span className="dp-savings-pill">{pct}% OFF</span>}
        </div>

        {pct > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginBottom: '0.55rem' }}>
            <span className="dp-price-original">{formatGHS(product.price)} <span style={{ fontSize: '0.7rem' }}>original</span></span>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#10b981' }}>
              You save {formatGHS(amountSaved)}
            </span>
          </div>
        )}

        {/* Expiry label — only shown when a valid date exists */}
        {expiry && (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 9px', borderRadius: 6, background: expiry === 'Ends Today' ? '#fef2f2' : '#fffbeb', color: expiry === 'Ends Today' ? '#dc2626' : '#92400e', fontSize: '0.72rem', fontWeight: 700, marginBottom: '0.5rem' }}>
            <Timer size={11} /> {expiry}
          </div>
        )}

        <div className="dp-fcard-meta">
          <span>
            <span className={`dp-avail-dot${product.isSoldOut ? ' sold-out' : ''}`} />
            {product.isSoldOut ? 'Sold Out' : `${product.availableQuantity} MT avail.`}
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
            <MapPin size={11} /> {product.region}
          </span>
        </div>

        <div className="dp-fcard-cta">
          <button
            type="button"
            className="dp-btn-view"
            onClick={(e) => { e.stopPropagation(); onDetail(product); }}
          >
            View Deal <ChevronRight size={14} />
          </button>
          <button
            type="button"
            className="dp-btn-cart-sm"
            onClick={(e) => { e.stopPropagation(); onCart(product); }}
            title="Add to cart"
          >
            <ShoppingCart size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   REGULAR CARD
───────────────────────────────────────────── */
function DealCard({ product, wishlist, onWishlist, onDetail }: {
  product: DealProduct;
  wishlist: string[];
  onWishlist: (id: string) => void;
  onDetail: (p: DealProduct) => void;
}) {
  const ep = effectivePrice(product);
  const { percentage: pct, amountSaved } = calculateDiscount(product.price, ep);
  const isWished = wishlist.includes(product.id);
  const expiry = expiryLabel(product.flashSaleEndsAt);

  return (
    <div className="dp-card" onClick={() => onDetail(product)}>
      <div className="dp-card-img">
        {product.imageUrls?.[0] ? (
          <Image src={product.imageUrls[0]} alt={product.name} fill sizes="280px" style={{ objectFit: 'cover' }} />
        ) : (
          <div className="dp-card-no-img"><Leaf size={32} /></div>
        )}
        {pct > 0 && (
          <span style={{ position: 'absolute', top: 8, left: 8, padding: '4px 9px', borderRadius: 6, background: '#dc2626', color: '#fff', fontSize: '0.7rem', fontWeight: 800, letterSpacing: '0.02em' }}>
            {pct}% OFF
          </span>
        )}
        <button
          type="button"
          style={{ position: 'absolute', top: 8, right: 8, width: 28, height: 28, borderRadius: '50%', background: '#fff', border: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: isWished ? '#ef4444' : '#9ca3af' }}
          onClick={(e) => { e.stopPropagation(); onWishlist(product.id); }}
          title="Save to wishlist"
        >
          <Heart size={12} fill={isWished ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="dp-card-body">
        <h3 className="dp-card-name">{product.name}</h3>
        <Link href={`/farmers/${product.farmer.id}`} onClick={(e) => e.stopPropagation()} className="dp-card-seller">
          <span style={{ width: 16, height: 16, borderRadius: '50%', background: '#ecfdf5', color: '#10b981', fontSize: '0.6rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            {product.farmer.name.charAt(0)}
          </span>
          {product.farmer.name}
          {product.farmer.isVerified && <ShieldCheck size={10} color="#10b981" />}
        </Link>

        <div className="dp-card-prices">
          <div className="dp-card-deal-price">
            {formatGHS(ep)} <span className="dp-price-unit">/ MT</span>
          </div>
          {pct > 0 && (
            <>
              <div className="dp-card-original">{formatGHS(product.price)}</div>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#10b981', marginTop: 2 }}>
                Save {formatGHS(amountSaved)}
              </div>
            </>
          )}
        </div>

        {expiry && (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px', borderRadius: 5, background: expiry === 'Ends Today' ? '#fef2f2' : '#fffbeb', color: expiry === 'Ends Today' ? '#dc2626' : '#92400e', fontSize: '0.68rem', fontWeight: 700, marginBottom: '0.5rem' }}>
            <Timer size={10} /> {expiry}
          </div>
        )}

        <div className="dp-card-meta">
          <span>{product.isSoldOut ? 'Sold Out' : `${product.availableQuantity} MT`}</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
            <MapPin size={10} /> {product.region}
          </span>
        </div>

        <button
          type="button"
          className="dp-card-action"
          onClick={(e) => { e.stopPropagation(); onDetail(product); }}
        >
          View Details
        </button>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   PAGE
───────────────────────────────────────────── */
export default function DealsPage() {
  const { isAuthenticated } = useAuthStore();
  const addCartItem = useCartStore((s) => s.addItem);
  const openCartDrawer = useCartStore((s) => s.openDrawer);
  const wishlist = useWishlistStore((s) => s.productIds);
  const toggleWishlistStore = useWishlistStore((s) => s.toggleWishlist);

  const [deals, setDeals] = useState<DealsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [activeCategory, setActiveCategory] = useState<CatId>('ALL');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortKey>('recommended');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minDiscount, setMinDiscount] = useState<MinDiscountFilter>(0);
  const [heroSearch, setHeroSearch] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<DealProduct | null>(null);
  const [bulkOnly, setBulkOnly] = useState(false);

  const fetchDeals = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const res = await api.get<DealsData>('/products/deals');
      setDeals(res.data);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void fetchDeals(); }, [fetchDeals]);

  /* Merge all products, deduplicated */
  const allProducts = useMemo<DealProduct[]>(() => {
    if (!deals) return [];
    const seen = new Set<string>();
    const out: DealProduct[] = [];
    for (const p of [...deals.flashSales, ...deals.bulkDeals, ...deals.promoted, ...deals.seasonal]) {
      if (!seen.has(p.id)) { seen.add(p.id); out.push(p); }
    }
    return out;
  }, [deals]);

  /* Featured = up to 6 from flash + bulk + promoted, prioritised.
     Falls back to seasonal when no genuine discounts exist. */
  const featuredProducts = useMemo(() => {
    if (!deals) return [];
    const seen = new Set<string>();
    const out: DealProduct[] = [];
    // Priority: flash → bulk → promoted → seasonal fallback
    const sources = deals.flashSales.length + deals.bulkDeals.length + deals.promoted.length > 0
      ? [...deals.flashSales, ...deals.bulkDeals, ...deals.promoted]
      : deals.seasonal;
    for (const p of sources) {
      if (!seen.has(p.id) && out.length < 6) { seen.add(p.id); out.push(p); }
    }
    return out;
  }, [deals]);

  /* Filtered + sorted products for the "all deals" grid */
  const filteredProducts = useMemo(() => {
    let list = allProducts;

    if (bulkOnly) {
      list = list.filter((p) => p.bulkDiscountPrice != null && p.bulkDiscountMinMT != null);
    }

    if (activeCategory !== 'ALL') {
      list = list.filter((p) => catMatches(activeCategory, p.category));
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((p) =>
        p.name.toLowerCase().includes(q) ||
        p.farmer.name.toLowerCase().includes(q) ||
        (p.category ?? '').toLowerCase().includes(q)
      );
    }
    if (minPrice !== '') {
      const min = Number(minPrice);
      if (Number.isFinite(min)) list = list.filter((p) => effectivePrice(p) >= min);
    }
    if (maxPrice !== '') {
      const max = Number(maxPrice);
      if (Number.isFinite(max)) list = list.filter((p) => effectivePrice(p) <= max);
    }

    if (minDiscount > 0) {
      list = list.filter((p) => savingsPct(p) >= minDiscount);
    }

    list = [...list].sort((a, b) => {
      switch (sort) {
        case 'highest_discount': return savingsPct(b) - savingsPct(a);
        case 'lowest_price':     return effectivePrice(a) - effectivePrice(b);
        case 'highest_price':    return effectivePrice(b) - effectivePrice(a);
        case 'newest':           return (b.harvestDate ?? '').localeCompare(a.harvestDate ?? '');
        default:                 return savingsPct(b) - savingsPct(a);
      }
    });

    return list;
  }, [allProducts, bulkOnly, activeCategory, search, minPrice, maxPrice, minDiscount, sort]);

  const hasActiveFilters = activeCategory !== 'ALL' || search.trim() || minPrice || maxPrice || minDiscount > 0 || sort !== 'recommended' || bulkOnly;

  const clearFilters = () => {
    setActiveCategory('ALL');
    setSearch('');
    setMinPrice('');
    setMaxPrice('');
    setMinDiscount(0);
    setSort('recommended');
    setBulkOnly(false);
  };

  const handleWishlist = async (id: string) => {
    const result = await toggleWishlistStore(id, isAuthenticated);
    if (result === 'error') toast.error('Failed to sync wishlist');
    else if (result === 'added') toast.success(isAuthenticated ? 'Saved to wishlist' : 'Saved locally');
  };

  const handleCart = (p: DealProduct) => {
    addCartItem({
      productId: p.id,
      name: p.name,
      price: effectivePrice(p),
      imageUrl: p.imageUrls?.[0],
      category: p.category,
      region: p.region,
      farmerId: p.farmer.id,
      farmerName: p.farmer.name,
      minOrderQuantity: p.minOrderQuantity ?? 1,
      availableQuantity: p.availableQuantity,
      isOrganic: p.isOrganic,
      qualityGrade: p.qualityGrade,
    });
    toast.success(`${p.name} added to cart`);
    openCartDrawer();
  };

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (heroSearch.trim()) {
      setSearch(heroSearch.trim());
      document.getElementById('all-deals')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  if (loading) {
    return (
      <div className="dp">
        <div className="dp-loading">
          <RefreshCw size={28} className="dp-spin" color="#10b981" />
          <span>Loading deals…</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dp">
        <div className="dp-loading">
          <AlertCircle size={34} color="#ef4444" />
          <span style={{ color: '#374151' }}>Couldn&apos;t load deals. Check your connection.</span>
          <button
            type="button"
            onClick={() => void fetchDeals()}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '0.6rem 1.2rem', borderRadius: 9, background: '#10b981', color: '#fff', border: 'none', fontWeight: 700, fontSize: '0.88rem', cursor: 'pointer', fontFamily: 'inherit' }}
          >
            <RefreshCw size={14} /> Try again
          </button>
        </div>
      </div>
    );
  }

  const totalDeals = allProducts.length;
  const flashCount = deals?.flashSales.length ?? 0;

  return (
    <div className="dp">
      <Toaster position="top-right" toastOptions={{ style: { background: '#1a1f1c', color: '#fff' } }} />

      {/* ── SECTION 1: HERO ── */}
      <section className="dp-hero">
        <div className="dp-hero-inner">
          <div>
            <div className="dp-hero-eyebrow">
              <BadgePercent size={12} /> Agricultural Deals & Offers
            </div>
            <h1>
              Current Deals &amp; Offers.<br />
              <span>From Real Seller Listings.</span>
            </h1>
            <p className="dp-hero-sub">
              Browse seller-posted discounts, flash sales, bulk prices and featured listings on FarmLink.
              Discount badges appear only when a seller has set a lower offer price.
            </p>

            <form className="dp-hero-search" onSubmit={handleHeroSearch}>
              <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af', pointerEvents: 'none' }} />
              <input
                style={{ paddingLeft: '2.4rem' }}
                type="text"
                placeholder="Search deals by product, farmer…"
                value={heroSearch}
                onChange={(e) => setHeroSearch(e.target.value)}
                aria-label="Search deals"
              />
              <button type="submit">Search</button>
            </form>

            <div className="dp-hero-ctas">
              <button
                type="button"
                className="dp-btn-primary"
                onClick={() => document.getElementById('all-deals')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Explore Deals <ArrowRight size={15} />
              </button>
              {(deals?.bulkDeals.length ?? 0) > 0 && (
                <button
                  type="button"
                  className="dp-btn-secondary"
                  onClick={() => {
                    setBulkOnly(true);
                    setSort('highest_discount');
                    setMinDiscount(0);
                    document.getElementById('all-deals')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                >
                  Explore Bulk Deals
                </button>
              )}
            </div>
          </div>

          {/* Stats cluster */}
          <div className="dp-hero-badges">
            {[
              { val: totalDeals, label: 'Active Listings', icon: <BadgePercent size={18} color="#10b981" /> },
              { val: flashCount, label: flashCount === 0 ? 'Flash Sales (none active)' : 'Flash Sales', icon: <Zap size={18} color="#f87171" /> },
              { val: deals?.bulkDeals.length ?? 0, label: (deals?.bulkDeals.length ?? 0) === 0 ? 'Bulk Discounts (none active)' : 'Bulk Discounts', icon: <Layers size={18} color="#60a5fa" /> },
            ].map((b) => (
              <div key={b.label} className="dp-hero-badge">
                <div className="dp-hero-badge-icon">{b.icon}</div>
                <div>
                  <div className="dp-hero-badge-val">{b.val}</div>
                  <div className="dp-hero-badge-label">{b.label}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── SECTION 2: CATEGORY NAV ── */}
      <div id="categories" className="dp-cats">
        <div className="dp-cats-inner">
          {DEAL_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`dp-cat-btn${activeCategory === cat.id ? ' active' : ''}`}
              onClick={() => {
                setActiveCategory(cat.id as CatId);
                document.getElementById('all-deals')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              <span className="dp-cat-icon">{cat.icon}</span>
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── SECTION 3: FEATURED DEALS ── */}
      {featuredProducts.length > 0 && (
        <div className="dp-section">
          <div className="dp-section-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h2>
                {(deals!.flashSales.length + deals!.bulkDeals.length + deals!.promoted.length) > 0
                  ? 'Featured Deals'
                  : 'Fresh Listings'}
              </h2>
              <p>
                {(deals!.flashSales.length + deals!.bulkDeals.length + deals!.promoted.length) > 0
                  ? 'Discounted listings currently posted by sellers.'
                  : 'No flash sales or bulk discounts are active right now. Showing the most recently harvested listings.'}
              </p>
            </div>
            <Link href="/marketplace" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.85rem', fontWeight: 600, color: '#10b981', textDecoration: 'none' }}>
              All listings <ArrowRight size={14} />
            </Link>
          </div>
          <div className="dp-featured-grid">
            {featuredProducts.map((p) => (
              <FeaturedCard
                key={p.id}
                product={p}
                deals={deals!}
                wishlist={wishlist}
                onWishlist={handleWishlist}
                onCart={handleCart}
                onDetail={setSelectedProduct}
              />
            ))}
          </div>
        </div>
      )}

      {/* ── SECTION 4: BULK PROMO BANNER — only when bulk offers exist ── */}
      {(deals?.bulkDeals.length ?? 0) > 0 && (
        <div className="dp-section" style={{ paddingTop: 0 }}>
          <div className="dp-bulk-banner">
            <div className="dp-bulk-banner-copy">
              <h3>Buying in Bulk? Save More</h3>
              <p>
                {deals!.bulkDeals.length} listing{deals!.bulkDeals.length === 1 ? '' : 's'} with seller-set bulk discount prices.
                Bulk prices apply only where the seller has set a minimum order quantity.
              </p>
            </div>
            <button
              type="button"
              className="dp-bulk-cta"
              onClick={() => {
                setActiveCategory('ALL');
                setMinDiscount(0);
                setSort('highest_discount');
                setBulkOnly(true);
                setSearch('');
                document.getElementById('all-deals')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              <Layers size={16} /> View {deals!.bulkDeals.length} Bulk Deal{deals!.bulkDeals.length === 1 ? '' : 's'}
            </button>
          </div>
        </div>
      )}

      {/* ── SECTION 5: ALL DEALS ── */}
      <div id="all-deals" className="dp-section" style={{ paddingTop: '1rem' }}>
        <div className="dp-section-head">
          <h2>Explore All Deals</h2>
          <p>Compare current seller-posted discounts and bulk prices.</p>
        </div>

        {/* Controls */}
        <div className="dp-controls">
          <div className="dp-search-wrap">
            <Search size={15} />
            <input
              type="text"
              className="dp-search-input"
              placeholder="Search by product or seller…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Filter deals"
            />
          </div>

          <select className="dp-select" value={activeCategory} onChange={(e) => setActiveCategory(e.target.value as CatId)} aria-label="Filter by category">
            {DEAL_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>

          <select className="dp-select" value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="Sort deals">
            <option value="recommended">Recommended</option>
            <option value="highest_discount">Highest Discount</option>
            <option value="lowest_price">Lowest Price</option>
            <option value="highest_price">Highest Price</option>
            <option value="newest">Newest</option>
          </select>

          <select className="dp-select" value={minDiscount} onChange={(e) => setMinDiscount(Number(e.target.value) as MinDiscountFilter)} aria-label="Filter by discount">
            <option value={0}>All Discounts</option>
            <option value={10}>10% and Above</option>
            <option value={20}>20% and Above</option>
            <option value={30}>30% and Above</option>
            <option value={40}>40% and Above</option>
          </select>

          {(deals?.bulkDeals.length ?? 0) > 0 && (
            <button
              type="button"
              onClick={() => setBulkOnly((v) => !v)}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 5,
                padding: '7px 14px', borderRadius: 9, border: '1px solid',
                borderColor: bulkOnly ? '#3b82f6' : '#d1d5db',
                background: bulkOnly ? 'rgba(59,130,246,0.1)' : 'transparent',
                color: bulkOnly ? '#3b82f6' : '#6b7280',
                fontWeight: 600, fontSize: '0.82rem', cursor: 'pointer', fontFamily: 'inherit',
                whiteSpace: 'nowrap',
              }}
              aria-pressed={bulkOnly}
            >
              <Layers size={13} /> Bulk only {bulkOnly && <X size={11} />}
            </button>
          )}

          <input
            type="number"
            className="dp-search-input"
            placeholder="Min GHS"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            aria-label="Minimum price"
            style={{ maxWidth: 110 }}
          />
          <input
            type="number"
            className="dp-search-input"
            placeholder="Max GHS"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            aria-label="Maximum price"
            style={{ maxWidth: 110 }}
          />
        </div>

        {/* Results bar */}
        <div className="dp-results-bar">
          <span className="dp-results-count">
            <strong>{filteredProducts.length}</strong> {filteredProducts.length === 1 ? 'deal' : 'deals'} found
            {bulkOnly && <span style={{ marginLeft: 8, padding: '2px 8px', borderRadius: 5, background: 'rgba(59,130,246,0.1)', color: '#3b82f6', fontSize: '0.75rem', fontWeight: 700 }}>Bulk only</span>}
          </span>
          {hasActiveFilters && (
            <button type="button" className="dp-clear-btn" onClick={clearFilters}>
              <X size={13} /> Clear filters
            </button>
          )}
        </div>

        {/* Grid */}
        <div className="dp-grid">
          {filteredProducts.length === 0 ? (
            <div className="dp-empty">
              <div className="dp-empty-icon"><BadgePercent size={28} color="#9ca3af" /></div>
              <h3>No deals match your filters</h3>
              <p>Try adjusting your search or clearing the filters to see more offers.</p>
              <button type="button" className="dp-btn-primary" onClick={clearFilters} style={{ margin: '0 auto' }}>
                Clear Filters
              </button>
            </div>
          ) : (
            filteredProducts.map((p) => (
              <DealCard
                key={p.id}
                product={p}
                wishlist={wishlist}
                onWishlist={handleWishlist}
                onDetail={setSelectedProduct}
              />
            ))
          )}
        </div>
      </div>

      {/* ── SECTION 6: WHY SHOP DEALS ── */}
      <div style={{ background: '#f0fdf4', borderTop: '1px solid #d1fae5', borderBottom: '1px solid #d1fae5' }}>
        <div className="dp-section">
          <div className="dp-section-head" style={{ textAlign: 'center', maxWidth: 520, margin: '0 auto 2rem' }}>
            <h2>How deals work on FarmLink</h2>
            <p>Discounts are computed from seller-published prices and offer fields — no sample deals.</p>
          </div>
          <div className="dp-trust-grid">
            {[
              { icon: <TrendingDown size={22} color="#10b981" />, title: 'Seller-Set Prices', desc: 'Every price and discount comes from the seller’s live listing.' },
              { icon: <ShieldCheck size={22} color="#10b981" />, title: 'Verified Purchase Badges', desc: 'Shown only where a buyer has a delivered or completed order for the listing.' },
              { icon: <Award size={22} color="#10b981" />, title: 'Flash & Bulk Offers', desc: 'Flash sale and bulk prices appear only when a seller has configured them.' },
              { icon: <CheckCircle size={22} color="#10b981" />, title: 'Honest Empty States', desc: 'When no seller has posted a discount, the deals page shows nothing fake.' },
            ].map((t) => (
              <div key={t.title} className="dp-trust-card">
                <div className="dp-trust-icon">{t.icon}</div>
                <h4>{t.title}</h4>
                <p>{t.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── SECTION 7: SELLER CTA ── */}
      <div className="dp-section">
        <div className="dp-seller-cta">
          <div className="dp-seller-cta-copy">
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 12px', borderRadius: 999, background: '#ecfdf5', border: '1px solid #d1fae5', color: '#065f46', fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.85rem' }}>
              <Tag size={11} /> For Sellers
            </div>
            <h3>Have Products to Sell? Turn Them Into Great Deals.</h3>
            <p>
              Reach more farmers and buyers by showcasing your special offers on FarmLink.
              Set flash sales, bulk discounts and featured listings directly from your dashboard.
            </p>
          </div>
          <div className="dp-seller-cta-action">
            <Link href="/dashboard" className="dp-btn-primary" style={{ fontSize: '0.93rem', padding: '0.85rem 1.75rem' }}>
              <DollarSign size={16} /> Explore Selling Opportunities
            </Link>
          </div>
        </div>
      </div>

      {/* ── DETAIL MODAL ── */}
      {selectedProduct && deals && (
        <DetailModal
          product={selectedProduct}
          deals={deals}
          onClose={() => setSelectedProduct(null)}
          onCart={handleCart}
        />
      )}
    </div>
  );
}
