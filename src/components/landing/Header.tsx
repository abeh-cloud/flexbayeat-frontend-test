"use client";
import React, { useState, useEffect, useRef, useCallback, useSyncExternalStore } from "react";
import {
  Menu,
  ShoppingBag,
  MapPin,
  Phone,
  Search,
  X,
  ChevronDown,
  Store,
  UtensilsCrossed,
  Loader2,
  LogOut,
  User,
  ShoppingCart,
  Package,
  ChevronRight,
} from "lucide-react";
import { MobileSidebar } from "./MobileSidebar";
import { FiUser } from "react-icons/fi";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useProfileQuery } from "@/features/Auth/hooks/useProfileQuery";
import { useCartQuery } from "@/features/Buyer/hooks/useCartQuery";
import { useAutocompleteQuery } from "@/features/Search/hooks/useAutocompleteQuery";
import { useAuthMutation } from "@/features/Auth/hooks/useAuthMutation";
import { LogoutConfirmModal } from "@/features/Auth/components/account/LogoutConfirmModal";
import type { AutocompleteItem, SearchFilterType } from "@/features/Search/types";

const FILTER_OPTIONS: { key: SearchFilterType; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'vendors', label: 'Restaurants' },
  { key: 'menu_items', label: 'Meals' },
];

const emptySubscribe = () => () => {};

