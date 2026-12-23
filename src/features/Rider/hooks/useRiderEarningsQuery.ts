// src/features/Rider/hooks/useRiderEarningsQuery.ts
'use client';
import { useQuery } from '@tanstack/react-query';
import Cookies from 'js-cookie';
import { riderFetchEngine } from '../services/fetchEngine';
import type {
  EarningsSummary,
  EarningsEntry,
  Payout,
  RiderWalletSummary,
} from '../types';

export function useRiderWalletQuery() {
  const hasToken = !!Cookies.get('fb_session');
  return useQuery<RiderWalletSummary, Error>({
    queryKey: ['rider-wallet'],
    queryFn: riderFetchEngine.getWallet,
    enabled: hasToken,
    staleTime: 1000 * 30,
    retry: 1,
  });
}

export function useEarningsSummaryQuery() {
  const hasToken = !!Cookies.get('fb_session');
  return useQuery<EarningsSummary | null, Error>({
    queryKey: ['rider-earnings-summary'],
    queryFn: riderFetchEngine.getEarningsSummary,
    enabled: hasToken,
    staleTime: 1000 * 60 * 2,
    retry: 1,
  });
}

export function useEarningsHistoryQuery() {
  const hasToken = !!Cookies.get('fb_session');
  return useQuery<EarningsEntry[], Error>({
    queryKey: ['rider-earnings-history'],
    queryFn: riderFetchEngine.getEarningsHistory,
    enabled: hasToken,
    staleTime: 1000 * 60 * 2,
    retry: 1,
  });
}

export function usePayoutsQuery(page = 1, limit = 20) {
  const hasToken = !!Cookies.get('fb_session');
  return useQuery<Payout[], Error>({
    queryKey: ['rider-payouts', page, limit],
    queryFn: () => riderFetchEngine.getPayouts(page, limit),
    enabled: hasToken,
    staleTime: 1000 * 60,
    retry: 1,
  });
}
