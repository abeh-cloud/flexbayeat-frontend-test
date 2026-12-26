// src/app/admin/dashboard/orders/page.tsx
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Search,
  Calendar,
  Loader2,
  X,
  Store,
  User,
  Bike,
  AlertTriangle,
  Eye,
  Receipt,
  Clock,
} from 'lucide-react';
import {
  useAdminOrdersQuery,
  useAdminOrderDetailQuery,
} from '@/features/Admin/hooks/useAdminManagementQueries';
import { DataTable, StatusBadge } from '@/features/Admin/components/DataTable';
import type { Column } from '@/features/Admin/components/DataTable';
import type { AdminOrderRecord } from '@/features/Admin/types';

const ORDER_STATUS_OPTIONS = [
  '',
  'PENDING',
  'ACCEPTED',
  'PREPARING',
  'READY_FOR_PICKUP',
  'RIDER_ASSIGNED',
  'PICKED_UP',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'DISPUTED',
  'CANCELLED',
  'REJECTED',
] as const;

const PAYMENT_STATUS_OPTIONS = [
  { label: 'All Payments', value: '' },
  { label: 'Paid (Success)', value: 'SUCCESS' },
  { label: 'Pending', value: 'PENDING' },
  { label: 'Failed', value: 'FAILED' },
  { label: 'Refunded', value: 'REFUNDED' },
  { label: 'Partially Refunded', value: 'PARTIALLY_REFUNDED' },
] as const;

