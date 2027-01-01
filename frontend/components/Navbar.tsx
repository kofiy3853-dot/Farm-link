'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
    Leaf, LogOut, Search, ChevronDown, LayoutDashboard,
    Package, ShieldAlert, Menu, X, Truck, Wallet,
    MessageSquare, ShoppingCart, Heart
} from 'lucide-react';
import { useAuthStore } from '@/lib/store';
import { useCartStore } from '@/lib/cartStore';
import { useWishlistStore } from '@/lib/wishlistStore';
import NotificationBell from './NotificationBell';
import CartDrawer from './CartDrawer';

const CENTER_LINKS = [
    { name: 'Home', path: '/' },
    { name: 'Marketplace', path: '/marketplace' },
    { name: 'Deals', path: '/deals' },
    { name: 'Logistics', path: '/logistics' },
    { name: 'Agric News', path: '/agric-news' },
    { name: 'About', path: '/about' },
];

function getDashboardLink(role?: string) {
    switch (role) {
        case 'FARMER':
            return { href: '/dashboard', label: 'Farmer Dashboard', icon: <LayoutDashboard size={16} color="var(--primary-color)" /> };
        case 'CUSTOMER':
            return { href: '/buyer-dashboard', label: 'Buyer Dashboard', icon: <LayoutDashboard size={16} color="#3b82f6" /> };
        case 'LOGISTICS':
            return { href: '/logistics-dashboard', label: 'Logistics Dashboard', icon: <Truck size={16} color="#10b981" /> };
        case 'EXPERT':
            return { href: '/expert-dashboard', label: 'Expert Dashboard', icon: <LayoutDashboard size={16} color="#8b5cf6" /> };
        case 'ADMIN':
            return { href: '/admin', label: 'Admin Panel', icon: <ShieldAlert size={16} color="#f59e0b" /> };
        default:
            return { href: '/buyer-dashboard', label: 'Dashboard', icon: <LayoutDashboard size={16} /> };
    }
}

