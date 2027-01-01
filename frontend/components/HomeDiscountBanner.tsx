import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, BadgePercent, Sparkles } from 'lucide-react';
import './HomeDiscountBanner.css';

export default function HomeDiscountBanner() {
  return (
    <section className="hdb-section" aria-labelledby="hdb-heading">
      <div className="hdb-banner">
        <div className="hdb-glow hdb-glow--a" aria-hidden="true" />
        <div className="hdb-glow hdb-glow--b" aria-hidden="true" />

        <div className="hdb-content">
          <p className="hdb-eyebrow">
            <span className="hdb-eyebrow-dot" aria-hidden="true" />
            <BadgePercent size={14} aria-hidden="true" />
            SPECIAL FARM DEALS
          </p>

          <h2 id="hdb-heading" className="hdb-heading">
            Grow More. <span className="hdb-heading-accent">Spend Less.</span>
          </h2>

          <p className="hdb-copy">
            Enjoy exclusive discounts on selected farm inputs, fresh produce and
            agricultural supplies. Get more value for every farming investment.
          </p>

          <div className="hdb-offer-row">
            <div className="hdb-discount" aria-label="Up to 30 percent off">
              <span className="hdb-discount-top">
                <Sparkles size={13} aria-hidden="true" />
                Limited offer
              </span>
              <span className="hdb-discount-value">
                UP TO <strong>30%</strong> OFF
              </span>
              <span className="hdb-discount-sub">on selected products</span>
            </div>

            <div className="hdb-cta-group">
              <Link href="/deals" className="hdb-cta" aria-label="Explore deals">
                Explore Deals
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <p className="hdb-note">Limited-time offers on selected products.</p>
            </div>
          </div>
        </div>

        <div className="hdb-visual" aria-hidden="true">
          <div className="hdb-visual-frame">
            <div className="hdb-photo hdb-photo--main">
              <Image
                src="/images/tomatoes.jpg"
                alt=""
                fill
                sizes="(max-width: 700px) 100vw, (max-width: 1100px) 45vw, 520px"
                className="hdb-img"
                priority={false}
              />
              <div className="hdb-photo-overlay" />
              <span className="hdb-photo-tag">Fresh produce</span>
            </div>

            <div className="hdb-photo hdb-photo--top">
              <Image
                src="/images/maize.jpg"
                alt=""
                fill
                sizes="(max-width: 700px) 40vw, 220px"
                className="hdb-img"
              />
              <div className="hdb-photo-overlay hdb-photo-overlay--soft" />
            </div>

            <div className="hdb-photo hdb-photo--bottom">
              <Image
                src="/images/pepper.jpg"
                alt=""
                fill
                sizes="(max-width: 700px) 40vw, 220px"
                className="hdb-img"
              />
              <div className="hdb-photo-overlay hdb-photo-overlay--soft" />
            </div>

            <div className="hdb-float-card">
              <div className="hdb-float-icon">
                <BadgePercent size={18} />
              </div>
              <div>
                <p className="hdb-float-title">Farm value deals</p>
                <p className="hdb-float-sub">Quality picks for less</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
