// src/features/Buyer/hooks/useBuyerProfileQuery.ts
"use client";

import { useQuery } from "@tanstack/react-query";
import Cookies from "js-cookie";
import axios from "axios";
import { authFetchEngine } from "@/features/Auth/services/fetchEngine";
import type { BuyerProfile } from "@/features/Auth/types";

export function useBuyerProfileQuery() {
  const hasToken = Boolean(Cookies.get("fb_session"));

  return useQuery<BuyerProfile>({
    queryKey: ["buyer-profile"],
    queryFn: authFetchEngine.fetchBuyerProfile,
    enabled: hasToken,
    staleTime: 1000 * 60 * 5,
    retry: (failureCount, error: unknown) => {
      if (axios.isAxiosError(error) && (error.response?.status === 401 || error.response?.status === 404)) {
        return false;
      }
      return failureCount < 2;
    },
  });
}
