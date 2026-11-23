// src/app/(main)/meals/[id]/page.tsx
"use client";

import { use, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ShoppingBag,
  Plus,
  Minus,
  Clock,
  Flame,
  Leaf,
  Store,
  MapPin,
  Star,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { useSingleMealQuery } from "@/features/Buyer/hooks/useSingleMealQuery";
import { useCartMutation } from "@/features/Buyer/hooks/useCartMutation";
import { MenuItemCard } from "@/features/Buyer/components/MenuItemCard";

interface PageProps {
  params: Promise<{ id: string }>;
}

function formatPrice(price: string | number): string {
  const n = Number(price);
  return Number.isFinite(n) ? n.toLocaleString() : String(price);
}

export default function MealDetailPage({ params }: PageProps) {
  const { id } = use(params);
  const { data: meal, isLoading, isError } = useSingleMealQuery(id);
  const { updateCartItem, isUpdatingCart } = useCartMutation();
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");

  if (isLoading) {
    return (
      <main className="max-w-6xl mx-auto px-4 lg:px-8 py-10">
        <div className="h-4 w-32 bg-neutral-200 animate-pulse rounded-[2px] mb-8" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
          <div className="aspect-square bg-neutral-100 animate-pulse rounded-[2px]" />
          <div className="space-y-4">
            <div className="h-6 w-3/4 bg-neutral-100 animate-pulse rounded-[2px]" />
            <div className="h-8 w-1/3 bg-neutral-100 animate-pulse rounded-[2px]" />
            <div className="h-24 w-full bg-neutral-100 animate-pulse rounded-[2px]" />
            <div className="h-12 w-full bg-neutral-100 animate-pulse rounded-[2px]" />
          </div>
        </div>
      </main>
    );
  }

  if (isError || !meal) {
    return (
      <main className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="w-12 h-12 bg-red-50 border border-red-200 rounded-[2px] flex items-center justify-center mx-auto mb-4 text-red-500">
          <AlertCircle size={22} />
        </div>
        <h1 className="text-xl font-bold text-neutral-900">Meal Not Found</h1>
        <p className="mt-2 text-sm text-neutral-500">
          This dish may no longer be available or the link may have expired.
        </p>
        <Link
          href="/meals"
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-widest rounded-[2px] transition-colors"
        >
          <ArrowLeft size={14} />
          Browse All Meals
        </Link>
      </main>
    );
  }

  const isAvailable = meal.status === "AVAILABLE";
  const numericPrice = Number(meal.price) || 0;
  const totalPrice = numericPrice * quantity;

  const handleAddToCart = () => {
    if (!isAvailable) return;
    updateCartItem({
      menuItemId: meal.id,
      quantity,
      notes: notes.trim() || undefined,
    });
  };

  return (
    <main className="max-w-6xl mx-auto px-4 lg:px-8 py-8">
      {/* Navigation breadcrumb */}
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-6">
        <Link href="/meals" className="hover:text-amber-600 transition-colors flex items-center gap-1.5">
          <ArrowLeft size={13} />
          Meals
        </Link>
        <span>/</span>
        {meal.menuCategory?.name && (
          <>
            <span className="text-neutral-400">{meal.menuCategory.name}</span>
            <span>/</span>
          </>
        )}
        <span className="text-neutral-900 truncate max-w-[200px]">{meal.name}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
        {/* Left: Meal Media & Badges */}
        <div className="space-y-4">
          <div className="relative aspect-4/3 sm:aspect-square w-full bg-neutral-100 rounded-[2px] overflow-hidden border border-neutral-200">
            {meal.imageUrl ? (
              <Image
                src={meal.imageUrl}
                alt={meal.name}
                fill
                priority
                className="object-cover"
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center text-sm font-medium text-neutral-400">
                No photo available
              </div>
            )}

            {/* Status badge */}
            <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
              {!isAvailable ? (
                <span className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider bg-red-600 text-white rounded-[2px] shadow-sm">
                  Sold Out
                </span>
              ) : (
                <span className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider bg-emerald-600 text-white rounded-[2px] shadow-sm">
                  Available
                </span>
              )}

              {meal.isSpicy && (
                <span className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider bg-amber-500 text-white rounded-[2px] shadow-sm flex items-center gap-1">
                  <Flame size={12} /> Spicy
                </span>
              )}

              {meal.isVegetarian && (
                <span className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider bg-green-700 text-white rounded-[2px] shadow-sm flex items-center gap-1">
                  <Leaf size={12} /> Vegetarian
                </span>
              )}
            </div>
          </div>

          {/* Highlights bar */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
            {meal.preparationTimeMin > 0 && (
              <div className="flex items-center gap-2 p-2.5 bg-neutral-50 border border-neutral-200 rounded-[2px]">
                <Clock size={15} className="text-neutral-500" />
                <div>
                  <p className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider">Prep time</p>
                  <p className="font-bold text-neutral-800">{meal.preparationTimeMin} mins</p>
                </div>
              </div>
            )}

            {meal.stockCount !== null && (
              <div className="flex items-center gap-2 p-2.5 bg-neutral-50 border border-neutral-200 rounded-[2px]">
                <CheckCircle2 size={15} className="text-neutral-500" />
                <div>
                  <p className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider">Stock</p>
                  <p className="font-bold text-neutral-800">{meal.stockCount} left</p>
                </div>
              </div>
            )}

            {meal.menuCategory?.name && (
              <div className="flex items-center gap-2 p-2.5 bg-neutral-50 border border-neutral-200 rounded-[2px]">
                <Store size={15} className="text-neutral-500" />
                <div>
                  <p className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider">Category</p>
                  <p className="font-bold text-neutral-800 truncate">{meal.menuCategory.name}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Info & Ordering Action */}
        <div className="space-y-6">
          {/* Vendor Card */}
          {meal.vendorProfile && (
            <Link
              href={`/restaurant/${meal.vendorProfile.id}`}
              className="flex items-center justify-between p-3.5 bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 rounded-[2px] transition-colors group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative h-10 w-10 shrink-0 bg-white border border-neutral-200 rounded-[2px] overflow-hidden">
                  {meal.vendorProfile.logoUrl ? (
                    <Image
                      src={meal.vendorProfile.logoUrl}
                      alt={meal.vendorProfile.businessName}
                      fill
                      className="object-cover"
                    />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-xs font-bold text-neutral-400">
                      {meal.vendorProfile.businessName[0]}
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-neutral-900 group-hover:text-amber-600 transition-colors truncate">
                    {meal.vendorProfile.businessName}
                  </h3>
                  <p className="text-xs text-neutral-500 flex items-center gap-1 truncate">
                    <MapPin size={11} className="text-neutral-400 shrink-0" />
                    {meal.vendorProfile.city || meal.vendorProfile.addressLine1}
                  </p>
                </div>
              </div>

              {Number(meal.vendorProfile.averageRating) > 0 && (
                <div className="flex items-center gap-1 text-xs font-bold text-neutral-800 shrink-0">
                  <Star size={13} className="text-amber-500 fill-amber-500" />
                  <span>{meal.vendorProfile.averageRating}</span>
                </div>
              )}
            </Link>
          )}

          {/* Title & Price */}
          <div className="space-y-2 border-b border-neutral-200 pb-5">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-neutral-950">
              {meal.name}
            </h1>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-neutral-950">
                {formatPrice(meal.price)}
              </span>
              <span className="text-xs font-bold text-neutral-500 uppercase">
                CFA
              </span>
            </div>
          </div>

          {/* Description */}
          {meal.description && (
            <div className="space-y-1">
              <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                Description
              </h2>
              <p className="text-sm text-neutral-700 leading-relaxed">
                {meal.description}
              </p>
            </div>
          )}

          {/* Order Configuration */}
          {isAvailable ? (
            <div className="space-y-4 pt-2">
              {/* Quantity */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 block">
                  Quantity
                </label>
                <div className="flex items-center gap-3">
                  <div className="flex items-center border border-neutral-300 rounded-[2px] bg-white">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1}
                      className="p-2.5 text-neutral-600 hover:text-neutral-950 disabled:opacity-30 transition-colors"
                      aria-label="Decrease quantity"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="w-10 text-center text-sm font-bold text-neutral-900">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => q + 1)}
                      className="p-2.5 text-neutral-600 hover:text-neutral-950 transition-colors"
                      aria-label="Increase quantity"
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  <span className="text-xs text-neutral-500 font-medium">
                    Total: <strong className="text-neutral-900 font-bold">{formatPrice(totalPrice)} CFA</strong>
                  </span>
                </div>
              </div>

              {/* Special Instructions */}
              <div className="space-y-1.5">
                <label htmlFor="notes" className="text-xs font-bold uppercase tracking-wider text-neutral-400 block">
                  Special Instructions (Optional)
                </label>
                <textarea
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  maxLength={150}
                  placeholder="e.g. No onions, sauce on the side..."
                  className="w-full p-2.5 text-sm border border-neutral-300 rounded-[2px] focus:outline-none focus:border-amber-500 transition-colors"
                />
              </div>

              {/* Add to Cart CTA */}
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={isUpdatingCart}
                className="w-full flex items-center justify-center gap-2 py-3.5 bg-amber-500 hover:bg-amber-600 disabled:bg-amber-300 text-white text-xs font-bold uppercase tracking-widest transition-colors rounded-[2px] shadow-sm"
              >
                {isUpdatingCart ? (
                  <>
                    <Loader2 size={15} className="animate-spin" /> Adding to Cart...
                  </>
                ) : (
                  <>
                    <ShoppingBag size={15} /> Add {quantity} to Bag • {formatPrice(totalPrice)} CFA
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="p-4 bg-neutral-100 border border-neutral-200 rounded-[2px] text-center">
              <p className="text-sm font-bold text-neutral-700">Currently Sold Out</p>
              <p className="text-xs text-neutral-500 mt-0.5">
                The restaurant has temporarily marked this item as out of stock.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Related Meals (if any) */}
      {meal.relatedMeals && meal.relatedMeals.length > 0 && (
        <section className="mt-16 pt-8 border-t border-neutral-200">
          <h2 className="text-lg font-bold text-neutral-900 mb-6">
            More Dishes from this Restaurant
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {meal.relatedMeals.slice(0, 3).map((item) => (
              <MenuItemCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
