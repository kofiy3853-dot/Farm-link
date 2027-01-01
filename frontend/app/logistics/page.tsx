'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  Truck,
  Search,
  ClipboardCheck,
  MessageSquareQuote,
  UserCheck,
  Navigation,
  Package,
  Sprout,
  Wheat,
  Snowflake,
  ArrowRight,
  UserPlus,
  ChevronDown,
  ShieldCheck,
  MapPin,
  FileText,
  Leaf,
} from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import { GHANA_REGIONS } from '@/lib/ghanaRegions';
import { CARGO_CATEGORIES } from '@/lib/logistics/constants';
import { fetchTransporters } from '@/lib/logistics/api';
import type { CargoCategory, TransporterProfile } from '@/lib/logistics/types';
import { LogisticsSubnav } from '@/components/logistics/LogisticsSubnav';
import { TransporterCard } from '@/components/logistics/TransporterCard';
import './logistics-module.css';

const HOW_IT_WORKS = [
  {
    step: '1',
    title: 'Post a request',
    desc: 'Share pickup and destination locations, agricultural cargo details, packaging, and preferred dates.',
    icon: ClipboardCheck,
  },
  {
    step: '2',
    title: 'Get quoted',
    desc: 'Independent operators review your request and submit itemised prices, schedules, and vehicle details.',
    icon: MessageSquareQuote,
  },
  {
    step: '3',
    title: 'Pick your carrier',
    desc: 'Compare quotations, vehicle capacities, and verification status side by side before confirming a carrier.',
    icon: UserCheck,
  },
  {
    step: '4',
    title: 'Follow the delivery',
    desc: 'Follow timestamped milestone updates from pickup confirmation through transit checkpoints to final receipt.',
    icon: Navigation,
  },
];

const TRANSPORT_SERVICES: Array<{
  title: string;
  desc: string;
  cargo: CargoCategory;
  href: string;
  visual: ReactNode;
}> = [
  {
    title: 'General Agricultural Cargo',
    desc: 'Packaged agro-inputs, farm equipment, irrigation supplies, and non-perishable agricultural goods.',
    cargo: 'General Cargo',
    href: '/logistics/transporters?cargo=General+Cargo',
    visual: <Package size={22} color="#34d399" />,
  },
  {
    title: 'Bulk Produce Transportation',
    desc: 'High-volume tubers, plantains, yams, and crated harvest moved from farm gates to regional markets.',
    cargo: 'Bulk Agricultural Produce',
    href: '/logistics/transporters?cargo=Bulk+Agricultural+Produce',
    visual: <Sprout size={22} color="#34d399" />,
  },
  {
    title: 'Grain Transportation',
    desc: 'Covered trucks and trailers fitted with tarpaulins for bagged maize, rice, millet, and soybeans.',
    cargo: 'Grain Transportation',
    href: '/logistics/transporters?cargo=Grain+Transportation',
    visual: <Wheat size={22} color="#34d399" />,
  },
  {
    title: 'Fresh Produce Transportation',
    desc: 'Gentle handling for vegetables and fruits where ventilated crates and careful loading matter.',
    cargo: 'Fresh Produce Transportation',
    href: '/logistics/transporters?cargo=Fresh+Produce+Transportation',
    visual: <Leaf size={22} color="#34d399" />,
  },
  {
    title: 'Refrigerated Transportation',
    desc: 'Temperature-controlled vans for tomatoes, fruits, dairy, and fish across longer corridors.',
    cargo: 'Refrigerated Transportation',
    href: '/logistics/transporters?cargo=Refrigerated+Transportation',
    visual: <Snowflake size={22} color="#34d399" />,
  },
  {
    title: 'Livestock Transportation',
    desc: 'Ventilated carriers configured for animal welfare where operators support livestock movement.',
    cargo: 'Livestock Transportation',
    href: '/logistics/transporters?cargo=Livestock+Transportation',
    visual: <Truck size={22} color="#34d399" />,
  },
];

