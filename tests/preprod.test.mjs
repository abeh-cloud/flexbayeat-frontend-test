import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { API_ROUTES } from '../src/lib/endpoints.ts';
import { getStatusConfig } from '../src/features/Buyer/utils/orderStatus.ts';

describe('FlexBay Frontend Pre-Production Contract & Guard Tests', () => {
  it('exposes complete API_ROUTES contract for Auth, Buyer, Payments, Disputes & Admin', () => {
    assert.equal(API_ROUTES.auth.refresh, '/auth/refresh');
    assert.equal(API_ROUTES.auth.logout, '/auth/logout');
    assert.equal(API_ROUTES.buyer.checkout, '/buyer/checkout');
    assert.equal(API_ROUTES.buyer.order('ord-1'), '/buyer/order/ord-1');
    assert.equal(API_ROUTES.payments.initiate, '/payments/initiate');
    assert.equal(API_ROUTES.payments.status('ORD-123'), '/payments/status/ORD-123');
    assert.equal(API_ROUTES.payments.cancelOrder('ORD-123'), '/payments/orders/ORD-123/cancel');
    assert.equal(
      API_ROUTES.payments.confirmDelivery('ORD-123'),
      '/payments/orders/ORD-123/confirm-delivery',
    );
    assert.equal(API_ROUTES.payments.adminEscrow, '/payments/admin/escrow');
    assert.equal(
      API_ROUTES.payments.adminPlatformRevenue,
      '/payments/admin/platform-revenue',
    );
    assert.equal(API_ROUTES.vendor.analytics, '/vendor/analytics');
    assert.equal(API_ROUTES.vendor.wallet, '/vendor/wallet');
    assert.equal(API_ROUTES.vendor.payouts, '/vendor/payouts');
    assert.equal(API_ROUTES.vendor.requestPayout, '/vendor/payouts/request');
    assert.equal(API_ROUTES.rider.wallet, '/rider/wallet');
    assert.equal(API_ROUTES.rider.payouts, '/rider/payouts');
    assert.equal(API_ROUTES.rider.requestPayout, '/rider/payouts/request');
    assert.equal(API_ROUTES.admin.vendors, '/user/admin/vendors');
    assert.equal(
      API_ROUTES.admin.vendorDocuments('v-1'),
      '/user/admin/vendors/v-1/documents',
    );
    assert.equal(
      API_ROUTES.admin.verifyVendorDocument('v-1', 'doc-1'),
      '/user/admin/vendors/v-1/documents/doc-1/verify',
    );
    assert.equal(API_ROUTES.admin.riders, '/user/admin/riders');
    assert.equal(
      API_ROUTES.admin.riderDocuments('r-1'),
      '/user/admin/riders/r-1/documents',
    );
    assert.equal(API_ROUTES.admin.orders, '/user/admin/orders');
    assert.equal(
      API_ROUTES.admin.orderById('ORD-101'),
      '/user/admin/orders/ORD-101',
    );
    assert.equal(API_ROUTES.disputes.base, '/disputes');
    assert.equal(API_ROUTES.disputes.resolve('dsp-1'), '/disputes/dsp-1/resolve');
  });

  it('maps all backend OrderStatus enum values to styled UI status badges', () => {
    const backendStatuses = [
      'PENDING',
      'ACCEPTED',
      'REJECTED',
      'PREPARING',
      'READY_FOR_PICKUP',
      'RIDER_ASSIGNED',
      'PICKED_UP',
      'OUT_FOR_DELIVERY',
      'DELIVERED',
      'CANCELLED',
      'DISPUTED',
    ];

    for (const status of backendStatuses) {
      const cfg = getStatusConfig(status);
      assert.ok(cfg.label.length > 0, `Missing label for ${status}`);
      assert.notEqual(
        cfg.label,
        status,
        `Expected human-readable label for ${status}, got raw enum`,
      );
    }
  });

  it('verifies proxy.ts redirects unauthenticated buyers to /auth/buyer/login (not /buyer/login)', () => {
    const proxySource = fs.readFileSync(
      path.resolve(process.cwd(), 'src/proxy.ts'),
      'utf8',
    );
    assert.ok(
      proxySource.includes("'/auth/buyer/login'"),
      'proxy.ts must redirect unauthenticated buyers to /auth/buyer/login',
    );
    assert.ok(
      !proxySource.includes("new URL('/buyer/login'"),
      'proxy.ts must not contain broken /buyer/login redirect',
    );
    assert.ok(
      proxySource.includes("'/auth/buyer/signup'"),
      'proxy.ts must redirect unverified OTP step to /auth/buyer/signup',
    );
  });

  it('verifies socket.ts connects to /events namespace and emits joinRooms', () => {
    const socketSource = fs.readFileSync(
      path.resolve(process.cwd(), 'src/lib/socket.ts'),
      'utf8',
    );
    assert.ok(
      socketSource.includes('/events'),
      'socket.ts must connect to backend /events namespace',
    );
    assert.ok(
      socketSource.includes("emit('joinRooms')"),
      'socket.ts must emit joinRooms upon connecting',
    );
  });

  it('verifies api.ts refreshes httpOnly tokens via refreshSessionAction', () => {
    const apiSource = fs.readFileSync(
      path.resolve(process.cwd(), 'src/lib/api.ts'),
      'utf8',
    );
    assert.ok(
      apiSource.includes('refreshSessionAction'),
      'api.ts must use Server Action refreshSessionAction for httpOnly cookie refresh',
    );
  });

  it('verifies checkout & order retry auto-redirect on Fapshi fallback without showing manual payment links', () => {
    const checkoutSource = fs.readFileSync(
      path.resolve(process.cwd(), 'src/app/(main)/checkout/page.tsx'),
      'utf8',
    );
    const ussdRetryModalSource = fs.readFileSync(
      path.resolve(process.cwd(), 'src/features/Payment/components/UssdPushModal.tsx'),
      'utf8',
    );

    assert.ok(
      checkoutSource.includes('!payRes.directPay && fallbackRedirectUrl') &&
        checkoutSource.includes('window.location.assign(fallbackRedirectUrl)'),
      'checkout page must auto-redirect when Direct USSD push falls back to Fapshi hosted checkout',
    );
    assert.ok(
      !checkoutSource.includes('Complete Payment in Browser'),
      'checkout page must never display a manual clickable Fapshi link to the user',
    );
    assert.ok(
      ussdRetryModalSource.includes('!payRes.directPay && fallbackUrl') &&
        ussdRetryModalSource.includes('window.location.assign(fallbackUrl)'),
      'order detail USSD retry modal must auto-redirect when Direct USSD push falls back to Fapshi hosted checkout',
    );
    assert.ok(
      !ussdRetryModalSource.includes('Pay via Fapshi Secure Web Portal') &&
        !ussdRetryModalSource.includes('Click here to pay via web browser'),
      'USSD retry modal must never display a manual clickable Fapshi link to the user',
    );
  });
});
