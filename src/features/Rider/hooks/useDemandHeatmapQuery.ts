// src/features/Rider/hooks/useDemandHeatmapQuery.ts
'use client';
import { useQuery } from '@tanstack/react-query';
import { riderFetchEngine } from '../services/fetchEngine';
import type { HeatmapCell } from '../types';

interface Options {
  latitude?: number | null;
  longitude?: number | null;
  radiusKm?: number;
  gridResolution?: number;
  enabled?: boolean;
}

export function useDemandHeatmapQuery(opts: Options) {
  const {
    latitude,
    longitude,
    radiusKm = 20,
    gridResolution = 0.01,
    enabled = true,
  } = opts;

  const canQuery = enabled && latitude != null && longitude != null;

  return useQuery<HeatmapCell[], Error>({
    queryKey: ['rider-demand-heatmap', latitude, longitude, radiusKm, gridResolution],
    queryFn: () =>
      riderFetchEngine.getDemandHeatmap({
        latitude: latitude!,
        longitude: longitude!,
        radiusKm,
        gridResolution,
      }),
    enabled: canQuery,
    staleTime: 1000 * 30,
    refetchInterval: canQuery ? 1000 * 30 : false,
    retry: 1,
  });
}