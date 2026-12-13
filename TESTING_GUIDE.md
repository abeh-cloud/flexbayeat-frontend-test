# FlexBay Eat Frontend — Pre-Production Testing Guide

This guide outlines all automated checks and manual UI/UX test cases required for `flexbayeat-frontend` (Next.js 16 + React 19) before production deployment.

---

## 1. Automated Verification Commands

Run these inside `./frontend`:

```powershell
cd frontend

# 1. Run automated contract, status badge, route guard & socket configuration tests
npm test

# 2. Run TypeScript compiler verification
npm run typecheck

# 3. Run ESLint
npm run lint

# 4. Run full Next.js production build & start production server locally
npm run build
npm run start
```

---

## 2. Route Guard & Authentication Matrix (`src/proxy.ts` & `src/lib/api.ts`)

Test every row below in a fresh Incognito window:

| Test Case | Steps | Expected Behavior |
|---|---|---|
| **Unauthenticated Buyer Guard** | Visit `/buyer/account`, `/buyer/setup-address`, or `/checkout` while logged out | Redirects cleanly to `/auth/buyer/login?next=...` (no 404). |
| **Unauthenticated Role Dashboards** | Visit `/vendor/dashboard`, `/rider/dashboard`, or `/admin/dashboard` while logged out | Redirects to `/auth/vendor/login`, `/auth/rider/login`, or `/auth/admin/login` respectively. |
| **OTP Signup Step Guard** | Visit `/auth/buyer/signup?step=complete` without completing OTP verification | Redirects back to `/auth/buyer/signup`. |
| **Cross-Role Isolation** | Log in as `BUYER` and type `/admin/dashboard` or `/vendor/dashboard` in the URL bar | Immediately redirected back to `/buyer/account`. |
| **Dashboard Confinement for Staff/Partners** | Log in as `VENDOR`, `RIDER`, or `ADMIN` and visit `/` or `/restaurants` | Redirected automatically to their own role dashboard. |
| **Incomplete Partner Profile Handling** | Sign up a new `VENDOR` or `RIDER`, log out before submitting profile, then sign back in | `404` profile check redirects user to `/vendor/complete-registration` or `/rider/complete-registration` instead of crashing. |
| **Silent Token Refresh (`httpOnly`)** | Delete `fb_session` cookie (or let 1h JWT expire) while keeping `fb_refresh_token`, then navigate to an authenticated page triggering an API request | Axios 401 interceptor calls `refreshSessionAction()`, issues a fresh `fb_session` cookie, and retries the request without logging the user out. |
| **Logout & Token Revocation** | Click Logout from Account / Sidebar | Calls `POST /auth/logout` with refresh token, clears `fb_session`, `fb_refresh_token`, and `fb_user_role`, and redirects to `/logout-success`. |

---

## 3. Role-by-Role UI Functional Test Checklist

### A. Public & Buyer Flows
- [ ] **Landing & Discovery (`/`, `/restaurants`, `/meals`, `/restaurant/[id]`):**
  - Featured kitchens, trending meals, search bar, and category filters render without console or Next.js `<Image>` hostname errors (verify S3 bucket images load).
- [ ] **Cart (`/cart`):**
  - Incrementing, decrementing to `0` (removes item), selecting menu item variants, and adding item notes update totals accurately.
  - Attempting to add an item from a different restaurant displays a clear error toast.
- [ ] **Address Management (`/buyer/setup-address`, `/buyer/account/addresses`):**
  - Create, edit, set default, and delete delivery addresses.
- [ ] **Checkout & Mobile Money (`/checkout`):**
  - Select **MTN Mobile Money** (`670000000`) or **Orange Money** (`690000000`) -> button enables only when a 9-digit number is entered and an address is selected.
  - **Primary Flow (Direct USSD Push):** Placing order sends a USSD prompt directly to the buyer's phone (`directPay: true`), shows the **"Authorize Mobile Money Payment"** waiting screen (no external link displayed), and listens via both Socket.io (`paymentSuccess` / `paymentFailed`) and 4-second polling (`/payments/status/:orderNumber`).
  - **Fallback Flow (Automatic Fapshi Redirect):** If the USSD push fails (`directPay: false`), verify the user sees **"Redirecting to Secure Payment..."** with **no manual clickable link** and is **automatically redirected** (`window.location.assign`) to Fapshi checkout, which then returns to `/orders/[orderNumber]/payment-success` and auto-forwards to `/buyer/account/orders/[id]`.
