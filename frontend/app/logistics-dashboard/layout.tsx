'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import {
    Truck,
    User,
    Navigation,
    LayoutDashboard,
    ArrowLeft,
    Map,
    Wallet,
    ChevronRight,
    Menu,
    X,
    ClipboardList,
} from 'lucide-react';
import { useAuthStore } from '@/lib/store';
import './logistics.css';

const NAV = [
    { href: '/logistics-dashboard',          label: 'Overview',        icon: LayoutDashboard },
    { href: '/logistics-dashboard/requests', label: 'Transport Requests', icon: ClipboardList },
    { href: '/logistics-dashboard/routes',   label: 'Dispatch Routes', icon: Navigation      },
    { href: '/logistics-dashboard/fleet',    label: 'Fleet',           icon: Truck           },
    { href: '/logistics-dashboard/heatmap',  label: 'Demand Heatmap',  icon: Map             },
    { href: '/logistics-dashboard/wallet',   label: 'Wallet',          icon: Wallet          },
    { href: '/logistics-dashboard/profile',  label: 'Profile',         icon: User            },
];

export default function LogisticsLayout({ children }: { children: React.ReactNode }) {
    const { user, isAuthenticated, isLoading } = useAuthStore();
    const router = useRouter();
    const pathname = usePathname();
    const [mobileNavOpen, setMobileNavOpen] = useState(false);

    useEffect(() => {
        if (!isLoading) {
            if (!isAuthenticated) { router.push('/login'); return; }
            if (user?.role !== 'LOGISTICS') { router.push('/'); }
        }
    }, [isLoading, isAuthenticated, user, router]);

    if (isLoading || !isAuthenticated || user?.role !== 'LOGISTICS') return null;

    const currentSection = NAV.find((item) => item.href === pathname)?.label || 'Logistics Terminal';

    return (
        <div className="logistics-shell">
            {/* Mobile backdrop */}
            <div
                className={`logistics-overlay ${mobileNavOpen ? 'open' : ''}`}
                onClick={() => setMobileNavOpen(false)}
                aria-hidden="true"
            />

            {/* Sidebar */}
            <aside className={`logistics-sidebar ${mobileNavOpen ? 'open' : ''}`}>
                <div className="logistics-sidebar-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
                        <div style={{ width: 40, height: 40, borderRadius: '12px', background: 'linear-gradient(135deg,#8b5cf6,#6d28d9)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: '#fff', fontWeight: 800 }}>
                            <Truck size={18} color="#fff" />
                        </div>
                        <div style={{ minWidth: 0 }}>
                            <p style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-main)', margin: 0, lineHeight: 1.3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 145 }}>
                                {user.businessName || user.name || 'Fleet Terminal'}
                            </p>
                            <p style={{ fontSize: '0.68rem', margin: 0, color: user.isVerified ? '#10b981' : '#f59e0b' }}>
                                {user.isVerified ? '✓ Verified Partner' : '⏳ Pending KYC'}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        className="logistics-close-btn"
                        onClick={() => setMobileNavOpen(false)}
                        aria-label="Close navigation"
                    >
                        <X size={16} />
                    </button>
                </div>

                <nav className="logistics-nav" aria-label="Logistics navigation">
                    {NAV.map((item) => {
                        const Icon = item.icon;
                        const active = pathname === item.href;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                onClick={() => setMobileNavOpen(false)}
                                className={`logistics-nav-link ${active ? 'active' : ''}`}
                            >
                                <Icon size={16} />
                                <span>{item.label}</span>
                                {active && <ChevronRight size={12} style={{ marginLeft: 'auto' }} />}
                            </Link>
                        );
                    })}
                </nav>

                <div style={{ padding: '0 0.75rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                    <Link
                        href="/logistics-dashboard/routes"
                        onClick={() => setMobileNavOpen(false)}
                        className="btn-primary"
                        style={{ width: '100%', gap: '0.5rem', fontSize: '0.85rem', padding: '0.65rem', background: 'linear-gradient(135deg,#8b5cf6,#7c3aed)', boxShadow: '0 4px 14px rgba(139,92,246,0.25)' }}
                    >
                        <Navigation size={15} /> View Dispatch
                    </Link>
                    <Link
                        href="/marketplace"
                        onClick={() => setMobileNavOpen(false)}
                        className="btn-secondary"
                        style={{ width: '100%', padding: '0.6rem 0.75rem', fontSize: '0.84rem', textDecoration: 'none' }}
                    >
                        <ArrowLeft size={15} /> Back to FarmLink
                    </Link>
                </div>
            </aside>

            {/* Main */}
            <div className="logistics-main">
                <div className="logistics-mobile-bar">
                    <button
                        type="button"
                        className="logistics-menu-btn"
                        onClick={() => setMobileNavOpen(true)}
                        aria-label="Open logistics menu"
                    >
                        <Menu size={16} />
                        Menu
                    </button>
                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-main)' }}>
                        {currentSection}
                    </span>
                </div>
                <main style={{ flex: 1, minWidth: 0 }}>{children}</main>
            </div>
        </div>
    );
}
