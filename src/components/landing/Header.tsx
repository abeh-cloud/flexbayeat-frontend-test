"use client";
import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Menu,
  ShoppingBag,
  Heart,
  User,
  MapPin,
  Phone,
  Search,
  X,
  ChevronDown,
  Store,
  UtensilsCrossed,
  Loader2,
} from "lucide-react";
import { MobileSidebar } from "./MobileSidebar";
import { FiUser } from "react-icons/fi";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useProfileQuery } from "@/features/Auth/hooks/useProfileQuery";
import { useCartQuery } from "@/features/Buyer/hooks/useCartQuery";
import { useAutocompleteQuery } from "@/features/Search/hooks/useAutocompleteQuery";
import type { AutocompleteItem, SearchFilterType } from "@/features/Search/types";

const FILTER_OPTIONS: { key: SearchFilterType; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'vendors', label: 'Restaurants' },
  { key: 'menu_items', label: 'Meals' },
];

const Header: React.FC = () => {
  const router = useRouter();
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [isScrolled, setIsScrolled] = useState<boolean>(false);

  // Hydration guard state
  const [isMounted, setIsMounted] = useState<boolean>(false);

  // ── Search state ──────────────────────────────────────────────────────────
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterType, setFilterType] = useState<SearchFilterType>('all');
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: autocompleteData, isLoading: autocompleteLoading } =
    useAutocompleteQuery(searchQuery);

  const suggestions: AutocompleteItem[] = autocompleteData?.suggestions ?? [];
  const showDropdown = searchFocused && searchQuery.trim().length >= 2;
  const hasSuggestions = suggestions.length > 0;

  // Debug autocomplete flow
  if (typeof window !== 'undefined' && searchQuery.trim().length >= 2) {
    console.log('🔍 [Header Autocomplete]', { searchQuery, suggestionsCount: suggestions.length, searchFocused });
  }

  // Close on outside click
  useEffect(() => {
    if (!searchFocused && !filterOpen) return;
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
        setFilterOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [searchFocused, filterOpen]);

  useEffect(() => {
    setSelectedIndex(-1);
  }, [suggestions.length]);

  const navigateSearch = useCallback(
    (q: string) => {
      const trimmed = q.trim();
      if (!trimmed) return;
      setSearchFocused(false);
      inputRef.current?.blur();
      const typeParam = filterType !== 'all' ? `&type=${filterType}` : '';
      router.push(`/search?q=${encodeURIComponent(trimmed)}${typeParam}`);
    },
    [router, filterType],
  );

  const handleAutocompleteNav = useCallback(
    (item: AutocompleteItem) => {
      setSearchFocused(false);
      inputRef.current?.blur();
      // Real API types: "menu_item", "vendor", "user"
      if (item.type === 'vendor') {
        router.push(`/restaurant/${item.id}`);
      } else {
        // menu_item — link to meals page with item filter
        router.push(`/meals?itemId=${item.id}`);
      }
    },
    [router],
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showDropdown) {
      if (e.key === 'Enter') { e.preventDefault(); navigateSearch(searchQuery); }
      return;
    }
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1));
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < suggestions.length) {
          handleAutocompleteNav(suggestions[selectedIndex]);
        } else {
          navigateSearch(searchQuery);
        }
        break;
      case 'Escape':
        setSearchFocused(false);
        inputRef.current?.blur();
        break;
    }
  };

  const { user, isLoadingProfile: isLoading } = useProfileQuery();
  const { totalQuantity } = useCartQuery();

  // Handle scroll monitoring AND set mount state safely
  useEffect(() => {
    setIsMounted(true);

    const handleScroll = () => {
      if (window.scrollY > 20) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const getInitials = (firstName?: string, lastName?: string): string => {
    const f = firstName?.[0]?.toUpperCase() ?? "";
    const l = lastName?.[0]?.toUpperCase() ?? "";
    return `${f}${l}` || "??";
  };

  return (
    <>
      <header
        className={`sticky top-0 w-full z-40 transition-all duration-200 ${
          isScrolled
            ? "bg-white shadow-md border-b border-amber-200"
            : "bg-amber-50 border-b border-neutral-100"
        }`}
      >
        {/* Top Minimal Utility Bar - Hidden on Mobile */}
        <div className="hidden md:block bg-amber-600 text-neutral-300 text-xs py-2 px-4 ">
          <div className="max-w-7xl mx-auto flex justify-between items-center">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <Phone size={12} className="text-amber-200" />
                Support Hotline:{" "}
                <strong className="text-white">+237 677 000 000</strong>
              </span>
              <span className="text-neutral-200">|</span>
              <span className="flex items-center gap-1.5">
                <MapPin size={12} className="text-amber-200" />
                <span className="truncate max-w-[200px]">
                  Delivering to: Molyko, Buea
                </span>
              </span>
            </div>
            <div className="flex items-center gap-4 font-medium">
              <Link
                href="/auth/vendor/login"
                className="hover:text-amber-400 transition-colors"
              >
                Register as a Restaurant
              </Link>
              <Link
                href="/auth/rider/login"
                className="hover:text-amber-400 transition-colors"
              >
                Signup as a Delivery Driver
              </Link>
            </div>
          </div>
        </div>

        {/* Main Application Navbar Layout */}
        <div className="px-4 lg:px-8 max-w-7xl mx-auto h-16 lg:h-20 flex items-center justify-between gap-4">
          {/* Left: Brand Identity & Mobile Menu Toggle */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="p-2 -ml-2 text-neutral-700 hover:text-neutral-900 md:hidden focus:outline-none"
              aria-label="Open global navigation menu"
            >
              <Menu size={24} />
            </button>

            <Link href="/" className="flex items-center gap-2">
              <span className="font-extrabold text-xl lg:text-2xl tracking-normal text-neutral-900">
                Flexbay<span className="text-amber-500">Eats</span>
              </span>
            </Link>
          </div>

          {/* Middle/Right: Enterprise Search Bar (kept original look) */}
          <div className="hidden md:flex flex-1 max-w-md lg:max-w-xl mx-2 relative" ref={searchRef}>
            <div className={`flex items-center w-full bg-white border rounded-[2px] transition-all ${
              searchFocused ? 'border-amber-500 ring-1 ring-amber-500/30' : 'border-amber-500'
            }`}>
              {/* Filter dropdown */}
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setFilterOpen(!filterOpen)}
                  className="flex items-center gap-1 pl-3 pr-1.5 py-2 text-xs font-medium text-neutral-600 hover:text-neutral-900 border-r border-neutral-200 whitespace-nowrap"
                >
                  {FILTER_OPTIONS.find(f => f.key === filterType)?.label}
                  <ChevronDown size={12} className={`transition-transform ${filterOpen ? 'rotate-180' : ''}`} />
                </button>
                <AnimatePresence>
                  {filterOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.12 }}
                      className="absolute top-full left-0 mt-1 bg-white border border-zinc-200 rounded-lg shadow-lg overflow-hidden z-50 min-w-[140px]"
                    >
                      {FILTER_OPTIONS.map((opt) => (
                        <button
                          key={opt.key}
                          onClick={() => { setFilterType(opt.key); setFilterOpen(false); inputRef.current?.focus(); }}
                          className={`w-full px-3 py-2 text-left text-xs transition-colors ${
                            filterType === opt.key
                              ? 'bg-amber-50 text-amber-700 font-semibold'
                              : 'text-neutral-700 hover:bg-zinc-50'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Search icon */}
              <div className="pl-2 flex items-center pointer-events-none text-neutral-400 shrink-0">
                <Search size={18} />
              </div>

              {/* Input — exactly as before */}
              <input
                ref={inputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onKeyDown={handleKeyDown}
                placeholder="Search for restaurants, cuisines, or dishes..."
                className="w-full pl-2 pr-2 py-2 text-sm bg-transparent text-neutral-900 placeholder-neutral-400 focus:outline-none"
                autoComplete="off"
              />

              {/* Clear */}
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => { setSearchQuery(''); inputRef.current?.focus(); }}
                  className="mr-1.5 p-1 text-neutral-400 hover:text-neutral-600 rounded-md hover:bg-neutral-100 transition-colors shrink-0"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Autocomplete dropdown */}
            <AnimatePresence>
              {showDropdown && (hasSuggestions || autocompleteLoading) && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.15 }}
                  className="absolute top-full left-0 right-0 mt-1 bg-white border border-zinc-200 rounded-lg shadow-lg overflow-hidden z-50"
                >
                  <div className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-neutral-400 border-b border-zinc-100">
                    Suggestions
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {autocompleteLoading && !hasSuggestions ? (
                      <div className="flex items-center justify-center py-6">
                        <Loader2 size={14} className="animate-spin text-neutral-400" />
                      </div>
                    ) : (
                      suggestions.map((item, i) => (
                      <button
                        key={item.id}
                        onClick={() => handleAutocompleteNav(item)}
                        onMouseEnter={() => setSelectedIndex(i)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors ${
                          i === selectedIndex ? 'bg-amber-50' : 'hover:bg-zinc-50'
                        }`}
                      >
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                          item.type === 'vendor' ? 'bg-blue-50' : 'bg-emerald-50'
                        }`}>
                          {item.type === 'vendor'
                            ? <Store size={12} className="text-blue-500" />
                            : <UtensilsCrossed size={12} className="text-emerald-500" />
                          }
                        </div>
                        <div className="min-w-0 flex-1 text-left">
                          <p className="text-xs font-medium text-neutral-800 truncate">{item.label || item.title || item.id.slice(0, 8)}</p>
                          {item.description && (
                            <p className="text-[11px] text-neutral-400 truncate mt-0.5">{item.description}</p>
                          )}
                        </div>
                        <span className="text-[10px] text-neutral-400 capitalize shrink-0">
                          {item.type === 'vendor' ? 'Restaurant' : 'Meal'}
                        </span>
                      </button>
                    )))}
                  </div>
                  <button
                    onClick={() => navigateSearch(searchQuery)}
                    className="w-full px-3 py-2 border-t border-zinc-100 text-xs text-neutral-500 hover:bg-zinc-50 text-left flex items-center gap-2"
                  >
                    <Search size={12} />
                    Search for &ldquo;{searchQuery}&rdquo;
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Middle: Desktop App Navigation Menu */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-semibold text-neutral-600 shrink-0">
            <Link
              href="/"
              className="hover:text-amber-500 transition-colors relative after:absolute after:bottom-[-22px] after:left-0 after:right-0 after:h-[2px] after:bg-amber-500 after:scale-x-0 hover:after:scale-x-100 after:transition-transform"
            >
              Home
            </Link>
            <Link
              href="/meals"
              className="hover:text-amber-500 transition-colors relative after:absolute after:bottom-[-22px] after:left-0 after:right-0 after:h-[2px] after:bg-amber-500 after:scale-x-0 hover:after:scale-x-100 after:transition-transform"
            >
              Browse Menu
            </Link>
            <Link
              href="/restaurants"
              className="hover:text-amber-500 transition-colors relative after:absolute after:bottom-[-22px] after:left-0 after:right-0 after:h-[2px] after:bg-amber-500 after:scale-x-0 hover:after:scale-x-100 after:transition-transform"
            >
              Restaurants
            </Link>
          </nav>

          {/* Right: Functional Checkout Actions / Indicators */}
          <div className="flex items-center gap-1 lg:gap-3 shrink-0">
            <Link
              href="/search"
              className="p-2 text-neutral-700 hover:text-neutral-900 md:hidden transition-colors"
              aria-label="Search items"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            </Link>

            {/* Micro-Cart Interface Component - Guarded */}
            <Link
              href="/cart"
              className="p-2 text-neutral-700 hover:text-neutral-900 hover:bg-neutral-50 rounded-[2px] relative transition-colors"
              aria-label="Open shopping basket"
            >
              <ShoppingBag size={22} />
              {isMounted && totalQuantity > 0 && (
                <span className="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 flex items-center justify-center text-[10px] font-bold text-white bg-red-500 rounded-full">
                  {totalQuantity}
                </span>
              )}
            </Link>

            {/* Authentic Identity Action Block - Guarded */}
            <Link
              href={isMounted && user ? "/buyer/account/overview" : "/auth/buyer/login"}
              className=" sm:flex items-center gap-2 pl-2 pr-3 py-1.5 hover:bg-neutral-50 rounded-[2px] transition-colors group text-left"
            >
              {!isMounted || isLoading ? (
                <div className="w-8 h-8 border-2 border-neutral-300 border-t-neutral-900 rounded-full animate-spin" />
              ) : user ? (
                <div className="w-8 h-8 bg-black rounded-full flex items-center justify-center">
                  <span className="text-white text-xs font-bold">
                    {getInitials(user.firstName, user.lastName)}
                  </span>
                </div>
              ) : (
                <div className="w-8 h-8 border-2 border-neutral-300 rounded-full flex items-center justify-center">
                  <FiUser size={16} className="text-neutral-700" />
                </div>
              )}
            </Link>

            {/* <Link
              href={isMounted && user ? "/buyer/account/profile" : "/auth/buyer/login"}
              className="flex sm:hidden items-center gap-2 pl-2 pr-3 py-1.5 hover:bg-neutral-50 rounded-[2px] transition-colors group text-left"
            >
              <FiUser
                size={22}
                className="text-neutral-700 hover:text-neutral-900 transition-colors"
              />
            </Link> */}
          </div>
        </div>
      </header>

      {/* Synchronized Side Navigation Component */}
      <MobileSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />
    </>
  );
};

export default Header;