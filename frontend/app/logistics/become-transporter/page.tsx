'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  Truck,
  FileCheck2,
  ShieldCheck,
  Save,
  Send,
  Info,
  Lock,
  UploadCloud,
} from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import { useAuthStore } from '@/lib/store';
import { GHANA_REGIONS } from '@/lib/ghanaRegions';
import { VEHICLE_TYPES } from '@/lib/vehicleTypes';
import { CARGO_CATEGORIES } from '@/lib/logistics/constants';
import {
  explainApiError,
  fetchMyTransporterApplication,
  saveTransporterApplication,
} from '@/lib/logistics/api';
import type { CargoCategory, TransporterApplication } from '@/lib/logistics/types';
import {
  validateTransporterApplication,
  type TransporterOnboardingValues,
} from '@/lib/logistics/validators';
import { LogisticsSubnav } from '@/components/logistics/LogisticsSubnav';
import { RegistrationStatusBadge } from '@/components/logistics/LogisticsStatusBadge';
import '../logistics-module.css';

export default function BecomeTransporterPage() {
  const { user, isAuthenticated } = useAuthStore();
  const [existingApp, setExistingApp] = useState<TransporterApplication | null>(null);
  const [saving, setSaving] = useState(false);
  const [appError, setAppError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) return;
    let alive = true;
    fetchMyTransporterApplication()
      .then((app) => {
        if (!alive || !app) return;
        setExistingApp(app);
        setValues((prev) => ({
          applicantName: prev.applicantName || app.applicantName,
          businessName: prev.businessName || app.businessName,
          email: prev.email || app.email,
          phone: prev.phone || app.phone,
          businessAddress: prev.businessAddress || app.businessAddress,
          baseRegion: prev.baseRegion || app.baseRegion,
          operatingRegions: prev.operatingRegions.length > 0 ? prev.operatingRegions : app.operatingRegions,
          vehicleRegistrationNumber: prev.vehicleRegistrationNumber || app.vehicleRegistrationNumber,
          vehicleType: prev.vehicleType || app.vehicleType,
          carryingCapacityMT: prev.carryingCapacityMT || (app.carryingCapacityMT ? String(app.carryingCapacityMT) : ''),
          cargoCategories: prev.cargoCategories.length > 0 ? prev.cargoCategories : app.cargoCategories,
          vehiclePhotoLabels: prev.vehiclePhotoLabels.length > 0 ? prev.vehiclePhotoLabels : app.vehiclePhotoLabels,
          identityDocumentName: prev.identityDocumentName || app.documents.identityDocumentName,
          businessDocumentName: prev.businessDocumentName || app.documents.businessDocumentName || '',
          vehicleRegistrationDocName: prev.vehicleRegistrationDocName || app.documents.vehicleRegistrationDocName,
          insurancePermitDocName: prev.insurancePermitDocName || app.documents.insurancePermitDocName,
        }));
      })
      .catch(async (error) => {
        if (alive) setAppError(await explainApiError(error));
      });
    return () => {
      alive = false;
    };
  }, [isAuthenticated]);

  const [values, setValues] = useState<TransporterOnboardingValues>(() => ({
    applicantName: user?.name || '',
    businessName: user?.businessName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    businessAddress: '',
    baseRegion: user?.region || '',
    operatingRegions: Array.isArray(user?.serviceRegions) ? user.serviceRegions : [],
    vehicleRegistrationNumber: '',
    vehicleType: Array.isArray(user?.vehicleTypes) && user.vehicleTypes[0] ? user.vehicleTypes[0] : '',
    carryingCapacityMT: '',
    cargoCategories: (Array.isArray(user?.cargoCategories) ? user.cargoCategories : []) as CargoCategory[],
    vehiclePhotoLabels: [],
    identityDocumentName: '',
    businessDocumentName: '',
    vehicleRegistrationDocName: '',
    insurancePermitDocName: '',
  }));

  const [errors, setErrors] = useState<Record<string, string>>({});

  const setField = <K extends keyof TransporterOnboardingValues>(
    key: K,
    val: TransporterOnboardingValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [key]: val }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const toggleRegion = (region: string) => {
    const next = values.operatingRegions.includes(region)
      ? values.operatingRegions.filter((r) => r !== region)
      : [...values.operatingRegions, region];
    setField('operatingRegions', next);
  };

  const toggleCargo = (cat: CargoCategory) => {
    const next = values.cargoCategories.includes(cat)
      ? values.cargoCategories.filter((c) => c !== cat)
      : [...values.cargoCategories, cat];
    setField('cargoCategories', next);
  };

  const handlePhotoFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).map((f) => f.name);
    if (files.length > 0) {
      setField('vehiclePhotoLabels', [...values.vehiclePhotoLabels, ...files].slice(0, 6));
    }
  };

  const handleDocFile = (
    field: 'identityDocumentName' | 'businessDocumentName' | 'vehicleRegistrationDocName' | 'insurancePermitDocName',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      setField(field, file.name);
    }
  };

  const persistApplication = async (reviewStatus: 'DRAFT' | 'SUBMITTED') => {
    if (!isAuthenticated) {
      toast.error('Sign in first to save your application.');
      return;
    }

    setSaving(true);
    try {
      const saved = await saveTransporterApplication({
        applicantName: values.applicantName.trim(),
        businessName: values.businessName.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        businessAddress: values.businessAddress.trim(),
        baseRegion: values.baseRegion,
        operatingRegions: values.operatingRegions,
        vehicleRegistrationNumber: values.vehicleRegistrationNumber.trim().toUpperCase(),
        vehicleType: values.vehicleType,
        carryingCapacityMT: Number(values.carryingCapacityMT) || 0,
        cargoCategories: values.cargoCategories,
        vehiclePhotoLabels: values.vehiclePhotoLabels,
        identityDocumentName: values.identityDocumentName.trim(),
        businessDocumentName: values.businessDocumentName.trim() || undefined,
        vehicleRegistrationDocName: values.vehicleRegistrationDocName.trim(),
        insurancePermitDocName: values.insurancePermitDocName.trim(),
        reviewStatus,
      });
      toast.success(
        reviewStatus === 'DRAFT'
          ? 'Draft saved.'
          : 'Application submitted â€” we\'ll review it shortly.'
      );
    } catch (error) {
      toast.error(await explainApiError(error));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDraft = () => {
    void persistApplication('DRAFT');
  };

  const handleSubmitApplication = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateTransporterApplication(values);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      toast.error('Please complete all required personal, vehicle, and verification fields.');
      return;
    }

    void persistApplication('SUBMITTED');
  };

  return (
    <div className="fl-log-page animate-fade-in">
      <Toaster position="top-right" toastOptions={{ style: { background: '#151a18', color: '#fff' } }} />
      <LogisticsSubnav />

      <div className="fl-log-section-head">
        <div>
          <h1 className="fl-log-section-title" style={{ fontSize: 'clamp(1.65rem, 3vw, 2.25rem)' }}>
            Become an Independent Transporter
          </h1>
          <p className="fl-log-section-sub">
            Register your transport business, vehicles, and compliance documentation. Existing FarmLink farmers and buyers can also apply without creating a separate account.
          </p>
        </div>
        {existingApp && <RegistrationStatusBadge status={existingApp.reviewStatus} />}
      </div>

      {existingApp && (
        <div
          className="fl-log-card"
          style={{
            marginBottom: '1.5rem',
            borderColor: 'rgba(16, 185, 129, 0.35)',
            background: 'rgba(16, 185, 129, 0.05)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <ShieldCheck size={19} color="#34d399" />
              <strong style={{ color: 'var(--text-main)' }}>
                Current Registration Review Status:
              </strong>
              <RegistrationStatusBadge status={existingApp.reviewStatus} />
            </div>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Updated {new Date(existingApp.updatedAt).toLocaleString('en-GB')}
            </span>
          </div>
          {existingApp.reviewNote && (
            <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-muted)' }}>
              {existingApp.reviewNote}
            </p>
          )}
        </div>
      )}

      {!isAuthenticated && (
        <div className="fl-log-notice-banner">
          <Info size={18} color="#fbbf24" style={{ flexShrink: 0 }} />
          <span>
            Want a dedicated Logistics login as well?{' '}
            <Link href="/register" style={{ color: '#fff', textDecoration: 'underline' }}>
              Create your FarmLink account
            </Link>{' '}
            or sign in first â€” transporter applications, drafts, and verification documents are stored
            against your FarmLink account.
          </span>
        </div>
      )}

      {appError && (
        <div className="fl-log-notice-banner">
          <Info size={18} color="#f87171" style={{ flexShrink: 0 }} />
          <span>Could not load your saved application: {appError}</span>
        </div>
      )}

      <form onSubmit={handleSubmitApplication} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
        {/* 1. PERSONAL OR BUSINESS DETAILS */}
        <section className="fl-log-card">
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: 7 }}>
            <Building2 size={18} color="#10b981" /> 1. Personal or Business Details
          </h2>

          <div className="fl-log-grid-2" style={{ gap: '0.9rem' }}>
            <div>
              <label htmlFor="tr-app-name" className="fl-log-field-label">Full Name (Operator) *</label>
              <input
                id="tr-app-name"
                type="text"
                className="input-field"
                placeholder="e.g. Kofi Mensah"
                value={values.applicantName}
                onChange={(e) => setField('applicantName', e.target.value)}
              />
              {errors.applicantName && <p style={{ color: '#f87171', fontSize: '0.76rem', margin: '4px 0 0' }}>{errors.applicantName}</p>}
            </div>

            <div>
              <label htmlFor="tr-biz-name" className="fl-log-field-label">Full or Registered Business Name *</label>
              <input
                id="tr-biz-name"
                type="text"
                className="input-field"
                placeholder="e.g. Bono Corridor Haulage Ltd"
                value={values.businessName}
                onChange={(e) => setField('businessName', e.target.value)}
              />
              {errors.businessName && <p style={{ color: '#f87171', fontSize: '0.76rem', margin: '4px 0 0' }}>{errors.businessName}</p>}
            </div>

            <div>
              <label htmlFor="tr-email" className="fl-log-field-label">Email Address *</label>
              <input
                id="tr-email"
                type="email"
                className="input-field"
                placeholder="dispatch@example.com"
                value={values.email}
                onChange={(e) => setField('email', e.target.value)}
              />
              {errors.email && <p style={{ color: '#f87171', fontSize: '0.76rem', margin: '4px 0 0' }}>{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="tr-phone" className="fl-log-field-label">Phone Number *</label>
              <input
                id="tr-phone"
                type="tel"
                className="input-field"
                placeholder="+233 24 000 0000"
                value={values.phone}
                onChange={(e) => setField('phone', e.target.value)}
              />
              {errors.phone && <p style={{ color: '#f87171', fontSize: '0.76rem', margin: '4px 0 0' }}>{errors.phone}</p>}
            </div>

            <div>
              <label htmlFor="tr-address" className="fl-log-field-label">Business Address / Yard Location *</label>
              <input
                id="tr-address"
                type="text"
                className="input-field"
                placeholder="e.g. Sunyani Magazine Road, Plot 12"
                value={values.businessAddress}
                onChange={(e) => setField('businessAddress', e.target.value)}
              />
              {errors.businessAddress && <p style={{ color: '#f87171', fontSize: '0.76rem', margin: '4px 0 0' }}>{errors.businessAddress}</p>}
            </div>

            <div>
              <label htmlFor="tr-base-region" className="fl-log-field-label">Primary Base Region *</label>
              <select
                id="tr-base-region"
                className="input-field"
                value={values.baseRegion}
                onChange={(e) => setField('baseRegion', e.target.value)}
              >
                <option value="">Select base region</option>
                {GHANA_REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
              {errors.baseRegion && <p style={{ color: '#f87171', fontSize: '0.76rem', margin: '4px 0 0' }}>{errors.baseRegion}</p>}
            </div>
          </div>

          <div>
            <span className="fl-log-field-label">Operating Regions *</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
              {GHANA_REGIONS.map((r) => {
                const active = values.operatingRegions.includes(r);
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => toggleRegion(r)}
                    style={{
                      padding: '0.42rem 0.75rem',
                      borderRadius: 999,
                      border: `1px solid ${active ? 'rgba(16, 185, 129, 0.55)' : 'rgba(255, 255, 255, 0.12)'}`,
                      background: active ? 'rgba(16, 185, 129, 0.14)' : 'rgba(255, 255, 255, 0.03)',
                      color: active ? '#34d399' : 'var(--text-muted)',
                      fontSize: '0.78rem',
                      fontWeight: active ? 700 : 500,
                      cursor: 'pointer',
                    }}
                  >
                    {r}
                  </button>
                );
              })}
            </div>
            {errors.operatingRegions && <p style={{ color: '#f87171', fontSize: '0.76rem', margin: '4px 0 0' }}>{errors.operatingRegions}</p>}
          </div>
        </section>

        {/* 2. VEHICLE INFORMATION */}
        <section className="fl-log-card">
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: 7 }}>
            <Truck size={18} color="#10b981" /> 2. Vehicle Information
          </h2>

          <div className="fl-log-grid-3" style={{ gap: '0.9rem' }}>
            <div>
              <label htmlFor="veh-reg" className="fl-log-field-label">Vehicle Registration Number *</label>
              <input
                id="veh-reg"
                type="text"
                className="input-field"
                placeholder="e.g. BA-4120-23"
                value={values.vehicleRegistrationNumber}
                onChange={(e) => setField('vehicleRegistrationNumber', e.target.value)}
              />
              {errors.vehicleRegistrationNumber && <p style={{ color: '#f87171', fontSize: '0.76rem', margin: '4px 0 0' }}>{errors.vehicleRegistrationNumber}</p>}
            </div>

            <div>
              <label htmlFor="veh-type" className="fl-log-field-label">Vehicle Type *</label>
              <select
                id="veh-type"
                className="input-field"
                value={values.vehicleType}
                onChange={(e) => setField('vehicleType', e.target.value)}
              >
                <option value="">Select vehicle type</option>
                {VEHICLE_TYPES.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
              {errors.vehicleType && <p style={{ color: '#f87171', fontSize: '0.76rem', margin: '4px 0 0' }}>{errors.vehicleType}</p>}
            </div>

            <div>
              <label htmlFor="veh-cap" className="fl-log-field-label">Carrying Capacity (Metric Tons) *</label>
              <input
                id="veh-cap"
                type="number"
                min={0.5}
                step={0.5}
                className="input-field"
                placeholder="e.g. 10"
                value={values.carryingCapacityMT}
                onChange={(e) => setField('carryingCapacityMT', e.target.value)}
              />
              {errors.carryingCapacityMT && <p style={{ color: '#f87171', fontSize: '0.76rem', margin: '4px 0 0' }}>{errors.carryingCapacityMT}</p>}
            </div>
          </div>

          <div>
            <span className="fl-log-field-label">Supported Cargo Categories *</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {CARGO_CATEGORIES.map((cat) => {
                const active = values.cargoCategories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCargo(cat)}
                    style={{
                      padding: '0.45rem 0.85rem',
                      borderRadius: 10,
                      border: `1px solid ${active ? 'rgba(16, 185, 129, 0.55)' : 'rgba(255, 255, 255, 0.12)'}`,
                      background: active ? 'rgba(16, 185, 129, 0.14)' : 'rgba(255, 255, 255, 0.03)',
                      color: active ? '#34d399' : 'var(--text-muted)',
                      fontSize: '0.82rem',
                      fontWeight: active ? 700 : 500,
                      cursor: 'pointer',
                    }}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
            {errors.cargoCategories && <p style={{ color: '#f87171', fontSize: '0.76rem', margin: '4px 0 0' }}>{errors.cargoCategories}</p>}
          </div>

          <div>
            <label htmlFor="veh-photos" className="fl-log-field-label">Vehicle Photographs *</label>
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <label
                htmlFor="veh-photos"
                className="btn-secondary"
                style={{ cursor: 'pointer', gap: '0.45rem' }}
              >
                <UploadCloud size={16} /> Select Vehicle Photos
              </label>
              <input
                id="veh-photos"
                type="file"
                accept="image/*"
                multiple
                style={{ display: 'none' }}
                onChange={handlePhotoFiles}
              />
              {values.vehiclePhotoLabels.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  {values.vehiclePhotoLabels.map((lbl, idx) => (
                    <span key={`${lbl}-${idx}`} className="fl-log-chip">{lbl}</span>
                  ))}
                </div>
              )}
            </div>
            {errors.vehiclePhotoLabels && <p style={{ color: '#f87171', fontSize: '0.76rem', margin: '4px 0 0' }}>{errors.vehiclePhotoLabels}</p>}
          </div>
        </section>

        {/* 3. VERIFICATION INFORMATION */}
        <section className="fl-log-card">
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: 7 }}>
            <FileCheck2 size={18} color="#10b981" /> 3. Verification Information
          </h2>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              padding: '0.75rem 0.95rem',
              borderRadius: 10,
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              fontSize: '0.82rem',
              color: 'var(--text-muted)',
            }}
          >
            <Lock size={15} color="#10b981" style={{ flexShrink: 0 }} />
            <span>
              Sensitive identity, business, registration, and insurance documents are strictly for verification review â€” never published in public image folders or carrier cards.
            </span>
          </div>

          <div className="fl-log-grid-2" style={{ gap: '0.9rem' }}>
            <div>
              <label htmlFor="doc-id" className="fl-log-field-label">Identity Document (Ghana Card / Driver Licence) *</label>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <input
                  id="doc-id"
                  type="text"
                  className="input-field"
                  placeholder="Document reference or uploaded filename"
                  value={values.identityDocumentName}
                  onChange={(e) => setField('identityDocumentName', e.target.value)}
                />
                <label className="btn-secondary" style={{ cursor: 'pointer', flexShrink: 0, padding: '12px 14px' }}>
                  Attach
                  <input type="file" accept=".pdf,image/*" style={{ display: 'none' }} onChange={(e) => handleDocFile('identityDocumentName', e)} />
                </label>
              </div>
              {errors.identityDocumentName && <p style={{ color: '#f87171', fontSize: '0.76rem', margin: '4px 0 0' }}>{errors.identityDocumentName}</p>}
            </div>

            <div>
              <label htmlFor="doc-biz" className="fl-log-field-label">Business Registration Document (Where Applicable)</label>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <input
                  id="doc-biz"
                  type="text"
                  className="input-field"
                  placeholder="RGD / Certificate filename (optional for individuals)"
                  value={values.businessDocumentName}
                  onChange={(e) => setField('businessDocumentName', e.target.value)}
                />
                <label className="btn-secondary" style={{ cursor: 'pointer', flexShrink: 0, padding: '12px 14px' }}>
                  Attach
                  <input type="file" accept=".pdf,image/*" style={{ display: 'none' }} onChange={(e) => handleDocFile('businessDocumentName', e)} />
                </label>
              </div>
            </div>

            <div>
              <label htmlFor="doc-veh" className="fl-log-field-label">Vehicle Registration / Roadworthy Doc *</label>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <input
                  id="doc-veh"
                  type="text"
                  className="input-field"
                  placeholder="DVLA registration / roadworthy certificate"
                  value={values.vehicleRegistrationDocName}
                  onChange={(e) => setField('vehicleRegistrationDocName', e.target.value)}
                />
                <label className="btn-secondary" style={{ cursor: 'pointer', flexShrink: 0, padding: '12px 14px' }}>
                  Attach
                  <input type="file" accept=".pdf,image/*" style={{ display: 'none' }} onChange={(e) => handleDocFile('vehicleRegistrationDocName', e)} />
                </label>
              </div>
              {errors.vehicleRegistrationDocName && <p style={{ color: '#f87171', fontSize: '0.76rem', margin: '4px 0 0' }}>{errors.vehicleRegistrationDocName}</p>}
            </div>

            <div>
              <label htmlFor="doc-ins" className="fl-log-field-label">Insurance &amp; Agricultural Haulage Permits *</label>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <input
                  id="doc-ins"
                  type="text"
                  className="input-field"
                  placeholder="Commercial motor / goods-in-transit insurance"
                  value={values.insurancePermitDocName}
                  onChange={(e) => setField('insurancePermitDocName', e.target.value)}
                />
                <label className="btn-secondary" style={{ cursor: 'pointer', flexShrink: 0, padding: '12px 14px' }}>
                  Attach
                  <input type="file" accept=".pdf,image/*" style={{ display: 'none' }} onChange={(e) => handleDocFile('insurancePermitDocName', e)} />
                </label>
              </div>
              {errors.insurancePermitDocName && <p style={{ color: '#f87171', fontSize: '0.76rem', margin: '4px 0 0' }}>{errors.insurancePermitDocName}</p>}
            </div>
          </div>
        </section>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.85rem' }}>
          <button
            type="button"
            onClick={handleSaveDraft}
            disabled={saving || !isAuthenticated}
            className="btn-secondary"
            style={{ gap: '0.45rem' }}
          >
            <Save size={15} /> Save Draft
          </button>

          <button type="submit" disabled={saving || !isAuthenticated} className="btn-primary" style={{ gap: '0.45rem' }}>
            <Send size={15} /> Submit for Verification Review
          </button>
        </div>
      </form>
    </div>
  );
}
