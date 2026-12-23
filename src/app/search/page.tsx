// src/app/search/page.tsx
'use client';
import React, { useState, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { ArrowLeft, Search as SearchIcon, X } from 'lucide-react';
import { SearchResults } from '@/features/Search/components/SearchResults';
import { useSearchQuery } from '@/features/Search/hooks/useSearchQuery';
import type { SearchFilterType } from '@/features/Search/types';

function SearchPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const q = searchParams.get('q') || '';
  const typeParam = searchParams.get('type') as SearchFilterType | null;

  const [query, setQuery] = useState(q);
  const [prevQ, setPrevQ] = useState(q);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<SearchFilterType>(typeParam || 'all');
  const [prevTypeParam, setPrevTypeParam] = useState(typeParam);
  const inputRef = useRef<HTMLInputElement>(null);

  if (prevQ !== q) {
    setPrevQ(q);
    setQuery(q);
    setPage(1);
  }

  if (prevTypeParam !== typeParam) {
    setPrevTypeParam(typeParam);
    if (typeParam) setFilter(typeParam);
  }

  const { data, isLoading } = useSearchQuery({
    query,
    type: filter,
    page,
    limit: 10,
  });

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;

  const handleFilterChange = (f: SearchFilterType) => {
    setFilter(f);
    setPage(1);
    const typeParam = f !== 'all' ? `&type=${f}` : '';
    router.replace(`/search?q=${encodeURIComponent(query)}${typeParam}`, { scroll: false });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    const typeP = filter !== 'all' ? `&type=${filter}` : '';
    router.push(`/search?q=${encodeURIComponent(trimmed)}${typeP}`);
  };

  return (
    <div className="min-h-screen bg-stone-50">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-white border-b border-zinc-100">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="p-1.5 text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 rounded-lg transition-colors shrink-0"
          >
            <ArrowLeft size={17} />
          </button>
          <form onSubmit={handleSearchSubmit} className="flex-1 flex items-center bg-zinc-100 border border-transparent focus-within:border-amber-500 focus-within:bg-white rounded-lg transition-all">
            <SearchIcon size={15} className="text-zinc-400 ml-3 shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search restaurants, meals..."
              className="w-full bg-transparent px-2 py-2 text-xs text-zinc-700 placeholder:text-zinc-400 focus:outline-none"
              autoComplete="off"
            />
            {query && (
              <button type="button" onClick={() => { setQuery(''); inputRef.current?.focus(); }} className="mr-1.5 p-1 text-zinc-400 hover:text-zinc-600">
                <X size={13} />
              </button>
            )}
          </form>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-6">
        {!query ? (
          <div className="bg-white border border-zinc-200 rounded-xl px-6 py-20 text-center">
            <SearchIcon size={36} className="mx-auto text-zinc-300" />
            <h2 className="text-sm font-bold text-zinc-700 mt-4">Search FlexBayEats</h2>
            <p className="text-xs text-zinc-400 mt-1">
              Find restaurants, meals, and more across the platform
            </p>
          </div>
        ) : (
          <SearchResults
            items={items}
            total={total}
            query={query}
            activeFilter={filter}
            onFilterChange={handleFilterChange}
            isLoading={isLoading}
            totalPages={totalPages}
            page={page}
            onPageChange={setPage}
          />
        )}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-stone-50 flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="w-5 h-5 border-2 border-zinc-300 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-medium text-zinc-400">Loading…</p>
          </div>
        </div>
      }
    >
      <SearchPageContent />
    </Suspense>
  );
}