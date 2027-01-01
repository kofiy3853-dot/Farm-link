'use client';

/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Heart,
  ShoppingCart,
  Trash2,
  MapPin,
  ShieldCheck,
  ArrowLeft,
  Plus,
  RefreshCw,
  Cloud,
} from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { useCartStore } from '@/lib/cartStore';
import { useWishlistStore, type WishlistProduct } from '@/lib/wishlistStore';
import { formatCategory } from '@/lib/productCategories';
import { CategoryIllustration } from '@/components/AgriIllustrations';

export default function WishlistPage() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuthStore();
  const { productIds, items, isLoading, refreshWishlist, syncWithServer, toggleWishlist } =
    useWishlistStore();
  const addCartItem = useCartStore((state) => state.addItem);
  const openCartDrawer = useCartStore((state) => state.openDrawer);

  const [guestProducts, setGuestProducts] = useState<WishlistProduct[]>([]);
  const [guestLoading, setGuestLoading] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (isAuthenticated && user?.id) {
      void syncWithServer(user.id).then(() => refreshWishlist(true));
    } else if (productIds.length > 0) {
      let alive = true;
      // Fetch product details for local guest wishlist entries
      Promise.all(
        productIds.map((pid) =>
          api
            .get<WishlistProduct>(`/products/${pid}`)
            .then((res) => res.data)
            .catch(() => null)
        )
      )
        .then((results) => {
          if (alive) {
            setGuestProducts(results.filter((p): p is WishlistProduct => Boolean(p)));
          }
        })
        .finally(() => {
          if (alive) setGuestLoading(false);
        });
      return () => {
        alive = false;
      };
    }
  }, [authLoading, isAuthenticated, user?.id, syncWithServer, refreshWishlist, productIds]);

  const displayedProducts: WishlistProduct[] = isAuthenticated
    ? items.map((entry) => entry.product)
    : guestProducts.filter((p) => productIds.includes(p.id));

  const busy = authLoading || isLoading || guestLoading;

  const handleRemove = async (productId: string, name: string) => {
    const status = await toggleWishlist(productId, isAuthenticated);
    if (status === 'error') {
      toast.error('Failed to update wishlist.');
      return;
    }
    toast.success(`Removed ${name} from wishlist`);
  };

  return (
    <div style={{ maxWidth: 1280, margin: '0 auto', width: '100%', padding: '2rem clamp(1rem, 4vw, 2.5rem) 4rem' }} className="animate-fade-in">
      <Toaster position="top-right" toastOptions={{ style: { background: '#151a18', color: '#fff' } }} />

      <div style={{ marginBottom: '1.25rem' }}>
        <Link
          href="/marketplace"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)', fontSize: '0.88rem', textDecoration: 'none' }}
        >
          <ArrowLeft size={16} /> Back to Marketplace
        </Link>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.75rem' }}>
        <div>
          <h1 style={{ fontSize: 'clamp(1.65rem, 3vw, 2.25rem)', fontWeight: 800, color: 'var(--text-main)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Heart size={26} color="#ef4444" fill="#ef4444" />
            Saved Wishlist ({displayedProducts.length})
          </h1>
          <p style={{ color: 'var(--text-muted)', margin: '0.4rem 0 0', fontSize: '0.94rem' }}>
            {isAuthenticated
              ? 'Synced to your FarmLink account — access your saved listings from any device.'
              : 'Saved in this browser. Sign in to sync your wishlist across devices.'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', alignItems: 'center' }}>
          {isAuthenticated ? (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '0.45rem 0.85rem',
                borderRadius: 999,
                background: 'rgba(16, 185, 129, 0.12)',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                color: '#34d399',
                fontSize: '0.8rem',
                fontWeight: 700,
              }}
            >
              <Cloud size={14} /> Cloud Synced
            </span>
          ) : (
            <Link href="/login" className="btn-secondary" style={{ textDecoration: 'none', padding: '0.5rem 0.95rem', fontSize: '0.85rem' }}>
              Sign in to Sync Across Devices
            </Link>
          )}
          <button
            type="button"
            onClick={() => void refreshWishlist(isAuthenticated)}
            className="btn-secondary"
            style={{ padding: '0.5rem 0.9rem', fontSize: '0.85rem', gap: 6 }}
          >
            <RefreshCw size={14} className={busy ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>
      </div>

      {busy && displayedProducts.length === 0 ? (
        <div className="glass-card" style={{ padding: '3.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          <RefreshCw size={28} className="animate-spin" style={{ margin: '0 auto 0.75rem', display: 'block', color: '#10b981' }} />
          Loading your wishlist...
        </div>
      ) : displayedProducts.length === 0 ? (
        <div className="glass-card" style={{ padding: '4rem 2rem', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.85rem' }}>
          <Heart size={42} color="var(--text-muted)" style={{ opacity: 0.35 }} />
          <h2 style={{ margin: 0, fontSize: '1.25rem', color: 'var(--text-main)' }}>Your wishlist is empty</h2>
          <p style={{ margin: 0, color: 'var(--text-muted)', maxWidth: 420 }}>
            Tap the heart icon on any produce card in the Marketplace to save listings for quick comparison or bulk ordering later.
          </p>
          <Link href="/marketplace" className="btn-primary" style={{ textDecoration: 'none' }}>
            Explore Marketplace
          </Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 290px), 1fr))', gap: '1.35rem' }}>
          {displayedProducts.map((p) => {
            const imgSrc = p.imageUrls?.[0]?.replace('https://res.cloudinary.com', '/media');
            return (
              <article
                key={p.id}
                className="glass-card"
                style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
              >
                <Link href={`/products/${p.id}`} style={{ position: 'relative', height: 190, display: 'block', background: 'rgba(0,0,0,0.25)' }}>
                  {imgSrc ? (
                    <img src={imgSrc} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <CategoryIllustration category={p.category} size={64} />
                    </div>
                  )}
                  {p.category && (
                    <span style={{ position: 'absolute', top: 10, left: 10, padding: '3px 9px', borderRadius: 6, background: 'rgba(13,17,16,0.8)', color: '#93c5fd', fontSize: '0.7rem', fontWeight: 700, border: '1px solid rgba(59,130,246,0.3)' }}>
                      {formatCategory(p.category)}
                    </span>
                  )}
                </Link>

                <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                    <div>
                      <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700, color: 'var(--text-main)' }}>
                        <Link href={`/products/${p.id}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                          {p.name}
                        </Link>
                      </h2>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>
                        <MapPin size={12} color="#10b981" /> {p.region}
                        {p.farmer?.isVerified && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: '#34d399' }}>
                            · <ShieldCheck size={12} /> {p.farmer.name}
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleRemove(p.id, p.name)}
                      title="Remove from wishlist"
                      aria-label={`Remove ${p.name} from wishlist`}
                      style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', color: '#f87171', borderRadius: 8, width: 32, height: 32, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', paddingTop: '0.5rem', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                    <strong style={{ fontSize: '1.15rem', color: '#34d399' }}>
                      GHS {p.price.toLocaleString()} <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--text-muted)' }}>/ MT</span>
                    </strong>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {p.availableQuantity} MT available
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: '0.6rem', marginTop: 'auto', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      disabled={p.isSoldOut}
                      onClick={() => {
                        addCartItem({
                          productId: p.id,
                          name: p.name,
                          price: p.price,
                          imageUrl: p.imageUrls?.[0],
                          category: p.category,
                          region: p.region,
                          farmerId: p.farmer?.id,
                          farmerName: p.farmer?.name,
                          minOrderQuantity: p.minOrderQuantity || 1,
                          availableQuantity: p.availableQuantity || 1,
                          isOrganic: p.isOrganic,
                          qualityGrade: p.qualityGrade,
                        });
                        toast.success(`${p.name} added to cart`);
                        openCartDrawer();
                      }}
                      className="btn-secondary"
                      style={{ flex: '1 1 115px', padding: '0.6rem 0.75rem', fontSize: '0.84rem', gap: 5 }}
                    >
                      <Plus size={14} /> Add to Cart
                    </button>
                    <Link
                      href={`/checkout/${p.id}`}
                      className="btn-primary"
                      style={{ flex: '1 1 100px', textDecoration: 'none', padding: '0.6rem 0.75rem', fontSize: '0.84rem', gap: 5 }}
                    >
                      <ShoppingCart size={14} /> Buy Now
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
