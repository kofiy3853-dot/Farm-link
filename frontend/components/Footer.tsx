'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Leaf, Globe2 } from 'lucide-react';

const DASHBOARD_ROUTES = [
  '/admin',
  '/dashboard',
  '/buyer-dashboard',
  '/logistics-dashboard',
  '/warehouse-dashboard',
  '/chat',
  '/messages',
];

const PLATFORM_LINKS = [
  { href: '/marketplace', label: 'Marketplace' },
  { href: '/farmers',     label: 'Farmers'     },
  { href: '/buyers',      label: 'Buyers'      },
  { href: '/logistics',   label: 'Logistics'   },
];

const RESOURCE_LINKS = [
  { href: '/market-prices',          label: 'Wholesale Prices' },
  { href: '/market-prices/reports',  label: 'Market Reports'   },
  { href: '/agric-news',             label: 'Agric-News'       },
  { href: '/tools/profit-estimator', label: 'Profit Estimator' },
  { href: '/about',                  label: 'About Us'         },
  { href: '/disputes',               label: 'Dispute Center'   },
];

const ACCOUNT_LINKS = [
  { href: '/register', label: 'Create Account' },
  { href: '/login',    label: 'Sign In'        },
  { href: '/orders',   label: 'Track Orders'   },
  { href: '/wallet',   label: 'FarmLink Wallet' },
];

export default function Footer() {
  const pathname = usePathname();
  const hide = DASHBOARD_ROUTES.some((r) => pathname.startsWith(r));
  if (hide) return null;

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + '/');

  return (
    <footer className="site-footer">
      <div className="site-footer-container">
        <div className="site-footer-grid">
          <div className="site-footer-brand-col">
            <Link href="/" className="site-footer-brand">
              <span className="site-footer-badge">
                <Leaf size={17} color="#fff" />
              </span>
              <span className="logo-text" style={{ fontSize: '1.35rem', fontWeight: 800 }}>
                FarmLink
              </span>
            </Link>
            <p className="site-footer-tagline">
              FarmLink connects Ghanaian farmers, buyers and carriers directly — no middlemen, no hidden fees.
            </p>
          </div>

          <div>
            <h4 className="site-footer-heading">Platform</h4>
            <ul className="site-footer-list">
              {PLATFORM_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={isActive(link.href) ? 'active' : ''}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="site-footer-heading">Resources</h4>
            <ul className="site-footer-list">
              {RESOURCE_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={isActive(link.href) ? 'active' : ''}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="site-footer-heading">Account</h4>
            <ul className="site-footer-list">
              {ACCOUNT_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={isActive(link.href) ? 'active' : ''}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="site-footer-bottom">
          <p className="site-footer-copy">
            &copy; {new Date().getFullYear()} FarmLink. All rights reserved.
          </p>
          <div className="site-footer-region">
            <Globe2 size={15} />
            <span>Region:</span>
            <strong style={{ color: 'var(--text-main)' }}>Ghana</strong>
          </div>
        </div>
      </div>
    </footer>
  );
}
