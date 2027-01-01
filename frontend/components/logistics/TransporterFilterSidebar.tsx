'use client';

import { RotateCcw, SlidersHorizontal, X } from 'lucide-react';

export const DISCOVERY_VEHICLE_TYPES = [
  'Pickup',
  'Cargo truck',
  'Flatbed truck',
  'Refrigerated truck',
  'Heavy-duty truck',
  'Livestock transport',
] as const;

export const DISCOVERY_CARGO_CATEGORIES = [
  'Fresh produce',
  'Grains',
  'Fruits',
  'Vegetables',
  'Livestock',
  'Farm equipment',
  'General agricultural goods',
] as const;

export type CapacityRangeId = 'below_1' | '1_to_5' | '6_to_10' | '11_to_20' | 'above_20';

export const CAPACITY_RANGES: Array<{ id: CapacityRangeId; label: string }> = [
  { id: 'below_1', label: 'Below 1 tonne' },
  { id: '1_to_5', label: '1–5 tonnes' },
  { id: '6_to_10', label: '6–10 tonnes' },
  { id: '11_to_20', label: '11–20 tonnes' },
  { id: 'above_20', label: 'Above 20 tonnes' },
];

export interface DiscoveryFiltersState {
  vehicleTypes: string[];
  cargoCategories: string[];
  capacityRange: CapacityRangeId | '';
  verifiedOnly: boolean;
  availableOnly: boolean;
  minRating: string;
}

interface TransporterFilterSidebarProps {
  filters: DiscoveryFiltersState;
  activeCount: number;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  onToggleVehicleType: (value: string) => void;
  onToggleCargoCategory: (value: string) => void;
  onChangeCapacity: (value: CapacityRangeId | '') => void;
  onToggleVerified: (checked: boolean) => void;
  onToggleAvailable: (checked: boolean) => void;
  onChangeMinRating: (value: string) => void;
  onClearAll: () => void;
}

export function TransporterFilterSidebar({
  filters,
  activeCount,
  isMobileOpen,
  onCloseMobile,
  onToggleVehicleType,
  onToggleCargoCategory,
  onChangeCapacity,
  onToggleVerified,
  onToggleAvailable,
  onChangeMinRating,
  onClearAll,
}: TransporterFilterSidebarProps) {
  const content = (
    <div className="fl-log-sidebar-inner">
      <div className="fl-log-sidebar-head">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: '0.96rem', color: 'var(--text-main)' }}>
          <SlidersHorizontal size={16} color="#34d399" />
          Filters {activeCount > 0 ? `(${activeCount})` : ''}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {activeCount > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="fl-log-link-btn"
            >
              <RotateCcw size={12} /> Clear All
            </button>
          )}
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close filters"
            className="fl-log-mobile-only fl-log-icon-btn"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Vehicle type */}
      <fieldset className="fl-log-filter-group">
        <legend className="fl-log-field-label">Vehicle Type</legend>
        {DISCOVERY_VEHICLE_TYPES.map((vt) => (
          <label key={vt} className="fl-log-check-row">
            <input
              type="checkbox"
              checked={filters.vehicleTypes.includes(vt)}
              onChange={() => onToggleVehicleType(vt)}
            />
            <span>{vt}</span>
          </label>
        ))}
      </fieldset>

      {/* Cargo category */}
      <fieldset className="fl-log-filter-group">
        <legend className="fl-log-field-label">Cargo Category</legend>
        {DISCOVERY_CARGO_CATEGORIES.map((cat) => (
          <label key={cat} className="fl-log-check-row">
            <input
              type="checkbox"
              checked={filters.cargoCategories.includes(cat)}
              onChange={() => onToggleCargoCategory(cat)}
            />
            <span>{cat}</span>
          </label>
        ))}
      </fieldset>

      {/* Load capacity */}
      <fieldset className="fl-log-filter-group">
        <legend className="fl-log-field-label">Load Capacity</legend>
        <label className="fl-log-check-row">
          <input
            type="radio"
            name="capacityRange"
            checked={filters.capacityRange === ''}
            onChange={() => onChangeCapacity('')}
          />
          <span>Any capacity</span>
        </label>
        {CAPACITY_RANGES.map((range) => (
          <label key={range.id} className="fl-log-check-row">
            <input
              type="radio"
              name="capacityRange"
              checked={filters.capacityRange === range.id}
              onChange={() => onChangeCapacity(range.id)}
            />
            <span>{range.label}</span>
          </label>
        ))}
      </fieldset>

      {/* Additional filters */}
      <fieldset className="fl-log-filter-group" style={{ borderBottom: 'none', paddingBottom: 0 }}>
        <legend className="fl-log-field-label">Additional Filters</legend>
        <label className="fl-log-check-row">
          <input
            type="checkbox"
            checked={filters.verifiedOnly}
            onChange={(e) => onToggleVerified(e.target.checked)}
          />
          <span>Verified transporters</span>
        </label>
        <label className="fl-log-check-row">
          <input
            type="checkbox"
            checked={filters.availableOnly}
            onChange={(e) => onToggleAvailable(e.target.checked)}
          />
          <span>Available transporters</span>
        </label>

        <div style={{ marginTop: '0.65rem' }}>
          <label htmlFor="sidebar-rating" className="fl-log-field-label">Customer Rating</label>
          <select
            id="sidebar-rating"
            className="input-field"
            style={{ padding: '9px 12px', fontSize: '0.88rem' }}
            value={filters.minRating}
            onChange={(e) => onChangeMinRating(e.target.value)}
          >
            <option value="">Any rating</option>
            <option value="4.5">4.5 stars &amp; above</option>
            <option value="4">4.0 stars &amp; above</option>
            <option value="3">3.0 stars &amp; above</option>
          </select>
        </div>
      </fieldset>

      <button
        type="button"
        onClick={onClearAll}
        className="btn-secondary"
        style={{ width: '100%', gap: '0.4rem', fontSize: '0.85rem' }}
      >
        <RotateCcw size={14} /> Clear All Filters
      </button>
    </div>
  );

  return (
    <>
      <aside className="fl-log-sidebar-desktop" aria-label="Transporter filter sidebar">
        {content}
      </aside>

      {isMobileOpen && (
        <div
          className="fl-log-drawer-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseMobile();
          }}
        >
          <aside className="fl-log-drawer" role="dialog" aria-modal="true" aria-label="Transporter filters">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
