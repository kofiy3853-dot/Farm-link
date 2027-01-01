/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BadgeCheck, GraduationCap, MapPin, MessageSquare, ArrowRight, CheckCircle2, Clock, Camera, Save, RefreshCw } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import { useAuthStore } from '@/lib/store';
import api from '@/lib/api';
import { GHANA_REGIONS } from '@/lib/ghanaRegions';

const EXPERTISE_OPTIONS = ['Crop production', 'Soil health', 'Pest & disease control', 'Irrigation & water management', 'Post-harvest handling', 'Livestock', 'Agribusiness & pricing', 'Farm machinery', 'Organic farming', 'Food safety', 'Other'];
const asList = (v: unknown): string[] => Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];

export default function ExpertDashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, setUser } = useAuthStore();
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    region: '',
    district: '',
    community: '',
    bio: '',
    availabilityNote: '',
    expertiseAreas: [] as string[],
  });

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) { router.push('/login?redirect=/expert-dashboard'); return; }
    if (user?.role && user.role !== 'EXPERT') { router.push(user.role === 'FARMER' ? '/dashboard' : user.role === 'LOGISTICS' ? '/logistics-dashboard' : user.role === 'ADMIN' ? '/admin' : '/buyer-dashboard'); return; }
    setForm({
      name: user?.name || '',
      phone: user?.phone || '',
      region: user?.region || '',
      district: user?.district || '',
      community: user?.community || '',
      bio: user?.bio || '',
      availabilityNote: user?.availabilityNote || '',
      expertiseAreas: asList(user?.expertiseAreas),
    });
    api.get('/advice/mine')
      .then((res) => setRequests(Array.isArray(res.data) ? res.data : []))
      .catch(() => setRequests([]))
      .finally(() => setLoading(false));
  }, [isLoading, isAuthenticated, user?.role, router]); // eslint-disable-line react-hooks/exhaustive-deps

  if (isLoading || !isAuthenticated || (user?.role && user.role !== 'EXPERT')) {
    return <div style={{ display: 'flex', justifyContent: 'center', padding: '5rem' }}><div className="logo-icon animate-pulse" style={{ width: 40, height: 40, borderRadius: '50%', backgroundColor: 'var(--primary-color)' }} /></div>;
  }

  const incoming = requests.filter((r) => r.expert?.id === user?.id);
  const pending = incoming.filter((r) => r.status === 'PENDING').length;
  const accepted = incoming.filter((r) => r.status === 'ACCEPTED').length;
  const completed = incoming.filter((r) => r.status === 'COMPLETED').length;
  const toggleArea = (area: string) => setForm((p) => ({ ...p, expertiseAreas: p.expertiseAreas.includes(area) ? p.expertiseAreas.filter((a) => a !== area) : [...p.expertiseAreas, area] }));

  const handleAvatar = async (file?: File) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { toast.error('Use a JPG, PNG, or WEBP image.'); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error('Image must be 5MB or smaller.'); return; }
    setUploadingAvatar(true);
    try {
      const fd = new FormData();
      fd.append('avatar', file);
      const res = await api.post('/users/profile/avatar', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      if (res.data?.user) setUser(res.data.user);
      toast.success('Profile photo updated.');
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Could not upload photo.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.expertiseAreas.length === 0) { toast.error('Select at least one area of expertise.'); return; }
    if (form.bio.trim().length < 10) { toast.error('Bio must be at least 10 characters.'); return; }
    setSaving(true);
    try {
      const res = await api.put('/users/profile', {
        name: form.name.trim(),
        phone: form.phone.trim() || undefined,
        region: form.region || undefined,
        district: form.district.trim() || undefined,
        community: form.community.trim() || undefined,
        bio: form.bio.trim(),
        availabilityNote: form.availabilityNote.trim() || undefined,
        expertiseAreas: form.expertiseAreas,
      });
      if (res.data) setUser(res.data);
      toast.success('Profile saved.');
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: 1100, margin: '0 auto', padding: '2rem', width: '100%' }}>
      <Toaster position="top-right" />
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'flex-start', flexWrap: 'wrap', marginBottom: '1.75rem' }}>
        <div>
          <p style={{ color: '#a78bfa', fontWeight: 700, fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 0.5rem' }}>Expert workspace</p>
          <h1 className="heading-2" style={{ margin: 0 }}>Welcome, {user?.name?.split(' ')[0]}</h1>
          <p className="text-muted" style={{ margin: '0.5rem 0 0' }}>Manage your public expert profile and respond to real advice requests.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Link href={`/experts/${user?.id}`} className="btn-outline" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8 }}><GraduationCap size={16} /> View public profile</Link>
          <Link href="/expert-requests" className="btn-primary" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8 }}><MessageSquare size={16} /> Advice requests</Link>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        {[
          { label: 'Pending requests', value: loading ? '?' : pending, icon: Clock, color: '#fbbf24' },
          { label: 'Accepted', value: loading ? '?' : accepted, icon: MessageSquare, color: '#60a5fa' },
          { label: 'Completed', value: loading ? '?' : completed, icon: CheckCircle2, color: '#34d399' },
          { label: 'Total incoming', value: loading ? '?' : incoming.length, icon: GraduationCap, color: '#a78bfa' },
        ].map((s) => (
          <div key={s.label} className="glass-card" style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>{s.label}</span>
              <s.icon size={16} color={s.color} />
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main)' }}>{s.value}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '1.25rem' }}>
        <div className="glass-card" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>Your expert profile</h2>
            {user?.isVerified && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#10b981', fontSize: '0.78rem', fontWeight: 700 }}><BadgeCheck size={15} /> Verified</span>}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem', paddingBottom: '1rem', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
            <div style={{ width: 72, height: 72, borderRadius: '50%', background: 'rgba(139,92,246,0.12)', border: '2px solid rgba(139,92,246,0.28)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', color: '#a78bfa', fontWeight: 800, fontSize: '1.5rem', flexShrink: 0 }}>
              {user?.avatarUrl ? <img src={user.avatarUrl} alt={user.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : user?.name?.charAt(0)?.toUpperCase() || 'E'}
            </div>
            <div>
              <p style={{ margin: 0, fontWeight: 700, color: 'var(--text-main)' }}>{user?.name}</p>
              <p style={{ margin: '0.2rem 0 0.6rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>This photo appears on your public expert profile.</p>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '0.45rem 0.8rem', borderRadius: 8, border: '1px solid rgba(255,255,255,0.12)', background: 'rgba(255,255,255,0.03)', color: 'var(--text-muted)', fontSize: '0.78rem', fontWeight: 600, cursor: uploadingAvatar ? 'not-allowed' : 'pointer' }}>
                {uploadingAvatar ? <RefreshCw size={14} className="animate-spin" /> : <Camera size={14} />} {uploadingAvatar ? 'Uploading...' : 'Upload photo'}
                <input type="file" accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }} disabled={uploadingAvatar} onChange={(e) => { void handleAvatar(e.target.files?.[0]); e.target.value = ''; }} />
              </label>
            </div>
          </div>

          <form onSubmit={handleSave} style={{ display: 'grid', gap: '0.9rem' }}>
            <div className="input-group">
              <label>Full name</label>
              <input className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div className="input-group">
                <label>Phone</label>
                <input className="input-field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="input-group">
                <label>Region</label>
                <select className="input-field" value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })}>
                  <option value="">Select region</option>
                  {GHANA_REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div className="input-group">
                <label>District / town</label>
                <input className="input-field" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} />
              </div>
              <div className="input-group">
                <label>Community (optional)</label>
                <input className="input-field" value={form.community} onChange={(e) => setForm({ ...form, community: e.target.value })} />
              </div>
            </div>
            <div className="input-group">
              <label>Areas of expertise *</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                {EXPERTISE_OPTIONS.map((area) => {
                  const active = form.expertiseAreas.includes(area);
                  return (
                    <button key={area} type="button" onClick={() => toggleArea(area)} style={{ padding: '0.4rem 0.7rem', borderRadius: 999, border: '1px solid', borderColor: active ? '#8b5cf6' : 'rgba(255,255,255,0.12)', background: active ? 'rgba(139,92,246,0.12)' : 'rgba(255,255,255,0.03)', color: active ? '#c4b5fd' : 'var(--text-muted)', cursor: 'pointer', fontSize: '0.76rem', fontWeight: 600 }}>
                      {active ? '? ' : ''}{area}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="input-group">
              <label>Professional bio *</label>
              <textarea className="input-field" rows={4} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} style={{ minHeight: 100, padding: '0.85rem 1rem', resize: 'vertical' }} placeholder="Describe your agricultural background and the advice you offer." />
            </div>
            <div className="input-group">
              <label>Availability note</label>
              <input className="input-field" value={form.availabilityNote} onChange={(e) => setForm({ ...form, availabilityNote: e.target.value })} placeholder="e.g. Weekdays 9am-4pm" />
            </div>
            <button type="submit" className="btn-primary" disabled={saving} style={{ width: 'fit-content', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              {saving ? <RefreshCw size={15} className="animate-spin" /> : <Save size={15} />} {saving ? 'Saving...' : 'Save profile'}
            </button>
          </form>
        </div>

        <div className="glass-card" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>Recent incoming requests</h2>
            <Link href="/expert-requests" style={{ color: 'var(--primary-color)', fontSize: '0.82rem', fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}>View all <ArrowRight size={14} /></Link>
          </div>
          {loading ? (
            <p className="text-muted">Loading requests...</p>
          ) : incoming.length === 0 ? (
            <div style={{ padding: '1.25rem', borderRadius: 12, background: 'rgba(255,255,255,0.02)', border: '1px dashed rgba(255,255,255,0.1)', color: 'var(--text-muted)' }}>
              <MessageSquare size={20} style={{ marginBottom: 8, display: 'block', opacity: 0.5 }} />
              No advice requests yet. When users request advice from your profile, they will appear here.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {incoming.slice(0, 6).map((r) => (
                <div key={r.id} style={{ padding: '0.9rem 1rem', borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', alignItems: 'center' }}>
                    <p style={{ margin: 0, fontWeight: 600, color: 'var(--text-main)', fontSize: '0.9rem' }}>{r.subject}</p>
                    <span style={{ fontSize: '0.68rem', fontWeight: 800, padding: '0.2rem 0.55rem', borderRadius: 999, background: r.status === 'PENDING' ? 'rgba(245,158,11,0.12)' : r.status === 'ACCEPTED' ? 'rgba(59,130,246,0.12)' : r.status === 'COMPLETED' ? 'rgba(16,185,129,0.12)' : 'rgba(148,163,184,0.12)', color: r.status === 'PENDING' ? '#fbbf24' : r.status === 'ACCEPTED' ? '#60a5fa' : r.status === 'COMPLETED' ? '#34d399' : '#94a3b8' }}>{r.status}</span>
                  </div>
                  <p style={{ margin: '0.3rem 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>From {r.requester?.name || 'User'} ? {new Date(r.createdAt).toLocaleDateString()}</p>
                </div>
              ))}
            </div>
          )}
          <div style={{ marginTop: '1.25rem', padding: '0.9rem 1rem', borderRadius: 10, background: 'rgba(139,92,246,0.06)', border: '1px solid rgba(139,92,246,0.18)', color: 'var(--text-muted)', fontSize: '0.8rem', lineHeight: 1.6 }}>
            <strong style={{ color: '#c4b5fd' }}>Honest scope:</strong> FarmLink records advice requests and their status. It does not process advice payments or guarantee response times.
          </div>
        </div>
      </div>
    </div>
  );
}
