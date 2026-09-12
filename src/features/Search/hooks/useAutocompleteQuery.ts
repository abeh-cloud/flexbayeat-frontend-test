// src/features/Search/hooks/useAutocompleteQuery.ts
'use client';
import { useQuery } from '@tanstack/react-query';
import { searchFetchEngine } from '../services/fetchEngine';
import type { AutocompleteResponse } from '../types';

export function useAutocompleteQuery(query: string, limit = 8) {
  const trimmed = query.trim();
  const enabled = trimmed.length >= 2;

  return useQuery<AutocompleteResponse, Error>({
    queryKey: ['search-autocomplete', trimmed, limit],
    queryFn: () => searchFetchEngine.autocomplete(trimmed, limit),
    enabled,
    staleTime: 1000 * 30,
    retry: 0,
  });
}