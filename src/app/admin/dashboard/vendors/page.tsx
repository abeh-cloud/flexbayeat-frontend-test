// src/app/admin/dashboard/vendors/page.tsx
'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import {
  Store,
  MapPin,
  Calendar,
  FileText,
  Loader2,
  Search,
  ExternalLink,
  CheckCircle2,
  ShieldCheck,
  X,
  Eye,
} from 'lucide-react';
import {
  useAdminVendorsQuery,
  useAdminVendorDocumentsQuery,
  useVerifyVendorDocumentMutation,
} from '@/features/Admin/hooks/useAdminManagementQueries';
import { useApprovalMutation } from '@/features/Admin/hooks/useApprovalMutation';
import { DataTable, StatusBadge } from '@/features/Admin/components/DataTable';
import type { Column } from '@/features/Admin/components/DataTable';
import type { PendingVendor } from '@/features/Admin/types';

const STATUS_TABS = [
  { label: 'Pending Approval', value: 'PENDING_APPROVAL' },
  { label: 'Active', value: 'ACTIVE' },
  { label: 'Rejected', value: 'REJECTED' },
  { label: 'Suspended', value: 'SUSPENDED' },
  { label: 'All Vendors', value: '' },
] as const;

export default function AdminVendorsDirectoryPage() {
  const [statusFilter, setStatusFilter] = useState<string>('PENDING_APPROVAL');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [reviewVendorId, setReviewVendorId] = useState<string | null>(null);
  const [actionVendor, setActionVendor] = useState<PendingVendor | null>(null);
  const [actionType, setActionType] = useState<'approve' | 'reject' | null>(null);
  const [commissionRate, setCommissionRate] = useState('0.15');
  const [rejectionReason, setRejectionReason] = useState('');

  const { data, isLoading, refetch } = useAdminVendorsQuery({
    status: statusFilter || undefined,
    search: search || undefined,
    page,
    limit: 20,
  });

  const {
    data: docReview,
    isLoading: loadingDocs,
  } = useAdminVendorDocumentsQuery(reviewVendorId);

  const verifyDocMutation = useVerifyVendorDocumentMutation();
  const { approveVendor, isApprovingVendor, approvingVendorId } =
    useApprovalMutation();

  const vendors = data?.vendors ?? [];
  const totalPages = data?.totalPages ?? 1;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const handleApprove = async (vendor: { id: string }) => {
    await approveVendor({
      id: vendor.id,
      payload: {
        approved: true,
        commissionRate: parseFloat(commissionRate) || 0.15,
      },
    });
    setActionVendor(null);
    setActionType(null);
  };

  const handleReject = async (vendor: { id: string }) => {
    if (!rejectionReason || rejectionReason.length < 5) return;
    await approveVendor({
      id: vendor.id,
      payload: { approved: false, rejectionReason },
    });
    setActionVendor(null);
    setActionType(null);
    setRejectionReason('');
  };

  const columns: Column<PendingVendor>[] = [
    {
      key: 'business',
      label: 'Restaurant',
      render: (v) => (
        <div className="flex items-center gap-3">
          <div className="relative w-9 h-9 rounded-lg bg-zinc-100 flex items-center justify-center shrink-0 overflow-hidden">
            {v.logoUrl ? (
              <Image
                src={v.logoUrl}
                alt=""
                fill
                sizes="36px"
                unoptimized
                className="object-cover"
              />
            ) : (
              <Store size={15} className="text-zinc-400" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-zinc-900 truncate">
              {v.businessName}
            </p>
            <p className="text-xs text-zinc-500 truncate">
              {v.user?.email || v.email || v.user?.phone || v.phone || '—'}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'location',
      label: 'Location',
      hideOnMobile: true,
      render: (v) => (
        <div className="flex items-center gap-1.5">
          <MapPin size={11} className="text-zinc-400 shrink-0" />
          <span className="text-xs text-zinc-600">
            {v.city || 'N/A'}
            {v.region ? `, ${v.region}` : ''}
          </span>
        </div>
      ),
    },
    {
      key: 'submitted',
      label: 'Joined',
      hideOnMobile: true,
      render: (v) => (
        <div className="flex items-center gap-1.5">
          <Calendar size={11} className="text-zinc-400 shrink-0" />
          <span className="text-xs text-zinc-500">
            {new Date(v.createdAt).toLocaleDateString()}
          </span>
        </div>
      ),
    },
    {
      key: 'docs',
      label: 'Documents',
      render: (v) => {
        const docCount = v.documents?.length || 0;
        const verifiedCount =
          v.documents?.filter((d) => Boolean(d.verifiedAt)).length || 0;
        return (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setReviewVendorId(v.id);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold bg-zinc-100 hover:bg-amber-50 hover:text-amber-700 text-zinc-700 rounded-md transition-colors"
          >
            <FileText size={12} />
            {verifiedCount}/{docCount} verified
          </button>
        );
      },
    },
    {
      key: 'status',
      label: 'Status',
      render: (v) => <StatusBadge status={v.status || 'PENDING_APPROVAL'} />,
    },
    {
      key: 'actions',
      label: '',
      className: 'text-right',
      render: (v) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setReviewVendorId(v.id);
            }}
            className="px-2.5 py-1.5 text-[11px] font-semibold bg-zinc-100 text-zinc-700 rounded-lg hover:bg-zinc-200 transition-colors inline-flex items-center gap-1"
          >
            <Eye size={12} />
            Docs
          </button>
          {v.status !== 'ACTIVE' && v.status !== 'APPROVED' && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActionVendor(v);
                setActionType('approve');
                setCommissionRate(v.commissionRate || '0.15');
              }}
              disabled={isApprovingVendor && approvingVendorId === v.id}
              className="px-3 py-1.5 text-[11px] font-semibold bg-emerald-50 text-emerald-700 rounded-lg hover:bg-emerald-100 disabled:opacity-40 transition-colors"
            >
              {isApprovingVendor && approvingVendorId === v.id ? (
                <Loader2 size={12} className="animate-spin" />
              ) : (
                'Approve'
              )}
            </button>
          )}
          {v.status !== 'REJECTED' && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActionVendor(v);
                setActionType('reject');
                setRejectionReason('');
              }}
              className="px-3 py-1.5 text-[11px] font-semibold bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
            >
              Reject
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-zinc-900">
            Restaurants &amp; Document Verification
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Inspect business licenses, ID cards, and brand assets before approving restaurants.
          </p>
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          className="px-3.5 py-2 text-xs font-semibold text-zinc-700 bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 transition-colors self-start sm:self-auto"
        >
          Refresh
        </button>
      </div>

      {/* Filters & Search */}
      <div className="bg-white border border-zinc-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.label}
              type="button"
              onClick={() => {
                setStatusFilter(tab.value);
                setPage(1);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                statusFilter === tab.value
                  ? 'bg-zinc-900 text-white'
                  : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, city, email, phone…"
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-zinc-200 rounded-lg focus:outline-none focus:border-amber-500 text-zinc-800"
            />
          </div>
          <button
            type="submit"
            className="px-3 py-1.5 text-xs font-semibold bg-amber-500 text-white rounded-lg hover:bg-amber-600 transition-colors"
          >
            Search
          </button>
        </form>
      </div>

      {/* Table */}
      <DataTable
        columns={columns}
        data={isLoading ? [] : vendors}
        loading={isLoading}
        emptyMessage="No restaurants match the selected filter."
        keyExtractor={(v) => v.id}
        skeletonCount={5}
        onRowClick={(v) => setReviewVendorId(v.id)}
      />

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-zinc-500">
          <span>
            Page {page} of {totalPages} ({data?.total ?? 0} restaurants)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 font-semibold bg-white border border-zinc-200 rounded-lg disabled:opacity-40 hover:bg-zinc-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 font-semibold bg-white border border-zinc-200 rounded-lg disabled:opacity-40 hover:bg-zinc-50"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Document Review Slide-Over */}
      {reviewVendorId && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/40"
          onClick={() => setReviewVendorId(null)}
        >
          <div
            className="bg-white w-full max-w-lg h-full overflow-y-auto shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between sticky top-0 bg-white z-10">
              <div>
                <h2 className="text-base font-bold text-zinc-900">
                  {docReview?.businessName || 'Restaurant Documents'}
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Verify uploaded compliance documents before approval
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewVendorId(null)}
                className="p-1.5 text-zinc-400 hover:text-zinc-700 rounded-lg hover:bg-zinc-100"
              >
                <X size={18} />
              </button>
            </div>

            {loadingDocs ? (
              <div className="flex-1 flex items-center justify-center py-20">
                <Loader2 size={24} className="animate-spin text-amber-500" />
              </div>
            ) : docReview ? (
              <div className="p-6 space-y-6 flex-1">
                {/* Summary Bar */}
                <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-zinc-500">
                      Account Status
                    </span>
                    <StatusBadge status={docReview.status} />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-zinc-500">
                      Verification State
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-bold ${
                        docReview.documentsVerified
                          ? 'text-emerald-600'
                          : 'text-amber-600'
                      }`}
                    >
                      <ShieldCheck size={14} />
                      {docReview.documentsVerified
                        ? 'All Documents Verified'
                        : 'Verification Pending'}
                    </span>
                  </div>
                  {docReview.user && (
                    <div className="pt-2 border-t border-zinc-200 text-xs text-zinc-600 space-y-0.5">
                      <p className="font-semibold text-zinc-800">
                        Owner:{' '}
                        {[docReview.user.firstName, docReview.user.lastName]
                          .filter(Boolean)
                          .join(' ') || '—'}
                      </p>
                      <p>
                        {docReview.user.email || 'No email'} &bull;{' '}
                        {docReview.user.phone || 'No phone'}
                      </p>
                    </div>
                  )}
                </div>

                {/* Brand Assets */}
                {(docReview.logoUrl || docReview.bannerUrl) && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-2.5">
                      Brand Assets
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {docReview.logoUrl && (
                        <a
                          href={docReview.logoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-zinc-200 rounded-lg hover:border-amber-400 text-zinc-700"
                        >
                          <ExternalLink size={12} />
                          View Logo
                        </a>
                      )}
                      {docReview.bannerUrl && (
                        <a
                          href={docReview.bannerUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-zinc-200 rounded-lg hover:border-amber-400 text-zinc-700"
                        >
                          <ExternalLink size={12} />
                          View Banner
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {/* Uploaded Compliance Documents */}
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-2.5">
                    Uploaded Documents ({docReview.documents.length})
                  </h3>

                  {docReview.documents.length === 0 ? (
                    <div className="border border-dashed border-zinc-200 rounded-xl p-6 text-center text-xs text-zinc-500">
                      No compliance documents uploaded by this restaurant yet.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {docReview.documents.map((doc) => {
                        const isVerified = Boolean(doc.verifiedAt);
                        return (
                          <div
                            key={doc.id}
                            className="border border-zinc-200 rounded-xl p-4 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-semibold text-zinc-900 capitalize">
                                  {doc.documentType.replace(/_/g, ' ')}
                                </p>
                                {isVerified ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold bg-emerald-50 text-emerald-700 rounded-full">
                                    <CheckCircle2 size={11} />
                                    Verified
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-50 text-amber-700 rounded-full">
                                    Unverified
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-zinc-400 mt-0.5">
                                Uploaded{' '}
                                {new Date(doc.createdAt).toLocaleDateString()}
                                {doc.verifiedAt
                                  ? ` · Verified ${new Date(doc.verifiedAt).toLocaleDateString()}`
                                  : ''}
                              </p>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <a
                                href={doc.fileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2.5 py-1.5 text-xs font-semibold bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-lg inline-flex items-center gap-1"
                              >
                                <ExternalLink size={12} />
                                Open
                              </a>
                              {!isVerified && (
                                <button
                                  type="button"
                                  disabled={verifyDocMutation.isPending}
                                  onClick={() =>
                                    verifyDocMutation.mutate({
                                      vendorId: docReview.vendorProfileId,
                                      documentId: doc.id,
                                    })
                                  }
                                  className="px-3 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg disabled:opacity-50"
                                >
                                  Verify
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ) : null}

            {/* Drawer Footer Actions */}
            {docReview && (
              <div className="px-6 py-4 border-t border-zinc-200 bg-zinc-50 flex items-center justify-end gap-2 sticky bottom-0">
                <button
                  type="button"
                  onClick={() => {
                    const matched =
                      vendors.find((v) => v.id === docReview.vendorProfileId) ??
                      ({
                        id: docReview.vendorProfileId,
                        businessName: docReview.businessName,
                      } as PendingVendor);
                    setReviewVendorId(null);
                    setActionVendor(matched);
                    setActionType('reject');
                    setRejectionReason('');
                  }}
                  className="px-4 py-2 text-xs font-bold text-red-600 bg-white border border-red-200 rounded-lg hover:bg-red-50"
                >
                  Reject Restaurant
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const matched =
                      vendors.find((v) => v.id === docReview.vendorProfileId) ??
                      ({
                        id: docReview.vendorProfileId,
                        businessName: docReview.businessName,
                      } as PendingVendor);
                    setReviewVendorId(null);
                    setActionVendor(matched);
                    setActionType('approve');
                  }}
                  className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700"
                >
                  Approve Restaurant
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Approve modal */}
      {actionVendor && actionType === 'approve' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div
            className="bg-white rounded-xl shadow-lg max-w-md w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-zinc-100">
              <h3 className="text-sm font-bold text-zinc-900">
                Approve {actionVendor.businessName}
              </h3>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 block mb-1">
                  Commission Rate
                </label>
                <div className="relative">
                  <input
                    type="number"
                    value={commissionRate}
                    onChange={(e) => setCommissionRate(e.target.value)}
                    step="0.01"
                    min="0"
                    max="1"
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:border-amber-500 text-zinc-700"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-zinc-400">
                    × 100 = %
                  </span>
                </div>
                <p className="text-xs text-zinc-400 mt-1">
                  E.g., 0.15 = 15% platform commission on food subtotal
                </p>
              </div>
            </div>
            <div className="px-5 py-4 border-t border-zinc-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setActionVendor(null);
                  setActionType(null);
                }}
                className="px-4 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-50 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleApprove(actionVendor)}
                disabled={isApprovingVendor}
                className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50 transition-colors flex items-center gap-1.5"
              >
                {isApprovingVendor && <Loader2 size={12} className="animate-spin" />}
                Confirm Approval
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject modal */}
      {actionVendor && actionType === 'reject' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div
            className="bg-white rounded-xl shadow-lg max-w-md w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-zinc-100">
              <h3 className="text-sm font-bold text-zinc-900">
                Reject {actionVendor.businessName}
              </h3>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 block mb-1">
                  Rejection Reason
                </label>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:border-red-400 text-zinc-700 placeholder:text-zinc-400 resize-none"
                  placeholder="Explain why this restaurant is being rejected…"
                />
                {rejectionReason.length > 0 && rejectionReason.length < 5 && (
                  <p className="text-xs text-red-500 mt-1">
                    Reason must be at least 5 characters
                  </p>
                )}
              </div>
            </div>
            <div className="px-5 py-4 border-t border-zinc-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setActionVendor(null);
                  setActionType(null);
                }}
                className="px-4 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-50 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleReject(actionVendor)}
                disabled={isApprovingVendor || rejectionReason.length < 5}
                className="px-4 py-2 text-xs font-bold text-white bg-red-500 rounded-lg hover:bg-red-600 disabled:opacity-50 transition-colors flex items-center gap-1.5"
              >
                {isApprovingVendor && <Loader2 size={12} className="animate-spin" />}
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
