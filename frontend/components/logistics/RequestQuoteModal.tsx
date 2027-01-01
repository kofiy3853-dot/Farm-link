'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { X, Truck, CheckCircle2, Info, ArrowRight } from 'lucide-react';
import { GHANA_REGIONS } from '@/lib/ghanaRegions';
import type { TransporterProfile } from '@/lib/logistics/types';

export const QUOTE_CARGO_OPTIONS = [
  'Fresh produce',
  'Grains',
  'Fruits',
  'Vegetables',
  'Livestock',
  'Farm equipment',
  'General agricultural goods',
] as const;

interface RequestQuoteModalProps {
  transporter: TransporterProfile | null;
  initialPickup?: string;
  initialDestination?: string;
  initialCargo?: string;
  onClose: () => void;
}

interface QuoteFormState {
  pickupLocation: string;
  destination: string;
  cargoCategory: string;
  estimatedWeightTonnes: string;
  preferredPickupDate: string;
  instructions: string;
}

function defaultPickupDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
}

export function RequestQuoteModal({
  transporter,
  initialPickup = '',
  initialDestination = '',
  initialCargo = '',
  onClose,
}: RequestQuoteModalProps) {
  const [form, setForm] = useState<QuoteFormState>(() => ({
    pickupLocation: initialPickup,
    destination: initialDestination,
    cargoCategory: initialCargo || 'General agricultural goods',
    estimatedWeightTonnes: '',
    preferredPickupDate: defaultPickupDate(),
    instructions: '',
  }));
  const [errors, setErrors] = useState<Partial<Record<keyof QuoteFormState, string>>>({});
  const [submittedPreview, setSubmittedPreview] = useState(false);

  useEffect(() => {
    if (!transporter) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [transporter, onClose]);

  if (!transporter) return null;

  const setField = <K extends keyof QuoteFormState>(key: K, value: QuoteFormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Partial<Record<keyof QuoteFormState, string>> = {};

    if (!form.pickupLocation.trim()) {
      nextErrors.pickupLocation = 'Enter or select a pickup location.';
    }
    if (!form.destination.trim()) {
      nextErrors.destination = 'Enter or select a destination.';
    } else if (
      form.pickupLocation.trim() &&
      form.pickupLocation.trim().toLowerCase() === form.destination.trim().toLowerCase()
    ) {
      nextErrors.destination = 'Destination must be different from pickup location.';
    }
    if (!form.cargoCategory.trim()) {
      nextErrors.cargoCategory = 'Select a cargo category.';
    }
    const weight = Number(form.estimatedWeightTonnes);
    if (!form.estimatedWeightTonnes.trim() || !Number.isFinite(weight) || weight <= 0) {
      nextErrors.estimatedWeightTonnes = 'Enter an estimated weight greater than 0 tonnes.';
    }
    if (!form.preferredPickupDate) {
      nextErrors.preferredPickupDate = 'Choose a preferred pickup date.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmittedPreview(true);
  };

  const fullRequestHref = `/logistics/request?transporterId=${encodeURIComponent(transporter.id)}${
    form.pickupLocation ? `&pickupRegion=${encodeURIComponent(form.pickupLocation)}` : ''
  }${form.destination ? `&destinationRegion=${encodeURIComponent(form.destination)}` : ''}${
    form.estimatedWeightTonnes ? `&qty=${encodeURIComponent(form.estimatedWeightTonnes)}` : ''
  }`;

  return (
    <div
      className="fl-log-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="fl-log-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="request-quote-modal-title"
      >
        <div className="fl-log-modal-head">
          <div>
            <span className="fl-log-field-label" style={{ marginBottom: 4 }}>
              Quotation Request
            </span>
            <h2
              id="request-quote-modal-title"
              style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-main)' }}
            >
              Request a Quote from {transporter.businessName}
            </h2>
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.82rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Truck size={13} color="#34d399" />
              {transporter.vehicleTypes.join(', ')} · Up to {transporter.maxCapacityMT} MT
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quotation modal"
            className="fl-log-icon-btn"
          >
            <X size={18} />
          </button>
        </div>

        {submittedPreview ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="fl-log-demo-banner" style={{ marginBottom: 0 }}>
              <Info size={18} color="#fbbf24" style={{ flexShrink: 0 }} />
              <span>
                <strong>Frontend Demonstration Preview:</strong> No live quotation was sent to{' '}
                <strong>{transporter.businessName}</strong> from this modal. Your details passed validation and are ready to submit through the full transport request flow.
              </span>
            </div>

            <div className="fl-log-card" style={{ padding: '1rem', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#34d399', fontWeight: 700, fontSize: '0.9rem' }}>
                <CheckCircle2 size={17} /> Validated Quotation Summary
              </div>
              <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                <strong style={{ color: 'var(--text-main)' }}>Route:</strong> {form.pickupLocation} → {form.destination}
              </p>
              <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                <strong style={{ color: 'var(--text-main)' }}>Cargo:</strong> {form.cargoCategory} ({form.estimatedWeightTonnes} tonnes)
              </p>
              <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                <strong style={{ color: 'var(--text-main)' }}>Preferred Pickup:</strong> {form.preferredPickupDate}
              </p>
              {form.instructions.trim() && (
                <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                  <strong style={{ color: 'var(--text-main)' }}>Instructions:</strong> {form.instructions.trim()}
                </p>
              )}
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              <button type="button" className="btn-secondary" onClick={() => setSubmittedPreview(false)}>
                Edit Details
              </button>
              <Link href={fullRequestHref} className="btn-primary" style={{ textDecoration: 'none', gap: '0.45rem' }} onClick={onClose}>
                Continue to Full Request <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="fl-log-demo-banner" style={{ marginBottom: 0 }}>
              <Info size={16} color="#fbbf24" style={{ flexShrink: 0 }} />
              <span>
                Submitting here validates a quotation preview only. Use the full request form to persist a transport request to your FarmLink account.
              </span>
            </div>

            <div className="fl-log-grid-2" style={{ gap: '0.85rem' }}>
              <div>
                <label htmlFor="rq-pickup" className="fl-log-field-label">Pickup Location *</label>
                <input
                  id="rq-pickup"
                  list="ghana-location-suggestions"
                  className="input-field"
                  style={{ padding: '10px 12px', fontSize: '0.9rem' }}
                  placeholder="e.g. Kumasi, Techiman, Tamale"
                  value={form.pickupLocation}
                  onChange={(e) => setField('pickupLocation', e.target.value)}
                />
                {errors.pickupLocation && (
                  <p className="fl-log-error-text">{errors.pickupLocation}</p>
                )}
              </div>

              <div>
                <label htmlFor="rq-destination" className="fl-log-field-label">Destination *</label>
                <input
                  id="rq-destination"
                  list="ghana-location-suggestions"
                  className="input-field"
                  style={{ padding: '10px 12px', fontSize: '0.9rem' }}
                  placeholder="e.g. Accra, Tema, Takoradi"
                  value={form.destination}
                  onChange={(e) => setField('destination', e.target.value)}
                />
                {errors.destination && (
                  <p className="fl-log-error-text">{errors.destination}</p>
                )}
              </div>
            </div>

            <datalist id="ghana-location-suggestions">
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

            <div className="fl-log-grid-2" style={{ gap: '0.85rem' }}>
              <div>
                <label htmlFor="rq-cargo" className="fl-log-field-label">Cargo Category *</label>
                <select
                  id="rq-cargo"
                  className="input-field"
                  style={{ padding: '10px 12px', fontSize: '0.9rem' }}
                  value={form.cargoCategory}
                  onChange={(e) => setField('cargoCategory', e.target.value)}
                >
                  {QUOTE_CARGO_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
                {errors.cargoCategory && (
                  <p className="fl-log-error-text">{errors.cargoCategory}</p>
                )}
              </div>

              <div>
                <label htmlFor="rq-weight" className="fl-log-field-label">Estimated Cargo Weight (tonnes) *</label>
                <input
                  id="rq-weight"
                  type="number"
                  min="0.1"
                  step="0.1"
                  className="input-field"
                  style={{ padding: '10px 12px', fontSize: '0.9rem' }}
                  placeholder="e.g. 4.5"
                  value={form.estimatedWeightTonnes}
                  onChange={(e) => setField('estimatedWeightTonnes', e.target.value)}
                />
                {errors.estimatedWeightTonnes && (
                  <p className="fl-log-error-text">{errors.estimatedWeightTonnes}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="rq-date" className="fl-log-field-label">Preferred Pickup Date *</label>
              <input
                id="rq-date"
                type="date"
                className="input-field"
                style={{ padding: '10px 12px', fontSize: '0.9rem' }}
                value={form.preferredPickupDate}
                onChange={(e) => setField('preferredPickupDate', e.target.value)}
              />
              {errors.preferredPickupDate && (
                <p className="fl-log-error-text">{errors.preferredPickupDate}</p>
              )}
            </div>

            <div>
              <label htmlFor="rq-instructions" className="fl-log-field-label">Additional Delivery Instructions</label>
              <textarea
                id="rq-instructions"
                rows={3}
                className="input-field"
                style={{ padding: '10px 12px', fontSize: '0.9rem', resize: 'vertical' }}
                placeholder="Packaging notes, loading access, tarpaulin or cooling needs..."
                value={form.instructions}
                onChange={(e) => setField('instructions', e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', flexWrap: 'wrap', paddingTop: '0.25rem' }}>
              <button type="button" onClick={onClose} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn-primary" style={{ gap: '0.45rem' }}>
                Preview Quotation Request <ArrowRight size={15} />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