export default function Navbar() {
    const [isScrolled, setIsScrolled] = useState(false);
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [mounted, setMounted] = useState(false);
    const pathname = usePathname();
    const router = useRouter();
    const profileRef = useRef<HTMLDivElement>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const { user, isAuthenticated, logout, initAuth } = useAuthStore();
    const cartCount = useCartStore((state) => state.items.length);
    const openCartDrawer = useCartStore((state) => state.openDrawer);
    const wishlistCount = useWishlistStore((state) => state.productIds.length);
    const syncWishlist = useWishlistStore((state) => state.syncWithServer);
    const resetWishlistSync = useWishlistStore((state) => state.resetSync);

    useEffect(() => {
        initAuth();
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setMounted(true);

        const handleScroll = () => setIsScrolled(window.scrollY > 20);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
        // initAuth is a store action — stable reference, intentionally excluded
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (isAuthenticated && user?.id) {
            void syncWishlist(user.id);
        } else {
            resetWishlistSync();
        }
    }, [isAuthenticated, user?.id, syncWishlist, resetWishlistSync]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
                setIsProfileOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setIsProfileOpen(false);
                setIsMobileMenuOpen(false);
            }
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                const menu = dropdownRef.current;
                if (!menu) return;
                const items = Array.from(
                    menu.querySelectorAll<HTMLElement>('[role="menuitem"]')
                );
                if (!items.length) return;
                const focused = document.activeElement as HTMLElement;
                const idx = items.indexOf(focused);
                if (event.key === 'ArrowDown') {
                    event.preventDefault();
                    items[(idx + 1) % items.length]?.focus();
                } else {
                    event.preventDefault();
                    items[(idx - 1 + items.length) % items.length]?.focus();
                }
            }
        };
        document.addEventListener('keydown', handleEscape);
        return () => document.removeEventListener('keydown', handleEscape);
    }, []);

    // Close menus on navigation.
    useEffect(() => {
        setIsProfileOpen(false);
        setIsMobileMenuOpen(false);
    }, [pathname]);

    if (!mounted) return <nav className="glass-nav nav-placeholder"></nav>;

    const handleLogout = () => {
        logout();
        setIsProfileOpen(false);
        setIsMobileMenuOpen(false);
        router.push('/');
    };

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const q = searchQuery.trim();
        if (!q) return;
        router.push(`/marketplace?search=${encodeURIComponent(q)}`);
        setSearchQuery('');
        setIsMobileMenuOpen(false);
    };

    const isActiveLink = (path: string) => (path === '/' ? pathname === '/' : pathname === path || pathname.startsWith(`${path}/`));
    const dashboard = getDashboardLink(user?.role);
    const walletHref = user?.role === 'LOGISTICS' ? '/logistics-dashboard/wallet' : '/wallet';
    const canRequestTransport = user?.role === 'FARMER' || user?.role === 'CUSTOMER' || user?.role === 'ADMIN';
    const showDeliveries = isAuthenticated;

    const CartButton = ({ className }: { className?: string }) => (
        <button
            type="button"
            onClick={openCartDrawer}
            className={className || 'nav-link'}
            style={{ position: 'relative', padding: '8px', display: 'flex', alignItems: 'center', borderRadius: '50%', background: 'none', border: 'none', cursor: 'pointer' }}
            title="Shopping cart"
            aria-label={`Shopping cart${cartCount > 0 ? `, ${cartCount} items` : ''}`}
        >
            <ShoppingCart size={19} />
            {cartCount > 0 && (
                <span style={{ position: 'absolute', top: 1, right: 0, minWidth: 17, height: 17, borderRadius: 999, backgroundColor: 'var(--primary-color)', color: '#fff', fontSize: '0.65rem', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 4px' }}>
                    {cartCount}
                </span>
            )}
        </button>
    );

    return (
        <nav className={`glass-nav ${isScrolled ? 'scrolled' : ''}`}>
            <div className="nav-container">
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <button
                        className="nav-mobile-btn mobile-only"
                        onClick={() => setIsMobileMenuOpen((v) => !v)}
                        aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
                        aria-expanded={isMobileMenuOpen}
                        aria-controls="mobile-nav-drawer"
                        title={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
                    >
                        {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
                    </button>
                    <Link href="/" className="nav-logo group">
                        <Leaf className="logo-icon" />
                        <span className="logo-text" style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)' }}>FarmLink</span>
                    </Link>
                </div>

                <div className="nav-links desktop-only">
                    {CENTER_LINKS.map((link) => {
                        const active = isActiveLink(link.path);
                        return (
                            <Link key={link.path} href={link.path} className={`nav-link ${active ? 'active' : ''}`}>
                                <span>{link.name}</span>
                            </Link>
                        );
                    })}
                </div>

                <div className="nav-actions desktop-only">
                    <form onSubmit={handleSearchSubmit} className="nav-search-wrapper">
                        <input
                            type="text"
                            placeholder="Search produce..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="input-field nav-search-input"
                            aria-label="Search produce"
                        />
                        <button
                            type="submit"
                            className="nav-search-btn"
                            aria-label="Search"
                            title="Search"
                            disabled={!searchQuery.trim()}
                            style={{ border: 'none', background: 'var(--primary-color)', color: '#fff', borderRadius: '10px', padding: '8px 10px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: searchQuery.trim() ? 'pointer' : 'not-allowed', opacity: searchQuery.trim() ? 1 : 0.6 }}
                        >
                            <Search size={14} />
                        </button>
                    </form>

                    <CartButton />

                    {isAuthenticated ? (
                        <>
                            <Link
                                href="/messages"
                                className="nav-link"
                                style={{ padding: '8px', display: 'flex', alignItems: 'center', borderRadius: '50%' }}
                                title="Messages"
                                aria-label="Messages"
                            >
                                <MessageSquare size={19} />
                            </Link>

                            <NotificationBell />

                            <div style={{ position: 'relative' }} ref={profileRef}>
                                <button
                                    onClick={() => setIsProfileOpen((v) => !v)}
                                    className="nav-profile-toggle"
                                    aria-label="Account menu"
                                    aria-expanded={isProfileOpen}
                                    aria-haspopup="true"
                                    title="Account menu"
                                >
                                    <div className="user-avatar">
                                        {user?.avatarUrl
                                            ? <Image src={user.avatarUrl} alt={user.name ?? 'User avatar'} width={40} height={40} style={{ objectFit: 'cover', borderRadius: '50%' }} />
                                            : user?.name?.charAt(0).toUpperCase() || 'U'
                                        }
                                    </div>
                                    <ChevronDown size={14} color="var(--text-muted)" />
                                </button>

                                {isProfileOpen && (
                                    <div className="glass-card nav-profile-dropdown" role="menu" ref={dropdownRef} style={{ width: '240px' }}>
                                        <div style={{ padding: '0.6rem 0.75rem', borderBottom: '1px solid var(--border-color)', marginBottom: '0.25rem' }}>
                                            <p style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: '0.875rem', margin: 0 }}>{user?.name}</p>
                                            <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'capitalize', margin: '2px 0 0' }}>
                                                {user?.role ? user.role.toLowerCase() : 'user'}
                                            </p>
                                        </div>

                                        <p style={{ padding: '0.45rem 0.75rem 0.2rem', margin: 0, fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)' }}>Account</p>
                                        <Link href={dashboard.href} onClick={() => setIsProfileOpen(false)} className="nav-dropdown-item" role="menuitem" tabIndex={0}>
                                            {dashboard.icon} {dashboard.label}
                                        </Link>
                                        <Link href="/orders" onClick={() => setIsProfileOpen(false)} className="nav-dropdown-item" role="menuitem" tabIndex={0}>
                                            <Package size={16} /> Orders
                                        </Link>
                                        <Link href={walletHref} onClick={() => setIsProfileOpen(false)} className="nav-dropdown-item" role="menuitem" tabIndex={0}>
                                            <Wallet size={16} color="#10b981" /> Wallet &amp; Payments
                                        </Link>
                                        <Link href="/wishlist" onClick={() => setIsProfileOpen(false)} className="nav-dropdown-item" role="menuitem" tabIndex={0}>
                                            <Heart size={16} color="#ef4444" /> Saved items{wishlistCount > 0 ? ` (${wishlistCount})` : ''}
                                        </Link>

                                        <div style={{ borderTop: '1px solid var(--border-color)', margin: '0.35rem 0' }} />
                                        <p style={{ padding: '0.2rem 0.75rem', margin: 0, fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)' }}>Trading</p>
                                        {showDeliveries && (
                                            <Link href="/logistics/deliveries" onClick={() => setIsProfileOpen(false)} className="nav-dropdown-item" role="menuitem" tabIndex={0}>
                                                <Truck size={16} color="#10b981" /> Deliveries
                                            </Link>
                                        )}
                                        {canRequestTransport && (
                                            <Link href="/logistics/request" onClick={() => setIsProfileOpen(false)} className="nav-dropdown-item" role="menuitem" tabIndex={0}>
                                                <Truck size={16} /> Request transport
                                            </Link>
                                        )}
                                        <Link href="/disputes" onClick={() => setIsProfileOpen(false)} className="nav-dropdown-item warning" role="menuitem" tabIndex={0}>
                                            <ShieldAlert size={16} /> Disputes
                                        </Link>

                                        <div style={{ borderTop: '1px solid var(--border-color)', marginTop: '0.35rem', paddingTop: '0.25rem' }}>
                                            <button onClick={handleLogout} className="nav-dropdown-item danger" role="menuitem" tabIndex={0}>
                                                <LogOut size={16} /> Log out
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </>
                    ) : (
                        <div className="nav-auth-buttons" style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                            <Link href="/login" className="btn-outline nav-auth-btn borderless">Login</Link>
                            <Link href="/register" className="btn-primary nav-auth-btn rounded">Register</Link>
                        </div>
                    )}
                </div>

                <div className="mobile-only" style={{ marginLeft: 'auto', alignItems: 'center', gap: '0.1rem' }}>
                    <CartButton />
                    {isAuthenticated && (
                        <Link
                            href="/messages"
                            className="nav-link"
                            style={{ padding: '8px', display: 'flex', alignItems: 'center', borderRadius: '50%' }}
                            title="Messages"
                            aria-label="Messages"
                        >
                            <MessageSquare size={19} />
                        </Link>
                    )}
                    {isAuthenticated && <NotificationBell />}
                </div>
            </div>

            <div id="mobile-nav-drawer" className={`mobile-nav-drawer ${isMobileMenuOpen ? 'open' : ''}`} aria-hidden={!isMobileMenuOpen}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5rem', borderBottom: '1px solid var(--border-color)' }}>
                    <span className="logo-text" style={{ fontSize: '1.25rem', fontWeight: 800 }}>Navigation</span>
                    <button aria-label="Close menu" title="Close menu" onClick={() => setIsMobileMenuOpen(false)} className="nav-mobile-close">
                        <X size={24} />
                    </button>
                </div>

                <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', overflowY: 'auto', maxHeight: 'calc(100vh - 80px)' }}>
                    <form onSubmit={handleSearchSubmit} style={{ position: 'relative', marginBottom: '0.5rem', display: 'flex', gap: '0.5rem' }}>
                        <div style={{ position: 'relative', flex: 1 }}>
                            <input
                                type="text"
                                placeholder="Search produce..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="input-field"
                                aria-label="Search produce"
                                style={{ padding: '10px 14px 10px 38px', borderRadius: '12px', fontSize: '0.9rem', width: '100%' }}
                            />
                            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                        </div>
                        <button type="submit" className="btn btn-primary" aria-label="Search" title="Search" disabled={!searchQuery.trim()} style={{ padding: '10px 12px', borderRadius: '12px', minWidth: '44px' }}>
                            <Search size={16} />
                        </button>
                    </form>

                    <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)' }}>Explore</span>
                    {CENTER_LINKS.map((link) => (
                        <Link
                            key={`mobile-${link.path}`}
                            href={link.path}
                            onClick={() => setIsMobileMenuOpen(false)}
                            className={`mobile-nav-link ${isActiveLink(link.path) ? 'active' : ''}`}
                        >
                            {link.name}
                        </Link>
                    ))}

                    {isAuthenticated ? (
                        <div style={{ marginTop: '0.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--primary-color)' }}>
                                Account{user?.role ? ` (${user.role.toLowerCase()})` : ''}
                            </span>
                            <Link href={dashboard.href} onClick={() => setIsMobileMenuOpen(false)} className="mobile-nav-link">
                                {dashboard.label}
                            </Link>
                            <Link href="/orders" onClick={() => setIsMobileMenuOpen(false)} className="mobile-nav-link">
                                Orders
                            </Link>
                            <Link href={walletHref} onClick={() => setIsMobileMenuOpen(false)} className="mobile-nav-link">
                                Wallet &amp; Payments
                            </Link>
                            <Link href="/wishlist" onClick={() => setIsMobileMenuOpen(false)} className="mobile-nav-link">
                                Saved items{wishlistCount > 0 ? ` (${wishlistCount})` : ''}
                            </Link>
                            <Link href="/messages" onClick={() => setIsMobileMenuOpen(false)} className="mobile-nav-link">
                                Messages
                            </Link>
                            {showDeliveries && (
                                <Link href="/logistics/deliveries" onClick={() => setIsMobileMenuOpen(false)} className="mobile-nav-link">
                                    Deliveries
                                </Link>
                            )}
                            {canRequestTransport && (
                                <Link href="/logistics/request" onClick={() => setIsMobileMenuOpen(false)} className="mobile-nav-link">
                                    Request transport
                                </Link>
                            )}
                            <Link href="/disputes" onClick={() => setIsMobileMenuOpen(false)} className="mobile-nav-link">
                                Disputes
                            </Link>
                            <button
                                onClick={handleLogout}
                                className="btn-outline mobile-btn"
                                style={{ marginTop: '0.5rem', color: '#ef4444', borderColor: 'rgba(239,68,68,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                            >
                                <LogOut size={16} /> Log out
                            </button>
                        </div>
                    ) : (
                        <div className="mobile-auth-buttons">
                            <Link href="/login" onClick={() => setIsMobileMenuOpen(false)} className="btn-outline mobile-btn">Login</Link>
                            <Link href="/register" onClick={() => setIsMobileMenuOpen(false)} className="btn-primary mobile-btn">Register</Link>
                        </div>
                    )}
                </div>
            </div>

            {isMobileMenuOpen && (
                <div onClick={() => setIsMobileMenuOpen(false)} className="mobile-menu-overlay" />
            )}
            <CartDrawer />
        </nav>
    );
}
