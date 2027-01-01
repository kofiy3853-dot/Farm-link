'use client';

/* eslint-disable @next/next/no-img-element */

import Link from 'next/link';
import {
  X,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  MapPin,
  Store,
} from 'lucide-react';
import { useCartStore } from '@/lib/cartStore';
import { CategoryIllustration } from './AgriIllustrations';

export default function CartDrawer() {
  const { items, isDrawerOpen, closeDrawer, updateQuantity, removeItem, clearCart } =
    useCartStore();

  if (!isDrawerOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalMT = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <>
      <div
        onClick={closeDrawer}
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.65)',
          backdropFilter: 'blur(4px)',
          zIndex: 1200,
        }}
      />
      <aside
        aria-label="Shopping Cart"
        style={{
          position: 'fixed',
          top: 0,
          right: 0,
          bottom: 0,
          width: 'min(420px, 100vw)',
          backgroundColor: '#0f1412',
          borderLeft: '1px solid rgba(255, 255, 255, 0.1)',
          zIndex: 1210,
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '-12px 0 40px rgba(0, 0, 0, 0.55)',
        }}
      >
        <div
          style={{
            padding: '1.2rem 1.35rem',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <ShoppingCart size={20} color="#10b981" />
            <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800, color: 'var(--text-main)' }}>
              Produce Cart ({items.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close cart"
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              border: '1px solid rgba(255, 255, 255, 0.1)',
              background: 'rgba(255, 255, 255, 0.04)',
              color: 'var(--text-muted)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <X size={17} />
          </button>
        </div>

        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '1rem 1.35rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.85rem',
          }}
        >
          {items.length === 0 ? (
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                gap: '0.75rem',
                color: 'var(--text-muted)',
                padding: '2rem 1rem',
              }}
            >
              <ShoppingCart size={40} style={{ opacity: 0.35 }} />
              <p style={{ margin: 0, fontWeight: 700, color: 'var(--text-main)' }}>
                Your cart is empty
              </p>
              <p style={{ margin: 0, fontSize: '0.86rem', maxWidth: 260 }}>
                Add multiple crops or livestock listings from the marketplace to check out together.
              </p>
              <Link
                href="/marketplace"
                onClick={closeDrawer}
                className="btn-primary"
                style={{ textDecoration: 'none', padding: '0.65rem 1.2rem', fontSize: '0.88rem' }}
              >
                Browse Marketplace
              </Link>
            </div>
          ) : (
            items.map((item) => {
              const imgSrc = item.imageUrl?.replace('https://res.cloudinary.com', '/media');
              return (
                <div
                  key={item.productId}
                  style={{
                    padding: '0.9rem',
                    borderRadius: 14,
                    background: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.7rem',
                  }}
                >
                  <div style={{ display: 'flex', gap: '0.8rem', alignItems: 'center' }}>
                    <div
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: 10,
                        overflow: 'hidden',
                        background: 'rgba(255, 255, 255, 0.04)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {imgSrc ? (
                        <img
                          src={imgSrc}
                          alt={item.name}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        <CategoryIllustration category={item.category} size={34} />
                      )}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <Link
                        href={`/products/${item.productId}`}
                        onClick={closeDrawer}
                        style={{
                          fontWeight: 700,
                          fontSize: '0.94rem',
                          color: 'var(--text-main)',
                          textDecoration: 'none',
                          display: 'block',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {item.name}
                      </Link>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: 2 }}>
                        {item.farmerName && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                            <Store size={11} /> {item.farmerName}
                          </span>
                        )}
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                          <MapPin size={11} color="#10b981" /> {item.region}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.productId)}
                      aria-label={`Remove ${item.name}`}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#f87171',
                        cursor: 'pointer',
                        padding: 4,
                      }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                        disabled={item.quantity <= item.minOrderQuantity}
                        aria-label="Decrease quantity"
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: 8,
                          border: '1px solid rgba(255, 255, 255, 0.14)',
                          background: 'rgba(255, 255, 255, 0.04)',
                          color: 'var(--text-main)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: item.quantity <= item.minOrderQuantity ? 'not-allowed' : 'pointer',
                          opacity: item.quantity <= item.minOrderQuantity ? 0.45 : 1,
                        }}
                      >
                        <Minus size={13} />
                      </button>
                      <span style={{ minWidth: 52, textAlign: 'center', fontWeight: 700, fontSize: '0.86rem', color: 'var(--text-main)' }}>
                        {item.quantity} MT
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                        disabled={item.quantity >= item.availableQuantity}
                        aria-label="Increase quantity"
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: 8,
                          border: '1px solid rgba(255, 255, 255, 0.14)',
                          background: 'rgba(255, 255, 255, 0.04)',
                          color: 'var(--text-main)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: item.quantity >= item.availableQuantity ? 'not-allowed' : 'pointer',
                          opacity: item.quantity >= item.availableQuantity ? 0.45 : 1,
                        }}
                      >
                        <Plus size={13} />
                      </button>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <strong style={{ color: '#34d399', fontSize: '0.94rem' }}>
                        GHS {(item.price * item.quantity).toLocaleString()}
                      </strong>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                        GHS {item.price.toLocaleString()}/MT
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {items.length > 0 && (
          <div
            style={{
              padding: '1.15rem 1.35rem',
              borderTop: '1px solid rgba(255, 255, 255, 0.08)',
              backgroundColor: 'rgba(0, 0, 0, 0.3)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
              <span>Produce Subtotal ({totalMT} MT)</span>
              <strong style={{ fontSize: '1.12rem', color: 'var(--text-main)' }}>
                GHS {subtotal.toLocaleString()}
              </strong>
            </div>

            <Link
              href="/cart"
              onClick={closeDrawer}
              className="btn-primary"
              style={{ width: '100%', textDecoration: 'none', gap: '0.45rem' }}
            >
              Proceed to Cart Checkout <ArrowRight size={16} />
            </Link>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Link
                href="/marketplace"
                onClick={closeDrawer}
                style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textDecoration: 'underline' }}
              >
                Continue shopping
              </Link>
              <button
                type="button"
                onClick={clearCart}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#f87171',
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
              >
                Clear cart
              </button>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
