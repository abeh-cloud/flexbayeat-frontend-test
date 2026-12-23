// src/app/admin/dashboard/riders/page.tsx
'use client';

import React, { useState } from 'react';
import {
  Bike,
  Calendar,
  FileText,
  Loader2,
  Hash,
  Search,
  ExternalLink,
  Eye,
  X,
} from 'lucide-react';
import {
  useAdminRidersQuery,
  useAdminRiderDocumentsQuery,
} from '@/features/Admin/hooks/useAdminManagementQueries';
import { useApprovalMutation } from '@/features/Admin/hooks/useApprovalMutation';
import { DataTable, StatusBadge } from '@/features/Admin/components/DataTable';
import type { Column } from '@/features/Admin/components/DataTable';
import type { PendingRider } from '@/features/Admin/types';

const STATUS_TABS = [
  { label: 'Pending Verification', value: 'PENDING_VERIFICATION' },
  { label: 'Active', value: 'ACTIVE' },
  { label: 'Inactive', value: 'INACTIVE' },
  { label: 'Rejected', value: 'REJECTED' },
  { label: 'Suspended', value: 'SUSPENDED' },
  { label: 'All Riders', value: '' },
] as const;

export default function AdminRidersDirectoryPage() {
  const [statusFilter, setStatusFilter] = useState<string>('PENDING_VERIFICATION');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [reviewRiderId, setReviewRiderId] = useState<string | null>(null);
  const [actionRider, setActionRider] = useState<PendingRider | null>(null);
  const [actionType, setActionType] = useState<'approve' | 'reject' | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const { data, isLoading, isError, error, refetch } = useAdminRidersQuery({
    status: statusFilter || undefined,
    search: search || undefined,
    page,
    limit: 20,
  });

  const { data: docReview, isLoading: loadingDocs } =
    useAdminRiderDocumentsQuery(reviewRiderId);

  const { approveRider, isApprovingRider, approvingRiderId } =
    useApprovalMutation();

  const riders = data?.riders ?? [];
  const totalPages = data?.totalPages ?? 1;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const handleApprove = async (rider: { id: string }) => {
    await approveRider({ id: rider.id, payload: { approved: true } });
    setActionRider(null);
    setActionType(null);
  };

  const handleReject = async (rider: { id: string }) => {
    if (!rejectionReason || rejectionReason.length < 5) return;
    await approveRider({
      id: rider.id,
      payload: { approved: false, rejectionReason },
    });
    setActionRider(null);
    setActionType(null);
    setRejectionReason('');
  };

  const getRiderDisplayName = (r: PendingRider) => {
    const full = [r.user?.firstName, r.user?.lastName].filter(Boolean).join(' ');
    return full || `Rider ${r.userId?.slice(0, 8) || '—'}`;
  };

  const columns: Column<PendingRider>[] = [
    {
      key: 'rider',
      label: 'Driver',
      render: (r) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-zinc-100 flex items-center justify-center shrink-0">
            <span className="text-xs font-bold text-zinc-600">
              {(r.user?.firstName?.[0] ?? r.userId?.slice(0, 2) ?? 'R').toUpperCase()}
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-zinc-900 truncate">
              {getRiderDisplayName(r)}
            </p>
            <p className="text-xs text-zinc-500 truncate">
              {r.user?.phone || r.user?.email || '—'}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'vehicle',
      label: 'Vehicle',
      hideOnMobile: true,
      render: (r) => (
        <div className="text-xs text-zinc-600">
          <div className="flex items-center gap-1.5 font-medium text-zinc-800 capitalize">
            <Bike size={12} className="text-zinc-400" />
            {r.vehicleType?.toLowerCase()} {r.vehicleModel ? `· ${r.vehicleModel}` : ''}
          </div>
          <div className="flex items-center gap-1 text-zinc-500 mt-0.5">
            <Hash size={10} />
            {r.vehiclePlate || '—'}
          </div>
        </div>
      ),
    },
    {
      key: 'submitted',
      label: 'Joined',
      hideOnMobile: true,
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <Calendar size={11} className="text-zinc-400 shrink-0" />
          <span className="text-xs text-zinc-500">
            {new Date(r.createdAt).toLocaleDateString()}
          </span>
        </div>
      ),
    },
    {
      key: 'docs',
      label: 'Documents',
      render: (r) => {
        const docsCount =
          r.documents?.length ??
          [r.nationalIdUrl ?? r.nationalId, r.licenseUrl ?? r.license].filter(Boolean)
            .length;
        return (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setReviewRiderId(r.id);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold bg-zinc-100 hover:bg-amber-50 hover:text-amber-700 text-zinc-700 rounded-md transition-colors"
          >
            <FileText size={12} />
            {docsCount} file{docsCount !== 1 ? 's' : ''}
          </button>
        );
      },
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) => <StatusBadge status={r.status || 'PENDING_VERIFICATION'} />,
    },
    {
      key: 'actions',
      label: '',
      className: 'text-right',
      render: (r) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setReviewRiderId(r.id);
            }}
            className="px-2.5 py-1.5 text-[11px] font-semibold bg-zinc-100 text-zinc-700 rounded-lg hover:bg-zinc-200 transition-colors inline-flex items-center gap-1"
          >
            <Eye size={12} />
            Docs
          </button>
          {r.status !== 'ACTIVE' && r.status !== 'APPROVED' && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActionRider(r);
                setActionType('approve');
              }}
              disabled={isApprovingRider && approvingRiderId === r.id}
              className="px-3 py-1.5 text-[11px] font-semibold bg-emerald-50 text-emerald-700 rounded-lg hover:bg-emerald-100 disabled:opacity-40 transition-colors"
            >
              {isApprovingRider && approvingRiderId === r.id ? (
                <Loader2 size={12} className="animate-spin" />
              ) : (
                'Approve'
              )}
            </button>
          )}
          {r.status !== 'REJECTED' && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActionRider(r);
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
            Drivers &amp; Document Review
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Inspect National ID cards, driver licenses, and vehicle details for delivery riders.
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

      {/* Filter & Search Bar */}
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
              placeholder="Search name, plate, phone, email…"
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

      {isError && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-5 py-4">
          <p className="text-sm font-bold text-red-700">Failed to load riders</p>
          <p className="text-xs text-red-600 mt-0.5">{error?.message}</p>
        </div>
      )}

      <DataTable
        columns={columns}
        data={isLoading ? [] : riders}
        loading={isLoading}
        emptyMessage="No drivers match the selected filter."
        keyExtractor={(r) => r.id}
        skeletonCount={5}
        onRowClick={(r) => setReviewRiderId(r.id)}
      />

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-zinc-500">
          <span>
            Page {page} of {totalPages} ({data?.total ?? 0} drivers)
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

      {/* Rider Document Review Drawer */}
      {reviewRiderId && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/40"
          onClick={() => setReviewRiderId(null)}
        >
          <div
            className="bg-white w-full max-w-lg h-full overflow-y-auto shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between sticky top-0 bg-white z-10">
              <div>
                <h2 className="text-base font-bold text-zinc-900">
                  Driver Identity &amp; License Review
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Verify National ID and Driver License before activating rider
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewRiderId(null)}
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
                {/* Rider Details */}
                <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-zinc-500">Status</span>
                    <StatusBadge status={docReview.status} />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-zinc-500">Driver Name</span>
                    <span className="font-bold text-zinc-900">
                      {[docReview.user?.firstName, docReview.user?.lastName]
                        .filter(Boolean)
                        .join(' ') || '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-zinc-500">Contact</span>
                    <span className="text-zinc-700">
                      {docReview.user?.phone || docReview.user?.email || '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-zinc-500">Vehicle</span>
                    <span className="text-zinc-800 font-medium capitalize">
                      {docReview.vehicleType?.toLowerCase()}{' '}
                      {docReview.vehicleModel ? `· ${docReview.vehicleModel}` : ''} (
                      {docReview.vehiclePlate || 'No plate'})
                    </span>
                  </div>
                </div>

                {/* Documents List */}
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-3">
                    Submitted Documents ({docReview.documents.length})
                  </h3>

                  {docReview.documents.length === 0 ? (
                    <div className="border border-dashed border-zinc-200 rounded-xl p-6 text-center text-xs text-zinc-500">
                      No National ID or Driver License files uploaded yet.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {docReview.documents.map((doc) => (
                        <div
                          key={`${doc.documentType}-${doc.fileUrl}`}
                          className="border border-zinc-200 rounded-xl p-4 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-lg bg-amber-50 flex items-center justify-center shrink-0">
                              <FileText size={15} className="text-amber-600" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-zinc-900 capitalize">
                                {doc.documentType.replace(/_/g, ' ')}
                              </p>
                              <p className="text-xs text-zinc-400 truncate">
                                Official identification upload
                              </p>
                            </div>
                          </div>

                          <a
                            href={doc.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 text-xs font-semibold bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg inline-flex items-center gap-1.5 shrink-0"
                          >
                            <ExternalLink size={12} />
                            Inspect File
                          </a>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : null}

            {/* Drawer Footer */}
            {docReview && (
              <div className="px-6 py-4 border-t border-zinc-200 bg-zinc-50 flex items-center justify-end gap-2 sticky bottom-0">
                <button
                  type="button"
                  onClick={() => {
                    const matched =
                      riders.find((r) => r.id === docReview.riderProfileId) ??
                      ({
                        id: docReview.riderProfileId,
                        vehiclePlate: docReview.vehiclePlate,
                        vehicleType: docReview.vehicleType,
                      } as PendingRider);
                    setReviewRiderId(null);
                    setActionRider(matched);
                    setActionType('reject');
                    setRejectionReason('');
                  }}
                  className="px-4 py-2 text-xs font-bold text-red-600 bg-white border border-red-200 rounded-lg hover:bg-red-50"
                >
                  Reject Driver
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const matched =
                      riders.find((r) => r.id === docReview.riderProfileId) ??
                      ({
                        id: docReview.riderProfileId,
                        vehiclePlate: docReview.vehiclePlate,
                        vehicleType: docReview.vehicleType,
                      } as PendingRider);
                    setReviewRiderId(null);
                    setActionRider(matched);
                    setActionType('approve');
                  }}
                  className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700"
                >
                  Approve Driver
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Approve modal */}
      {actionRider && actionType === 'approve' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div
            className="bg-white rounded-xl shadow-lg max-w-md w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-zinc-100">
              <h3 className="text-sm font-bold text-zinc-900">Approve Driver</h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                {actionRider.vehiclePlate} &middot;{' '}
                {actionRider.vehicleType?.toLowerCase()}
              </p>
            </div>
            <div className="p-5 text-sm text-zinc-700">
              <p>
                This driver will be activated and can start accepting deliveries
                immediately.
              </p>
            </div>
            <div className="px-5 py-4 border-t border-zinc-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setActionRider(null);
                  setActionType(null);
                }}
                className="px-4 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-50 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleApprove(actionRider)}
                disabled={isApprovingRider}
                className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50 transition-colors flex items-center gap-1.5"
              >
                {isApprovingRider && <Loader2 size={12} className="animate-spin" />}
                Confirm Approval
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject modal */}
      {actionRider && actionType === 'reject' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div
            className="bg-white rounded-xl shadow-lg max-w-md w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-zinc-100">
              <h3 className="text-sm font-bold text-zinc-900">Reject Driver</h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                {actionRider.vehiclePlate} &middot;{' '}
                {actionRider.vehicleType?.toLowerCase()}
              </p>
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
                  placeholder="Explain why this driver is being rejected…"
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
                  setActionRider(null);
                  setActionType(null);
                }}
                className="px-4 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-50 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleReject(actionRider)}
                disabled={isApprovingRider || rejectionReason.length < 5}
                className="px-4 py-2 text-xs font-bold text-white bg-red-500 rounded-lg hover:bg-red-600 disabled:opacity-50 transition-colors flex items-center gap-1.5"
              >
                {isApprovingRider && <Loader2 size={12} className="animate-spin" />}
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
