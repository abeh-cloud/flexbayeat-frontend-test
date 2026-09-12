// src/features/Search/components/SearchBar.tsx
'use client';
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, Store, UtensilsCrossed, Loader2, Command } from 'lucide-react';
import { useAutocompleteQuery } from '../hooks/useAutocompleteQuery';
import type { AutocompleteItem } from '../types';

interface Props {
  /** Optional class override for the wrapper */
  className?: string;
  /** Called after a search navigation occurs */
  onNavigate?: () => void;
}

export function SearchBar({ className = '', onNavigate }: Props) {
  const router = useRouter();
  const [focused, setFocused] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(-1);

  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const { data: autocompleteData, isLoading: autocompleteLoading } =
    useAutocompleteQuery(inputValue);

  const suggestions: AutocompleteItem[] = autocompleteData?.suggestions ?? [];
  const showDropdown = focused && inputValue.trim().length >= 2 && suggestions.length > 0;
  // Also keep dropdown open while loading
  const showLoading = focused && inputValue.trim().length >= 2 && autocompleteLoading && suggestions.length === 0;

  // ── Global keyboard shortcut: Cmd+K / Ctrl+K ─────────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
      if (e.key === 'Escape') {
        inputRef.current?.blur();
        setFocused(false);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  // ── Click outside to close ───────────────────────────────────────────────
  useEffect(() => {
    if (!focused) return;
    const handler = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(e.target as Node)
      ) {
        setFocused(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [focused]);

  // Reset selected index when suggestions change
  useEffect(() => {
    setSelectedIndex(-1);
  }, [suggestions.length]);

  const navigateSearch = useCallback(
    (q: string) => {
      const trimmed = q.trim();
      if (!trimmed) return;
      setFocused(false);
      inputRef.current?.blur();
      router.push(`/search?q=${encodeURIComponent(trimmed)}`);
      onNavigate?.();
    },
    [router, onNavigate],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigateSearch(inputValue);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showDropdown) {
      if (e.key === 'Enter') handleSubmit(e);
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex((prev) =>
          prev < suggestions.length - 1 ? prev + 1 : 0,
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex((prev) =>
          prev > 0 ? prev - 1 : suggestions.length - 1,
        );
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < suggestions.length) {
          const item = suggestions[selectedIndex];
          setFocused(false);
          inputRef.current?.blur();
          if (item.type === 'vendor') {
            router.push(`/restaurant/${item.id}`);
          } else {
            router.push(`/meals?itemId=${item.id}`);
          }
          onNavigate?.();
        } else {
          navigateSearch(inputValue);
        }
        break;
      case 'Escape':
        setFocused(false);
        inputRef.current?.blur();
        break;
    }
  };

  const handleItemClick = (item: AutocompleteItem) => {
    setFocused(false);
    inputRef.current?.blur();
    if (item.type === 'vendor') {
      router.push(`/restaurant/${item.id}`);
    } else {
      router.push(`/meals?itemId=${item.id}`);
    }
    onNavigate?.();
  };

  return (
    <div className={`relative ${className}`}>
      <form onSubmit={handleSubmit}>
        <div
          className={`flex items-center gap-2 bg-zinc-100 border rounded-lg transition-all ${
            focused
              ? 'border-amber-500 bg-white ring-2 ring-amber-500/20'
              : 'border-transparent hover:bg-zinc-200'
          }`}
        >
          <Search size={14} className="text-zinc-400 ml-3 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onFocus={() => setFocused(true)}
            onKeyDown={handleKeyDown}
            placeholder="Search restaurants, meals..."
            className="w-full bg-transparent py-2 pr-2 text-xs text-zinc-700 placeholder:text-zinc-400 focus:outline-none"
            aria-label="Search"
            autoComplete="off"
          />
          {/* Cmd+K badge */}
          {!focused && !inputValue && (
            <kbd className="hidden sm:inline-flex items-center gap-0.5 mr-2 px-1.5 py-0.5 text-[10px] font-medium text-zinc-400 bg-zinc-50 border border-zinc-200 rounded">
              <Command size={10} />
              K
            </kbd>
          )}
          {/* Clear button */}
          {inputValue && (
            <button
              type="button"
              onClick={() => {
                setInputValue('');
                inputRef.current?.focus();
              }}
              className="mr-1.5 p-1 text-zinc-400 hover:text-zinc-600 rounded-md hover:bg-zinc-200 transition-colors"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </form>

      {/* Autocomplete dropdown */}
      <AnimatePresence>
        {(showDropdown || showLoading) && (
          <motion.div
            ref={dropdownRef}
            initial={{ opacity: 0, y: -4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="absolute top-full left-0 right-0 mt-1 bg-white border border-zinc-200 rounded-xl shadow-lg overflow-hidden z-50"
          >
            {showLoading ? (
              <div className="flex items-center justify-center py-6">
                <Loader2 size={14} className="animate-spin text-zinc-400" />
              </div>
            ) : (
              <>
                <div className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 border-b border-zinc-100">
                  Suggestions
                </div>
                <div className="max-h-64 overflow-y-auto">
                  {suggestions.map((item, i) => (
                    <button
                      key={item.id}
                      onClick={() => handleItemClick(item)}
                      onMouseEnter={() => setSelectedIndex(i)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors ${
                        i === selectedIndex
                          ? 'bg-amber-50'
                          : 'hover:bg-zinc-50'
                      }`}
                    >
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                        item.type === 'vendor'
                          ? 'bg-blue-50'
                          : 'bg-emerald-50'
                      }`}>
                        {item.type === 'vendor' ? (
                          <Store size={12} className="text-blue-500" />
                        ) : (
                          <UtensilsCrossed size={12} className="text-emerald-500" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-zinc-800 truncate">
                          {item.label || item.title || item.id.slice(0, 8)}
                        </p>
                        {item.description && (
                          <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                            {item.description}
                          </p>
                        )}
                      </div>
                      <span className="text-[10px] text-zinc-400 capitalize shrink-0">
                        {item.type === 'vendor' ? 'Restaurant' : 'Meal'}
                      </span>
                    </button>
                  ))}
                </div>
                <div className="px-3 py-2 border-t border-zinc-100 flex items-center justify-between text-[10px] text-zinc-400">
                  <span>Search results</span>
                  <kbd className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-medium text-zinc-400 bg-zinc-50 border border-zinc-200 rounded">
                    ↵
                  </kbd>
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}