/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useState, useEffect, useRef, Suspense, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import api, { SOCKET_URL } from '@/lib/api';
import {
    Send, ArrowLeft, ShieldCheck, MessageSquare, FileText,
    CheckCircle, XCircle, Leaf, Package, ChevronRight,
    TrendingUp, Handshake, AlertCircle,
} from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import io, { Socket } from 'socket.io-client';
import Link from 'next/link';

/* ── helpers ─────────────────────────────────────────────────── */
type AckResult = { ok: boolean; error?: string };

function timeAgo(dateStr: string) {
    const diff = Date.now() - new Date(dateStr).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1)   return 'just now';
    if (m < 60)  return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24)  return `${h}h ago`;
    const d = Math.floor(h / 24);
    return `${d}d ago`;
}

/* ── Inbox thread list ───────────────────────────────────────── */
function InboxPanel({
    chats, activeChatId, onSelect, loading, otherName,
}: {
    chats: any[];
    activeChatId: string | null;
    onSelect: (c: any) => void;
    loading: boolean;
    otherName: (c: any) => string;
}) {
    if (loading) return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200, color: 'var(--text-muted)', gap: '0.5rem' }}>
            <Leaf size={18} color="var(--primary-color)" className="animate-pulse" />
            <span style={{ fontSize: '0.875rem' }}>Loading…</span>
        </div>
    );

    if (chats.length === 0) return (
        <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            <MessageSquare size={32} style={{ margin: '0 auto 0.75rem', opacity: 0.3 }} />
            <p style={{ fontSize: '0.875rem', margin: 0 }}>No conversations yet.</p>
            <p style={{ fontSize: '0.78rem', margin: '0.4rem 0 0', color: 'var(--text-muted)' }}>
                Open a product listing and click "Message Farmer" to start.
            </p>
        </div>
    );

    return (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
            {chats.map(c => {
                const isActive = c.id === activeChatId;
                const lastMsg  = c.messages?.[c.messages.length - 1];
                const preview  = lastMsg?.type === 'OFFER'
                    ? `📋 Offer — ${lastMsg.offerQuantity} MT @ GH₵${lastMsg.offerPrice}`
                    : lastMsg?.type === 'CONTRACT'
                        ? '🤝 Offer accepted'
                        : lastMsg?.content ?? 'No messages yet';
                const name = otherName(c);

                return (
                    <button key={c.id} onClick={() => onSelect(c)} style={{
                        display: 'flex', alignItems: 'center', gap: '0.75rem',
                        padding: '0.9rem 1rem', border: 'none', background: isActive ? 'rgba(16,185,129,0.1)' : 'transparent',
                        borderLeft: isActive ? '3px solid var(--primary-color)' : '3px solid transparent',
                        cursor: 'pointer', textAlign: 'left', transition: 'background 0.12s', width: '100%',
                    }}
                        onMouseEnter={e => { if (!isActive) (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.03)'; }}
                        onMouseLeave={e => { if (!isActive) (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
                    >
                        {/* Product thumbnail */}
                        <div style={{ width: 42, height: 42, borderRadius: '10px', overflow: 'hidden', background: 'rgba(16,185,129,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            {c.product?.imageUrls?.[0]
                                ? <img src={c.product.imageUrls[0].replace('https://res.cloudinary.com', '/media')} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                : <Package size={18} color="var(--primary-color)" />
                            }
                        </div>

                        <div style={{ flex: 1, minWidth: 0 }}>
                            <p style={{ fontWeight: 700, fontSize: '0.85rem', margin: '0 0 0.15rem', color: isActive ? 'var(--primary-color)' : 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {c.product?.name ?? 'Unknown Product'}
                            </p>
                            {name && (
                                <p style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--primary-color)', margin: '0 0 0.1rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {name}
                                </p>
                            )}
                            <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {preview}
                            </p>
                        </div>

                        <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.2rem' }}>
                            {lastMsg && (
                                <span style={{ fontSize: '0.62rem', color: 'var(--text-muted)' }}>{timeAgo(lastMsg.createdAt)}</span>
                            )}
                            <ChevronRight size={12} color="var(--text-muted)" />
                        </div>
                    </button>
                );
            })}
        </div>
    );
}

/* ── Offer card ──────────────────────────────────────────────── */
function OfferCard({
    msg, isMe, onAccept, onDecline,
}: {
    msg: any; isMe: boolean;
    onAccept: () => void; onDecline: () => void;
}) {
    return (
        <div style={{ alignSelf: isMe ? 'flex-end' : 'flex-start', maxWidth: 360, width: '100%' }}>
            <div style={{
                borderRadius: '14px', padding: '1.1rem',
                background: isMe ? 'rgba(16,185,129,0.08)' : 'rgba(255,255,255,0.04)',
                border: `1px solid ${isMe ? 'rgba(16,185,129,0.3)' : 'rgba(255,255,255,0.1)'}`,
            }}>
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.9rem' }}>
                    <div style={{ width: 28, height: 28, borderRadius: '8px', background: 'rgba(16,185,129,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <TrendingUp size={14} color="var(--primary-color)" />
                    </div>
                    <span style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--text-main)' }}>Counter-Offer</span>
                </div>

                {/* Price / Qty */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem', marginBottom: '0.9rem' }}>
                    {[
                        { label: 'Quantity', value: `${msg.offerQuantity} MT` },
                        { label: 'Unit Price', value: `GH₵ ${msg.offerPrice}/MT` },
                    ].map(({ label, value }) => (
                        <div key={label} style={{ padding: '0.6rem 0.75rem', borderRadius: '9px', background: 'rgba(0,0,0,0.25)' }}>
                            <p style={{ fontSize: '0.62rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', margin: '0 0 0.2rem' }}>{label}</p>
                            <p style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>{value}</p>
                        </div>
                    ))}
                </div>

                {/* Total */}
                <div style={{ padding: '0.5rem 0.75rem', borderRadius: '8px', background: 'rgba(16,185,129,0.06)', marginBottom: '0.9rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>Total Value</span>
                    <span style={{ fontWeight: 800, color: 'var(--primary-color)', fontSize: '0.95rem' }}>
                        GH₵ {(msg.offerQuantity * msg.offerPrice).toLocaleString()}
                    </span>
                </div>

                {/* Note */}
                {msg.content && (
                    <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '0 0 0.9rem', lineHeight: 1.5 }}>{msg.content}</p>
                )}

                {/* Actions */}
                {msg.isAccepted === true ? (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', padding: '0.6rem', borderRadius: '9px', background: 'rgba(16,185,129,0.1)', color: '#10b981', fontWeight: 700, fontSize: '0.82rem' }}>
                        <CheckCircle size={15} /> Offer Accepted
                    </div>
                ) : msg.isAccepted === false ? (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', padding: '0.6rem', borderRadius: '9px', background: 'rgba(239,68,68,0.1)', color: '#ef4444', fontWeight: 700, fontSize: '0.82rem' }}>
                        <XCircle size={15} /> Offer Declined
                    </div>
                ) : !isMe ? (
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button onClick={onAccept} className="btn-primary" style={{ flex: 1, padding: '0.55rem', fontSize: '0.82rem', gap: '0.35rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <CheckCircle size={13} /> Accept
                        </button>
                        <button onClick={onDecline} className="btn-outline" style={{ flex: 1, padding: '0.55rem', fontSize: '0.82rem', color: '#ef4444', borderColor: 'rgba(239,68,68,0.3)', gap: '0.35rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <XCircle size={13} /> Decline
                        </button>
                    </div>
                ) : (
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center', margin: 0 }}>Awaiting response…</p>
                )}
            </div>
        </div>
    );
}

/* ── Contract card ───────────────────────────────────────────── */
function ContractCard({ msg, isCustomer, onCheckout }: { msg: any; isCustomer: boolean; onCheckout: () => void }) {
    const hasTerms = msg?.offerQuantity != null && msg?.offerPrice != null;
    return (
        <div style={{ alignSelf: 'center', maxWidth: 400, width: '100%' }}>
            <div style={{ borderRadius: '14px', padding: '1.5rem', background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.25)', textAlign: 'center' }}>
                <div style={{ width: 52, height: 52, borderRadius: '50%', background: 'rgba(59,130,246,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 0.9rem' }}>
                    <Handshake size={26} color="#3b82f6" />
                </div>
                <p style={{ fontWeight: 800, fontSize: '1rem', color: '#93c5fd', margin: '0 0 0.4rem' }}>Offer Accepted</p>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0 0 1.1rem', lineHeight: 1.5 }}>
                    {hasTerms
                        ? `Agreed terms: ${msg.offerQuantity} MT at GH₵${msg.offerPrice}/MT. `
                        : 'Both parties have agreed on the offer. '}
                    {isCustomer
                        ? 'Proceed to checkout to finalise payment via escrow.'
                        : 'The buyer can proceed to checkout to finalise payment via escrow.'}
                </p>
                {isCustomer && (
                    <button className="btn-primary" onClick={onCheckout} style={{ gap: '0.4rem', fontSize: '0.875rem', padding: '0.65rem 1.5rem', background: '#2563eb', boxShadow: '0 4px 14px rgba(37,99,235,0.3)' }}>
                        Proceed to Checkout <ChevronRight size={15} />
                    </button>
                )}
            </div>
        </div>
    );
}

/* ── Offer composer ──────────────────────────────────────────── */
function OfferComposer({
    onSend, onClose,
}: {
    onSend: (price: number, qty: number) => void;
    onClose: () => void;
}) {
    const [price, setPrice] = useState('');
    const [qty,   setQty]   = useState('');

    const qtyNum = Number(qty);
    const valid = Number(price) > 0 && Number.isInteger(qtyNum) && qtyNum > 0;

    return (
        <div style={{ padding: '1rem 1.25rem', background: 'rgba(16,185,129,0.04)', borderTop: '1px solid rgba(16,185,129,0.15)' }} className="animate-fade-in">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <TrendingUp size={15} color="var(--primary-color)" />
                    <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-main)' }}>Counter-Offer</span>
                </div>
                <button onClick={onClose} title="Close" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', alignItems: 'center' }}>
                    <XCircle size={18} />
                </button>
            </div>

            <div className="nh-offer-grid">
                <div>
                    <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.3rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Price (GH₵/MT)</label>
                    <input type="number" min="1" step="0.01" placeholder="e.g. 1400" className="input-field" value={price} onChange={e => setPrice(e.target.value)} style={{ padding: '8px 12px', fontSize: '0.9rem' }} title="Offer price" />
                </div>
                <div>
                    <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.3rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Quantity (MT)</label>
                    <input type="number" min="1" step="1" placeholder="e.g. 50" className="input-field" value={qty} onChange={e => setQty(e.target.value)} style={{ padding: '8px 12px', fontSize: '0.9rem' }} title="Offer quantity" />
                </div>
                <button onClick={() => valid && onSend(Number(price), Number(qty))} disabled={!valid} className="btn-primary" style={{ padding: '8px 16px', fontSize: '0.85rem', opacity: valid ? 1 : 0.5, cursor: valid ? 'pointer' : 'not-allowed' }}>
                    Send
                </button>
            </div>

            {price && qty && valid && (
                <p style={{ fontSize: '0.72rem', color: 'var(--primary-color)', margin: '0.4rem 0 0', fontWeight: 600 }}>
                    Total: GH₵ {(Number(price) * Number(qty)).toLocaleString()}
                </p>
            )}
        </div>
    );
}

/* ══════════════════════════════════════════════════════════════
   MAIN INNER COMPONENT (needs useSearchParams → Suspense)
══════════════════════════════════════════════════════════════ */
function NegotiationHub() {
    const searchParams = useSearchParams();
    const router       = useRouter();
    const { user, isAuthenticated, isLoading: authLoading } = useAuthStore();

    /* inbox */
    const [inboxChats,    setInboxChats]    = useState<any[]>([]);
    const [inboxLoading,  setInboxLoading]  = useState(true);

    /* active chat */
    const [activeChat,    setActiveChat]    = useState<any>(null);
    const [chatId,        setChatId]        = useState<string | null>(null);
    const [messages,      setMessages]      = useState<any[]>([]);
    const [inputText,     setInputText]     = useState('');
    const [isConnecting,  setIsConnecting]  = useState(false);
    const [showOffer,     setShowOffer]     = useState(false);
    const [socket,        setSocket]        = useState<Socket | null>(null);
    const [sending,       setSending]       = useState(false);
    const [socketState,   setSocketState]   = useState<'connecting' | 'live' | 'offline'>('connecting');

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const productId      = searchParams.get('productId');

    /* ── auth guard ── */
    useEffect(() => {
        if (!authLoading && !isAuthenticated) router.push('/login');
    }, [authLoading, isAuthenticated, router]);

    const refreshInbox = useCallback(async (showError = false) => {
        try {
            const { data } = await api.get('/chat');
            setInboxChats(Array.isArray(data) ? data : []);
        } catch {
            if (showError) toast.error('Failed to load conversations');
        }
    }, []);

    /* ── load inbox ── */
    useEffect(() => {
        if (authLoading || !isAuthenticated) return;
        refreshInbox(true).finally(() => setInboxLoading(false));
    }, [authLoading, isAuthenticated, refreshInbox]);

    /* ── open chat from URL param or when user clicks inbox item ── */
    useEffect(() => {
        if (authLoading || !isAuthenticated || !productId) return;
        openChatForProduct(productId);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [authLoading, isAuthenticated, productId]);

    const openChatForProduct = async (pid: string) => {
        setIsConnecting(true);
        setMessages([]);
        try {
            let chat: any;
            if (user?.role === 'FARMER') {
                const { data } = await api.get('/chat');
                chat = (Array.isArray(data) ? data : []).find(
                    (c: any) => c.productId === pid || c.product?.id === pid
                );
                if (!chat) { toast.error('No buyer conversation found for this product.'); return; }
            } else {
                const { data } = await api.post('/chat', { productId: pid });
                chat = data;
                // Refresh inbox after creating
                api.get('/chat').then(r => setInboxChats(Array.isArray(r.data) ? r.data : [])).catch(() => {});
            }
            await selectChat(chat);
        } catch (e: any) {
            toast.error(e.response?.data?.error || 'Failed to open chat');
        } finally {
            setIsConnecting(false);
        }
    };

    /* Who is on the other side of this conversation? */
    const otherName = (c: any): string => {
        if (!user || !c) return '';
        if (c.customerId === user.id) return c.product?.farmer?.name ?? '';
        if (c.product?.farmerId === user.id) return c.customer?.name ?? '';
        return [c.customer?.name, c.product?.farmer?.name].filter(Boolean).join(' ↔ ');
    };

    const selectChat = async (chat: any) => {
        // Disconnect existing socket
        socket?.disconnect();
        setSocket(null);
        setShowOffer(false);
        setInputText('');
        setActiveChat(chat);
        setChatId(chat.id);
        setIsConnecting(true);
        setSocketState('connecting');

        try {
            const { data: history } = await api.get(`/chat/${chat.id}/messages`);
            setMessages(Array.isArray(history) ? history : []);

            const newSocket = io(SOCKET_URL, { auth: { token: localStorage.getItem('token') } });
            newSocket.on('connect', () => {
                setSocketState('live');
                newSocket.emit('join_chat', chat.id);
            });
            newSocket.on('disconnect', () => setSocketState('offline'));
            newSocket.on('connect_error', () => setSocketState('offline'));
            newSocket.on('receive_message', (msg: any) => {
                setMessages(prev => prev.some(m => m.id === msg.id) ? prev : [...prev, msg]);
                // Keep the inbox preview in sync without a refetch.
                setInboxChats(prev => prev.map(c => c.id === chat.id ? { ...c, messages: [msg] } : c));
            });
            newSocket.on('offer_updated', (data: any) => {
                if (!data?.messageId) return;
                setMessages(prev => prev.map(m => m.id === data.messageId ? { ...m, isAccepted: data.isAccepted } : m));
            });
            // The server pushes notifications to this user's room — refresh the
            // inbox when something arrives in another conversation.
            newSocket.on('notification', () => { void refreshInbox(); });
            setSocket(newSocket);
        } catch {
            toast.error('Failed to load messages');
        } finally {
            setIsConnecting(false);
        }
    };

    // Scroll to bottom on new messages
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    // Cleanup socket on unmount
    useEffect(() => () => { socket?.disconnect(); }, [socket]);

    /* ── send handlers ── */
    const emitWithAck = (event: string, payload: unknown): Promise<AckResult> =>
        new Promise((resolve) => {
            if (!socket) { resolve({ ok: false, error: 'Not connected. Please try again.' }); return; }
            const timer = setTimeout(() => resolve({ ok: false, error: 'No response from the server.' }), 15000);
            socket.emit(event, payload, (response: AckResult) => {
                clearTimeout(timer);
                resolve(response && typeof response.ok === 'boolean'
                    ? response
                    : { ok: false, error: 'Unexpected server response.' });
            });
        });

    const handleSendText = async () => {
        const text = inputText.trim();
        if (!text || !socket || !chatId || sending) return;
        setSending(true);
        setInputText('');
        const res = await emitWithAck('send_message', { chatId, content: text, type: 'TEXT' });
        setSending(false);
        if (!res.ok) {
            // Restore the draft only if the user hasn't started a new one.
            setInputText(prev => (prev === '' ? text : prev));
            toast.error(res.error || 'Message failed to send.');
        }
    };

    const handleSendOffer = async (price: number, qty: number) => {
        if (!socket || !chatId || sending) return;
        setSending(true);
        const res = await emitWithAck('send_message', {
            chatId,
            content: `I am proposing a counter-offer of ${qty} MT at GH₵${price}/MT.`,
            type: 'OFFER',
            offerPrice: price,
            offerQuantity: qty,
        });
        setSending(false);
        if (!res.ok) {
            toast.error(res.error || 'Offer failed to send.');
            return; // keep the composer open so the values aren't lost
        }
        setShowOffer(false);
    };

    const handleAcceptOffer = async (msgId: string) => {
        const res = await emitWithAck('respond_offer', { messageId: msgId, accepted: true });
        if (!res.ok) { toast.error(res.error || 'Could not accept the offer.'); return; }
        setMessages(prev => prev.map(m => m.id === msgId ? { ...m, isAccepted: true } : m));
        toast.success('Offer accepted.');
    };

    const handleDeclineOffer = async (msgId: string) => {
        const res = await emitWithAck('respond_offer', { messageId: msgId, accepted: false });
        if (!res.ok) { toast.error(res.error || 'Could not decline the offer.'); return; }
        setMessages(prev => prev.map(m => m.id === msgId ? { ...m, isAccepted: false } : m));
        toast.success('Offer declined.');
    };

    const backToInbox = () => {
        socket?.disconnect();
        setSocket(null);
        setActiveChat(null);
        setChatId(null);
        setMessages([]);
        setShowOffer(false);
        setInputText('');
        void refreshInbox();
    };

    /* Honest connection status — driven by real socket events, not a constant. */
    const statusText = isConnecting || socketState === 'connecting'
        ? 'Connecting…'
        : socketState === 'live' ? 'Live' : 'Reconnecting…';
    const statusColor = statusText === 'Live' ? '#10b981' : statusText === 'Reconnecting…' ? '#ef4444' : '#fbbf24';
    const chatOtherName = activeChat ? otherName(activeChat) : '';

    if (authLoading) return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '0.75rem' }}>
            <Leaf size={24} color="var(--primary-color)" className="animate-pulse" />
            <span style={{ color: 'var(--text-muted)' }}>Loading…</span>
        </div>
    );

    /* ════════════════════════════════════════════════════════════
       RENDER
    ════════════════════════════════════════════════════════════ */
    return (
        <div style={{ padding: 'clamp(1rem,3vw,2rem)', maxWidth: 1100, margin: '0 auto', width: '100%' }}>
            <Toaster position="top-right" toastOptions={{ style: { background: '#1e2522', color: '#fff' } }} />

            {/* ── Page header ── */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
                <div style={{ width: 36, height: 36, borderRadius: '10px', background: 'rgba(16,185,129,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <MessageSquare size={18} color="var(--primary-color)" />
                </div>
                <div>
                    <h1 style={{ fontSize: '1.3rem', fontWeight: 800, margin: 0 }}>Negotiation Hub</h1>
                    <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0 }}>
                        {inboxChats.length} conversation{inboxChats.length !== 1 ? 's' : ''}
                    </p>
                </div>
            </div>

            {/* ── Two-pane layout (responsive classes live in globals.css) ── */}
            <div className={`nh-layout${activeChat ? ' has-chat' : ''}`}>

                {/* ── LEFT: Inbox ── */}
                <div className="nh-inbox" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ padding: '0.9rem 1rem', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <ShieldCheck size={14} color="var(--primary-color)" />
                        <span style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)' }}>Conversations</span>
                    </div>
                    <div style={{ flex: 1, overflowY: 'auto' }} className="hide-scrollbar">
                        <InboxPanel
                            chats={inboxChats}
                            activeChatId={chatId}
                            onSelect={selectChat}
                            loading={inboxLoading}
                            otherName={otherName}
                        />
                    </div>
                </div>

                {/* ── RIGHT: Chat window ── */}
                {activeChat ? (
                    <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>

                        {/* Chat header */}
                        <div style={{ padding: '0.85rem 1.1rem', borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(0,0,0,0.2)', display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                            <button type="button" className="nh-back" onClick={backToInbox} title="Back to conversations">
                                <ArrowLeft size={18} />
                            </button>
                            <div style={{ width: 40, height: 40, borderRadius: '10px', overflow: 'hidden', background: 'rgba(16,185,129,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                {activeChat.product?.imageUrls?.[0]
                                    ? <img src={activeChat.product.imageUrls[0].replace('https://res.cloudinary.com', '/media')} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                    : <Package size={18} color="var(--primary-color)" />
                                }
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <p style={{ fontWeight: 700, fontSize: '0.9rem', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {activeChat.product?.name ?? 'Product'}
                                </p>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', minWidth: 0 }}>
                                    <div style={{ width: 7, height: 7, borderRadius: '50%', background: statusColor, flexShrink: 0 }} />
                                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                        {statusText}{chatOtherName ? ` · ${chatOtherName}` : ''}
                                    </span>
                                </div>
                            </div>
                            {activeChat.product?.id && (
                                <Link href={`/products/${activeChat.product.id}`} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem', color: 'var(--primary-color)', fontWeight: 600, textDecoration: 'none', flexShrink: 0 }}>
                                    View listing <ChevronRight size={12} />
                                </Link>
                            )}
                        </div>

                        {/* Messages */}
                        <div style={{ flex: 1, overflowY: 'auto', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }} className="hide-scrollbar">

                            {messages.length === 0 && !isConnecting && (
                                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', gap: '0.5rem', padding: '3rem 1rem', textAlign: 'center' }}>
                                    <MessageSquare size={36} style={{ opacity: 0.25 }} />
                                    <p style={{ margin: 0, fontSize: '0.875rem' }}>No messages yet.</p>
                                    <p style={{ margin: 0, fontSize: '0.78rem' }}>Start by sending a message or making an offer below.</p>
                                </div>
                            )}

                            {messages.map((msg, i) => {
                                const isMe = msg.senderId === user?.id;

                                if (msg.type === 'OFFER') return (
                                    <OfferCard
                                        key={msg.id ?? i}
                                        msg={msg}
                                        isMe={isMe}
                                        onAccept={() => handleAcceptOffer(msg.id)}
                                        onDecline={() => handleDeclineOffer(msg.id)}
                                    />
                                );

                                if (msg.type === 'CONTRACT') return (
                                    <ContractCard
                                        key={msg.id ?? i}
                                        msg={msg}
                                        isCustomer={user?.role === 'CUSTOMER'}
                                        onCheckout={() => router.push('/buyer-dashboard')}
                                    />
                                );

                                /* TEXT bubble */
                                return (
                                    <div key={msg.id ?? i} style={{ display: 'flex', flexDirection: 'column', alignItems: isMe ? 'flex-end' : 'flex-start', gap: '0.15rem' }}>
                                        <div style={{
                                            maxWidth: '72%', padding: '0.6rem 0.9rem',
                                            borderRadius: '14px',
                                            borderBottomRightRadius: isMe ? 4 : 14,
                                            borderBottomLeftRadius:  isMe ? 14 : 4,
                                            background: isMe ? 'var(--primary-color)' : 'rgba(255,255,255,0.06)',
                                            color: '#fff', fontSize: '0.875rem', lineHeight: 1.55,
                                        }}>
                                            {msg.content}
                                        </div>
                                        {msg.createdAt && (
                                            <span style={{ fontSize: '0.62rem', color: 'var(--text-muted)', padding: '0 4px' }} suppressHydrationWarning>
                                                {timeAgo(msg.createdAt)}
                                            </span>
                                        )}
                                    </div>
                                );
                            })}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Offer composer (slide up) */}
                        {showOffer && (
                            <OfferComposer onSend={handleSendOffer} onClose={() => setShowOffer(false)} />
                        )}

                        {/* Input bar */}
                        <div style={{ padding: '0.75rem 1rem', borderTop: '1px solid rgba(255,255,255,0.06)', background: 'rgba(0,0,0,0.15)', display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
                            <button
                                onClick={() => setShowOffer(o => !o)}
                                title="Make an offer"
                                style={{
                                    width: 40, height: 40, borderRadius: '10px', flexShrink: 0,
                                    border: `1px solid ${showOffer ? 'rgba(16,185,129,0.4)' : 'rgba(255,255,255,0.1)'}`,
                                    background: showOffer ? 'rgba(16,185,129,0.1)' : 'rgba(255,255,255,0.03)',
                                    color: showOffer ? 'var(--primary-color)' : 'var(--text-muted)',
                                    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    transition: 'all 0.15s',
                                }}
                            >
                                <FileText size={16} />
                            </button>

                            <input
                                type="text"
                                className="input-field"
                                placeholder="Type a message…"
                                value={inputText}
                                onChange={e => setInputText(e.target.value)}
                                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendText(); } }}
                                style={{ flex: 1, padding: '0.6rem 1rem', fontSize: '0.9rem', borderRadius: '12px' }}
                                title="Message input"
                            />

                            <button
                                onClick={handleSendText}
                                disabled={!inputText.trim() || !socket || sending}
                                title="Send message"
                                style={{
                                    width: 40, height: 40, borderRadius: '10px', flexShrink: 0,
                                    border: 'none', cursor: inputText.trim() && socket && !sending ? 'pointer' : 'not-allowed',
                                    background: inputText.trim() && socket && !sending ? 'var(--primary-color)' : 'rgba(255,255,255,0.08)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    transition: 'all 0.15s',
                                }}
                            >
                                <Send size={16} color="#fff" />
                            </button>
                        </div>
                    </div>
                ) : (
                    /* ── No chat selected placeholder ── */
                    <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px dashed rgba(255,255,255,0.08)', borderRadius: '16px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '0.75rem', color: 'var(--text-muted)', padding: '3rem' }}>
                        <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'rgba(16,185,129,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <MessageSquare size={28} color="var(--primary-color)" style={{ opacity: 0.6 }} />
                        </div>
                        <p style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-main)', margin: 0 }}>Select a conversation</p>
                        <p style={{ fontSize: '0.82rem', margin: 0, textAlign: 'center', maxWidth: 260 }}>
                            Choose a conversation from the left, or open a product and click "Message Farmer" to start a new one.
                        </p>
                        <Link href="/marketplace" className="btn-primary" style={{ gap: '0.4rem', fontSize: '0.85rem', padding: '0.6rem 1.25rem', marginTop: '0.25rem', display: 'inline-flex', alignItems: 'center' }}>
                            <Package size={15} /> Browse Marketplace <ChevronRight size={13} />
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );
}

/* ── Suspense wrapper (required for useSearchParams) ─────────── */
export default function MessagesPage() {
    return (
        <Suspense fallback={
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '0.75rem' }}>
                <Leaf size={24} color="var(--primary-color)" className="animate-pulse" />
                <span style={{ color: 'var(--text-muted)' }}>Loading Negotiation Hub…</span>
            </div>
        }>
            <NegotiationHub />
        </Suspense>
    );
}
