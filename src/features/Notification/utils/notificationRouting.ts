import type { NotificationItem } from "../types";

export type NotificationLinkType = "internal" | "external" | "none";

interface NotificationRouteConfig {
  linkType: NotificationLinkType;
  getHref: (notification: NotificationItem) => string | null;
}

// TODO: swap for the real dispute route once it exists
const DISPUTE_ROUTE_BASE = "/disputes";

function str(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}
function orderId(n: NotificationItem): string | null {
  return str(n.data?.orderId);
}

const routeConfig: Record<string, NotificationRouteConfig> = {
  // ---- Buyer: order lifecycle ----
  ORDER_ACCEPTED: {
    linkType: "internal",
    getHref: (n) =>
      orderId(n) ? `/buyer/account/orders/${orderId(n)}` : "/buyer/account/orders",
  },
  ORDER_REJECTED: {
    linkType: "internal",
    getHref: (n) =>
      orderId(n) ? `/buyer/account/orders/${orderId(n)}` : "/buyer/account/orders",
  },
  RIDER_ASSIGNED: {
    linkType: "internal",
    getHref: (n) =>
      orderId(n) ? `/buyer/account/orders/${orderId(n)}` : "/buyer/account/orders",
  },
  RIDER_ARRIVING: {
    linkType: "internal",
    getHref: (n) =>
      orderId(n) ? `/buyer/account/orders/${orderId(n)}` : "/buyer/account/orders",
  },
  DELIVERY_COMPLETED: {
    linkType: "internal",
    getHref: (n) =>
      orderId(n) ? `/buyer/account/orders/${orderId(n)}` : "/buyer/account/orders",
  },
  PAYMENT_SUCCESS: {
    linkType: "internal",
    getHref: (n) =>
      orderId(n) ? `/buyer/account/orders/${orderId(n)}` : "/buyer/account/orders",
  },
  PAYMENT_FAILED: {
    linkType: "internal",
    // lands on the order detail page — put the "retry payment" action there
    getHref: (n) => (orderId(n) ? `/buyer/account/orders/${orderId(n)}` : "/checkout"),
  },

  // ---- Buyer: marketing ----
  PROMO_OFFER: {
    linkType: "internal",
    getHref: (n) => {
      const code = str(n.data?.promoCode);
      return code ? `/restaurants?promo=${encodeURIComponent(code)}` : "/restaurants";
    },
  },

  // ---- Vendor ----
  NEW_ORDER: {
    linkType: "internal",
    // no vendor order-detail route in your tree yet, so highlight it in the list
    getHref: (n) => {
      const num = str(n.data?.orderNumber);
      return num
        ? `/vendor/dashboard/orders?highlight=${encodeURIComponent(num)}`
        : "/vendor/dashboard/orders";
    },
  },
  DAILY_SUMMARY: {
    linkType: "internal",
    getHref: () => "/vendor/dashboard/analytic",
  },
  VENDOR_APPROVED: {
    linkType: "internal",
    getHref: () => "/vendor/dashboard",
  },
  VENDOR_REJECTED: {
    linkType: "internal",
    getHref: () => "/vendor/complete-registration",
  },

  // ---- Rider ----
  NEW_DELIVERY_TASK: {
    linkType: "internal",
    getHref: (n) => {
      const id = str(n.data?.deliveryId);
      return id
        ? `/rider/dashboard/deliveries?highlight=${encodeURIComponent(id)}`
        : "/rider/dashboard/deliveries";
    },
  },
  PAYOUT_COMPLETE: {
    linkType: "internal",
    // TODO: if vendors ever get a payouts page, branch this by checking
    // notification.data or a role param passed in from the caller
    getHref: () => "/rider/dashboard/earnings",
  },
  RIDER_APPROVED: {
    linkType: "internal",
    getHref: () => "/rider/dashboard",
  },
  RIDER_REJECTED: {
    linkType: "internal",
    getHref: () => "/rider/complete-registration",
  },

  // ---- Cross-role: disputes (placeholder route) ----
  DISPUTE_OPENED: {
    linkType: "internal",
    getHref: (n) => {
      const ticket = str(n.data?.ticketNumber);
      return ticket
        ? `${DISPUTE_ROUTE_BASE}/${encodeURIComponent(ticket)}`
        : DISPUTE_ROUTE_BASE;
    },
  },
  DISPUTE_RESOLVED: {
    linkType: "internal",
    getHref: (n) => {
      const ticket = str(n.data?.ticketNumber);
      return ticket
        ? `${DISPUTE_ROUTE_BASE}/${encodeURIComponent(ticket)}`
        : DISPUTE_ROUTE_BASE;
    },
  },

  // ---- Non-actionable / informational ----
  SYSTEM_ALERT: { linkType: "none", getHref: () => null },
  PASSWORD_RESET: { linkType: "none", getHref: () => null },
};

export function getNotificationHref(notification: NotificationItem): string | null {
  const config = routeConfig[notification.eventType];
  if (!config || config.linkType === "none") return null;
  return config.getHref(notification);
}

export function isNotificationClickable(notification: NotificationItem): boolean {
  return getNotificationHref(notification) !== null;
}