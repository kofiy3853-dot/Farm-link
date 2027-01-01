import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Sprout } from 'lucide-react';
import './HomeFarmerPromotionBanner.css';

export default function HomeFarmerPromotionBanner() {
  return (
    <section className="hfpb-section" aria-labelledby="hfpb-heading">
      <div className="hfpb-banner">
        <div className="hfpb-content">
          <p className="hfpb-eyebrow">
            <span className="hfpb-eyebrow-icon" aria-hidden="true">
              <Sprout size={14} />
            </span>
            GROW WITH FARMLINK
          </p>

          <h2 id="hfpb-heading" className="hfpb-heading">
            Your Farm Deserves
            <span className="hfpb-heading-accent"> a Bigger Market.</span>
          </h2>

          <p className="hfpb-copy">
            Connect with buyers, showcase your agricultural products and grow your
            farming business with FarmLink. Take your agricultural journey beyond
            the farm.
          </p>

          <div className="hfpb-actions">
            <Link href="/register?role=FARMER" className="hfpb-cta-primary">
              Join FarmLink
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link href="/marketplace" className="hfpb-cta-secondary">
              Discover Opportunities
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="hfpb-visual">
          <div className="hfpb-image-wrap">
            <Image
              src="/images/hero-agriculture.jpg"
              alt="Lush agricultural farmland representing farming growth and market opportunity"
              fill
              sizes="(max-width: 700px) 100vw, (max-width: 1100px) 48vw, 620px"
              className="hfpb-image"
            />
            <div className="hfpb-image-overlay" aria-hidden="true" />
            <div className="hfpb-image-note" aria-hidden="true">
              <span className="hfpb-note-dot" />
              Built for farmers and agricultural businesses
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
