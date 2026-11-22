# 💳 Flexbay Eat — Payment & Escrow Frontend Integration Guide

> **Version**: 1.0.0  
> **Target Audience**: Frontend Engineers (Web & Mobile Apps)  
> **Backend Base URL**: `http://localhost:5000` (Dev) / Production Gateway URL  
> **Payment Gateway**: Fapshi Mobile Money (MTN MoMo & Orange Money, Direct Pay USSD & Hosted Checkout)

---

## 📌 Table of Contents
1. [Architecture & Flow Overview](#1-architecture--flow-overview)
2. [Sandbox Test Credentials](#2-sandbox-test-credentials)
3. [Buyer Checkout & Payment Flow](#3-buyer-checkout--payment-flow)
   - [Step 1: Place Order (Checkout)](#step-1-place-order-checkout)
   - [Step 2: Initiate Payment (USSD Push)](#step-2-initiate-payment-ussd-push)
   - [Step 3: Listen for Payment Confirmation (WebSocket + Polling)](#step-3-listen-for-payment-confirmation-websocket--polling)
   - [Step 4: Retry Failed Payment](#step-4-retry-failed-payment)
4. [Buyer Post-Payment Features](#4-buyer-post-payment-features)
   - [2-Minute Order Cancellation with Auto-Refund](#a-2-minute-order-cancellation-with-auto-refund)
   - [Early Delivery Confirmation (Escrow Release)](#b-early-delivery-confirmation-escrow-release)
   - [View Order Payment Details & Digital Receipt](#c-view-order-payment-details--digital-receipt)
5. [Admin Payment & Escrow Dashboard](#5-admin-payment--escrow-dashboard)
   - [Escrow Balance & Ledger](#a-escrow-balance--ledger)
   - [Full & Partial Refunds](#b-full--partial-refunds)
   - [Manual Mark As Paid](#c-manual-mark-as-paid)
   - [Payout Queue & Disbursement](#d-payout-queue--disbursement)
   - [Financial Reconciliation & CSV Export](#e-financial-reconciliation--csv-export)
6. [Realtime WebSocket Events Reference](#6-realtime-websocket-events-reference)
7. [TypeScript Types & Interfaces](#7-typescript-types--interfaces)

---

## 1. Architecture & Flow Overview

```
[Buyer App] 
    │
    ├── 1. POST /buyer/cart/checkout  ──► Creates Order (Status: PENDING, Payment: PENDING)
    │
    ├── 2. POST /payments/initiate    ──► Backend triggers Fapshi Direct Pay (USSD push)
    │                                         │
    │                                    [Customer Phone receives USSD prompt: "Enter PIN"]
    │                                         │
    ├── 3. (WebSocket: paymentSuccess)◄── Customer enters PIN ──► Fapshi Webhook Call
    │      OR Poll GET /payments/status       Funds locked in Escrow (Status: HELD)
    │
    ├── 4. Order delivered by Rider
    │
    └── 5. POST /payments/orders/:id/confirm-delivery (or 48h timer)
               └──► Escrow automatically released to Vendor Wallet & Rider Wallet
```

- **Direct Pay (USSD push)**: Instant push notification to the user's phone requesting Mobile Money PIN.
- **Hosted Fallback**: If USSD push is unavailable, the API returns `paymentUrl` to open in a webview / browser.
- **Redirection URL**: Constructed **entirely by the backend** using `FRONTEND_URL` (`{FRONTEND_URL}/orders/{orderNumber}/payment-success`). The frontend does **not** send `redirectUrl`.
- **Escrow**: Payment remains locked in `Escrow` (`HELD`) until order delivery is confirmed by the buyer or the 48-hour dispute window matures.

---

## 2. Sandbox Test Credentials

Use these phone numbers in development to simulate test payments without real money:

| Operator | Test Phone Number | Expected Behavior |
|---|---|---|
| **MTN Mobile Money** | `670000000` | Simulates successful MTN MoMo PIN prompt |
| **Orange Money** | `690000000` | Simulates successful Orange Money PIN prompt |
| **Minimum Amount** | `>= 100 XAF` | Fapshi strictly enforces a **100 XAF minimum** |

---

## 3. Buyer Checkout & Payment Flow

### Step 1: Place Order (Checkout)

When the buyer clicks **"Place Order"**, call the checkout endpoint:

```http
POST /buyer/cart/checkout
Authorization: Bearer <buyer_token>
Content-Type: application/json

{
  "deliveryAddressId": "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
  "specialInstructions": "Leave at front gate",
  "paymentMethod": "MTN_MOBILE_MONEY",
  "phone": "670000000"
}
```

> **Guest checkout** endpoint is available at `POST /buyer/guest-checkout` without auth token.

**Response**: Returns the created order object:
```json
{
  "id": "5174a056-2b07-4d83-8290-a737056c0a46",
  "orderNumber": "ORD-1794921330895",
  "total": "5336.72",
  "status": "PENDING",
  "payment": {
    "status": "PENDING"
  }
}
```

---

### Step 2: Initiate Payment (USSD Push)

Immediately trigger the payment prompt:

```http
POST /payments/initiate
Content-Type: application/json

{
  "orderId": "ORD-1794921330895",
  "phone": "670000000",
  "method": "MTN_MOBILE_MONEY",
  "channel": "FAPSHI",
  "locale": "fr"
}
```

#### Response Scenario A: Direct USSD Push (Primary)
The customer receives a USSD prompt directly on their phone screen:
```json
{
  "paymentId": "pay-uuid-1234",
  "orderNumber": "ORD-1794921330895",
  "amount": 5337,
  "feeAmount": 161,
  "chargedAmount": 5498,
  "channel": "FAPSHI",
  "directPay": true,
  "transId": "FAK_TRANS_67890",
  "message": "Une invite de paiement a été envoyée sur votre téléphone. Veuillez saisir votre code PIN Mobile Money pour valider."
}
```
> **UI Recommendation**: Display a modal or bottom sheet:
> - *"Check your phone: Enter your Mobile Money PIN to authorize the payment of 5,498 XAF."*
> - Show a 60-second waiting spinner / countdown.

#### Response Scenario B: Hosted Payment Link (Fallback)
If Direct Pay is unavailable for that operator or number, a payment link is returned:
```json
{
  "paymentId": "pay-uuid-1234",
  "orderNumber": "ORD-1794921330895",
  "amount": 5337,
  "feeAmount": 161,
  "chargedAmount": 5498,
  "channel": "FAPSHI",
  "paymentUrl": "https://sandbox.fapshi.com/pay/abc12345",
  "transId": "FAK_TRANS_67890",
  "message": "Lien de paiement Fapshi généré avec succès."
}
```
> **UI Recommendation**: Redirect the browser or open an in-app browser with `paymentUrl`.

---

### Step 3: Listen for Payment Confirmation (WebSocket + Polling)

#### 1. WebSocket Listener (Instant)
Connect to the backend Socket.io gateway:
```ts
import { io } from 'socket.io-client';

const socket = io('http://localhost:5000', {
  auth: { token: buyerToken },
});

// Listen for payment confirmation
socket.on('paymentSuccess', (data) => {
  // data: { orderId, orderNumber, amount, transId }
  console.log('Payment Confirmed!', data);
  // Dismiss payment prompt modal and redirect to Order Tracking page
  router.push(`/orders/${data.orderNumber}`);
});

// Listen for payment failure
socket.on('paymentFailed', (data) => {
  // data: { orderId, orderNumber, reason }
  alert(`Payment failed: ${data.reason}`);
});
```

#### 2. Polling Fallback (Every 3–5 seconds)
If WebSocket is disconnected or in case of network drops, poll:

```http
GET /payments/status/ORD-1794921330895
```

**Response**:
```json
{
  "orderId": "5174a056-2b07-4d83-8290-a737056c0a46",
  "orderNumber": "ORD-1794921330895",
  "orderStatus": "PENDING",
  "paymentStatus": "SUCCESS",
  "verified": true,
  "fapshiStatus": "SUCCESSFUL"
}
```
When `verified === true` and `paymentStatus === "SUCCESS"`, proceed to the order success screen.

---

### Step 4: Retry Failed Payment

If the customer's phone had insufficient funds or timed out, you can retry up to **3 times**:

```http
POST /payments/orders/ORD-1794921330895/retry
Content-Type: application/json

{
  "phone": "670000000"
}
```

> If `retryCount >= 3`, the API returns `400 Bad Request: "Maximum payment retry limit (3) reached"`. Prompt the customer to place a new order.

---

## 4. Buyer Post-Payment Features

### A. 2-Minute Order Cancellation with Auto-Refund
Buyers are allowed to cancel an order within **120 seconds (2 minutes)** of placement. If payment was already made, a **full refund from escrow is automatically issued**.

```http
POST /payments/orders/ORD-1794921330895/cancel
Authorization: Bearer <buyer_token>
Content-Type: application/json

{
  "reason": "Ordered wrong menu items by mistake"
}
```
*(Also available at `POST /buyer/order/:id/cancel`)*

> **UI Recommendation**: Display a 2:00 countdown timer on the Order Details screen. Once the timer reaches 0:00, disable the "Cancel Order" button and show "Contact Support / Open Dispute".

---

### B. Early Delivery Confirmation (Escrow Release)
When food is delivered, the customer can confirm receipt early. This **instantly releases held escrow funds** to the vendor and rider wallets without waiting for the 48-hour inspection timer:

```http
POST /payments/orders/ORD-1794921330895/confirm-delivery
Authorization: Bearer <buyer_token>
Content-Type: application/json

{
  "notes": "Food received hot and delicious!"
}
```
*(Also available at `POST /buyer/order/:id/confirm-delivery`)*

---

### C. View Order Payment Details & Digital Receipt

```http
GET /payments/order/ORD-1794921330895
Authorization: Bearer <token>
```

**Response**:
```json
{
  "orderId": "5174a056-2b07-4d83-8290-a737056c0a46",
  "orderNumber": "ORD-1794921330895",
  "orderStatus": "DELIVERED",
  "paymentStatus": "SUCCESS",
  "amount": 5337,
  "payment": {
    "method": "MTN_MOBILE_MONEY",
    "gatewayTransactionId": "FAK_TRANS_67890",
    "confirmedAt": "2026-11-17T14:30:00.000Z",
    "paymentLogs": [
      { "event": "confirmed", "createdAt": "..." },
      { "event": "initiated", "createdAt": "..." }
    ]
  },
  "escrow": {
    "status": "RELEASED",
    "amount": "5336.72",
    "heldAt": "...",
    "releasedAt": "..."
  }
}
```

---

## 5. Admin Payment & Escrow Dashboard

All admin endpoints require `ADMIN` or `FINANCE` role token:
```http
Authorization: Bearer <admin_jwt_token>
```

### A. Escrow Balance & Ledger

```http
GET /payments/admin/escrow?page=1&limit=20
```

**Response**:
```json
{
  "summary": {
    "activeEscrowBalance": 245000,
    "activeEscrowCount": 18,
    "releasedEscrowTotal": 1250000,
    "releasedEscrowCount": 142,
    "refundedEscrowTotal": 15000,
    "refundedEscrowCount": 2,
    "frozenEscrowTotal": 12000,
    "frozenEscrowCount": 1
  },
  "escrows": [
    {
      "id": "escrow-uuid",
      "amount": "5336.72",
      "status": "HELD",
      "heldAt": "2026-11-17T14:30:00.000Z",
      "order": {
        "orderNumber": "ORD-1794921330895",
        "vendorProfile": { "businessName": "Delice Burger" },
        "buyerProfile": {
          "user": { "firstName": "John", "lastName": "Doe", "phone": "670000000" }
        }
      }
    }
  ]
}
```

---

### B. Full & Partial Refunds

Admin can issue a full or partial refund deducted from escrow:

```http
POST /payments/orders/ORD-1794921330895/refund
Content-Type: application/json

{
  "amount": 2500,
  "reason": "Missing drink item in meal package",
  "isFullRefund": false,
  "locale": "fr"
}
```

> Omit `amount` or pass `isFullRefund: true` to issue a 100% full refund and cancel the order.

---

### C. Manual Mark As Paid

For physical cash counter desks or bank wire payments:

```http
POST /payments/order/ORD-1794921330895/manual-override
Content-Type: application/json

{
  "method": "MTN_MOBILE_MONEY",
  "transactionReference": "CASH-DESK-2026-001",
  "notes": "Cash collected at physical restaurant counter"
}
```

---

### D. Payout Queue & Disbursement

#### View Payouts:
```http
GET /payments/admin/payouts?type=vendor&status=PENDING&page=1&limit=20
```

#### Process / Disburse Payout:
```http
POST /payments/admin/payouts/process
Content-Type: application/json

{
  "payoutId": "payout-uuid-1234",
  "gatewayRef": "MOMO-DISBURSE-998811",
  "notes": "Paid via MTN MoMo bulk transfer"
}
```

---

### E. Financial Reconciliation & CSV Export

#### Get JSON Report:
```http
GET /payments/admin/reconciliation?startDate=2026-01-01&endDate=2026-12-31&format=json
```
**Response**:
```json
{
  "period": { "startDate": "...", "endDate": "..." },
  "metrics": {
    "totalPaymentsVolume": 5420000,
    "successfulPaymentsCount": 420,
    "activeEscrowHeld": 245000,
    "totalPayoutsDisbursed": 4600000,
    "totalRefundsIssued": 35000,
    "estimatedGatewayFees": 162600,
    "netPlatformMargin": 785000
  }
}
```

#### Download CSV Spreadsheet:
```http
GET /payments/admin/reconciliation?startDate=2026-01-01&endDate=2026-12-31&format=csv
```
> Triggers file download `reconciliation-{timestamp}.csv` with `Content-Type: text/csv`.

---

## 6. Realtime WebSocket Events Reference

Connect with client token to receive real-time notifications:

| Event Name | Role | Payload Keys | Description |
|---|---|---|---|
| `paymentSuccess` | Buyer | `orderId, orderNumber, amount, transId` | Emitted when customer completes Mobile Money payment |
| `paymentFailed` | Buyer | `orderId, orderNumber, reason` | Emitted when transaction fails or is rejected |
| `paymentRefunded` | Buyer | `orderId, orderNumber, refundAmount, isFull, reason` | Emitted on full/partial refund |
| `escrowReleased` | Vendor | `orderId, orderNumber, amount, releasedAt` | Emitted when funds clear into vendor wallet |
| `earningUpdated` | Rider | `orderId, orderNumber, amount, releasedAt` | Emitted when delivery fee clears to rider wallet |

---

## 7. TypeScript Types & Interfaces

```typescript
export type PaymentMethod = 
  | 'MTN_MOBILE_MONEY' 
  | 'ORANGE_MONEY' 
  | 'CREDIT_CARD' 
  | 'DEBIT_CARD' 
  | 'STRIPE' 
  | 'PAYPAL';

export type PaymentStatus = 
  | 'PENDING' 
  | 'PROCESSING' 
  | 'SUCCESS' 
  | 'FAILED' 
  | 'REFUNDED' 
  | 'PARTIALLY_REFUNDED' 
  | 'CANCELLED';

export type EscrowStatus = 
  | 'HELD' 
  | 'RELEASED' 
  | 'REFUNDED' 
  | 'FROZEN' 
  | 'DISPUTED';

export interface InitiatePaymentPayload {
  orderId: string;
  phone?: string;
  method?: PaymentMethod;
  channel?: 'FAPSHI' | 'MTN_MOMO' | 'ORANGE_MONEY';
  locale?: 'en' | 'fr';
}

export interface InitiatePaymentResponse {
  paymentId: string;
  orderNumber: string;
  amount: number;
  feeAmount: number;
  chargedAmount: number;
  channel: string;
  directPay?: boolean;
  transId?: string;
  paymentUrl?: string;
  message: string;
}

export interface PaymentStatusResponse {
  orderId: string;
  orderNumber: string;
  orderStatus: string;
  paymentStatus: PaymentStatus;
  verified: boolean;
  fapshiStatus?: string;
}

export interface EscrowDashboardSummary {
  activeEscrowBalance: number;
  activeEscrowCount: number;
  releasedEscrowTotal: number;
  releasedEscrowCount: number;
  refundedEscrowTotal: number;
  refundedEscrowCount: number;
  frozenEscrowTotal: number;
  frozenEscrowCount: number;
}
```