- [ ] **Order Details & Post-Purchase (`/buyer/account/orders/[id]`):**
  - Payment status badge (`PENDING` / `PROCESSING` / `SUCCESS` / `FAILED`) and Escrow badge (`HELD` / `RELEASED` / `DISPUTED` / `REFUNDED`) render accurately.
  - **Retry Payment** button appears if payment is `PENDING` or `FAILED` (up to 3 retries).
  - **2-Minute Cancellation Timer** counts down live from `2:00` -> `0:00` and cancels/refunds order when submitted inside the window.
  - Once `DELIVERED`: **Confirm Received** releases escrow early; **Report Issue / Dispute** uploads up to 5 photos and freezes escrow; **Rate Your Order** submits 1–5 star review; **Reorder** repopulates the cart.

### B. Vendor Dashboard (`/vendor/dashboard/*`)
- [ ] **Access Gate:** Unapproved vendors see `PendingApprovalScreen`; rejected vendors see `RejectedScreen` with rejection reason.
- [ ] **Menu Management (`/vendor/dashboard/menu`):** Create/edit/delete categories and menu items with image upload, stock status (`AVAILABLE` / `OUT_OF_STOCK`), and variants.
- [ ] **Live Orders (`/vendor/dashboard/orders`):**
  - Open DevTools -> Network -> WS: confirm connection to `/socket.io/?EIO=4&transport=websocket` on namespace `/events` and `joinedRooms` acknowledgement.
  - Place a Buyer order in another window -> order card + toast appear live without clicking Refresh.
  - Test **Accept** (with prep minutes), **Reject** (with reason), **Start Preparing**, and **Ready for Pickup**.
- [ ] **Analytics (`/vendor/dashboard/analytic`):** Charts (`recharts`) render without empty-data crashes.

### C. Rider Dashboard (`/rider/dashboard/*`)
- [ ] **Access Gate:** Pending/rejected states block access until Admin approves.
- [ ] **GPS & Leaflet Map (`LocationMap.tsx`):** Loads cleanly on client (no `window is not defined` SSR crash) and updates rider coordinates.
- [ ] **Deliveries (`/rider/dashboard/deliveries`):** View available tasks, accept/decline task, upload pickup photo, update status, upload delivery photo, and report delivery issue.
- [ ] **Earnings & Payouts (`/rider/dashboard/earnings`):** Displays earnings summary/history and submits payout request.

### D. Admin Panel (`/admin/dashboard/*`)
- [ ] **Overview (`/admin/dashboard`):** Stat cards accurately count pending vendors, pending riders, unassigned orders, and active deliveries.
- [ ] **Partner Approvals (`/admin/dashboard/vendors`, `/admin/dashboard/riders`):** Document links open properly; Approve and Reject (with reason) update list immediately.
- [ ] **Delivery Dispatch (`/admin/dashboard/deliveries`):** Manual assign to available rider and Auto-assign nearest rider both succeed.
- [ ] **Escrow & Payouts (`/admin/dashboard/escrow`):** Held/Released/Frozen/Refunded balances load, Manual "Mark as Paid" override works, Full Refund works, Payout disbursement works, and **Export CSV** downloads reconciliation spreadsheet.
- [ ] **Disputes & SLA (`/admin/dashboard/disputes`):** Filter by status, inspect SLA breach indicator, and resolve disputes via `FULL_REFUND`, `PARTIAL_REFUND`, or `NO_REFUND`.

---

## 4. Responsive, Network & Browser Compatibility Checks

- [ ] **Mobile Viewports (375×667 iPhone SE & 390×844 iPhone 14):** Test Mobile Sidebar, Buyer bottom navigation (`BuyerAccountMobileNav`), MealDetailSheet, and Rider mobile workflow.
- [ ] **Offline / Reconnection Resilience:** Toggle Chrome DevTools Network -> **Offline** -> verify `NetworkListener` alerts the user, then switch back **Online** and confirm Socket.io reconnects and re-emits `joinRooms`.
- [ ] **Production HTTPS Check:** On staging/production HTTPS URL, verify `NEXT_PUBLIC_API_URL` uses `https://` so both REST calls and WebSockets (`wss://`) connect without Mixed Content blocks.
