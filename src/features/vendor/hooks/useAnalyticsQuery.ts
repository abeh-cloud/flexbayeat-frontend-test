// src/features/vendor/hooks/useAnalyticsQuery.ts
'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Cookies from 'js-cookie';
import { toast } from 'sonner';
import { analyticsFetchEngine } from '../services/analyticsFetchEngine';
import type {
  VendorAnalytics,
  VendorWalletSummary,
  VendorPayoutHistoryResponse,
  RequestVendorPayoutPayload,
} from '../types/analytics.types';

export function useAnalyticsQuery() {
  const hasToken = !!Cookies.get('fb_session');

  const query = useQuery<VendorAnalytics>({
    queryKey: ['vendor-analytics'],
    queryFn: analyticsFetchEngine.getAnalytics,
    enabled: hasToken,
    staleTime: 1000 * 60 * 2,
    gcTime: 1000 * 60 * 30,
  });

  return {
    analytics: query.data ?? null,
    isLoadingAnalytics: query.isLoading,
    isErrorAnalytics: query.isError,
    refetchAnalytics: query.refetch,
  };
}

export function useVendorWalletQuery() {
  const hasToken = !!Cookies.get('fb_session');

  return useQuery<VendorWalletSummary, Error>({
    queryKey: ['vendor-wallet'],
    queryFn: analyticsFetchEngine.getWallet,
    enabled: hasToken,
    staleTime: 1000 * 30,
  });
}

export function useVendorPayoutsQuery(page = 1, limit = 20) {
  const hasToken = !!Cookies.get('fb_session');

  return useQuery<VendorPayoutHistoryResponse, Error>({
    queryKey: ['vendor-payouts', page, limit],
    queryFn: () => analyticsFetchEngine.getPayouts(page, limit),
    enabled: hasToken,
    staleTime: 1000 * 30,
  });
}

export function useVendorPayoutMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: RequestVendorPayoutPayload) =>
      analyticsFetchEngine.requestPayout(payload),
    onSuccess: () => {
      toast.success('Withdrawal request submitted!', {
        description: 'Your payout has been queued for Mobile Money disbursement.',
        duration: 5000,
      });
      queryClient.invalidateQueries({ queryKey: ['vendor-wallet'] });
      queryClient.invalidateQueries({ queryKey: ['vendor-payouts'] });
      queryClient.invalidateQueries({ queryKey: ['vendor-analytics'] });
      queryClient.invalidateQueries({ queryKey: ['vendor-profile'] });
    },
    onError: (error: Error) => {
      toast.error('Withdrawal failed', {
        description: error.message,
        duration: 6000,
      });
    },
  });
}
