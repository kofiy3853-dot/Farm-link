'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Leaf } from 'lucide-react';

const DASHBOARD_ROUTES = [
  '/admin',
  '/dashboard',
  '/buyer-dashboard',
  '/logistics-dashboard',
  '/warehouse-dashboard',
  '/chat',
  '/messages',
];

export default function Footer() {
  const pathname = usePathname();
  const hide = DASHBOARD_ROUTES.some((r) => pathname.startsWith(r));
  if (hide) return null;

  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="site-footer-brand">
          <Leaf size={16} className="site-footer-logo" />
          <span>FarmLink</span>
        </div>

        <nav className="site-footer-links" aria-label="Footer navigation">
          <Link href="/marketplace">Marketplace</Link>
          <Link href="/farmers">Farmers</Link>
          <Link href="/agric-news">News</Link>
          <Link href="/about">About</Link>
        </nav>

        <p className="site-footer-copy">
          &copy; {new Date().getFullYear()} FarmLink. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
