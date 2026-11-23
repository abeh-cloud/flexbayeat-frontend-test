// src/features/Buyer/hooks/useSingleMealQuery.ts
"use client";

import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { vendorFetchEngine } from "../services/vendorFetchEngine";
import type { SingleMealDetail } from "../types/vendor.types";

export function useSingleMealQuery(mealId?: string | null) {
  return useQuery<SingleMealDetail>({
    queryKey: ["meal", mealId],
    queryFn: () => {
      if (!mealId) throw new Error("Meal ID is required");
      return vendorFetchEngine.getMeal(mealId);
    },
    enabled: Boolean(mealId),
    staleTime: 1000 * 60 * 5, // 5 minutes cache
    retry: (failureCount, error: unknown) => {
      if (axios.isAxiosError(error) && error.response?.status === 404) return false;
      return failureCount < 2;
    },
  });
}
