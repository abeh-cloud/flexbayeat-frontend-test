// src/features/Search/components/SearchResults.tsx
'use client';
import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Store, UtensilsCrossed, Star, Search, Loader2 } from 'lucide-react';
import type { SearchItem, SearchFilterType, SearchItemType } from '../types';

interface Props {
  items: SearchItem[];
  total: number;
  query: string;
  activeFilter: SearchFilterType;
  onFilterChange: (filter: SearchFilterType) => void;
  isLoading: boolean;
  totalPages: number;
  page: number;
  onPageChange: (page: number) => void;
}

export function SearchResults({
  items,
  total,
  query,
  activeFilter,
  onFilterChange,
  isLoading,
  totalPages,
  page,
  onPageChange,
}: Props) {
  const filters: { key: SearchFilterType; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'vendors', label: 'Restaurants' },
    { key: 'menu_items', label: 'Meals' },
  ];

  return (
    <div className="space-y-6">
      {/* Filter tabs */}
      <div className="flex gap-1 bg-zinc-100 rounded-lg p-0.5 w-fit">
        {filters.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => onFilterChange(key)}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-all ${
              activeFilter === key
                ? 'bg-white text-zinc-800 shadow-sm border border-zinc-200'
                : 'text-zinc-500 hover:text-zinc-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Results count */}
      <p className="text-xs text-zinc-500">
        {isLoading
          ? 'Searching…'
          : total > 0
            ? `Found ${total} result${total !== 1 ? 's' : ''} for "${query}"`
            : `No results for "${query}"`}
      </p>

      {/* Loading state */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="bg-white border border-zinc-200 rounded-xl p-4 flex items-center gap-4"
            >
              <div className="w-12 h-12 bg-zinc-100 animate-pulse rounded-xl shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="w-2/3 h-4 bg-zinc-100 animate-pulse rounded" />
                <div className="w-1/2 h-3 bg-zinc-100 animate-pulse rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-xl px-6 py-16 text-center">
          <Search size={32} className="mx-auto text-zinc-300" />
          <p className="text-sm font-medium text-zinc-700 mt-4">No results found</p>
          <p className="text-xs text-zinc-400 mt-1">
            Try adjusting your search or filter to find what you&apos;re looking for.
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {items.map((item, i) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04, duration: 0.25 }}
              >
                <SearchResultCard item={item} />
              </motion.div>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-4">
              <p className="text-xs text-zinc-400">
                Page {page} of {totalPages}
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => onPageChange(page - 1)}
                  disabled={page <= 1}
                  className="px-3 py-1.5 text-xs font-medium text-zinc-600 bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Previous
                </button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                  const start = Math.max(1, page - 2);
                  const p = start + i;
                  if (p > totalPages) return null;
                  return (
                    <button
                      key={p}
                      onClick={() => onPageChange(p)}
                      className={`w-8 h-8 text-xs font-medium rounded-lg transition-colors ${
                        p === page
                          ? 'bg-zinc-900 text-white'
                          : 'text-zinc-600 bg-white border border-zinc-200 hover:bg-zinc-50'
                      }`}
                    >
                      {p}
                    </button>
                  );
                })}
                <button
                  onClick={() => onPageChange(page + 1)}
                  disabled={page >= totalPages}
                  className="px-3 py-1.5 text-xs font-medium text-zinc-600 bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

const TYPE_CONFIG: Record<string, { icon: React.ElementType; bg: string; iconColor: string; badge: string; badgeBg: string; badgeText: string; href: (id: string) => string }> = {
  vendor: { icon: Store, bg: 'bg-blue-50', iconColor: 'text-blue-500', badge: 'Restaurant', badgeBg: 'bg-blue-50', badgeText: 'text-blue-600', href: (id) => `/restaurant/${id}` },
  menu_item: { icon: UtensilsCrossed, bg: 'bg-emerald-50', iconColor: 'text-emerald-500', badge: 'Meal', badgeBg: 'bg-emerald-50', badgeText: 'text-emerald-600', href: (id) => `/meals?itemId=${id}` },
  user: { icon: () => null, bg: 'bg-purple-50', iconColor: 'text-purple-500', badge: 'User', badgeBg: 'bg-purple-50', badgeText: 'text-purple-600', href: () => '#' },
};

function SearchResultCard({ item }: { item: SearchItem }) {
  const cfg = TYPE_CONFIG[item.type] || TYPE_CONFIG.menu_item;
  const Icon = cfg.icon;
  const isUser = item.type === 'user';

  return (
    <Link
      href={cfg.href(item.id)}
      className="bg-white border border-zinc-200 rounded-xl p-4 flex items-center gap-4 hover:border-amber-200 hover:shadow-sm transition-all group"
    >
      {/* Icon */}
      <div
        className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${cfg.bg}`}
      >
        {isUser ? (
          <div className="w-5 h-5 rounded-full bg-purple-200 flex items-center justify-center">
            <span className="text-[10px] font-bold text-purple-600">
              {(item.title || '?')[0].toUpperCase()}
            </span>
          </div>
        ) : (
          <Icon size={20} className={cfg.iconColor} />
        )}
      </div>

      {/* Content */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="text-sm font-bold text-zinc-800 truncate group-hover:text-amber-600 transition-colors">
            {item.title}
          </p>
          <span
            className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full shrink-0 ${cfg.badgeBg} ${cfg.badgeText}`}
          >
            {cfg.badge}
          </span>
        </div>
        {item.description && (
          <p className="text-xs text-zinc-500 mt-1 line-clamp-2">
            {item.description}
          </p>
        )}
        <div className="flex items-center gap-3 mt-2">
          {item.score > 0 && (
            <span className="flex items-center gap-1 text-[11px] text-amber-600 font-medium">
              <Star size={10} className="fill-amber-400 text-amber-400" />
              {item.score.toFixed(1)}
            </span>
          )}
          <span className="text-[10px] text-zinc-400">
            {new Date(item.createdAt).toLocaleDateString()}
          </span>
        </div>
      </div>
    </Link>
  );
}