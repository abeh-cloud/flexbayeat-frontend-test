// src/features/Payment/types/payment.types.ts

export type PaymentMethod =
  | 'MTN_MOBILE_MONEY'
  | 'ORANGE_MONEY'
  | 'CASH_ON_DELIVERY'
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

export interface RetryPaymentPayload {
  phone?: string;
}

export interface OrderPaymentRecord {
  orderId: string;
  orderNumber: string;
  orderStatus: string;
  paymentStatus: PaymentStatus;
  amount: number;
  payment?: {
    method: PaymentMethod;
    gatewayTransactionId?: string;
    confirmedAt?: string;
    paymentLogs?: Array<{
      event: string;
      createdAt: string;
      details?: Record<string, unknown>;
    }>;
  };
  escrow?: {
    id?: string;
    status: EscrowStatus;
    amount: string | number;
    heldAt?: string;
    releasedAt?: string;
    refundedAt?: string;
  };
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

export interface EscrowRecord {
  id: string;
  amount: string | number;
  status: EscrowStatus;
  heldAt: string;
  releasedAt?: string;
  refundedAt?: string;
  order: {
    id?: string;
    orderNumber: string;
    total?: string | number;
    vendorProfile?: {
      businessName: string;
    };
    buyerProfile?: {
      user?: {
        firstName?: string;
        lastName?: string;
        phone?: string;
        email?: string;
      };
    };
  };
}

export interface EscrowListResponse {
  summary: EscrowDashboardSummary;
  escrows: EscrowRecord[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface AdminRefundPayload {
  amount?: number;
  reason: string;
  isFullRefund?: boolean;
  locale?: 'en' | 'fr';
}

export interface ManualOverridePayload {
  method: PaymentMethod;
  transactionReference: string;
  notes?: string;
  locale?: 'en' | 'fr';
}

export interface PayoutRecord {
  id: string;
  type: 'vendor' | 'rider';
  amount: number;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  createdAt: string;
  updatedAt?: string;
  gatewayRef?: string;
  notes?: string;
  vendorProfile?: {
    businessName: string;
    phone?: string;
  };
  riderProfile?: {
    user?: {
      firstName: string;
      lastName: string;
      phone: string;
    };
  };
}

export interface PayoutListResponse {
  payouts: PayoutRecord[];
  total: number;
  page: number;
  limit: number;
}

export interface ProcessPayoutPayload {
  payoutId: string;
  gatewayRef: string;
  notes?: string;
}

export interface ReconciliationMetrics {
  totalPaymentsVolume: number;
  successfulPaymentsCount: number;
  activeEscrowHeld: number;
  totalPayoutsDisbursed: number;
  totalRefundsIssued: number;
  estimatedGatewayFees: number;
  netPlatformMargin: number;
}

export interface ReconciliationResponse {
  period: {
    startDate?: string;
    endDate?: string;
  };
  metrics: ReconciliationMetrics;
}

export interface PlatformRevenueMetrics {
  ordersCount: number;
  grossOrderVolume: number;
  foodSubtotalVolume: number;
  vendorCommissionsEarned: number;
  serviceFeesEarned: number;
  deliveryCommissionsEarned: number;
  taxesCollected: number;
  totalPlatformRevenue: number;
  totalRefundsIssued: number;
  netPlatformEarnings: number;
}

export interface AdminPlatformRevenueResponse {
  currency: string;
  filter: {
    startDate: string | null;
    endDate: string | null;
  };
  summary: PlatformRevenueMetrics;
  periods: {
    today: PlatformRevenueMetrics;
    thisWeek: PlatformRevenueMetrics;
    thisMonth: PlatformRevenueMetrics;
    allTime: PlatformRevenueMetrics;
  };
  balances: {
    activeEscrowHeld: number;
    frozenEscrowDisputed: number;
    pendingVendorPayouts: number;
    pendingVendorPayoutsCount: number;
    pendingRiderPayouts: number;
    pendingRiderPayoutsCount: number;
    totalPayoutsDisbursed: number;
  };
}
