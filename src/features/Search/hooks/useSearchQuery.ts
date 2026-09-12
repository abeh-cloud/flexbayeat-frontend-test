// src/features/Search/hooks/useSearchQuery.ts
'use client';
import { useQuery } from '@tanstack/react-query';
import { searchFetchEngine } from '../services/fetchEngine';
import type { SearchParams, SearchResponse } from '../types';

export function useSearchQuery(params: SearchParams) {
  const hasQuery = params.query.trim().length > 0;

  return useQuery<SearchResponse, Error>({
    queryKey: ['search', params],
    queryFn: () => searchFetchEngine.search(params),
    enabled: hasQuery,
    staleTime: 1000 * 60 * 2,
    retry: 1,
  });
}