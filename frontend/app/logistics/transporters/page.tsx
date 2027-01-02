'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Search,
  SlidersHorizontal,
  AlertCircle,
  RotateCcw,
  Truck,
  ChevronRight,
} from 'lucide-react';
import { GHANA_REGIONS } from '@/lib/ghanaRegions';
import { CARGO_CATEGORIES } from '@/lib/logistics/constants';
import { fetchTransporters, explainApiError } from '@/lib/logistics/api';
import type { TransporterProfile } from '@/lib/logistics/types';
import { LogisticsSubnav } from '@/components/logistics/LogisticsSubnav';
import { TransporterCard } from '@/components/logistics/TransporterCard';
import {
  DISCOVERY_VEHICLE_TYPES,
  TransporterFilterSidebar,
  type CapacityRangeId,
  type DiscoveryFiltersState,
} from '@/components/logistics/TransporterFilterSidebar';
import { RequestQuoteModal } from '@/components/logistics/RequestQuoteModal';
import '../logistics-module.css';

const PAGE_SIZE = 6;

type SortOption = 'recommended' | 'rating_desc' | 'price_asc' | 'capacity_desc';

const INITIAL_DISCOVERY_FILTERS: DiscoveryFiltersState = {
  vehicleTypes: [],
  cargoCategories: [],
  capacityRange: '',
  verifiedOnly: false,
  availableOnly: false,
  minRating: '',
};

function matchesVehicleFilter(transporter: TransporterProfile, filterLabel: string): boolean {
  const f = filterLabel.toLowerCase();
  const hay = transporter.vehicleTypes.join(' ').toLowerCase();
  const cargoHay = transporter.cargoCategories.join(' ').toLowerCase();

  if (f === 'pickup') return hay.includes('pickup') || hay.includes('van');
  if (f === 'cargo truck') return hay.includes('truck') || hay.includes('cargo') || hay.includes('van');
  if (f === 'flatbed truck') return hay.includes('flatbed') || hay.includes('trailer');
  if (f === 'refrigerated truck') return hay.includes('cold') || hay.includes('refrigerat') || transporter.vehicles.some((v) => v.isColdStorage);
  if (f === 'heavy-duty truck') return hay.includes('10-ton') || hay.includes('trailer') || hay.includes('heavy') || transporter.maxCapacityMT >= 10;
  if (f === 'livestock transport') return hay.includes('livestock') || cargoHay.includes('livestock');
  return hay.includes(f);
}

function matchesCargoFilter(transporter: TransporterProfile, filterLabel: string): boolean {
  const f = filterLabel.toLowerCase();
  const hay = transporter.cargoCategories.join(' ').toLowerCase();

  if (f === 'fresh produce' || f === 'fruits' || f === 'vegetables') {
    return hay.includes('fresh') || hay.includes('refrigerat') || hay.includes('bulk');
  }
  if (f === 'grains') return hay.includes('grain');
  if (f === 'livestock') return hay.includes('livestock');
  if (f === 'farm equipment' || f === 'general agricultural goods') {
    return hay.includes('general') || hay.includes('bulk');
  }
  return hay.includes(f);
}

function matchesCapacityRange(capacityMT: number, range: CapacityRangeId | ''): boolean {
  if (!range) return true;
  if (range === 'below_1') return capacityMT < 1;
  if (range === '1_to_5') return capacityMT >= 1 && capacityMT <= 5;
  if (range === '6_to_10') return capacityMT >= 6 && capacityMT <= 10;
  if (range === '11_to_20') return capacityMT >= 11 && capacityMT <= 20;
  if (range === 'above_20') return capacityMT > 20;
  return true;
}

function matchesLocation(transporter: TransporterProfile, locationQuery: string): boolean {
  const q = locationQuery.trim().toLowerCase();
  if (!q) return true;
  const hay = [
    transporter.baseRegion,
    transporter.baseDistrict,
    ...transporter.serviceRegions,
  ]
    .join(' ')
    .toLowerCase();
  return hay.includes(q);
}

