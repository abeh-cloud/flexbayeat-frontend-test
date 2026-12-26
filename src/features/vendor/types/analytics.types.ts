// src/features/vendor/types/analytics.types.ts

export interface VendorDishSale {
  menuItemId: string;
  menuItemName: string;
  quantitySold: number;
  grossSales: number;
  platformCommission: number;
  netEarnings: number;
}

export interface VendorAnalytics {
  commissionRate: number;
  todayOrdersCount: number;
  todayRevenue: number;
  todayGrossSales: number;
  todayPlatformCommission: number;
  todayEarnings: number;
  totalOrdersCount: number;
  totalRevenue: number;
  totalGrossSales: number;
  totalPlatformCommission: number;
  totalEarnings: number;
  wallet: {
    balance: number;
    totalEarned: number;
    totalPaidOut: number;
    currency: string;
  };
  todayDishSales: VendorDishSale[];
  dishSales: VendorDishSale[];
}

export type VendorPayoutMethod = 'MTN_MOBILE_MONEY' | 'ORANGE_MONEY';

export interface VendorWalletSummary {
  id: string;
  balance: number;
  totalEarned: number;
  totalPaidOut: number;
  currency: string;
  minPayoutAmount: number;
  pendingPayoutsCount: number;
  pendingPayoutsTotal: number;
  completedPayoutsCount: number;
  completedPayoutsTotal: number;
}

export interface VendorPayout {
  id: string;
  amount: number | string;
  currency: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  method?: string | null;
  destinationAccount?: string | null;
  gatewayRef?: string | null;
  failureReason?: string | null;
  createdAt: string;
  processedAt?: string | null;
}

export interface VendorPayoutHistoryResponse {
  payouts: VendorPayout[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface RequestVendorPayoutPayload {
  amount: number;
  method: VendorPayoutMethod;
  accountNumber: string;
}

export interface DailyRevenue {
  date: string;
  revenue: number;
  orders: number;
}