export default function AdminOrdersOversightPage() {
  const [status, setStatus] = useState<string>('');
  const [paymentStatus, setPaymentStatus] = useState<string>('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const { data, isLoading, refetch } = useAdminOrdersQuery({
    status: status || undefined,
    paymentStatus: paymentStatus || undefined,
    search: search || undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    page,
    limit: 20,
  });

  const { data: orderDetail, isLoading: loadingDetail } =
    useAdminOrderDetailQuery(selectedOrderId);

  const orders = data?.orders ?? [];
  const totalPages = data?.totalPages ?? 1;
  const statusSummary = data?.statusSummary ?? {};
  const totalPlatformOrders = Object.values(statusSummary).reduce(
    (sum, c) => sum + c,
    0,
  );

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const columns: Column<AdminOrderRecord>[] = [
    {
      key: 'orderNumber',
      label: 'Order',
      render: (o) => (
        <div>
          <p className="text-xs font-bold text-zinc-900 font-mono">
            #{o.orderNumber}
          </p>
          <p className="text-[11px] text-zinc-400 mt-0.5">
            {new Date(o.createdAt).toLocaleString('en-US', {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
        </div>
      ),
    },
    {
      key: 'customer',
      label: 'Customer',
      hideOnMobile: true,
      render: (o) => {
        const u = o.buyerProfile?.user;
        const name = [u?.firstName, u?.lastName].filter(Boolean).join(' ') || 'Guest / Buyer';
        return (
          <div className="min-w-0">
            <p className="text-xs font-semibold text-zinc-800 truncate">{name}</p>
            <p className="text-[11px] text-zinc-500 truncate">
              {u?.phone || u?.email || '—'}
            </p>
          </div>
        );
      },
    },
    {
      key: 'restaurant',
      label: 'Restaurant',
      render: (o) => (
        <div className="min-w-0">
          <p className="text-xs font-semibold text-zinc-800 truncate">
            {o.vendorProfile?.businessName || '—'}
          </p>
          <p className="text-[11px] text-zinc-500 truncate">
            {o.orderItems?.length || 0} item(s)
          </p>
        </div>
      ),
    },
    {
      key: 'rider',
      label: 'Driver',
      hideOnMobile: true,
      render: (o) => {
        const ru = o.riderProfile?.user;
        const riderName = [ru?.firstName, ru?.lastName].filter(Boolean).join(' ');
        return (
          <span className="text-xs text-zinc-600">
            {riderName || o.riderProfile?.vehiclePlate || 'Unassigned'}
          </span>
        );
      },
    },
    {
      key: 'payment',
      label: 'Payment / Escrow',
      hideOnMobile: true,
      render: (o) => (
        <div className="flex flex-col gap-1 items-start">
          <StatusBadge status={o.payment?.status || 'PENDING'} />
          {o.escrow?.status && (
            <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              Escrow: {o.escrow.status}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Order Status',
      render: (o) => (
        <div className="flex items-center gap-1.5">
          <StatusBadge status={o.status} />
          {o.dispute && (
            <AlertTriangle
              size={13}
              className="text-red-500 shrink-0"
              aria-label="Active dispute"
            />
          )}
        </div>
      ),
    },
    {
      key: 'total',
      label: 'Total',
      className: 'text-right',
      render: (o) => (
        <span className="text-xs font-bold text-zinc-900 tabular-nums">
          {Number(o.total).toLocaleString('fr-FR')} XAF
        </span>
      ),
    },
    {
      key: 'action',
      label: '',
      className: 'text-right',
      render: (o) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedOrderId(o.id);
          }}
          className="px-2.5 py-1.5 text-[11px] font-semibold bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-lg inline-flex items-center gap-1"
        >
          <Eye size={12} />
          Inspect
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-zinc-900">
            Full Order Oversight
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Monitor every platform order across customers, restaurants, drivers, escrow, and platform commissions.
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

      {/* Status Summary Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {ORDER_STATUS_OPTIONS.map((st) => {
          const count = st === '' ? totalPlatformOrders : (statusSummary[st] ?? 0);
          const label = st === '' ? 'All Orders' : st.replace(/_/g, ' ');
          return (
            <button
              key={st || 'ALL'}
              type="button"
              onClick={() => {
                setStatus(st);
                setPage(1);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-1.5 capitalize ${
                status === st
                  ? 'bg-zinc-900 text-white'
                  : 'bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50'
              }`}
            >
              <span>{label.toLowerCase()}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold tabular-nums ${
                  status === st
                    ? 'bg-white/20 text-white'
                    : 'bg-zinc-100 text-zinc-600'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white border border-zinc-200 rounded-xl p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <form
          onSubmit={handleSearchSubmit}
          className="flex items-center gap-2 flex-1"
        >
          <div className="relative flex-1 max-w-md">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search order #, restaurant, customer name or phone…"
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-zinc-200 rounded-lg focus:outline-none focus:border-amber-500 text-zinc-800"
            />
          </div>
          <button
            type="submit"
            className="px-3.5 py-1.5 text-xs font-semibold bg-amber-500 text-white rounded-lg hover:bg-amber-600"
          >
            Search
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={paymentStatus}
            onChange={(e) => {
              setPaymentStatus(e.target.value);
              setPage(1);
            }}
            className="text-xs bg-zinc-50 border border-zinc-200 rounded-lg px-2.5 py-1.5 text-zinc-700 focus:outline-none focus:border-amber-500"
          >
            {PAYMENT_STATUS_OPTIONS.map((opt) => (
              <option key={opt.label} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5 text-xs">
            <Calendar size={13} className="text-zinc-400" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="text-xs bg-zinc-50 border border-zinc-200 rounded-lg px-2 py-1.5 text-zinc-700"
            />
            <span className="text-zinc-400">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="text-xs bg-zinc-50 border border-zinc-200 rounded-lg px-2 py-1.5 text-zinc-700"
            />
          </div>

          {(status || paymentStatus || search || startDate || endDate) && (
            <button
              type="button"
              onClick={() => {
                setStatus('');
                setPaymentStatus('');
                setSearch('');
                setSearchInput('');
                setStartDate('');
                setEndDate('');
                setPage(1);
              }}
              className="text-xs font-semibold text-zinc-500 hover:text-zinc-800 underline px-1"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Orders Table */}
      <DataTable
        columns={columns}
        data={isLoading ? [] : orders}
        loading={isLoading}
        emptyMessage="No orders found matching your filters."
        keyExtractor={(o) => o.id}
        skeletonCount={6}
        onRowClick={(o) => setSelectedOrderId(o.id)}
      />

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-zinc-500">
          <span>
            Page {page} of {totalPages} ({data?.total ?? 0} orders)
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

      {/* Full Order Detail + Financial Breakdown Drawer */}
      {selectedOrderId && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/40"
          onClick={() => setSelectedOrderId(null)}
        >
          <div
            className="bg-white w-full max-w-xl h-full overflow-y-auto shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between sticky top-0 bg-white z-10">
              <div>
                <h2 className="text-base font-bold text-zinc-900 font-mono">
                  {orderDetail ? `Order #${orderDetail.orderNumber}` : 'Order Details'}
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Complete lifecycle, escrow state, and financial breakdown
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrderId(null)}
                className="p-1.5 text-zinc-400 hover:text-zinc-700 rounded-lg hover:bg-zinc-100"
              >
                <X size={18} />
              </button>
            </div>

            {loadingDetail ? (
              <div className="flex-1 flex items-center justify-center py-20">
                <Loader2 size={24} className="animate-spin text-amber-500" />
              </div>
            ) : orderDetail ? (
              <div className="p-6 space-y-6 flex-1 text-xs">
                {/* Status Bar */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-zinc-50 border border-zinc-200 rounded-xl p-3.5">
                  <div>
                    <p className="text-[10px] font-bold uppercase text-zinc-400 mb-1">
                      Order
                    </p>
                    <StatusBadge status={orderDetail.status} />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase text-zinc-400 mb-1">
                      Payment
                    </p>
                    <StatusBadge status={orderDetail.payment?.status || 'PENDING'} />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase text-zinc-400 mb-1">
                      Escrow
                    </p>
                    <StatusBadge status={orderDetail.escrow?.status || 'NONE'} />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase text-zinc-400 mb-1">
                      Delivery
                    </p>
                    <StatusBadge status={orderDetail.delivery?.status || 'UNASSIGNED'} />
                  </div>
                </div>

                {/* Dispute Alert */}
                {orderDetail.dispute && (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-red-800 flex items-center gap-1.5">
                        <AlertTriangle size={14} />
                        Dispute Ticket #{orderDetail.dispute.ticketNumber}
                      </p>
                      <p className="text-red-700 mt-0.5">
                        {orderDetail.dispute.issueType.replace(/_/g, ' ')} &bull; Status:{' '}
                        {orderDetail.dispute.status}
                      </p>
                    </div>
                    <Link
                      href="/admin/dashboard/disputes"
                      className="px-3 py-1.5 font-bold bg-red-600 text-white rounded-lg hover:bg-red-700 shrink-0"
                    >
                      Open Disputes
                    </Link>
                  </div>
                )}

                {/* Participants */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="border border-zinc-200 rounded-xl p-3.5 space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1">
                      <User size={11} /> Customer
                    </p>
                    <p className="font-bold text-zinc-900">
                      {[
                        orderDetail.buyerProfile?.user?.firstName,
                        orderDetail.buyerProfile?.user?.lastName,
                      ]
                        .filter(Boolean)
                        .join(' ') || 'Customer'}
                    </p>
                    <p className="text-zinc-500">
                      {orderDetail.buyerProfile?.user?.phone ||
                        orderDetail.buyerProfile?.user?.email ||
                        '—'}
                    </p>
                  </div>

                  <div className="border border-zinc-200 rounded-xl p-3.5 space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1">
                      <Store size={11} /> Restaurant
                    </p>
                    <p className="font-bold text-zinc-900">
                      {orderDetail.vendorProfile?.businessName || '—'}
                    </p>
                    <p className="text-zinc-500">
                      {orderDetail.vendorProfile?.city || '—'}
                    </p>
                  </div>

                  <div className="border border-zinc-200 rounded-xl p-3.5 space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1">
                      <Bike size={11} /> Driver
                    </p>
                    <p className="font-bold text-zinc-900">
                      {[
                        orderDetail.riderProfile?.user?.firstName,
                        orderDetail.riderProfile?.user?.lastName,
                      ]
                        .filter(Boolean)
                        .join(' ') || 'Unassigned'}
                    </p>
                    <p className="text-zinc-500">
                      {orderDetail.riderProfile?.vehiclePlate ||
                        orderDetail.riderProfile?.user?.phone ||
                        '—'}
                    </p>
                  </div>
                </div>

                {/* Delivery Address */}
                {orderDetail.deliveryAddress && (
                  <div className="border border-zinc-200 rounded-xl p-3.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                      Delivery Destination
                    </p>
                    <p className="font-semibold text-zinc-800">
                      {[
                        orderDetail.deliveryAddress.addressLine1,
                        orderDetail.deliveryAddress.city,
                        orderDetail.deliveryAddress.region,
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                    {orderDetail.deliveryAddress.deliveryInstructions && (
                      <p className="text-zinc-500 mt-0.5">
                        Note: {orderDetail.deliveryAddress.deliveryInstructions}
                      </p>
                    )}
                  </div>
                )}

                {/* Order Items */}
                <div>
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 mb-2">
                    Order Items ({orderDetail.orderItems?.length ?? 0})
                  </h3>
                  <div className="border border-zinc-200 rounded-xl divide-y divide-zinc-100">
                    {(orderDetail.orderItems ?? []).map((item, idx) => (
                      <div
                        key={item.id ?? `oi-${idx}`}
                        className="px-4 py-2.5 flex items-center justify-between"
                      >
                        <span className="font-medium text-zinc-800">
                          <span className="text-zinc-400 mr-1.5">
                            ×{item.quantity}
                          </span>
                          {item.menuItemName || 'Menu Item'}
                        </span>
                        <span className="font-semibold text-zinc-900 tabular-nums">
                          {Number(item.totalPrice ?? 0).toLocaleString('fr-FR')} XAF
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Financial Breakdown Card */}
                {orderDetail.financialBreakdown && (
                  <div className="bg-zinc-900 text-white rounded-xl p-5 space-y-2.5">
                    <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
                      <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                        <Receipt size={14} />
                        Financial &amp; Commission Breakdown
                      </span>
                      <span className="text-[11px] text-zinc-400">
                        Commission:{' '}
                        {Math.round(orderDetail.financialBreakdown.commissionRate * 100)}%
                      </span>
                    </div>

                    <div className="space-y-1.5 text-zinc-300">
                      <div className="flex justify-between">
                        <span>Food Subtotal</span>
                        <span className="tabular-nums font-medium text-white">
                          {orderDetail.financialBreakdown.subtotal.toLocaleString('fr-FR')} XAF
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Restaurant Net Earnings</span>
                        <span className="tabular-nums text-zinc-200">
                          {orderDetail.financialBreakdown.vendorNetEarnings.toLocaleString('fr-FR')} XAF
                        </span>
                      </div>
                      <div className="flex justify-between text-emerald-400">
                        <span>Platform Vendor Commission</span>
                        <span className="tabular-nums font-semibold">
                          +{orderDetail.financialBreakdown.vendorCommission.toLocaleString('fr-FR')} XAF
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Delivery Fee (Rider Net: {orderDetail.financialBreakdown.riderNetEarnings.toLocaleString('fr-FR')} XAF)</span>
                        <span className="tabular-nums text-zinc-200">
                          {orderDetail.financialBreakdown.deliveryFee.toLocaleString('fr-FR')} XAF
                        </span>
                      </div>
                      <div className="flex justify-between text-emerald-400">
                        <span>Platform Delivery Commission</span>
                        <span className="tabular-nums font-semibold">
                          +{orderDetail.financialBreakdown.deliveryCommission.toLocaleString('fr-FR')} XAF
                        </span>
                      </div>
                      <div className="flex justify-between text-emerald-400">
                        <span>Platform Service Fee</span>
                        <span className="tabular-nums font-semibold">
                          +{orderDetail.financialBreakdown.serviceFee.toLocaleString('fr-FR')} XAF
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Taxes</span>
                        <span className="tabular-nums">
                          {orderDetail.financialBreakdown.taxes.toLocaleString('fr-FR')} XAF
                        </span>
                      </div>
                      {orderDetail.financialBreakdown.discount > 0 && (
                        <div className="flex justify-between text-amber-300">
                          <span>Discount</span>
                          <span className="tabular-nums">
                            -{orderDetail.financialBreakdown.discount.toLocaleString('fr-FR')} XAF
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="pt-2.5 border-t border-zinc-800 space-y-1.5">
                      <div className="flex justify-between text-sm font-bold">
                        <span>Total Paid by Customer</span>
                        <span className="tabular-nums">
                          {orderDetail.financialBreakdown.totalPaidByCustomer.toLocaleString('fr-FR')} XAF
                        </span>
                      </div>
                      <div className="flex justify-between text-sm font-bold text-emerald-400">
                        <span>Money Made by Platform</span>
                        <span className="tabular-nums">
                          {orderDetail.financialBreakdown.totalPlatformRevenue.toLocaleString('fr-FR')} XAF
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Timeline */}
                {(orderDetail.statusHistory?.length ?? 0) > 0 && (
                  <div>
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 mb-2 flex items-center gap-1">
                      <Clock size={12} /> Status Timeline
                    </h3>
                    <div className="border border-zinc-200 rounded-xl divide-y divide-zinc-100">
                      {orderDetail.statusHistory!.map((entry) => (
                        <div
                          key={entry.id}
                          className="px-4 py-2.5 flex items-center justify-between gap-2"
                        >
                          <div>
                            <p className="font-semibold text-zinc-800">
                              {entry.status.replace(/_/g, ' ')}
                            </p>
                            {entry.note && (
                              <p className="text-zinc-500 mt-0.5">{entry.note}</p>
                            )}
                          </div>
                          <span className="text-[11px] text-zinc-400 shrink-0">
                            {new Date(entry.createdAt).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
