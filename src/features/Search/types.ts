// src/features/Search/types.ts

export type SearchFilterType = 'all' | 'menu_items' | 'vendors';

export type SearchItemType = 'menu_item' | 'vendor' | 'user';

export interface SearchItem {
  id: string;
  type: SearchItemType;
  title: string;
  description: string;
  score: number;
  data: Record<string, unknown>;
  createdAt: string;
}

export interface SearchResponse {
  items: SearchItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  query: string;
  facets: Record<string, unknown>;
}

export interface SearchParams {
  query: string;
  type?: SearchFilterType;
  page?: number;
  limit?: number;
  vendorId?: string;
  categoryId?: string;
  status?: string;
  minPrice?: number;
  maxPrice?: number;
  city?: string;
  region?: string;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

/** Real API autocomplete: { suggestions: [{ id, type, label?, description? }], query } */
export interface AutocompleteItem {
  id: string;
  type?: string;
  /** The API sends `label` not `title` */
  label?: string;
  title?: string; // fallback
  description?: string;
  data?: Record<string, unknown>;
}

export interface AutocompleteResponse {
  suggestions: AutocompleteItem[];
  query?: string;
}