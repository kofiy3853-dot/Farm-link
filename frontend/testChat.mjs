// Temporary E2E test: peer-chat offer flow (customer <-> farmer) over socket.io.
import { io } from 'socket.io-client';

const API = 'http://localhost:5000';
const results = [];
const check = (name, cond, detail = '') => {
    const line = `${cond ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`;
    results.push(line);
    console.log(line);
};
const safe = async (name, fn) => {
    try {
        return await fn();
    } catch (e) {
        check(name, false, `threw: ${e.message}`);
        return null;
    }
};

async function login(email, password) {
    const res = await fetch(`${API}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(`login ${res.status}: ${JSON.stringify(data)}`);
    return data; // { token, user }
}

// The original QA customer was deleted via the admin API — provision on demand.
async function loginOrRegister(email, password) {
    try {
        return await login(email, password);
    } catch {
        const res = await fetch(`${API}/api/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: 'QA Chat Buyer',
                email,
                password,
                role: 'CUSTOMER',
                phone: '0240000000',
                termsAccepted: true,
                businessName: 'QA Trading Ltd',
                industryType: 'Retail',
                region: 'Greater Accra',
                district: 'Accra',
            }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(`register ${res.status}: ${JSON.stringify(data)}`);
        return data;
    }
}

const connect = (token) => io(API, { auth: { token }, transports: ['websocket'] });

function waitFor(socket, event, timeoutMs = 10000, predicate = () => true) {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
            socket.off(event, handler);
            reject(new Error(`timeout waiting for ${event}`));
        }, timeoutMs);
        const handler = (payload) => {
            if (!predicate(payload)) return;
            clearTimeout(timer);
            socket.off(event, handler);
            resolve(payload);
        };
        socket.on(event, handler);
    });
}

function emitAck(socket, event, payload, timeoutMs = 10000) {
    return new Promise((resolve) => {
        const timer = setTimeout(() => resolve({ ok: false, error: 'ack timeout' }), timeoutMs);
        socket.emit(event, payload, (res) => {
            clearTimeout(timer);
            resolve(res ?? { ok: false, error: 'no ack' });
        });
    });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const customer = await loginOrRegister('qa.chat.e2e@farmlink.com', 'password123');
const farmer = await login('kwesi.farmer@farmlink.com', 'password123');
console.log('logged in:', customer.user.email, '/', farmer.user.email);

// Find a product owned by the farmer.
const prodRes = await fetch(`${API}/api/products?limit=100`);
const prodData = await prodRes.json();
const products = Array.isArray(prodData) ? prodData : prodData.products ?? prodData.data ?? [];
const product = products.find((p) => p.farmerId === farmer.user.id || p.farmer?.id === farmer.user.id);
if (!product) {
    console.log('no product owned by farmer; count=', products.length, 'sample=', JSON.stringify(products[0] ?? {}).slice(0, 300));
    process.exit(1);
}
console.log('product:', product.id, product.name);

// Customer opens (or reuses) the chat.
const chatRes = await fetch(`${API}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customer.token}` },
    body: JSON.stringify({ productId: product.id }),
});
const chat = await chatRes.json();
if (!chatRes.ok) throw new Error(`create chat ${chatRes.status}: ${JSON.stringify(chat)}`);
console.log('chat:', chat.id);

const cSock = connect(customer.token);
const fSock = connect(farmer.token);
cSock.onAny((ev, ...args) => console.log(`  cSock <- ${ev}`, JSON.stringify(args).slice(0, 220)));
fSock.onAny((ev, ...args) => console.log(`  fSock <- ${ev}`, JSON.stringify(args).slice(0, 220)));
await Promise.all([
    new Promise((r, j) => { cSock.on('connect', r); cSock.on('connect_error', j); }),
    new Promise((r, j) => { fSock.on('connect', r); fSock.on('connect_error', j); }),
]);
cSock.emit('join_chat', chat.id);
fSock.emit('join_chat', chat.id);
await sleep(500);

// Notification observers (registered before any action).
const fNotif = waitFor(fSock, 'notification', 15000).catch(() => null);
const cNotif = waitFor(cSock, 'notification', 20000).catch(() => null);

