// src/features/Buyer/types/order.types.ts

export interface OrderItem {
  id: string;
  orderId: string;
  menuItemId: string;
  menuItemVariantId: string | null;
  menuItemName: string;
  variantName: string | null;
  quantity: number;
  unitPrice: string;
  totalPrice: string;
  notes: string;
  createdAt: string;
}

export interface OrderVendorSummary {
  businessName: string;
  logoUrl: string | null;
}

// Matches Addresses/types.ts Address shape closely, but this is what the
// order endpoint actually embeds — kept separate rather than reusing Address
// in case the two drift (this one lacks buyerProfileId/updatedAt).
export interface OrderDeliveryAddress {
  id: string;
  buyerProfileId: string;
  label: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
  deliveryInstructions: string;
  isDefault: boolean;
  phone?: string;
  createdAt: string;
  updatedAt: string;
}

export type PaymentMethodType = 'MTN_MOBILE_MONEY' | 'ORANGE_MONEY' | 'COD';

export type PaymentStatusType =
  | 'PENDING'
  | 'PROCESSING'
  | 'SUCCESS'
  | 'FAILED'
  | 'REFUNDED'
  | 'PARTIALLY_REFUNDED'
  | 'CANCELLED';

export type EscrowStatusType =
  | 'HELD'
  | 'RELEASED'
  | 'REFUNDED'
  | 'FROZEN'
  | 'DISPUTED';

export interface OrderPayment {
  id: string;
  amount: string;
  currency: string;
  method: string;
  status: PaymentStatusType;
  gatewayTransactionId?: string | null;
  gatewayReference?: string | null;
  retryCount?: number;
  failureReason?: string | null;
  confirmedAt?: string | null;
}

export interface OrderEscrow {
  id: string;
  amount: string;
  currency: string;
  status: EscrowStatusType;
  heldAt?: string;
  releasedAt?: string | null;
  frozenAt?: string | null;
  frozenReason?: string | null;
}

export interface OrderDispute {
  id: string;
  ticketNumber?: string;
  issueType: string;
  status: string;
  description: string;
  resolution?: string | null;
  createdAt?: string;
}

export interface OrderReview {
  id?: string;
  vendorRating?: number;
  riderRating?: number | null;
  comment?: string | null;
  [key: string]: unknown;
}

export type OrderStatus =
  | 'PENDING'
  | 'RIDER_ASSIGNED'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'PREPARING'
  | 'READY_FOR_PICKUP'
  | 'READY'
  | 'READY_FOR_PICKUP'
  | 'RIDER_ASSIGNED'
  | 'PICKED_UP'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'DISPUTED'
  | (string & {});

/** Rider info embedded on an order when a rider is assigned */
export interface OrderRiderInfo {
  id?: string;
  userId?: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  vehicleType?: string;
  vehiclePlate?: string;
  vehicleModel?: string;
  currentLatitude?: number | null;
  currentLongitude?: number | null;
  lastLocationAt?: string;
  averageRating?: string;
  totalReviews?: number;
  backgroundCheckDone?: boolean;
  isLocationEnabled?: boolean;
}

export interface Order {
  id: string;
  orderNumber: string;
  buyerProfileId: string;
  vendorProfileId: string;
  deliveryAddressId: string;
  riderProfileId: string | null;
  promoCodeId: string | null;
  status: OrderStatus;
  paymentStatus?: string | null;
  subtotal: string;
  deliveryFee: string;
  serviceFee: string;
  taxes: string;
  discount: string;
  total: string;
  estimatedPrepMin: number | null;
  estimatedDeliveryMin: number | null;
  specialInstructions: string;
  cancellationReason: string | null;
  cancelledAt: string | null;
  acceptedAt: string | null;
  readyAt: string | null;
  deliveredAt: string | null;
  autoRejectAt: string | null;
  createdAt: string;
  updatedAt: string;
  orderItems: OrderItem[];
  /** Full rider profile object when a rider is assigned, null otherwise */
  riderProfile: OrderRiderInfo | null;
  vendorProfile: OrderVendorSummary;
  deliveryAddress: OrderDeliveryAddress;
  review: OrderReview | null;
  payment: OrderPayment | null;
  /** Nested delivery object (populated when a rider is assigned) */
  delivery?: {
    id?: string;
    deliveryOtp?: string | null;
    deliveryOtpVerified?: boolean;
    riderPayout?: string;
    status?: string;
    pickupLatitude?: number | null;
    pickupLongitude?: number | null;
    dropLatitude?: number | null;
    dropLongitude?: number | null;
  } | null;
  escrow?: OrderEscrow | null;
  dispute?: OrderDispute | null;
}

export interface CheckoutPayload {
  deliveryAddressId: string;
  promoCode?: string;
  specialInstructions?: string;
  paymentMethod?: 'MTN_MOBILE_MONEY' | 'ORANGE_MONEY';
}

export interface InitiatePaymentPayload {
  orderId: string;
  phone?: string;
  method?: 'MTN_MOBILE_MONEY' | 'ORANGE_MONEY';
  channel?: 'FAPSHI';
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
  requiresRedirect?: boolean;
  transId?: string;
  paymentUrl?: string;
  paymentLink?: string;
  message: string;
}

export interface PaymentStatusResponse {
  orderId: string;
  orderNumber: string;
  orderStatus: string;
  paymentStatus: PaymentStatusType;
  verified: boolean;
  fapshiStatus?: string;
}

export type DisputeIssueType =
  | 'MISSING_ITEM'
  | 'WRONG_ITEM'
  | 'POOR_QUALITY'
  | 'LATE_DELIVERY'
  | 'NOT_DELIVERED'
  | 'PAYMENT_ISSUE'
  | 'RIDER_BEHAVIOUR'
  | 'OTHER';

export interface CreateDisputePayload {
  orderId: string;
  issueType: DisputeIssueType;
  description: string;
  files?: File[];
}

export interface ReviewPayload {
  vendorRating: number;
  riderRating?: number;
  comment?: string;
}