// src/features/Payment/hooks/useAdminEscrowQuery.ts
'use client';
import { useQuery } from '@tanstack/react-query';
import { paymentFetchEngine } from '../services/paymentFetchEngine';
import {
  EscrowListResponse,
  PayoutListResponse,
  ReconciliationResponse,
  AdminPlatformRevenueResponse,
} from '../types/payment.types';

export function useAdminEscrowQuery(params?: {
  page?: number;
  limit?: number;
  status?: string;
}) {
  return useQuery<EscrowListResponse>({
    queryKey: ['adminEscrow', params],
    queryFn: () => paymentFetchEngine.getAdminEscrow(params),
    staleTime: 1000 * 20,
  });
}

export function useAdminPayoutsQuery(params?: {
  type?: 'vendor' | 'rider';
  status?: string;
  page?: number;
  limit?: number;
}) {
  return useQuery<PayoutListResponse>({
    queryKey: ['adminPayouts', params],
    queryFn: () => paymentFetchEngine.getAdminPayouts(params),
    staleTime: 1000 * 20,
  });
}

export function useAdminReconciliationQuery(params?: {
  startDate?: string;
  endDate?: string;
}) {
  return useQuery<ReconciliationResponse>({
    queryKey: ['adminReconciliation', params],
    queryFn: () => paymentFetchEngine.getReconciliationReport(params),
    staleTime: 1000 * 60,
  });
}

export function useAdminPlatformRevenueQuery(params?: {
  startDate?: string;
  endDate?: string;
}) {
  return useQuery<AdminPlatformRevenueResponse>({
    queryKey: ['adminPlatformRevenue', params],
    queryFn: () => paymentFetchEngine.getAdminPlatformRevenue(params),
    staleTime: 1000 * 30,
  });
}