const Header: React.FC = () => {
  const router = useRouter();
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [isScrolled, setIsScrolled] = useState<boolean>(false);

  // Hydration guard state without setState-in-effect
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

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
  const { totalQuantity, cartItems, isCartEmpty } = useCartQuery();
  const { logout, isLoggingOut, logoutAllDevices, isLoggingOutAll } = useAuthMutation();

  const [cartDropdownOpen, setCartDropdownOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const cartDropdownRef = useRef<HTMLDivElement>(null);
  const profileDropdownRef = useRef<HTMLDivElement>(null);

  // Handle scroll monitoring
  useEffect(() => {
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

  // Close hover dropdowns on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (cartDropdownRef.current && !cartDropdownRef.current.contains(e.target as Node)) {
        setCartDropdownOpen(false);
      }
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(e.target as Node)) {
        setProfileDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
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

            {/* Cart Hover Dropdown — desktop only */}
            <div
              className="relative hidden md:block"
              ref={cartDropdownRef}
              onMouseEnter={() => setCartDropdownOpen(true)}
              onMouseLeave={() => setCartDropdownOpen(false)}
            >
              <button
                onClick={() => router.push('/cart')}
                className="p-2 text-neutral-700 hover:text-neutral-900 hover:bg-neutral-50 rounded-[2px] relative transition-colors"
                aria-label="Open shopping basket"
              >
                <ShoppingBag size={22} />
                {isMounted && totalQuantity > 0 && (
                  <span className="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 flex items-center justify-center text-[10px] font-bold text-white bg-red-500 rounded-full">
                    {totalQuantity}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {cartDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.92, y: -4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.92, y: -4 }}
                    transition={{ duration: 0.12, ease: [0.32, 0.72, 0, 1] }}
                    className="absolute top-full right-0 mt-1.5 w-72 bg-white border border-zinc-200/70 rounded-lg shadow-lg overflow-hidden z-50"
                  >
                    {/* Header */}
                    <div className="px-4 py-2.5 border-b border-zinc-100 flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                        {isCartEmpty ? 'Cart' : `Cart (${totalQuantity} item${totalQuantity !== 1 ? 's' : ''})`}
                      </span>
                      <ShoppingBag size={13} className="text-zinc-300" />
                    </div>

                    {/* Body */}
                    {isCartEmpty ? (
                      <div className="px-4 py-6 text-center">
                        <ShoppingCart size={28} className="mx-auto text-zinc-200" />
                        <p className="text-sm font-medium text-zinc-500 mt-2">Your cart is empty</p>
                        <p className="text-xs text-zinc-400 mt-0.5">Add some meals to get started</p>
                        <Link
                          href="/meals"
                          onClick={() => setCartDropdownOpen(false)}
                          className="inline-flex items-center gap-1 mt-3 px-4 py-2 text-xs font-bold uppercase tracking-wider bg-amber-500 hover:bg-amber-600 text-white rounded-[2px] transition-colors"
                        >
                          Browse Meals
                          <ChevronRight size={11} />
                        </Link>
                      </div>
                    ) : (
                      <div>
                        <div className="max-h-72 overflow-y-auto divide-y divide-zinc-50">
                          {cartItems.slice(0, 4).map((item) => (
                            <div key={item.id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-amber-50/30 transition-colors">
                              {item.menuItem?.imageUrl ? (
                                <img
                                  src={item.menuItem.imageUrl}
                                  alt={item.menuItem.name}
                                  className="w-9 h-9 rounded-[3px] object-cover shrink-0 bg-zinc-100"
                                />
                              ) : (
                                <div className="w-9 h-9 rounded-[3px] bg-zinc-100 flex items-center justify-center shrink-0">
                                  <Package size={13} className="text-zinc-400" />
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-medium text-zinc-800 truncate">
                                  {item.menuItem?.name ?? 'Item'}
                                </p>
                                <p className="text-[11px] text-zinc-400">
                                  ×{item.quantity} · {Number(item.unitPrice).toLocaleString('fr-FR')} XAF
                                </p>
                              </div>
                              <span className="text-xs font-semibold text-zinc-700 tabular-nums shrink-0">
                                {(item.quantity * Number(item.unitPrice)).toLocaleString('fr-FR')} XAF
                              </span>
                            </div>
                          ))}
                        </div>
                        {cartItems.length > 4 && (
                          <div className="px-4 py-2 border-t border-zinc-100">
                            <p className="text-xs text-zinc-400 text-center">
                              +{cartItems.length - 4} more item{cartItems.length - 4 !== 1 ? 's' : ''}
                            </p>
                          </div>
                        )}
                        <div className="px-3 pb-3">
                          <Link
                            href="/cart"
                            onClick={() => setCartDropdownOpen(false)}
                            className="block w-full px-4 py-2.5 text-center text-xs font-bold uppercase tracking-wider bg-zinc-900 hover:bg-zinc-800 text-white rounded-[2px] transition-colors"
                          >
                            View Cart
                          </Link>
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Mobile cart icon — click only */}
            <Link
              href="/cart"
              className="md:hidden p-2 text-neutral-700 hover:text-neutral-900 hover:bg-neutral-50 rounded-[2px] relative transition-colors"
              aria-label="Open shopping basket"
            >
              <ShoppingBag size={22} />
              {isMounted && totalQuantity > 0 && (
                <span className="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 flex items-center justify-center text-[10px] font-bold text-white bg-red-500 rounded-full">
                  {totalQuantity}
                </span>
              )}
            </Link>

            {/* Profile Hover Dropdown — desktop only */}
            <div
              className="relative hidden md:block"
              ref={profileDropdownRef}
              onMouseEnter={() => setProfileDropdownOpen(true)}
              onMouseLeave={() => setProfileDropdownOpen(false)}
            >
              <button
                onClick={() => {
                  if (user) router.push('/buyer/account/overview');
                  else router.push('/auth/buyer/login');
                }}
                className="flex items-center gap-2 pl-2 pr-3 py-1.5 hover:bg-neutral-50 rounded-[2px] transition-colors group text-left"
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
              </button>

              <AnimatePresence>
                {profileDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.92, y: -4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.92, y: -4 }}
                    transition={{ duration: 0.12, ease: [0.32, 0.72, 0, 1] }}
                    className="absolute top-full right-0 mt-1.5 w-56 bg-white border border-zinc-200/70 rounded-lg shadow-lg overflow-hidden z-50"
                  >
                    {user ? (
                      <>
                        {/* User info */}
                        <div className="px-4 py-3 border-b border-zinc-100">
                          <p className="text-sm font-semibold text-zinc-900 truncate">
                            {[user.firstName, user.lastName].filter(Boolean).join(' ') || 'User'}
                          </p>
                          {user.email && (
                            <p className="text-xs text-zinc-400 truncate mt-0.5">{user.email}</p>
                          )}
                        </div>

                        {/* Menu items */}
                        <div className="py-1">
                          <Link
                            href="/buyer/account/overview"
                            onClick={() => setProfileDropdownOpen(false)}
                            className="flex items-center gap-2 px-4 py-2 text-sm text-zinc-600 hover:bg-zinc-50 transition-colors"
                          >
                            <User size={14} />
                            My Account
                          </Link>
                          <Link
                            href="/buyer/account/orders"
                            onClick={() => setProfileDropdownOpen(false)}
                            className="flex items-center gap-2 px-4 py-2 text-sm text-zinc-600 hover:bg-zinc-50 transition-colors"
                          >
                            <ShoppingBag size={14} />
                            My Orders
                          </Link>
                        </div>

                        {/* Logout */}
                        <div className="border-t border-zinc-100 py-1">
                          <button
                            onClick={() => {
                              setProfileDropdownOpen(false);
                              setShowLogoutModal(true);
                            }}
                            className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-500 hover:bg-red-50 transition-colors"
                          >
                            <LogOut size={14} />
                            Sign out
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="px-4 py-5 text-center">
                        <div className="w-10 h-10 bg-zinc-100 rounded-full flex items-center justify-center mx-auto mb-2.5">
                          <FiUser size={18} className="text-zinc-400" />
                        </div>
                        <p className="text-sm font-medium text-zinc-600">Not signed in</p>
                        <p className="text-xs text-zinc-400 mt-0.5">Sign in to place orders</p>
                        <Link
                          href="/auth/buyer/login"
                          onClick={() => setProfileDropdownOpen(false)}
                          className="inline-flex items-center gap-1 mt-3 px-4 py-2 text-xs font-bold uppercase tracking-wider bg-amber-500 hover:bg-amber-600 text-white rounded-[2px] transition-colors"
                        >
                          Sign In
                          <ChevronRight size={11} />
                        </Link>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Mobile profile link — click only */}
            <Link
              href={isMounted && user ? "/buyer/account/overview" : "/auth/buyer/login"}
              className="md:hidden sm:flex items-center gap-2 pl-2 pr-3 py-1.5 hover:bg-neutral-50 rounded-[2px] transition-colors group text-left"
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

            </div>
        </div>
      </header>

      {/* Synchronized Side Navigation Component */}
      <MobileSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* Logout Confirmation Modal */}
      <LogoutConfirmModal
        open={showLogoutModal}
        onCancel={() => setShowLogoutModal(false)}
        onConfirm={() => {
          setShowLogoutModal(false);
          logout();
        }}
        onConfirmAll={() => {
          setShowLogoutModal(false);
          logoutAllDevices();
        }}
        isLoading={isLoggingOut}
        isLoadingAll={isLoggingOutAll}
      />
    </>
  );
};

export default Header;