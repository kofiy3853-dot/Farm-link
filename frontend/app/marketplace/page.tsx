/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { Suspense, useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {
  Search, ShoppingCart, Leaf, TrendingUp, MapPin, ShieldCheck,
  AlertCircle, RefreshCw, SlidersHorizontal, Heart, X,
  ChevronDown, Filter, Package, ArrowUpRight, Plus,
} from 'lucide-react';
import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { useCartStore } from '@/lib/cartStore';
import { useWishlistStore } from '@/lib/wishlistStore';
import {
  ALLOWED_CATEGORY_FILTERS,
  MARKETPLACE_CATEGORIES as CATEGORIES,
  formatCategory,
} from '@/lib/productCategories';
import { CategoryIllustration } from '@/components/AgriIllustrations';
import toast, { Toaster } from 'react-hot-toast';
import '../marketplace.css';

const REGIONS = [
  'Greater Accra', 'Ashanti Region', 'Northern Region',
  'Volta Region', 'Brong Ahafo Region', 'Bono Region',
];
const GRADES = ['Premium', 'Grade A', 'Grade B', 'Standard'];

function MarketplaceContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated } = useAuthStore();
  const addCartItem = useCartStore((state) => state.addItem);
  const openCartDrawer = useCartStore((state) => state.openDrawer);
  const wishlist = useWishlistStore((state) => state.productIds);
  const toggleWishlistStore = useWishlistStore((state) => state.toggleWishlist);
  const [products, setProducts] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const initialSearch = searchParams.get('search')?.trim() || '';
  const [searchTerm, setSearchTerm] = useState(initialSearch);

  const queryKey = searchParams.toString();
  const [prevQueryKey, setPrevQueryKey] = useState(queryKey);

  const parseFiltersFromParams = (params: ReturnType<typeof useSearchParams>) => {
    const sortParam = params.get('sort')?.trim() || 'latest';
    const sortMap: Record<string, string> = {
      latest: 'latest',
      lowest_price: 'lowest_price',
      price_asc: 'lowest_price',
      highest_qty: 'highest_qty',
      most_trusted: 'most_trusted',
    };
    const nextCategory = (params.get('category')?.trim().toUpperCase() || 'ALL');
    return {
      category: ALLOWED_CATEGORY_FILTERS.has(nextCategory) ? nextCategory : 'ALL',
      region: params.get('region')?.trim() || '',
      qualityGrade: params.get('qualityGrade')?.trim() || '',
      isOrganic: params.get('isOrganic') === 'true',
      availableOnly: params.get('available') === 'true' || params.get('inStock') === 'true',
      minPrice: params.get('minPrice')?.trim() || '',
      maxPrice: params.get('maxPrice')?.trim() || '',
      minBulkQuantity: params.get('minBulkQuantity')?.trim() || '',
      sort: sortMap[sortParam] || 'latest',
    };
  };

  const [filters, setFilters] = useState(() => parseFiltersFromParams(searchParams));

  if (queryKey !== prevQueryKey) {
    setPrevQueryKey(queryKey);
    const q = searchParams.get('search')?.trim() || '';
    setSearchTerm((prev) => (prev === q ? prev : q));
    const parsed = parseFiltersFromParams(searchParams);
    setFilters((prev) => {
      const same = (Object.keys(parsed) as Array<keyof typeof parsed>).every((k) => parsed[k] === prev[k]);
      return same ? prev : parsed;
    });
  }

  useEffect(() => {
    let cancelled = false;
    const loadStats = async () => {
      try {
        const res = await api.get('/insights/homepage-stats');
        if (!cancelled) setStats(res.data ?? null);
      } catch (e) {
        console.error('Failed to fetch marketplace stats:', e);
        if (!cancelled) setStats(null);
      }
    };
    void loadStats();
    return () => { cancelled = true; };
  }, []);

  const fetchProducts = async () => {
    setIsLoading(true);
    setLoadError(false);
    try {
      const q = new URLSearchParams();
      if (filters.category !== 'ALL') q.append('category', filters.category);
      if (filters.region) q.append('region', filters.region);
      if (filters.qualityGrade) q.append('qualityGrade', filters.qualityGrade);
      if (filters.isOrganic) q.append('isOrganic', 'true');
      if (filters.availableOnly) q.append('available', 'true');
      if (filters.minPrice) q.append('minPrice', filters.minPrice);
      if (filters.maxPrice) q.append('maxPrice', filters.maxPrice);
      if (filters.minBulkQuantity) q.append('minBulkQuantity', filters.minBulkQuantity);
      if (filters.sort !== 'latest') q.append('sort', filters.sort);
      if (searchTerm) q.append('search', searchTerm);
      const res = await api.get(`/products?${q.toString()}`);
      setProducts(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.error('Failed to fetch products:', e);
      setLoadError(true);
      setProducts([]);
    } finally { setIsLoading(false); }
  };

  useEffect(() => {
    const id = setTimeout(() => fetchProducts(), 400);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, searchTerm]);

  const handleFilter = (key: string, value: any) =>
    setFilters(prev => ({ ...prev, [key]: value }));

  const resetFilters = () => {
    setFilters({ category: 'ALL', region: '', qualityGrade: '', isOrganic: false, availableOnly: false, minPrice: '', maxPrice: '', minBulkQuantity: '', sort: 'latest' });
    setSearchTerm('');
    router.push('/marketplace');
  };

  const toggleWishlist = async (id: string) => {
    const result = await toggleWishlistStore(id, isAuthenticated);
    if (result === 'error') {
      toast.error('Failed to sync wishlist');
    } else if (result === 'added') {
      toast.success(isAuthenticated ? 'Saved to synced wishlist' : 'Saved to browser wishlist');
    }
  };

  const activeFilterCount = [
    filters.category !== 'ALL', filters.region, filters.qualityGrade,
    filters.isOrganic, filters.availableOnly, filters.minPrice, filters.maxPrice,
    filters.minBulkQuantity, filters.sort !== 'latest',
  ].filter(Boolean).length;

  return (
    <div className="mp-page">
      <Toaster position="top-right" toastOptions={{ style: { background: '#151a18', color: '#fff' } }} />

      {/* COMPACT HEADER */}
      <div className="mp-header">
        <div className="mp-header-inner">
          <div className="mp-header-title">
            <Leaf size={16} className="mp-header-icon" />
            <span>Marketplace</span>
          </div>
          <div className="mp-header-stats">
            {[
              { icon: <Package size={13} />, val: !stats ? '—' : Number(stats.totalListings || 0).toLocaleString(), label: 'Listings' },
              { icon: <ShieldCheck size={13} />, val: !stats ? '—' : Number(stats.activeFarmers || 0).toLocaleString(), label: 'Farmers' },
              { icon: <ShoppingCart size={13} />, val: !stats ? '—' : Number(stats.ordersInTransit || 0).toLocaleString(), label: 'In Transit' },
              { icon: <TrendingUp size={13} />, val: !stats ? '—' : String(stats.regionsCovered ?? 0), label: 'Regions' },
            ].map((s, i) => (
              <div key={i} className="mp-header-stat">
                <span className="mp-header-stat-icon">{s.icon}</span>
                <span className="mp-header-stat-val">{s.val}</span>
                <span className="mp-header-stat-label">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* STICKY CONTROLS: search + category pills */}
      <div className="mp-controls">
        <div className="mp-controls-inner">
          {/* Search row */}
          <div className="mp-search-row">
            <form
              className="mp-search-bar"
              onSubmit={(e) => {
                e.preventDefault();
                const q = searchTerm.trim();
                router.push(q ? `/marketplace?search=${encodeURIComponent(q)}` : '/marketplace');
              }}
              role="search"
            >
              <Search size={18} className="mp-search-icon" />
              <input
                id="marketplace-search"
                type="text"
                className="mp-search-input"
                placeholder="Search crop, farmer, or cooperative..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                aria-label="Search marketplace"
              />
              {searchTerm && (
                <button
                  type="button"
                  className="mp-search-clear"
                  onClick={() => {
                    setSearchTerm('');
                    router.push('/marketplace');
                  }}
                  title="Clear search"
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}
              <button type="submit" className="mp-search-submit" aria-label="Search marketplace" title="Search">
                Search
              </button>
            </form>
            <button
              className={`mp-filter-toggle ${activeFilterCount > 0 ? 'active' : ''}`}
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              title="Toggle Filters"
              type="button"
            >
              <Filter size={16} />
              <span>Filters</span>
              {activeFilterCount > 0 && <span className="mp-filter-badge">{activeFilterCount}</span>}
            </button>
            <Link
              href="/wishlist"
              className="mp-filter-toggle"
              style={{ textDecoration: 'none' }}
              title="View Saved Wishlist"
            >
              <Heart size={15} color={wishlist.length > 0 ? '#ef4444' : 'currentColor'} fill={wishlist.length > 0 ? '#ef4444' : 'none'} />
              <span>Saved</span>
              {wishlist.length > 0 && <span className="mp-filter-badge">{wishlist.length}</span>}
            </Link>
          </div>

          {/* Category pills */}
          <div className="mp-cats-row">
            <span className="mp-cats-label">Category</span>
            <div className="mp-cats-scroll">
              {CATEGORIES.map(cat => (
                <button
                  key={cat.id}
                  className={`mp-cat-pill ${filters.category === cat.id ? 'active' : ''}`}
                  onClick={() => handleFilter('category', cat.id)}
                >
                  <span className="mp-cat-icon">
                    <CategoryIllustration category={cat.id} size={18} />
                  </span>
                  {cat.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* BODY */}
      <div className="mp-body">

        {/* FILTER SIDEBAR */}
        {isSidebarOpen && (
          <aside className="mp-sidebar">
            <div className="mp-sidebar-header">
              <span style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                <SlidersHorizontal size={15} /> Advanced Filters
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                {activeFilterCount > 0 && (
                  <button className="mp-reset-btn" onClick={resetFilters}>Reset</button>
                )}
                <button className="mp-close-btn" onClick={() => setIsSidebarOpen(false)} title="Close filters">
                  <X size={17} />
                </button>
              </div>
            </div>

            <div className="mp-sidebar-body">

              <div className="mp-filter-group">
                <label htmlFor="category-select" className="mp-filter-label">Category</label>
                <div className="mp-select-wrap">
                  <select id="category-select" className="mp-select" value={filters.category} onChange={e => handleFilter('category', e.target.value)}>
                    {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </select>
                  <ChevronDown size={13} className="mp-select-arrow" />
                </div>
              </div>

              <div className="mp-filter-group">
                <label htmlFor="sort-select" className="mp-filter-label">Sort By</label>
                <div className="mp-select-wrap">
                  <select id="sort-select" className="mp-select" value={filters.sort} onChange={e => handleFilter('sort', e.target.value)}>
                    <option value="latest">Recently Added</option>
                    <option value="lowest_price">Lowest Price</option>
                    <option value="highest_qty">Highest Quantity</option>
                    <option value="most_trusted">Most Established Seller</option>
                  </select>
                  <ChevronDown size={13} className="mp-select-arrow" />
                </div>
              </div>

              <div className="mp-filter-group">
                <label className="mp-filter-label">Price Range (GHS)</label>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <input id="min-price" type="number" className="mp-input" placeholder="Min" value={filters.minPrice} onChange={e => handleFilter('minPrice', e.target.value)} title="Min price" />
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem', flexShrink: 0 }}>–</span>
                  <input id="max-price" type="number" className="mp-input" placeholder="Max" value={filters.maxPrice} onChange={e => handleFilter('maxPrice', e.target.value)} title="Max price" />
                </div>
              </div>

              <div className="mp-filter-group">
                <label htmlFor="bulk-qty" className="mp-filter-label">Min. Bulk Qty (MT)</label>
                <input id="bulk-qty" type="number" className="mp-input" placeholder="e.g. 50" value={filters.minBulkQuantity} onChange={e => handleFilter('minBulkQuantity', e.target.value)} title="Min bulk qty" />
              </div>

              <div className="mp-filter-group">
                <label htmlFor="region-select" className="mp-filter-label">Source Region</label>
                <div className="mp-select-wrap">
                  <select id="region-select" className="mp-select" value={filters.region} onChange={e => handleFilter('region', e.target.value)}>
                    <option value="">All Regions</option>
                    {REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                  <ChevronDown size={13} className="mp-select-arrow" />
                </div>
              </div>

              <div className="mp-filter-group">
                <label htmlFor="grade-select" className="mp-filter-label">Quality Grade</label>
                <div className="mp-select-wrap">
                  <select id="grade-select" className="mp-select" value={filters.qualityGrade} onChange={e => handleFilter('qualityGrade', e.target.value)}>
                    <option value="">Any Grade</option>
                    {GRADES.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                  <ChevronDown size={13} className="mp-select-arrow" />
                </div>
              </div>

              <label htmlFor="organic-check" className={`mp-toggle-label ${filters.isOrganic ? 'active' : ''}`}>
                <input id="organic-check" type="checkbox" checked={filters.isOrganic} onChange={e => handleFilter('isOrganic', e.target.checked)} className="mp-toggle-input" title="Organic only" />
                <span className="mp-toggle-track"><span className="mp-toggle-thumb" /></span>
                <span>Organic Certified Only</span>
              </label>

              <label htmlFor="available-check" className={`mp-toggle-label ${filters.availableOnly ? 'active' : ''}`}>
                <input id="available-check" type="checkbox" checked={filters.availableOnly} onChange={e => handleFilter('availableOnly', e.target.checked)} className="mp-toggle-input" title="Available now only" />
                <span className="mp-toggle-track"><span className="mp-toggle-thumb" /></span>
                <span>Available Now Only</span>
              </label>

            </div>
          </aside>
        )}

        {/* PRODUCTS */}
        <main className="mp-main">
          <div className="mp-results-meta">
            <span className="mp-results-count">
              {isLoading ? 'Fetching listings…' : loadError ? 'Could not load listings' : `${products.length} ${products.length === 1 ? 'listing' : 'listings'} found`}
            </span>
            {activeFilterCount > 0 && (
              <button className="mp-clear-link" onClick={resetFilters}><X size={12} /> Clear filters</button>
            )}
          </div>

          {isLoading ? (
            <div className="mp-loading">
              <div className="mp-loading-spinner"><RefreshCw size={30} className="mp-spin" /></div>
              <p>Loading listings...</p>
            </div>
          ) : loadError ? (
            <div className="mp-empty">
              <div className="mp-empty-icon error"><AlertCircle size={40} /></div>
              <h3>Couldn&apos;t load listings</h3>
              <p>We couldn&apos;t reach the marketplace right now. Check your connection and try again.</p>
              <button className="mp-empty-btn" onClick={() => fetchProducts()}>Try Again</button>
            </div>
          ) : products.length === 0 ? (
            <div className="mp-empty">
              <div className="mp-empty-icon"><Leaf size={40} /></div>
              <h3>No produce found</h3>
              <p>Try adjusting your filters or search terms.</p>
              <button className="mp-empty-btn" onClick={resetFilters}>Clear All Filters</button>
            </div>
          ) : (
            <div className="mp-grid">
              {products.map(product => (
                <div key={product.id} className="mp-card" onClick={() => router.push(`/products/${product.id}`)}>

                  <div className="mp-card-img">
                    {product.imageUrls?.length > 0 ? (
                      <Image
                        src={product.imageUrls[0]} alt={product.name} fill
                        className="mp-card-photo"
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      />
                    ) : (
                      <div className="mp-card-no-img"><Leaf size={32} /></div>
                    )}
                    <div className="mp-card-badges">
                      {product.category && <span className="mp-badge category">{formatCategory(product.category)}</span>}
                      {product.isOrganic && <span className="mp-badge organic">Organic</span>}
                      {product.qualityGrade && <span className="mp-badge grade">{product.qualityGrade}</span>}
                    </div>
                    <button
                      className={`mp-wish-btn ${wishlist.includes(product.id) ? 'active' : ''}`}
                      onClick={e => { e.stopPropagation(); void toggleWishlist(product.id); }}
                      title="Save to wishlist"
                    >
                      <Heart size={15} fill={wishlist.includes(product.id) ? 'currentColor' : 'none'} />
                    </button>
                  </div>

                  <div className="mp-card-body">
                    <Link href={`/farmers/${product.farmer.id}`} onClick={e => e.stopPropagation()} className="mp-farmer-row">
                      <div className="mp-farmer-avatar">{product.farmer.name.charAt(0)}</div>
                      <span className="mp-farmer-name">{product.farmer.name}</span>
                      {product.farmer.isVerified && <ShieldCheck size={13} className="mp-verified-icon" />}
                      <ArrowUpRight size={12} className="mp-farmer-arrow" />
                    </Link>

                    <h3 className="mp-card-title">{product.name}</h3>

                    <div className="mp-card-loc">
                      <MapPin size={12} />
                      <span>{product.region}</span>
                    </div>

                    <div className="mp-card-divider" />

                    <div className="mp-price-row">
                      <div>
                        <div className="mp-price-label">Wholesale Price</div>
                        <div className="mp-price-val">
                          GHS {product.price.toLocaleString()}
                          <span className="mp-price-unit">/MT</span>
                        </div>
                      </div>
                      <div className="mp-qty-block">
                        <div className="mp-price-label">Available</div>
                        <div className="mp-qty-val">{product.availableQuantity} MT</div>
                      </div>
                    </div>

                    <div className="mp-meta-row">
                      <span>Min: <strong>{product.minOrderQuantity} MT</strong></span>
                      <span suppressHydrationWarning>
                        {new Date(product.harvestDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                    </div>

                    <div className="mp-cta-row">
                      <button
                        className="mp-btn-buy"
                        title={`Add ${product.name} to cart`}
                        onClick={(e) => {
                          e.stopPropagation();
                          addCartItem({
                            productId: product.id,
                            name: product.name,
                            price: product.price,
                            imageUrl: product.imageUrls?.[0],
                            category: product.category,
                            region: product.region,
                            farmerId: product.farmer?.id,
                            farmerName: product.farmer?.name,
                            minOrderQuantity: product.minOrderQuantity || 1,
                            availableQuantity: product.availableQuantity || 1,
                            isOrganic: product.isOrganic,
                            qualityGrade: product.qualityGrade,
                          });
                          toast.success(`${product.name} added to cart`);
                          openCartDrawer();
                        }}
                      >
                        <Plus size={14} /> Add to Cart
                      </button>
                      <button
                        className="mp-btn-quote"
                        title={`Buy ${product.name} now`}
                        onClick={(e) => { e.stopPropagation(); router.push(`/checkout/${product.id}`); }}
                      >
                        <ShoppingCart size={13} /> Buy Now
                      </button>
                    </div>
                  </div>

                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default function MarketplacePage() {
  return (
    <Suspense fallback={<div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading marketplace...</div>}>
      <MarketplaceContent />
    </Suspense>
  );
}