function FindTransporterContent() {
  const searchParams = useSearchParams();
  const initialPickup = searchParams.get('pickup') || '';
  const initialDestination = searchParams.get('destination') || '';
  const initialCargo = searchParams.get('cargo') || '';

  // Search panel draft inputs + applied search
  const [pickupInput, setPickupInput] = useState(initialPickup);
  const [destinationInput, setDestinationInput] = useState(initialDestination);
  const [cargoInput, setCargoInput] = useState(initialCargo);
  const [vehicleInput, setVehicleInput] = useState('');

  const [appliedPickup, setAppliedPickup] = useState(initialPickup);
  const [appliedDestination, setAppliedDestination] = useState(initialDestination);
  const [appliedCargo, setAppliedCargo] = useState(initialCargo);
  const [appliedVehicle, setAppliedVehicle] = useState('');

  const [filters, setFilters] = useState<DiscoveryFiltersState>(INITIAL_DISCOVERY_FILTERS);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('recommended');
  const [page, setPage] = useState(1);

  const [quoteTarget, setQuoteTarget] = useState<TransporterProfile | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [transporters, setTransporters] = useState<TransporterProfile[]>([]);

  const loadDirectory = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const list = await fetchTransporters();
      setTransporters(list);
    } catch (error) {
      setLoadError(await explainApiError(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    fetchTransporters()
      .then((list) => {
        if (alive) {
          setTransporters(list);
          setLoadError(null);
        }
      })
      .catch(async (error) => {
        const msg = await explainApiError(error);
        if (alive) setLoadError(msg);
      })
      .finally(() => {
        if (alive) setIsLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedPickup(pickupInput.trim());
    setAppliedDestination(destinationInput.trim());
    setAppliedCargo(cargoInput);
    setAppliedVehicle(vehicleInput);
    setPage(1);
  };

  const toggleVehicleFilter = (value: string) => {
    setFilters((prev) => ({
      ...prev,
      vehicleTypes: prev.vehicleTypes.includes(value)
        ? prev.vehicleTypes.filter((v) => v !== value)
        : [...prev.vehicleTypes, value],
    }));
    setPage(1);
  };

  const toggleCargoFilter = (value: string) => {
    setFilters((prev) => ({
      ...prev,
      cargoCategories: prev.cargoCategories.includes(value)
        ? prev.cargoCategories.filter((c) => c !== value)
        : [...prev.cargoCategories, value],
    }));
    setPage(1);
  };

  const clearAllFilters = () => {
    setPickupInput('');
    setDestinationInput('');
    setCargoInput('');
    setVehicleInput('');
    setAppliedPickup('');
    setAppliedDestination('');
    setAppliedCargo('');
    setAppliedVehicle('');
    setFilters(INITIAL_DISCOVERY_FILTERS);
    setSortBy('recommended');
    setPage(1);
  };

  const sidebarActiveCount =
    filters.vehicleTypes.length +
    filters.cargoCategories.length +
    (filters.capacityRange ? 1 : 0) +
    (filters.verifiedOnly ? 1 : 0) +
    (filters.availableOnly ? 1 : 0) +
    (filters.minRating ? 1 : 0);

  const hasAnyActiveFilter =
    sidebarActiveCount > 0 ||
    Boolean(appliedPickup || appliedDestination || appliedCargo || appliedVehicle);

  const filteredTransporters = useMemo(() => {
    const minRatingNum = Number(filters.minRating) || 0;

    const list = transporters.filter((tr) => {
      if (appliedPickup && !matchesLocation(tr, appliedPickup)) return false;
      if (appliedDestination && !matchesLocation(tr, appliedDestination)) return false;
      if (appliedCargo && !matchesCargoFilter(tr, appliedCargo)) return false;
      if (appliedVehicle && !matchesVehicleFilter(tr, appliedVehicle)) return false;

      if (
        filters.vehicleTypes.length > 0 &&
        !filters.vehicleTypes.some((vt) => matchesVehicleFilter(tr, vt))
      ) {
        return false;
      }

      if (
        filters.cargoCategories.length > 0 &&
        !filters.cargoCategories.some((cat) => matchesCargoFilter(tr, cat))
      ) {
        return false;
      }

      if (!matchesCapacityRange(tr.maxCapacityMT, filters.capacityRange)) return false;

      if (filters.verifiedOnly && !(tr.identityVerified && tr.vehicleDocsVerified)) {
        return false;
      }

      if (filters.availableOnly && tr.availability !== 'AVAILABLE') {
        return false;
      }

      if (minRatingNum > 0 && (tr.rating === null || tr.reviewCount === 0 || tr.rating < minRatingNum)) {
        return false;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'capacity_desc') return b.maxCapacityMT - a.maxCapacityMT;
      if (sortBy === 'rating_desc') {
        const ra = a.reviewCount > 0 && a.rating !== null ? a.rating : -1;
        const rb = b.reviewCount > 0 && b.rating !== null ? b.rating : -1;
        return rb - ra;
      }
      if (sortBy === 'price_asc') {
        // Pricing is provided via custom quotations; keep verified & available carriers first.
        return a.businessName.localeCompare(b.businessName);
      }
      const scoreA =
        (a.identityVerified ? 2 : 0) +
        (a.vehicleDocsVerified ? 2 : 0) +
        (a.availability === 'AVAILABLE' ? 1 : 0);
      const scoreB =
        (b.identityVerified ? 2 : 0) +
        (b.vehicleDocsVerified ? 2 : 0) +
        (b.availability === 'AVAILABLE' ? 1 : 0);
      if (scoreB !== scoreA) return scoreB - scoreA;
      return b.completedDeliveriesCount - a.completedDeliveriesCount;
    });
  }, [transporters, appliedPickup, appliedDestination, appliedCargo, appliedVehicle, filters, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredTransporters.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedTransporters = filteredTransporters.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  return (
    <div className="fl-log-page animate-fade-in">
      <LogisticsSubnav />

      {/* A. Page introduction & breadcrumb */}
      <nav aria-label="Breadcrumb" className="fl-log-breadcrumb">
        <Link href="/">Home</Link>
        <ChevronRight size={14} aria-hidden="true" />
        <Link href="/logistics">Logistics</Link>
        <ChevronRight size={14} aria-hidden="true" />
        <span aria-current="page">Find a Transporter</span>
      </nav>

      <header className="fl-log-section-head" style={{ marginBottom: '1.5rem' }}>
        <div>
          <h1 className="fl-log-section-title" style={{ fontSize: 'clamp(1.7rem, 3.2vw, 2.35rem)' }}>
            Find the Right Transporter for Your Farm Produce
          </h1>
          <p className="fl-log-section-sub">
            Connect with reliable transporters to move your agricultural produce safely and efficiently across Ghana.
          </p>
        </div>
        <Link href="/logistics/request" className="btn-secondary" style={{ textDecoration: 'none', padding: '0.65rem 1.1rem', fontSize: '0.88rem' }}>
          Post Open Transport Request
        </Link>
      </header>

      {/* B. Transporter search panel */}
      <form
        className="fl-log-filter-bar"
        onSubmit={handleSearchSubmit}
        role="search"
        aria-label="Search transporters by route, cargo, and vehicle"
      >
        <div className="fl-log-search-panel-grid">
          <div>
            <label htmlFor="search-pickup" className="fl-log-field-label">Pickup Location</label>
            <input
              id="search-pickup"
              list="discovery-ghana-locations"
              type="text"
              className="input-field"
              style={{ padding: '10px 12px', fontSize: '0.9rem' }}
              placeholder="e.g. Kumasi, Tamale, Koforidua"
              value={pickupInput}
              onChange={(e) => setPickupInput(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="search-destination" className="fl-log-field-label">Destination</label>
            <input
              id="search-destination"
              list="discovery-ghana-locations"
              type="text"
              className="input-field"
              style={{ padding: '10px 12px', fontSize: '0.9rem' }}
              placeholder="e.g. Accra, Tema, Takoradi"
              value={destinationInput}
              onChange={(e) => setDestinationInput(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="search-cargo" className="fl-log-field-label">Cargo Category</label>
            <select
              id="search-cargo"
              className="input-field"
              style={{ padding: '10px 12px', fontSize: '0.9rem' }}
              value={cargoInput}
              onChange={(e) => {
                setCargoInput(e.target.value);
                // Keep sidebar in sync — clear any cargo sidebar filter that would conflict
                setFilters((prev) => ({ ...prev, cargoCategories: [] }));
              }}
            >
              <option value="">All cargo categories</option>
              {CARGO_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="search-vehicle" className="fl-log-field-label">Vehicle Type</label>
            <select
              id="search-vehicle"
              className="input-field"
              style={{ padding: '10px 12px', fontSize: '0.9rem' }}
              value={vehicleInput}
              onChange={(e) => {
                setVehicleInput(e.target.value);
                // Keep sidebar in sync
                setFilters((prev) => ({ ...prev, vehicleTypes: [] }));
              }}
            >
              <option value="">All vehicle types</option>
              {DISCOVERY_VEHICLE_TYPES.map((vt) => (
                <option key={vt} value={vt}>{vt}</option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="btn-primary"
            style={{ gap: '0.45rem', padding: '11px 20px', fontSize: '0.92rem', alignSelf: 'end', whiteSpace: 'nowrap' }}
          >
            <Search size={16} /> Search Transporters
          </button>
        </div>

        <datalist id="discovery-ghana-locations">
          <option value="Accra" />
          <option value="Kumasi" />
          <option value="Koforidua" />
          <option value="Tema" />
          <option value="Tamale" />
          <option value="Takoradi" />
          {GHANA_REGIONS.map((region) => (
            <option key={region} value={region} />
          ))}
        </datalist>
      </form>

      {/* Main Layout: Sidebar + Results */}
      <div className="fl-log-discovery-layout">
        {/* C. Responsive filter sidebar (desktop sidebar + mobile drawer) */}
        <TransporterFilterSidebar
          filters={filters}
          activeCount={sidebarActiveCount}
          isMobileOpen={mobileFiltersOpen}
          onCloseMobile={() => setMobileFiltersOpen(false)}
          onToggleVehicleType={toggleVehicleFilter}
          onToggleCargoCategory={toggleCargoFilter}
          onChangeCapacity={(value) => {
            setFilters((prev) => ({ ...prev, capacityRange: value }));
            setPage(1);
          }}
          onToggleVerified={(checked) => {
            setFilters((prev) => ({ ...prev, verifiedOnly: checked }));
            setPage(1);
          }}
          onToggleAvailable={(checked) => {
            setFilters((prev) => ({ ...prev, availableOnly: checked }));
            setPage(1);
          }}
          onChangeMinRating={(value) => {
            setFilters((prev) => ({ ...prev, minRating: value }));
            setPage(1);
          }}
          onClearAll={clearAllFilters}
        />

        {/* D & E. Results area */}
        <section style={{ minWidth: 0 }} aria-label="Transporter search results">
          <div className="fl-log-results-bar">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-secondary fl-log-mobile-only"
                style={{ padding: '0.5rem 0.9rem', fontSize: '0.85rem', gap: 6 }}
                onClick={() => setMobileFiltersOpen(true)}
              >
                <SlidersHorizontal size={15} />
                Filters {sidebarActiveCount > 0 ? `(${sidebarActiveCount})` : ''}
              </button>

              <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                {isLoading ? (
                  'Loading transporters...'
                ) : (
                  <>
                    <strong style={{ color: 'var(--text-main)' }}>{filteredTransporters.length}</strong>{' '}
                    matching transporter{filteredTransporters.length === 1 ? '' : 's'}
                  </>
                )}
              </span>

              {hasAnyActiveFilter && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="fl-log-link-btn"
                >
                  <RotateCcw size={12} /> Clear All Filters
                </button>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <label htmlFor="sort-transporters" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                Sort by
              </label>
              <select
                id="sort-transporters"
                className="input-field"
                style={{ padding: '8px 12px', fontSize: '0.86rem', width: 'auto', minWidth: 175 }}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
              >
                <option value="recommended">Recommended</option>
                <option value="rating_desc">Highest Rated</option>
                <option value="price_asc">Lowest Price</option>
                <option value="capacity_desc">Highest Capacity</option>
              </select>
            </div>
          </div>

          {sortBy === 'price_asc' && filteredTransporters.length > 0 && (
            <p style={{ margin: '0 0 1rem', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Pricing is quoted per shipment — request a quotation from shortlisted transporters to compare real rates.
            </p>
          )}

          {/* F. Loading / Error / Empty / Results states */}
          {isLoading ? (
            <div className="fl-log-grid-2" aria-live="polite">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="fl-log-card" style={{ minHeight: 290, opacity: 0.65 }}>
                  <div style={{ display: 'flex', gap: '0.85rem', alignItems: 'center' }}>
                    <div style={{ width: 48, height: 48, borderRadius: 14, background: 'rgba(255,255,255,0.08)' }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ height: 18, width: '60%', background: 'rgba(255,255,255,0.08)', borderRadius: 6, marginBottom: 8 }} />
                      <div style={{ height: 12, width: '40%', background: 'rgba(255,255,255,0.05)', borderRadius: 6 }} />
                    </div>
                  </div>
                  <div style={{ height: 56, width: '100%', background: 'rgba(255,255,255,0.04)', borderRadius: 10 }} />
                  <div style={{ height: 38, width: '100%', background: 'rgba(255,255,255,0.05)', borderRadius: 10, marginTop: 'auto' }} />
                </div>
              ))}
            </div>
          ) : loadError ? (
            <div className="fl-log-card" style={{ alignItems: 'center', textAlign: 'center', padding: '2.75rem 1.5rem' }}>
              <AlertCircle size={34} color="#f87171" />
              <h2 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--text-main)' }}>
                Unable to load transporter directory
              </h2>
              <p style={{ margin: 0, color: 'var(--text-muted)', maxWidth: 460 }}>{loadError}</p>
              <button type="button" onClick={() => void loadDirectory()} className="btn-primary">
                Try Again
              </button>
            </div>
          ) : transporters.length === 0 ? (
            <div className="fl-log-card" style={{ alignItems: 'center', textAlign: 'center', padding: '3rem 1.5rem' }}>
              <Truck size={40} color="var(--text-muted)" style={{ opacity: 0.45 }} />
              <h2 style={{ margin: 0, fontSize: '1.18rem', color: 'var(--text-main)' }}>
                No transporters found
              </h2>
              <p style={{ margin: 0, color: 'var(--text-muted)', maxWidth: 480 }}>
                No independent transport profiles are published in the directory yet. You can still post an open transportation request or register your transport business.
              </p>
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.4rem' }}>
                <Link href="/logistics/request" className="btn-primary" style={{ textDecoration: 'none' }}>
                  Post Open Transport Request
                </Link>
                <Link href="/logistics/become-transporter" className="btn-secondary" style={{ textDecoration: 'none' }}>
                  Become a Transporter
                </Link>
              </div>
            </div>
          ) : paginatedTransporters.length === 0 ? (
            <div className="fl-log-card" style={{ alignItems: 'center', textAlign: 'center', padding: '3rem 1.5rem' }}>
              <Truck size={38} color="var(--text-muted)" style={{ opacity: 0.45 }} />
              <h2 style={{ margin: 0, fontSize: '1.18rem', color: 'var(--text-main)' }}>
                No transporters match this corridor yet
              </h2>
              <p style={{ margin: 0, color: 'var(--text-muted)', maxWidth: 480 }}>
                {(appliedPickup || appliedDestination) ? (
                  <>No registered carrier currently covers <strong>{appliedPickup || '—'}</strong> → <strong>{appliedDestination || '—'}</strong>. Post an open request and operators across Ghana can still quote you directly.</>
                ) : (
                  'Try adjusting your pickup/destination locations, widening capacity requirements, or clearing filters to browse all transporters.'
                )}
              </p>
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.4rem' }}>
                <Link
                  href={`/logistics/request?pickupRegion=${encodeURIComponent(appliedPickup)}&destinationRegion=${encodeURIComponent(appliedDestination)}`}
                  className="btn-primary"
                  style={{ textDecoration: 'none' }}
                >
                  Post Open Transport Request
                </Link>
                <button type="button" onClick={clearAllFilters} className="btn-secondary">
                  Clear All Filters
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="fl-log-grid-2">
                {paginatedTransporters.map((tr) => (
                  <TransporterCard
                    key={tr.id}
                    transporter={tr}
                    onRequestQuote={(selected) => setQuoteTarget(selected)}
                  />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="fl-log-pagination">
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
                    Page {safePage} of {totalPages}
                  </span>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="btn-secondary"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="btn-secondary"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {/* H. Request a Quote Modal */}
      <RequestQuoteModal
        transporter={quoteTarget}
        initialPickup={appliedPickup}
        initialDestination={appliedDestination}
        initialCargo={appliedCargo}
        onClose={() => setQuoteTarget(null)}
      />
    </div>
  );
}

export default function FindTransporterPage() {
  return (
    <Suspense fallback={<div className="fl-log-page" style={{ color: 'var(--text-muted)' }}>Loading transporters...</div>}>
      <FindTransporterContent />
    </Suspense>
  );
}
