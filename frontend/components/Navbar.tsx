'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
    Leaf, LogOut, Search, ChevronDown, LayoutDashboard, 
    Package, ShieldAlert, Menu, X, Truck, Wallet, 
    MessageSquare, Calculator, Warehouse 
} from 'lucide-react';
import { useAuthStore } from '@/lib/store';
import NotificationBell from './NotificationBell';

export default function Navbar() {
    const [isScrolled, setIsScrolled] = useState(false);
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const pathname = usePathname();
    const router = useRouter();
    const profileRef = useRef<HTMLDivElement>(null);

    const { user, isAuthenticated, logout, initAuth } = useAuthStore();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        initAuth();
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setMounted(true);

        const handleScroll = () => {
            setIsScrolled(window.scrollY > 20);
        };
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, [initAuth]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
                setIsProfileOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    if (!mounted) return <nav className="glass-nav nav-placeholder"></nav>;

    const handleLogout = () => {
        logout();
        setIsProfileOpen(false);
        setIsMobileMenuOpen(false);
        router.push('/');
    };

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (searchQuery.trim()) {
            router.push(`/marketplace?search=${encodeURIComponent(searchQuery.trim())}`);
            setSearchQuery('');
            setIsMobileMenuOpen(false);
        }
    };

    const centerLinks = [
        { name: 'Home', path: '/' },
        { name: 'Marketplace', path: '/marketplace' },
        { name: 'Agric-News', path: '/agric-news' },
        { name: 'About', path: '/about' },
    ];

    return (
        <nav className={`glass-nav ${isScrolled ? 'scrolled' : ''}`}>
            <div className="nav-container">

                {/* Logo */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <button
                        className="nav-mobile-btn mobile-only"
                        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                        aria-label="Toggle mobile menu"
                        title="Toggle mobile menu"
                    >
                        <Menu size={24} />
                    </button>
                    <Link href="/" className="nav-logo group">
                        <Leaf className="logo-icon" />
                        <span className="logo-text" style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)' }}>FarmLink</span>
                    </Link>
                </div>

                {/* Center Navigation */}
                <div className="nav-links desktop-only">
                    {centerLinks.map((link) => {
                        const isActive = pathname === link.path || pathname.startsWith(link.path + '/');
                        // Exact match for home, partial for others
                        const isReallyActive = link.path === '/' ? pathname === '/' : isActive;

                        return (
                            <Link
                                key={link.path}
                                href={link.path}
                                className={`nav-link ${isReallyActive ? 'active' : ''}`}
                            >
                                <span>{link.name}</span>
                            </Link>
                        );
                    })}
                </div>

                {/* Right Section */}
                <div className="nav-actions desktop-only">

                    {/* Functional Search Bar */}
                    <form onSubmit={handleSearchSubmit} className="nav-search-wrapper">
                        <Search
                            size={16}
                            className="nav-search-icon"
                            aria-hidden="true"
                        />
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
                            style={{
                                border: 'none',
                                background: 'var(--primary-color)',
                                color: '#fff',
                                borderRadius: '10px',
                                padding: '8px 10px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: searchQuery.trim() ? 'pointer' : 'not-allowed',
                                opacity: searchQuery.trim() ? 1 : 0.6,
                            }}
                        >
                            <Search size={14} />
                        </button>
                    </form>

                    {isAuthenticated ? (
                        <>
                            {/* Messages & Negotiations */}
                            <Link 
                                href="/messages" 
                                className="nav-link"
                                style={{ padding: '8px', display: 'flex', alignItems: 'center', borderRadius: '50%' }}
                                title="Messages & Negotiations"
                                aria-label="Messages & Negotiations"
                            >
                                <MessageSquare size={19} />
                            </Link>

                            <NotificationBell />

                            {/* Profile Dropdown */}
                            <div style={{ position: 'relative' }} ref={profileRef}>
                                <button
                                    onClick={() => setIsProfileOpen(!isProfileOpen)}
                                    className="nav-profile-toggle"
                                    aria-label="Toggle profile menu"
                                    title="Toggle profile menu"
                                >
                                    <div className="user-avatar">
                                        {user?.avatarUrl
                                            ? <img src={user.avatarUrl} alt={user.name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                                            : user?.name?.charAt(0).toUpperCase() || 'U'
                                        }
                                    </div>
                                    <ChevronDown size={14} color="var(--text-muted)" />
                                </button>

                                {isProfileOpen && (
                                    <div className="glass-card nav-profile-dropdown" style={{ width: '230px' }}>
                                        <div style={{ padding: '0.6rem 0.75rem', borderBottom: '1px solid var(--border-color)', marginBottom: '0.25rem' }}>
                                            <p style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: '0.875rem' }}>{user?.name}</p>
                                            <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'capitalize' }}>
                                                {user?.role ? user.role.toLowerCase() : 'user'}
                                            </p>
                                        </div>

                                        {/* Dynamic Portals by Role */}
                                        {user?.role === 'FARMER' && (
                                            <Link href="/dashboard" onClick={() => setIsProfileOpen(false)} className="nav-dropdown-item">
                                                <LayoutDashboard size={16} color="var(--primary-color)" /> Farmer Portal
                                            </Link>
                                        )}
                                        {user?.role === 'CUSTOMER' && (
                                            <Link href="/buyer-dashboard" onClick={() => setIsProfileOpen(false)} className="nav-dropdown-item">
                                                <LayoutDashboard size={16} color="#3b82f6" /> Buyer Portal
                                            </Link>
                                        )}
                                        {user?.role === 'LOGISTICS' && (
                                            <Link href="/logistics-dashboard" onClick={() => setIsProfileOpen(false)} className="nav-dropdown-item">
                                                <Truck size={16} color="#10b981" /> Fleet Terminal
                                            </Link>
                                        )}
                                        {user?.role === 'ADMIN' && (
                                            <Link href="/admin" onClick={() => setIsProfileOpen(false)} className="nav-dropdown-item danger">
                                                <ShieldAlert size={16} /> Admin Panel
                                            </Link>
                                        )}

                                        {/* Core Universal Features */}
                                        <Link href={user?.role === 'LOGISTICS' ? '/logistics-dashboard/wallet' : '/wallet'} onClick={() => setIsProfileOpen(false)} className="nav-dropdown-item">
                                            <Wallet size={16} color="#10b981" /> Digital Wallet & Escrow
                                        </Link>
                                        <Link href="/orders" onClick={() => setIsProfileOpen(false)} className="nav-dropdown-item">
                                            <Package size={16} /> My Orders
                                        </Link>
                                        <Link href="/messages" onClick={() => setIsProfileOpen(false)} className="nav-dropdown-item">
                                            <MessageSquare size={16} /> Chat & Offers
                                        </Link>
                                        {(user?.role === 'ADMIN' || user?.role === 'LOGISTICS') && (
                                            <Link href="/warehouse-dashboard" onClick={() => setIsProfileOpen(false)} className="nav-dropdown-item">
                                                <Warehouse size={16} /> Storage OS
                                            </Link>
                                        )}
                                        <Link href="/tools/profit-estimator" onClick={() => setIsProfileOpen(false)} className="nav-dropdown-item">
                                            <Calculator size={16} /> Profit Estimator
                                        </Link>
                                        <Link href="/disputes" onClick={() => setIsProfileOpen(false)} className="nav-dropdown-item warning">
                                            <ShieldAlert size={16} /> Dispute Center
                                        </Link>

                                        <div style={{ borderTop: '1px solid var(--border-color)', marginTop: '0.25rem', paddingTop: '0.25rem' }}>
                                            <button onClick={handleLogout} className="nav-dropdown-item danger">
                                                <LogOut size={16} /> Logout
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </>
                    ) : (
                        <div className="nav-auth-buttons">
                            <Link href="/login" className="btn-outline nav-auth-btn borderless">Login</Link>
                            <Link href="/register" className="btn-primary nav-auth-btn rounded">Register</Link>
                        </div>
                    )}
                </div>
            </div>

            {/* Mobile Navigation Drawer */}
            <div className={`mobile-nav-drawer ${isMobileMenuOpen ? 'open' : ''}`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5rem', borderBottom: '1px solid var(--border-color)' }}>
                    <span className="logo-text" style={{ fontSize: '1.25rem', fontWeight: 800 }}>Navigation</span>
                    <button aria-label="Close menu" title="Close menu" onClick={() => setIsMobileMenuOpen(false)} className="nav-mobile-close">
                        <X size={24} />
                    </button>
                </div>

                <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', overflowY: 'auto', maxHeight: 'calc(100vh - 80px)' }}>
                    {/* Mobile Search */}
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
                        <button
                            type="submit"
                            className="btn btn-primary"
                            aria-label="Search"
                            title="Search"
                            disabled={!searchQuery.trim()}
                            style={{ padding: '10px 12px', borderRadius: '12px', minWidth: '44px' }}
                        >
                            <Search size={16} />
                        </button>
                    </form>

                    <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)' }}>Explore</span>
                    {centerLinks.map((link) => (
                        <Link
                            key={`mobile-${link.path}`}
                            href={link.path}
                            onClick={() => setIsMobileMenuOpen(false)}
                            className={`mobile-nav-link ${pathname === link.path ? 'active' : ''}`}
                        >
                            {link.name}
                        </Link>
                    ))}
                    <Link
                        href="/tools/profit-estimator"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className={`mobile-nav-link ${pathname === '/tools/profit-estimator' ? 'active' : ''}`}
                    >
                        Profit Estimator
                    </Link>

                    {isAuthenticated ? (
                        <div style={{ marginTop: '0.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--primary-color)' }}>
                                Account ({user?.role})
                            </span>
                            {user?.role === 'FARMER' && (
                                <Link href="/dashboard" onClick={() => setIsMobileMenuOpen(false)} className="mobile-nav-link">
                                    Farmer Portal
                                </Link>
                            )}
                            {user?.role === 'CUSTOMER' && (
                                <Link href="/buyer-dashboard" onClick={() => setIsMobileMenuOpen(false)} className="mobile-nav-link">
                                    Buyer Portal
                                </Link>
                            )}
                            {user?.role === 'LOGISTICS' && (
                                <Link href="/logistics-dashboard" onClick={() => setIsMobileMenuOpen(false)} className="mobile-nav-link">
                                    Fleet Terminal
                                </Link>
                            )}
                            {user?.role === 'ADMIN' && (
                                <Link href="/admin" onClick={() => setIsMobileMenuOpen(false)} className="mobile-nav-link">
                                    Admin Panel
                                </Link>
                            )}
                            <Link href={user?.role === 'LOGISTICS' ? '/logistics-dashboard/wallet' : '/wallet'} onClick={() => setIsMobileMenuOpen(false)} className="mobile-nav-link">
                                Digital Wallet & Escrow
                            </Link>
                            <Link href="/orders" onClick={() => setIsMobileMenuOpen(false)} className="mobile-nav-link">
                                My Orders
                            </Link>
                            <Link href="/messages" onClick={() => setIsMobileMenuOpen(false)} className="mobile-nav-link">
                                Chat & Negotiations
                            </Link>
                            <Link href="/disputes" onClick={() => setIsMobileMenuOpen(false)} className="mobile-nav-link">
                                Dispute Center
                            </Link>
                            <button
                                onClick={handleLogout}
                                className="btn-outline mobile-btn"
                                style={{ marginTop: '0.5rem', color: '#ef4444', borderColor: 'rgba(239,68,68,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                            >
                                <LogOut size={16} /> Logout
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

            {/* Mobile Overlay */}
            {
                isMobileMenuOpen && (
                    <div
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="mobile-menu-overlay"
                    />
                )
            }
        </nav >
    );
}
