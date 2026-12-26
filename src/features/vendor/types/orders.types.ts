// src/features/Vendor/types/orders.types.ts

export type OrderStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'PREPARING'
  | 'READY_FOR_PICKUP'
  | 'RIDER_ASSIGNED'
  | 'PICKED_UP'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'DISPUTED';

export interface OrderItem {
  id: string;
  menuItemId: string;
  menuItemName: string;
  variantName?: string | null;
  quantity: number;
  unitPrice: number | string;    // e.g. "921.28"
  totalPrice: number | string;   // e.g. "4606.4"
  notes?: string;
  menuItem?: {
    id: string;
    name: string;
    price: number | string;
    imageUrl?: string | null;
    [key: string]: unknown;
  };
  menuItemVariant?: unknown;
}

export interface OrderDeliveryAddress {
  id: string;
  label?: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  region: string;
  deliveryInstructions?: string;
}

export interface OrderBuyerProfile {
  id: string;
  userId: string;
  user?: {
    id: string;
    firstName?: string;
    lastName?: string;
    phone?: string | null;
    email?: string;
    [key: string]: unknown;
  };
}

export interface Order {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  vendorProfileId: string;
  buyerProfileId?: string;
  subtotal: number | string;
  deliveryFee: number | string;
  serviceFee: number | string;
  taxes: number | string;
  discount: number | string;
  total: number | string;
  specialInstructions?: string | null;
  estimatedPrepMin?: number | null;
  cancellationReason?: string | null;
  createdAt: string;
  updatedAt?: string;
  orderItems: OrderItem[];
  buyerProfile?: OrderBuyerProfile;
  deliveryAddress?: OrderDeliveryAddress;
}

// ── Payloads ───────────────────────────────────────────────────────────────

export interface AcceptOrderPayload {
  estimatedPrepMin?: number;
}

export interface RejectOrderPayload {
  reason: string;
}

export interface UpdateOrderStatusPayload {
  status: OrderStatus;
  note?: string;
}