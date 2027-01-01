import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Truck } from 'lucide-react';
import './HomeLogisticsBanner.css';

export default function HomeLogisticsBanner() {
  return (
    <section className="hlb-section" aria-labelledby="hlb-heading">
      <div className="hlb-banner">
        <div className="hlb-content">
          <p className="hlb-eyebrow">
            <span className="hlb-eyebrow-icon" aria-hidden="true">
              <Truck size={14} />
            </span>
            FARMLINK LOGISTICS
          </p>

          <h2 id="hlb-heading" className="hlb-heading">
            From Farm to Market,
            <span className="hlb-heading-accent"> We&apos;ve Got You Covered.</span>
          </h2>

          <p className="hlb-copy">
            Move your agricultural products with confidence. Discover convenient
            transportation solutions that connect farms, suppliers and markets.
          </p>

          <div className="hlb-actions">
            <Link href="/logistics" className="hlb-cta" aria-label="Explore logistics">
              Explore Logistics
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <p className="hlb-note">Reliable connections. Smarter agricultural transportation.</p>
          </div>
        </div>

        <div className="hlb-visual">
          <div className="hlb-image-wrap">
            <Image
              src="/images/logistics-hero-truck.jpg"
              alt="FarmLink logistics truck loaded with fresh agricultural produce"
              fill
              sizes="(max-width: 700px) 100vw, (max-width: 1100px) 48vw, 620px"
              className="hlb-image"
            />
            <div className="hlb-image-overlay" aria-hidden="true" />
            <div className="hlb-image-caption" aria-hidden="true">
              <span className="hlb-caption-dot" />
              Farm produce in transit
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
