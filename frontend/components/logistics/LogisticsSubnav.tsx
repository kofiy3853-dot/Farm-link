'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Truck, Search, FilePlus2, ClipboardList, UserPlus } from 'lucide-react';

const LINKS = [
  { href: '/logistics', label: 'Overview', icon: Truck, exact: true },
  { href: '/logistics/transporters', label: 'Find a Transporter', icon: Search, exact: false },
  { href: '/logistics/request', label: 'Request Transport', icon: FilePlus2, exact: false },
  { href: '/logistics/deliveries', label: 'My Deliveries', icon: ClipboardList, exact: false },
  { href: '/logistics/become-transporter', label: 'Become a Transporter', icon: UserPlus, exact: false },
];

export function LogisticsSubnav() {
  const pathname = usePathname();

  return (
    <nav className="fl-log-subnav" aria-label="FarmLink Logistics navigation">
      {LINKS.map((item) => {
        const Icon = item.icon;
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`fl-log-subnav-link ${active ? 'active' : ''}`}
          >
            <Icon size={15} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
