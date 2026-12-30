# FarmLink — Key End-to-End Flows

Sequence diagrams for the main system behaviours. File references are relative to the repo root.

---

## 1. Registration & login

```mermaid
sequenceDiagram
    participant U as User
    participant F as Next.js page
    participant A as /api/auth
    participant S as authService
    participant DB as MongoDB
    participant W as Zustand + localStorage

    U->>F: Register (name, email, password, role)
    F->>A: POST /api/auth/register
    A->>A: authLimiter → Zod validate
    A->>S: register(...)
    S->>DB: findUnique(email)
    alt email exists
        DB-->>S: user
        S-->>A: 409 DUPLICATE
    else new email
        S->>S: bcrypt hash password
        S->>DB: create User (ADMIN stripped from role)
        S->>DB: create Wallet(balance 0, escrow 0)
        S->>S: sign JWT { id, role }
        S-->>A: { token, user, walletId }
        A-->>F: 201 success
        F->>W: login(user, token)
    end
```

Login mirrors this but uses `comparepassword()` and deliberately returns the **same** 401 message for an
unknown email and a wrong password.

---

## 2. Product listing with media upload

```mermaid
sequenceDiagram
    participant Farmer
    participant UI as dashboard page
    participant API as /api/products
    participant MW as Middleware chain
    participant C as Cloudinary
    participant S as ProductService
    participant DB as MongoDB

    Farmer->>UI: New listing + images/video
    UI->>API: POST multipart/form-data + JWT
    API->>MW: apiLimiter → authenticate → requireRole(FARMER)
    MW->>MW: strictLimiter → Multer (≤5 images, ≤1 video, 25 MB each) → temp files
    MW->>MW: Zod validate body (price, category, region, quantity...)
    MW->>S: createProduct(farmerId from JWT, data, file paths)
    S->>C: upload images + video
    C-->>S: secure URLs
    S->>S: cleanupFiles() in finally (best effort)
    S->>DB: prisma.product.create(with URLs)
    DB-->>S: Product
    S-->>UI: 201 Product
    UI->>Farmer: Listing visible in marketplace
```

Multer writes to local disk; the service uploads to Cloudinary and removes the temporary files in a
`finally` block so cleanup happens even if an upload fails.

---

## 3. Order placement (with stock reservation + escrow)

This is the most transaction-heavy flow.

```mermaid
sequenceDiagram
    participant Buyer
    participant UI as Checkout
    participant API as /api/orders
    participant S as OrderService
    participant D as domain/orders
    participant W as WalletService
    participant DB as MongoDB
    participant IO as Socket.io

    Buyer->>UI: Choose quantity, payment, delivery
    UI->>API: POST /api/orders/quote
    API->>S: quoteOrder(currentUser, input)
    S->>D: calculateDeliveryCost + calculateOrderTotal
    D-->>S: server-computed totals
    S-->>UI: price breakdown

    UI->>API: POST /api/orders (no price sent)
    API->>S: createOrder(currentUser, input)
    S->>DB: findUnique(product), check sold-out / self-order
    S->>D: normalizePaymentMethod + re-price
    S->>DB: BEGIN TRANSACTION
    S->>DB: updateMany stock where availableQuantity >= qty (decrement)
    alt count !== 1
        S-->>API: 409 "Not enough stock"
    else reserved
        S->>DB: create Order (paymentStatus = HELD if ESCROW)
        opt ESCROW
            S->>W: holdEscrow(buyer, farmer, amount, orderId)
            W->>DB: Wallet updates + Transaction rows
        end
        opt not Self-Pickup
            S->>DB: create DeliveryRoute
        end
        S->>DB: mark soldOut if stock <= 0
        S->>DB: COMMIT
        S->>DB: create notifications (buyer + farmer)
        S->>IO: emit "notification" to farmer's user room
        S-->>UI: 201 Order
    end
```

**Invariants protected:** price cannot be forged by the client, stock cannot go negative, and wallet
movements, order creation and route creation are atomic.

