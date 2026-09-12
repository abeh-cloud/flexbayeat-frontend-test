// src/features/Search/services/fetchEngine.ts
import { api } from '@/lib/api';
import { API_ROUTES } from '@/lib/endpoints';
import type {
  SearchParams,
  SearchResponse,
  AutocompleteResponse,
} from '../types';

export const searchFetchEngine = {
  search: async (params: SearchParams): Promise<SearchResponse> => {
    const { data } = await api.get(API_ROUTES.search.global, { params });
    if (process.env.NODE_ENV === 'development') {
      console.log('🔍 [SEARCH RAW RESPONSE]', JSON.stringify(data, null, 2));
    }
    return data;
  },

  autocomplete: async (
    query: string,
    limit = 8,
  ): Promise<AutocompleteResponse> => {
    const { data } = await api.get(API_ROUTES.search.autocomplete, {
      params: { query, limit },
    });
    if (process.env.NODE_ENV === 'development') {
      console.log('🔍 [AUTOCOMPLETE RAW RESPONSE]', JSON.stringify(data, null, 2));
    }
    return data;
  },
};