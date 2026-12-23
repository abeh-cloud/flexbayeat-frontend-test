// src/features/Admin/hooks/useAdminManagementQueries.ts
'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { adminFetchEngine } from '../services/fetchEngine';
import type {
  AdminOrderDetailResponse,
  AdminOrdersListResponse,
  AdminOrdersQueryParams,
  AdminRiderDocumentsResponse,
  AdminRidersListResponse,
  AdminVendorDocumentsResponse,
  AdminVendorsListResponse,
} from '../types';

export function useAdminVendorsQuery(params?: {
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}) {
  return useQuery<AdminVendorsListResponse, Error>({
    queryKey: ['admin-vendors', params],
    queryFn: () => adminFetchEngine.getVendors(params),
    staleTime: 1000 * 20,
  });
}

export function useAdminVendorDocumentsQuery(vendorId: string | null) {
  return useQuery<AdminVendorDocumentsResponse, Error>({
    queryKey: ['admin-vendor-documents', vendorId],
    queryFn: () => adminFetchEngine.getVendorDocuments(vendorId!),
    enabled: Boolean(vendorId),
    staleTime: 1000 * 15,
  });
}

export function useVerifyVendorDocumentMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      vendorId,
      documentId,
    }: {
      vendorId: string;
      documentId: string;
    }) => adminFetchEngine.verifyVendorDocument(vendorId, documentId),
    onSuccess: (res, { vendorId }) => {
      toast.success(
        res.allDocumentsVerified
          ? 'All vendor documents verified!'
          : 'Document marked as verified',
        { duration: 4000 },
      );
      queryClient.invalidateQueries({
        queryKey: ['admin-vendor-documents', vendorId],
      });
      queryClient.invalidateQueries({ queryKey: ['admin-vendors'] });
      queryClient.invalidateQueries({ queryKey: ['admin-pending-vendors'] });
    },
    onError: (err: Error) => {
      toast.error('Could not verify document', {
        description: err.message,
        duration: 5000,
      });
    },
  });
}

export function useAdminRidersQuery(params?: {
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}) {
  return useQuery<AdminRidersListResponse, Error>({
    queryKey: ['admin-riders', params],
    queryFn: () => adminFetchEngine.getRiders(params),
    staleTime: 1000 * 20,
  });
}

export function useAdminRiderDocumentsQuery(riderId: string | null) {
  return useQuery<AdminRiderDocumentsResponse, Error>({
    queryKey: ['admin-rider-documents', riderId],
    queryFn: () => adminFetchEngine.getRiderDocuments(riderId!),
    enabled: Boolean(riderId),
    staleTime: 1000 * 15,
  });
}

export function useAdminOrdersQuery(params?: AdminOrdersQueryParams) {
  return useQuery<AdminOrdersListResponse, Error>({
    queryKey: ['admin-orders', params],
    queryFn: () => adminFetchEngine.getOrders(params),
    staleTime: 1000 * 15,
  });
}

export function useAdminOrderDetailQuery(orderIdOrNumber: string | null) {
  return useQuery<AdminOrderDetailResponse, Error>({
    queryKey: ['admin-order-detail', orderIdOrNumber],
    queryFn: () => adminFetchEngine.getOrderById(orderIdOrNumber!),
    enabled: Boolean(orderIdOrNumber),
    staleTime: 1000 * 15,
  });
}