const WHY_FARMLINK = [
  {
    title: 'Access to Independent Transport Providers',
    desc: 'Browse a directory of operators who declare their vehicles, service regions, and cargo capabilities.',
    icon: Truck,
  },
  {
    title: 'Transparent Delivery Quotations',
    desc: 'Every quotation shows price, collection timing, vehicle specification, and validity before you choose.',
    icon: FileText,
  },
  {
    title: 'Agricultural Transportation Options',
    desc: 'Service categories reflect agricultural reality: bulk produce, grains, fresh produce, refrigerated and livestock movement.',
    icon: Wheat,
  },
  {
    title: 'Convenient Delivery Coordination',
    desc: 'Requests, quotations, assignments, and receipts are coordinated in one place next to your marketplace orders.',
    icon: ClipboardCheck,
  },
  {
    title: 'Delivery Status Visibility',
    desc: 'Milestone updates from pickup to delivery are recorded with timestamps so you can follow each shipment.',
    icon: Navigation,
  },
];

const FAQ_ITEMS = [
  {
    q: 'How does it work?',
    a: 'You post a request with pickup, destination and cargo details. Operators quote you directly. You pick one, they collect and deliver, and they update the status at each milestone.',
  },
  {
    q: 'Who can post a request?',
    a: 'Any signed-in user: farmers moving harvest, buyers arranging bulk delivery, or operators coordinating onward transport. Marketplace orders can prefill a request automatically.',
  },
  {
    q: 'Can I compare quotes?',
    a: 'Yes. Each quotation shows price, collection date, vehicle spec and verification status. You choose manually — nothing is auto-assigned.',
  },
  {
    q: 'How do I sign up as a carrier?',
    a: 'Fill in the registration form with your business and vehicle details. Your documents are reviewed manually before you appear in the directory and can start quoting.',
  },
  {
    q: 'Can I track the shipment?',
    a: 'Yes, through timestamped status updates: request posted, quoted, assigned, collected, in transit, delivered. It\'s milestone-based — not continuous GPS unless the carrier enables it.',
  },
  {
    q: 'Does FarmLink own the trucks?',
    a: 'No. FarmLink is the marketplace, not the carrier. Every operator owns and runs their own vehicle. Identity and vehicle checks are run on each one individually.',
  },
];

