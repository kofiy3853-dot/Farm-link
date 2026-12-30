'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import {
    Warehouse,
    Archive,
    LayoutDashboard,
    Truck,
    ArrowLeft,
    ChevronRight,
    Menu,
    X,
} from 'lucide-react';
import { useAuthStore } from '@/lib/store';
import './warehouse.css';

const NAV = [
    { href: '/warehouse-dashboard',           label: 'Capacity Dashboard', icon: LayoutDashboard },
    { href: '/warehouse-dashboard/inventory', label: 'Inventory Logs',     icon: Archive         },
];

export default function WarehouseLayout({ children }: { children: React.ReactNode }) {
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

    const currentSection = NAV.find((item) => item.href === pathname)?.label || 'StorageOS';

    return (
        <div className="wh-shell">
            {/* Mobile backdrop */}
            <div
                className={`wh-overlay ${mobileNavOpen ? 'open' : ''}`}
                onClick={() => setMobileNavOpen(false)}
                aria-hidden="true"
            />

            {/* Sidebar */}
            <aside className={`wh-sidebar ${mobileNavOpen ? 'open' : ''}`}>
                <div className="wh-sidebar-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
                        <div style={{ width: 40, height: 40, borderRadius: '12px', background: 'linear-gradient(135deg,#3b82f6,#4f46e5)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: '#fff' }}>
                            <Warehouse size={19} color="#fff" />
                        </div>
                        <div style={{ minWidth: 0 }}>
                            <p style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--text-main)', margin: 0, lineHeight: 1.2 }}>
                                StorageOS
                            </p>
                            <p style={{ fontSize: '0.68rem', margin: 0, color: '#93c5fd', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 145 }}>
                                {user.businessName || user.name || 'Warehouse Manager'}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        className="wh-close-btn"
                        onClick={() => setMobileNavOpen(false)}
                        aria-label="Close navigation"
                    >
                        <X size={16} />
                    </button>
                </div>

                <nav className="wh-nav" aria-label="StorageOS navigation">
                    {NAV.map((item) => {
                        const Icon = item.icon;
                        const active = pathname === item.href;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                onClick={() => setMobileNavOpen(false)}
                                className={`wh-nav-link ${active ? 'active' : ''}`}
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
                        href="/logistics-dashboard"
                        onClick={() => setMobileNavOpen(false)}
                        className="btn-primary"
                        style={{ width: '100%', gap: '0.5rem', fontSize: '0.84rem', padding: '0.65rem', background: 'linear-gradient(135deg,#3b82f6,#4f46e5)', boxShadow: '0 4px 14px rgba(59,130,246,0.25)' }}
                    >
                        <Truck size={15} /> Logistics Terminal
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
            <div className="wh-main">
                <div className="wh-mobile-bar">
                    <button
                        type="button"
                        className="wh-menu-btn"
                        onClick={() => setMobileNavOpen(true)}
                        aria-label="Open StorageOS menu"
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