// 1) Customer sends an offer — must ack.
const offerMsgP = waitFor(cSock, 'receive_message', 10000, (m) => m.type === 'OFFER');
const offerAck = await emitAck(cSock, 'send_message', {
    chatId: chat.id, content: 'Test counter-offer', type: 'OFFER', offerPrice: 1200, offerQuantity: 10,
});
check('send offer ack ok', offerAck.ok === true, JSON.stringify(offerAck));
const offerMsg = await safe('OFFER message delivered', () => offerMsgP);
if (!offerMsg) { console.log(results.join('\n')); process.exit(1); }
check('offer unanswered initially', offerMsg?.isAccepted == null, String(offerMsg?.isAccepted));

const notif1 = await fNotif;
check('farmer received notification event', Boolean(notif1), JSON.stringify(notif1 ?? {}));

// 2) Farmer accepts — persisted via respond_offer.
const updatedP = safe('offer_updated received', () => waitFor(fSock, 'offer_updated', 10000));
const contractP = safe('CONTRACT message received', () => waitFor(cSock, 'receive_message', 10000, (m) => m.type === 'CONTRACT'));
const acceptAck = await emitAck(fSock, 'respond_offer', { messageId: offerMsg.id, accepted: true });
check('respond_offer ack ok', acceptAck.ok === true, JSON.stringify(acceptAck));
const updated = await updatedP;
if (updated) check('offer_updated broadcast correct', updated?.messageId === offerMsg.id && updated?.isAccepted === true, JSON.stringify(updated));
const contractMsg = await contractP;
if (contractMsg) check('CONTRACT record message created', contractMsg?.type === 'CONTRACT', contractMsg?.content);

// 3) Persistence over REST.
await sleep(500);
const histRes = await fetch(`${API}/api/chat/${chat.id}/messages`, { headers: { Authorization: `Bearer ${customer.token}` } });
const hist = await histRes.json();
const persisted = Array.isArray(hist) && hist.find((m) => m.id === offerMsg.id);
check('isAccepted persisted in DB', persisted?.isAccepted === true, String(persisted?.isAccepted));

// 4) Rejections: the responder can't answer twice, and can't answer their own offer.
const secondAck = await emitAck(fSock, 'respond_offer', { messageId: offerMsg.id, accepted: false });
check('farmer re-respond rejected (already answered)', secondAck.ok === false && /already/i.test(secondAck.error ?? ''), JSON.stringify(secondAck));
const selfAck = await emitAck(cSock, 'respond_offer', { messageId: offerMsg.id, accepted: true });
check('self-respond rejected (own offer)', selfAck.ok === false && /own offer/i.test(selfAck.error ?? ''), JSON.stringify(selfAck));

// 5) Socket-side validation (previously silently dropped).
const badType = await emitAck(cSock, 'send_message', { chatId: chat.id, content: 'x', type: 'BOGUS' });
check('invalid type rejected with error', badType.ok === false, JSON.stringify(badType));
const badQty = await emitAck(cSock, 'send_message', { chatId: chat.id, content: 'y', type: 'OFFER', offerPrice: 100, offerQuantity: -5 });
check('invalid quantity rejected with error', badQty.ok === false, JSON.stringify(badQty));

// 6) Decline flow on a fresh offer.
const offer2P = safe('second OFFER received', () => waitFor(cSock, 'receive_message', 10000, (m) => m.type === 'OFFER' && m.id !== offerMsg.id));
await emitAck(cSock, 'send_message', { chatId: chat.id, content: 'Second offer', type: 'OFFER', offerPrice: 1100, offerQuantity: 5 });
const offer2 = await offer2P;
if (offer2) {
    const declineAck = await emitAck(fSock, 'respond_offer', { messageId: offer2.id, accepted: false });
    check('decline ack ok', declineAck.ok === true, JSON.stringify(declineAck));
    const hist2Res = await fetch(`${API}/api/chat/${chat.id}/messages`, { headers: { Authorization: `Bearer ${customer.token}` } });
    const hist2 = await hist2Res.json();
    const persisted2 = Array.isArray(hist2) && hist2.find((m) => m.id === offer2.id);
    check('decline persisted', persisted2?.isAccepted === false, String(persisted2?.isAccepted));
}

// 7) Customer notified when the offer was answered.
const notif2 = await cNotif;
check('customer received notification event', Boolean(notif2), JSON.stringify(notif2 ?? {}));

cSock.close();
fSock.close();
console.log('\n' + results.join('\n'));
const failed = results.filter((r) => r.startsWith('FAIL')).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