---

## 4. Order status transition

```mermaid
sequenceDiagram
    participant Farmer
    participant API as PATCH /api/orders/:id/status
    participant S as OrderService
    participant D as domain/orders
    participant DB as MongoDB
    participant W as WalletService
    participant IO as Socket.io

    Farmer->>API: new status (e.g. shipped)
    API->>S: updateStatus(user, orderId, next)
    S->>DB: load order + product farmerId
    S->>D: canTransitionOrder(actor, current, next)
    alt not allowed
        D-->>S: false
        S-->>Farmer: 400 invalid transition
    else allowed
        S->>DB: update order status
        opt delivered / completed with ESCROW
            S->>W: releaseEscrow(...) → wallet + transaction
        end
        S->>DB: create notification for customer
        S->>IO: emit to order:<id> and user:<customerId>
        S-->>Farmer: updated Order
    end
```

The state machine and role rules live in `domain/orders.ts`; the service supplies the actor context.

---

## 5. Real-time chat

```mermaid
sequenceDiagram
    participant A as Customer browser
    participant B as Farmer browser
    participant IO as Socket.io server
    participant DB as MongoDB

    A->>IO: connect + JWT (handshake.auth.token)
    IO->>IO: verify token → socket.data.user
    A->>IO: join_chat(chatId)
    IO->>DB: canAccessChat(user, chatId)
    alt not participant
        IO-->>A: silently ignore
    else participant
        IO-->>A: joined chat:<chatId>
    end

    A->>IO: send_message { chatId, content, type?, offerPrice? }
    IO->>DB: validate length ≤ 5000 + canAccessChat
    IO->>DB: prisma.message.create
    IO-->>B: receive_message (chat room)
    IO->>DB: find other participant
    IO->>DB: prisma.notification.create
    IO-->>B: notification (user room)
```

Messages are persisted **before** broadcast, so the database is the source of truth. The recipient is
notified even when the chat window is closed.

---

## 6. AI assistant ("ASK FARM AI")

```mermaid
sequenceDiagram
    participant U as User
    participant Widget as NanaAssistant.tsx
    participant API as POST /api/insights/chat
    participant G as OpenRouter API

    U->>Widget: types a question
    Widget->>API: { message }
    API->>API: aiLimiter (30/hour signed-in, 10/hour guests) → Zod validate
    API->>G: chat completions (system instruction + history + message)
    G-->>API: reply text
    API-->>Widget: { reply }
    Widget-->>U: assistant message
```

The widget is mounted globally in `app/layout.tsx`. The same `insights` module also exposes public market
data (`/market`, `/heatmap`, `/homepage-stats`, `/predict/prices`) built from live Prisma aggregates, and an
admin-only `/admin-status` endpoint.

---

## 7. Dispute & escrow resolution (admin)

```mermaid
sequenceDiagram
    participant Buyer
    participant API as /api/disputes
    participant DB as MongoDB
    participant Admin
    participant W as WalletService

    Buyer->>API: POST / with orderId + reason + evidence
    API->>DB: create Dispute (OPEN), order status → disputed
    Admin->>API: POST /:id/resolve (RESOLVED_REFUND | RESOLVED_RELEASE)
    API->>DB: update dispute status + adminNotes
    alt referee buys
        API->>W: refund buyer from escrow
    else farmer delivers
        API->>W: release escrow to farmer
    end
    API->>DB: write AuditLog entry
    API-->>Admin: resolved dispute
```

---

## 8. System-wide conventions used in these flows

- **Identity** always comes from the verified JWT (`currentUser(req)` / `socket.data.user`).
- **Validation** happens at the edge (Zod) and again in services for business rules.
- **Side effects** (notifications, socket emits) are wrapped so they cannot break the main operation.
- **Money** is computed on the server and rounded once with `roundMoney()`.
- **Failures** are translated centrally by `middlewares/errorHandler.ts`.