export default function LogisticsLandingPage() {
  const router = useRouter();

  const [transporters, setTransporters] = useState<TransporterProfile[]>([]);
  const [directoryLoading, setDirectoryLoading] = useState(true);
  const [directoryError, setDirectoryError] = useState<string | null>(null);

  const [pickupRegion, setPickupRegion] = useState('');
  const [destinationRegion, setDestinationRegion] = useState('');
  const [cargoCategory, setCargoCategory] = useState<CargoCategory | ''>('');

  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    let alive = true;
    fetchTransporters()
      .then((list) => {
        if (alive) setTransporters(list);
      })
      .catch(() => {
        if (alive) setDirectoryError('The transporter directory is temporarily unavailable.');
      })
      .finally(() => {
        if (alive) setDirectoryLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const featuredVerified = transporters
    .filter((t) => t.identityVerified && t.vehicleDocsVerified)
    .slice(0, 3);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pickupRegion) {
      toast.error('Pick a pickup region first.');
      return;
    }
    if (!destinationRegion) {
      toast.error('Pick a destination too.');
      return;
    }
    if (pickupRegion === destinationRegion) {
      toast.error('Pickup and destination can\'t be the same region.');
      return;
    }
    const params = new URLSearchParams({
      pickup: pickupRegion,
      destination: destinationRegion,
    });
    if (cargoCategory) params.set('cargo', cargoCategory);
    router.push(`/logistics/transporters?${params.toString()}`);
  };

  return (
    <div className="fl-log-page animate-fade-in">
      <Toaster position="top-right" toastOptions={{ style: { background: '#151a18', color: '#fff' } }} />
      <LogisticsSubnav />

      {/* Section 1: Hero */}
      <section className="fl-log-hero">
        <div className="fl-log-hero-glow" />
        <div className="fl-log-hero-grid">
          <div>
            <div className="fl-log-eyebrow">
              <Truck size={14} /> Agricultural transport marketplace
            </div>
            <h1
              style={{
                fontSize: 'clamp(2rem, 4.2vw, 3.25rem)',
                fontWeight: 800,
                lineHeight: 1.12,
                color: 'var(--text-main)',
                margin: '0 0 1rem',
              }}
            >
              Cargo moved. Farm to market.
            </h1>
            <p
              style={{
                color: 'var(--text-muted)',
                fontSize: 'clamp(0.98rem, 1.5vw, 1.12rem)',
                lineHeight: 1.65,
                maxWidth: 560,
                margin: '0 0 1.75rem',
              }}
            >
              Post a transport request and let independent carriers in Ghana quote you directly. No fixed rates, no guesswork.
            </p>
            <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap' }}>
              <Link
                href="/logistics/transporters"
                className="btn-primary"
                style={{ gap: '0.5rem', textDecoration: 'none' }}
              >
                <Search size={17} /> Find a Transporter
              </Link>
              <Link
                href="/logistics/become-transporter"
                className="btn-secondary"
                style={{ gap: '0.5rem', textDecoration: 'none', padding: '12px 22px' }}
              >
                <UserPlus size={17} /> Become a Transporter
              </Link>
            </div>
          </div>

          <div className="fl-log-hero-media">
            <div className="fl-log-hero-img-wrap">
              <Image
                src="/images/logistics-hero-truck.jpg"
                alt="Agricultural cargo truck transporting fresh Ghanaian produce along a green farmland highway"
                fill
                priority
                sizes="(max-width: 900px) 100vw, 560px"
                style={{ objectFit: 'cover' }}
              />
            </div>
            <div className="fl-log-hero-route" aria-label="Delivery flow: Farm Gate to Carrier to Market">
              <span className="fl-log-hero-route-node">
                <MapPin size={14} color="#34d399" /> Farm Gate
              </span>
              <span className="fl-log-hero-route-line" aria-hidden="true" />
              <span className="fl-log-hero-route-node">
                <Truck size={14} color="#34d399" /> Carrier
              </span>
              <span className="fl-log-hero-route-line" aria-hidden="true" />
              <span className="fl-log-hero-route-node">
                <MapPin size={14} color="#34d399" /> Market
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Quick Transport Search */}
      <section className="fl-log-section">
        <div className="fl-log-section-head">
          <div>
            <h2 className="fl-log-section-title">Find carriers for your corridor</h2>
            <p className="fl-log-section-sub">
              Try Tamale to Kumasi, Koforidua to Accra, or Ho to Tema. Pick a cargo category to narrow it down.
            </p>
          </div>
          <Link
            href="/logistics/request"
            className="btn-secondary"
            style={{ textDecoration: 'none', padding: '0.6rem 1rem', fontSize: '0.86rem' }}
          >
            Post a Request Instead
          </Link>
        </div>

        <form className="fl-log-filter-bar" onSubmit={handleSearch} noValidate>
          <div className="fl-log-search-form" role="search" aria-label="Transporter search">
            <div className="fl-log-search-field">
              <label htmlFor="log-search-pickup" className="fl-log-field-label">Pickup Location</label>
              <select
                id="log-search-pickup"
                className="input-field"
                style={{ padding: '10px 12px', fontSize: '0.92rem' }}
                value={pickupRegion}
                onChange={(e) => setPickupRegion(e.target.value)}
              >
                <option value="">Select pickup region</option>
                {GHANA_REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div className="fl-log-search-field">
              <label htmlFor="log-search-destination" className="fl-log-field-label">Destination</label>
              <select
                id="log-search-destination"
                className="input-field"
                style={{ padding: '10px 12px', fontSize: '0.92rem' }}
                value={destinationRegion}
                onChange={(e) => setDestinationRegion(e.target.value)}
              >
                <option value="">Select destination region</option>
                {GHANA_REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div className="fl-log-search-field">
              <label htmlFor="log-search-cargo" className="fl-log-field-label">Cargo Category</label>
              <select
                id="log-search-cargo"
                className="input-field"
                style={{ padding: '10px 12px', fontSize: '0.92rem' }}
                value={cargoCategory}
                onChange={(e) => setCargoCategory(e.target.value as CargoCategory | '')}
              >
                <option value="">All cargo types</option>
                {CARGO_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <button
              type="submit"
              className="btn-primary"
              style={{ gap: '0.45rem', padding: '11px 18px', fontSize: '0.9rem', flexShrink: 0 }}
            >
              <Search size={16} /> Search Transporters
            </button>
          </div>
        </form>
      </section>

      {/* Section 3: Transportation Services */}
      <section className="fl-log-section">
        <div className="fl-log-section-head">
          <div>
            <h2 className="fl-log-section-title">What do you need to move?</h2>
            <p className="fl-log-section-sub">
              These categories describe what operators carry. When you search, you'll see which ones are available for your corridor.
            </p>
          </div>
          <Link
            href="/logistics/transporters"
            style={{ color: '#34d399', fontWeight: 600, fontSize: '0.9rem', display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none' }}
          >
            View full directory <ArrowRight size={15} />
          </Link>
        </div>

        <div className="fl-log-grid-3">
          {TRANSPORT_SERVICES.map((service) => (
            <article key={service.title} className="fl-log-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    background: 'rgba(16, 185, 129, 0.12)',
                    border: '1px solid rgba(16, 185, 129, 0.25)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {service.visual}
                </div>
                <h3 style={{ fontSize: '1.02rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                  {service.title}
                </h3>
              </div>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.55, margin: 0 }}>
                {service.desc}
              </p>
              <Link
                href={service.href}
                style={{ marginTop: 'auto', color: '#34d399', fontSize: '0.84rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                Learn more — find carriers <ArrowRight size={14} />
              </Link>
            </article>
          ))}
        </div>
      </section>

      {/* Section 4: How FarmLink Logistics Works */}
      <section className="fl-log-section">
        <div className="fl-log-section-head">
          <div>
            <h2 className="fl-log-section-title">How it works</h2>
            <p className="fl-log-section-sub">
              Post a request, compare quotes, pick your carrier.
            </p>
          </div>
        </div>

        <div className="fl-log-steps">
          {HOW_IT_WORKS.map((item) => {
            const Icon = item.icon;
            return (
              <article key={item.step} className="fl-log-step">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span className="fl-log-step-num">{item.step}</span>
                  <Icon size={20} color="#34d399" />
                </div>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                  {item.title}
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem', lineHeight: 1.55, margin: 0 }}>
                  {item.desc}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 5: Featured Transporters */}
      <section className="fl-log-section">
        <div className="fl-log-section-head">
          <div>
            <h2 className="fl-log-section-title">Verified on FarmLink</h2>
            <p className="fl-log-section-sub">
              These operators have passed both identity and vehicle checks. More appear as onboarding approvals are processed.
            </p>
          </div>
          <Link
            href="/logistics/transporters"
            className="btn-secondary"
            style={{ textDecoration: 'none', padding: '0.6rem 1rem', fontSize: '0.86rem' }}
          >
            Browse All Transporters <ArrowRight size={15} />
          </Link>
        </div>

        {directoryLoading ? (
          <div className="fl-log-grid-3" aria-live="polite">
            {[1, 2, 3].map((n) => (
              <div key={n} className="fl-log-card" style={{ minHeight: 260, opacity: 0.6 }}>
                <div style={{ height: 22, width: '55%', background: 'rgba(255,255,255,0.08)', borderRadius: 6 }} />
                <div style={{ height: 14, width: '35%', background: 'rgba(255,255,255,0.05)', borderRadius: 6 }} />
                <div style={{ height: 64, width: '100%', background: 'rgba(255,255,255,0.04)', borderRadius: 10, marginTop: 'auto' }} />
              </div>
            ))}
          </div>
        ) : directoryError ? (
          <div className="fl-log-card" style={{ alignItems: 'center', textAlign: 'center', color: 'var(--text-muted)' }}>
            <p style={{ margin: 0, fontSize: '0.92rem' }}>{directoryError}</p>
          </div>
        ) : featuredVerified.length === 0 ? (
          <div className="fl-log-card" style={{ alignItems: 'center', textAlign: 'center', padding: '2rem' }}>
            <Truck size={32} color="var(--text-muted)" style={{ opacity: 0.5 }} />
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.92rem', maxWidth: 520 }}>
              No verified transporter profiles are featured yet. Operators appear here once their identity and
              vehicle documentation checks are approved; until then, browse the full directory or register as a transporter.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <Link href="/logistics/transporters" className="btn-secondary" style={{ textDecoration: 'none' }}>
                Browse Directory
              </Link>
              <Link href="/logistics/become-transporter" className="btn-primary" style={{ textDecoration: 'none' }}>
                Register as a Transporter
              </Link>
            </div>
          </div>
        ) : (
          <div className="fl-log-grid-3">
            {featuredVerified.map((tr) => (
              <TransporterCard key={tr.id} transporter={tr} />
            ))}
          </div>
        )}
      </section>

      {/* Section 6: Why Choose FarmLink Logistics */}
      <section className="fl-log-section">
        <div className="fl-log-section-head">
          <div>
            <h2 className="fl-log-section-title">Why use the marketplace?</h2>
            <p className="fl-log-section-sub">
              A few things that set it apart from calling around for transport.
            </p>
          </div>
        </div>

        <div className="fl-log-grid-2">
          {WHY_FARMLINK.map((item) => {
            const Icon = item.icon;
            return (
              <article key={item.title} className="fl-log-card">
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem' }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 12,
                      background: 'rgba(16, 185, 129, 0.12)',
                      border: '1px solid rgba(16, 185, 129, 0.25)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={19} color="#34d399" />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '0.98rem', fontWeight: 700, color: 'var(--text-main)', margin: '0 0 0.3rem' }}>
                      {item.title}
                    </h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem', lineHeight: 1.55, margin: 0 }}>
                      {item.desc}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 7: Become a Transporter */}
      <section className="fl-log-section">
        <div
          className="fl-log-card"
          style={{
            background: 'linear-gradient(145deg, rgba(16, 185, 129, 0.12), rgba(21, 26, 24, 0.95))',
            borderColor: 'rgba(16, 185, 129, 0.3)',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 14,
                background: 'rgba(16, 185, 129, 0.16)',
                border: '1px solid rgba(16, 185, 129, 0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <ShieldCheck size={24} color="#34d399" />
            </div>
            <div style={{ minWidth: 'min(100%, 420px)' }}>
              <h2 style={{ fontSize: 'clamp(1.35rem, 2.4vw, 1.8rem)', fontWeight: 800, color: 'var(--text-main)', margin: '0 0 0.6rem' }}>
                Got a truck? Put it to work.
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: 1.6, margin: 0, maxWidth: 620 }}>
                Register your vehicle, declare your service areas, and start quoting on open delivery requests.
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', paddingTop: '0.5rem' }}>
            <Link
              href="/logistics/become-transporter"
              className="btn-primary"
              style={{ gap: '0.5rem', textDecoration: 'none' }}
            >
              Register as a Transporter <ArrowRight size={16} />
            </Link>
            <Link
              href="/logistics/request"
              className="btn-outline"
              style={{ textDecoration: 'none' }}
            >
              Post a Delivery Request
            </Link>
          </div>
        </div>
      </section>

      {/* Section 8: FAQ */}
      <section className="fl-log-section" style={{ marginBottom: 0 }}>
        <div className="fl-log-section-head">
          <div>
            <h2 className="fl-log-section-title">Common questions</h2>
            <p className="fl-log-section-sub">
              Things people ask before posting their first request.
            </p>
          </div>
        </div>

        <div className="fl-log-faq-list">
          {FAQ_ITEMS.map((item, idx) => {
            const open = openFaq === idx;
            return (
              <div key={item.q} className="fl-log-faq-item" data-open={open}>
                <h3 style={{ margin: 0 }}>
                  <button
                    type="button"
                    className="fl-log-faq-trigger"
                    aria-expanded={open}
                    aria-controls={`log-faq-panel-${idx}`}
                    id={`log-faq-trigger-${idx}`}
                    onClick={() => setOpenFaq(open ? null : idx)}
                  >
                    <span>{item.q}</span>
                    <ChevronDown size={17} color="#34d399" style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s ease', flexShrink: 0 }} />
                  </button>
                </h3>
                {open && (
                  <div
                    className="fl-log-faq-answer"
                    id={`log-faq-panel-${idx}`}
                    role="region"
                    aria-labelledby={`log-faq-trigger-${idx}`}
                  >
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
