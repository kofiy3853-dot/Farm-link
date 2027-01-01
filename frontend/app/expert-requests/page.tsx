/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Clock, Loader2, MessageSquare, XCircle } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import api from '@/lib/api';
import { useAuthStore } from '@/lib/store';

type AdviceRequest = {
  id: string;
  subject: string;
  message: string;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'COMPLETED' | 'CANCELLED';
  responseNote?: string | null;
  createdAt: string;
  respondedAt?: string | null;
  requester: { id: string; name: string; role: string };
  expert: { id: string; name: string; role: string; expertiseAreas?: any };
};

const STATUS_STYLES: Record<string, { bg: string; color: string; label: string }> = {
  PENDING: { bg: 'rgba(245,158,11,0.12)', color: '#fbbf24', label: 'Pending' },
  ACCEPTED: { bg: 'rgba(59,130,246,0.12)', color: '#60a5fa', label: 'Accepted' },
  DECLINED: { bg: 'rgba(239,68,68,0.12)', color: '#f87171', label: 'Declined' },
  COMPLETED: { bg: 'rgba(16,185,129,0.12)', color: '#34d399', label: 'Completed' },
  CANCELLED: { bg: 'rgba(148,163,184,0.12)', color: '#94a3b8', label: 'Cancelled' },
};

export default function ExpertRequestsPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading } = useAuthStore();
  const [requests, setRequests] = useState<AdviceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/advice/mine');
      setRequests(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Failed to load advice requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login?redirect=/expert-requests');
      return;
    }
    if (isAuthenticated) void load();
  }, [isAuthenticated, isLoading, router]);

  const act = async (id: string, status: AdviceRequest['status']) => {
    setBusyId(id);
    try {
      const res = await api.patch(`/advice/${id}/status`, { status, responseNote: notes[id]?.trim() || undefined });
      setRequests((prev) => prev.map((r) => (r.id === id ? res.data : r)));
      toast.success(`Request ${status.toLowerCase()}.`);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Could not update request.');
    } finally {
      setBusyId(null);
    }
  };

  if (isLoading || (!isAuthenticated && !isLoading)) {
    return <div style={{ display: 'flex', justifyContent: 'center', padding: '5rem' }}><Loader2 className="animate-spin" /></div>;
  }

  const incoming = requests.filter((r) => r.expert?.id === user?.id);
  const outgoing = requests.filter((r) => r.requester?.id === user?.id);

  const Card = ({ r }: { r: AdviceRequest }) => {
    const mineAsExpert = r.expert?.id === user?.id;
    const mineAsRequester = r.requester?.id === user?.id;
    const st = STATUS_STYLES[r.status] || STATUS_STYLES.PENDING;
    const busy = busyId === r.id;
    return (
      <div className="glass-card" style={{ padding: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)' }}>{r.subject}</h3>
              <span style={{ padding: '0.2rem 0.6rem', borderRadius: 999, fontSize: '0.7rem', fontWeight: 800, background: st.bg, color: st.color }}>{st.label}</span>
            </div>
            <p style={{ margin: '0.35rem 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {mineAsExpert ? `From ${r.requester?.name || 'User'}` : `To ${r.expert?.name || 'Expert'}`} · {new Date(r.createdAt).toLocaleString()}
            </p>
          </div>
        </div>
        <p style={{ margin: '0.9rem 0 0', color: 'var(--text-main)', lineHeight: 1.7, whiteSpace: 'pre-wrap', fontSize: '0.9rem' }}>{r.message}</p>
        {r.responseNote && (
          <div style={{ marginTop: '0.9rem', padding: '0.85rem 1rem', borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
            <p style={{ margin: 0, fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Response note</p>
            <p style={{ margin: '0.35rem 0 0', color: 'var(--text-main)', whiteSpace: 'pre-wrap', fontSize: '0.88rem' }}>{r.responseNote}</p>
          </div>
        )}

        {(mineAsExpert && r.status === 'PENDING') && (
          <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <textarea className="input-field" rows={2} placeholder="Optional response note (advice summary, next steps, availability...)" value={notes[r.id] || ''} onChange={(e) => setNotes((p) => ({ ...p, [r.id]: e.target.value }))} style={{ minHeight: 72, padding: '0.75rem' }} />
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button disabled={busy} onClick={() => void act(r.id, 'ACCEPTED')} className="btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><CheckCircle2 size={15} /> Accept</button>
              <button disabled={busy} onClick={() => void act(r.id, 'DECLINED')} className="btn-outline" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#f87171', borderColor: 'rgba(239,68,68,0.3)' }}><XCircle size={15} /> Decline</button>
            </div>
          </div>
        )}
        {(mineAsExpert && r.status === 'ACCEPTED') && (
          <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <textarea className="input-field" rows={2} placeholder="Optional completion note" value={notes[r.id] || ''} onChange={(e) => setNotes((p) => ({ ...p, [r.id]: e.target.value }))} style={{ minHeight: 72, padding: '0.75rem' }} />
            <button disabled={busy} onClick={() => void act(r.id, 'COMPLETED')} className="btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, width: 'fit-content' }}><CheckCircle2 size={15} /> Mark completed</button>
          </div>
        )}
        {(mineAsRequester && ['PENDING', 'ACCEPTED'].includes(r.status)) && (
          <div style={{ marginTop: '1rem' }}>
            <button disabled={busy} onClick={() => void act(r.id, 'CANCELLED')} className="btn-outline" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#94a3b8' }}><XCircle size={15} /> Cancel request</button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: 1100, margin: '0 auto', padding: '2rem', width: '100%' }}>
      <Toaster position="top-right" />
      <div style={{ marginBottom: '1.5rem' }}>
        <Link href={user?.role === 'EXPERT' ? '/expert-dashboard' : '/marketplace'} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)', textDecoration: 'none', marginBottom: '0.75rem' }}>
          <ArrowLeft size={16} /> Back
        </Link>
        <h1 className="heading-2" style={{ marginBottom: '0.35rem' }}>Advice requests</h1>
        <p className="text-muted" style={{ margin: 0 }}>Real requests between users and agricultural experts. No payments are processed by FarmLink for advice.</p>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}><Loader2 className="animate-spin" /></div>
      ) : (
        <div style={{ display: 'grid', gap: '2rem' }}>
          {user?.role === 'EXPERT' && (
            <section>
              <h2 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem' }}>Incoming requests ({incoming.length})</h2>
              <div style={{ display: 'grid', gap: '1rem' }}>
                {incoming.length === 0 ? <div className="glass-card" style={{ padding: '1.5rem', color: 'var(--text-muted)' }}><Clock size={18} style={{ marginBottom: 8, display: 'block' }} />No incoming advice requests yet.</div> : incoming.map((r) => <Card key={r.id} r={r} />)}
              </div>
            </section>
          )}
          <section>
            <h2 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem' }}>{user?.role === 'EXPERT' ? `Requests you sent (${outgoing.length})` : `Your requests (${outgoing.length})`}</h2>
            <div style={{ display: 'grid', gap: '1rem' }}>
              {outgoing.length === 0 ? (
                <div className="glass-card" style={{ padding: '1.5rem', color: 'var(--text-muted)' }}>
                  <MessageSquare size={18} style={{ marginBottom: 8, display: 'block' }} />
                  No advice requests sent yet. <Link href="/experts" style={{ color: 'var(--primary-color)' }}>Browse experts</Link>.
                </div>
              ) : outgoing.map((r) => <Card key={r.id} r={r} />)}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
