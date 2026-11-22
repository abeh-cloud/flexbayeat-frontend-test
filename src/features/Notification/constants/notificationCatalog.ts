import type { NotificationChannel } from "../types";

export type UserRole = "buyer" | "vendor" | "rider" | "admin";

export interface NotificationCatalogItem {
  eventType: string;
  label: string;
  description: string;
  roles: UserRole[];
  channels: NotificationChannel[]; // channels the user is allowed to toggle
}

export const NOTIFICATION_CATALOG: NotificationCatalogItem[] = [
  // Buyer
  { eventType: "ORDER_ACCEPTED", label: "Order accepted", description: "A vendor accepts your order.", roles: ["buyer"], channels: ["PUSH", "EMAIL"] },
  { eventType: "ORDER_REJECTED", label: "Order declined", description: "A vendor declines your order.", roles: ["buyer"], channels: ["PUSH", "EMAIL"] },
  { eventType: "RIDER_ASSIGNED", label: "Rider assigned", description: "A rider is assigned to your delivery.", roles: ["buyer"], channels: ["PUSH"] },
  { eventType: "RIDER_ARRIVING", label: "Rider arriving", description: "Your rider is close by.", roles: ["buyer"], channels: ["PUSH"] },
  { eventType: "DELIVERY_COMPLETED", label: "Delivery completed", description: "Your order has been delivered.", roles: ["buyer"], channels: ["PUSH", "EMAIL"] },
  { eventType: "PAYMENT_SUCCESS", label: "Payment successful", description: "A payment on your order succeeds.", roles: ["buyer"], channels: ["PUSH", "EMAIL"] },
  { eventType: "PAYMENT_FAILED", label: "Payment failed", description: "A payment attempt fails.", roles: ["buyer"], channels: ["PUSH", "EMAIL", "SMS"] },
  { eventType: "PROMO_OFFER", label: "Promotions", description: "Discounts and special offers.", roles: ["buyer"], channels: ["PUSH", "EMAIL"] },

  // Vendor
  { eventType: "NEW_ORDER", label: "New order", description: "A new order comes in.", roles: ["vendor"], channels: ["PUSH", "EMAIL", "SMS"] },
  { eventType: "DAILY_SUMMARY", label: "Daily summary", description: "End-of-day sales recap.", roles: ["vendor"], channels: ["EMAIL"] },
  { eventType: "VENDOR_APPROVED", label: "Storefront approved", description: "Your storefront gets approved.", roles: ["vendor"], channels: ["PUSH", "EMAIL"] },
  { eventType: "VENDOR_REJECTED", label: "Storefront application update", description: "Your storefront application needs changes.", roles: ["vendor"], channels: ["PUSH", "EMAIL"] },

  // Rider
  { eventType: "NEW_DELIVERY_TASK", label: "New delivery task", description: "A delivery task becomes available.", roles: ["rider"], channels: ["PUSH", "SMS"] },
  { eventType: "PAYOUT_COMPLETE", label: "Payout completed", description: "Your payout is processed.", roles: ["rider"], channels: ["PUSH", "EMAIL"] },
  { eventType: "RIDER_APPROVED", label: "Rider account approved", description: "Your rider account is verified.", roles: ["rider"], channels: ["PUSH", "EMAIL"] },
  { eventType: "RIDER_REJECTED", label: "Rider application update", description: "Your rider application needs changes.", roles: ["rider"], channels: ["PUSH", "EMAIL"] },

  // Cross-role
  { eventType: "DISPUTE_OPENED", label: "Dispute opened", description: "A dispute is filed on an order.", roles: ["buyer", "vendor", "admin"], channels: ["PUSH", "EMAIL"] },
  { eventType: "DISPUTE_RESOLVED", label: "Dispute resolved", description: "A dispute you're involved in is resolved.", roles: ["buyer", "vendor", "admin"], channels: ["PUSH", "EMAIL"] },
];