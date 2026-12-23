"use client";
import React, { useState } from "react";
import {
  ShoppingBag,
  Clock,
  CheckCircle2,
  XCircle,
  ChefHat,
  PackageCheck,
  Loader2,
  RefreshCw,
  AlertCircle,
  User,
} from "lucide-react";
import {
  useActiveOrdersQuery,
  useOrderHistoryQuery,
} from "@/features/vendor/hooks/useOrdersQuery";
import { useOrdersMutation } from "@/features/vendor/hooks/useOrdersMutation";
import { useVendorSocket } from "@/features/vendor/hooks/useVendorSocket";
import { Order, OrderStatus } from "@/features/vendor/types/orders.types";
import { format } from 'date-fns';

// ── Locale helper ────────────────────────────────────────────────────────────
const fmtPrice = (v: string | number): string =>
  Number(v).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

const fmtTime = (iso: string): string => format(new Date(iso), 'MMM d, h:mm a');

const STATUS_CONFIG: Record<
  OrderStatus,
  { label: string; color: string; bg: string; icon: React.ElementType }
> = {
  PENDING: { label: "New", color: "text-amber-700", bg: "bg-amber-50", icon: Clock },
  ACCEPTED: { label: "Accepted", color: "text-blue-700", bg: "bg-blue-50", icon: CheckCircle2 },
  REJECTED: { label: "Rejected", color: "text-red-600", bg: "bg-red-50", icon: XCircle },
  PREPARING: { label: "Preparing", color: "text-purple-700", bg: "bg-purple-50", icon: ChefHat },
  READY_FOR_PICKUP: { label: "Ready", color: "text-cyan-700", bg: "bg-cyan-50", icon: PackageCheck },
  RIDER_ASSIGNED: { label: "Rider Assigned", color: "text-teal-700", bg: "bg-teal-50", icon: User },
  PICKED_UP: { label: "Picked Up", color: "text-teal-700", bg: "bg-teal-50", icon: ShoppingBag },
  OUT_FOR_DELIVERY: { label: "En Route", color: "text-teal-700", bg: "bg-teal-50", icon: ShoppingBag },
  DELIVERED: { label: "Delivered", color: "text-emerald-700", bg: "bg-emerald-50", icon: CheckCircle2 },
  CANCELLED: { label: "Cancelled", color: "text-stone-500", bg: "bg-stone-50", icon: XCircle },
  DISPUTED: { label: "Disputed", color: "text-red-600", bg: "bg-red-50", icon: AlertCircle },
};

function StatusBadge({ status }: { status: OrderStatus }) {
  const config = STATUS_CONFIG[status] ?? { label: status, color: "text-stone-600", bg: "bg-stone-100", icon: AlertCircle };
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full ${config.bg} ${config.color}`}>
      <config.icon size={14} />
      <span>{config.label}</span>
    </span>
  );
}

const OrderCard = ({ order, onAccept, onReject, onUpdateStatus, isAccepting, isRejecting, isUpdatingStatus }: {
  order: Order;
  onAccept: (id: string, prepMin?: number) => void;
  onReject: (id: string, reason: string) => void;
  onUpdateStatus: (id: string, status: OrderStatus) => void;
  isAccepting: boolean; isRejecting: boolean; isUpdatingStatus: boolean;
}) => {
  const [showAccept, setShowAccept] = useState(false);
  const [showReject, setShowReject] = useState(false);
  const isLoading = isAccepting || isRejecting || isUpdatingStatus;
  const customerName = order.buyerProfile?.user
    ? [order.buyerProfile.user.firstName, order.buyerProfile.user.lastName]
        .filter(Boolean)
        .join(' ')
    : null;

  const handleAccept = (prepMin?: number) => {
    onAccept(order.id, prepMin);
    setShowAccept(false);
  };
  const handleReject = (reason: string) => {
    if (!reason.trim()) return;
    onReject(order.id, reason);
    setShowReject(false);
  };

  const renderActionButtons = () => {
    if (showAccept) return <AcceptForm onAccept={handleAccept} onCancel={() => setShowAccept(false)} isLoading={isAccepting} />;
    if (showReject) return <RejectForm onReject={handleReject} onCancel={() => setShowReject(false)} isLoading={isRejecting} />;

    switch (order.status) {
      case 'PENDING':
        return (
          <div className="flex items-center gap-3">
            <button onClick={() => setShowAccept(true)} className="flex-1 bg-green-500 text-white font-bold py-2.5 rounded-lg hover:bg-green-600 transition-all flex items-center justify-center gap-2">
              <CheckCircle2 size={16}/> Accept
            </button>
            <button onClick={() => setShowReject(true)} className="flex-1 bg-red-500 text-white font-bold py-2.5 rounded-lg hover:bg-red-600 transition-all flex items-center justify-center gap-2">
              <XCircle size={16}/> Reject
            </button>
          </div>
        );
      case 'ACCEPTED':
        return (
          <button onClick={() => onUpdateStatus(order.id, 'PREPARING')} disabled={isLoading} className="w-full bg-blue-500 text-white font-bold py-3 rounded-lg hover:bg-blue-600 transition-all flex items-center justify-center gap-2 disabled:bg-stone-300">
            {isLoading ? <Loader2 className="animate-spin" /> : <ChefHat size={16}/>}
            Start Preparing
          </button>
        );
      case 'PREPARING':
        return (
          <button onClick={() => onUpdateStatus(order.id, 'READY_FOR_PICKUP')} disabled={isLoading} className="w-full bg-purple-500 text-white font-bold py-3 rounded-lg hover:bg-purple-600 transition-all flex items-center justify-center gap-2 disabled:bg-stone-300">
            {isLoading ? <Loader2 className="animate-spin" /> : <PackageCheck size={16}/>}
            Ready for Pickup
          </button>
        );
      default:
        return null;
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-stone-200/80 flex flex-col">
      {/* Header: order number + time + status */}
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <div className="flex items-center gap-3 min-w-0">
          <p className="text-sm font-black text-stone-800 whitespace-nowrap">
            #{order.orderNumber.slice(-6)}
          </p>
          <span className="text-[11px] text-stone-400 whitespace-nowrap">
            {fmtTime(order.createdAt)}
          </span>
        </div>
        <StatusBadge status={order.status} />
      </div>

      {/* Order items list — compact */}
      <div className="px-5 pb-4 space-y-1.5">
        {order.orderItems.map((item) => (
          <div key={item.id} className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs font-bold text-stone-500 tabular-nums shrink-0">
                {item.quantity}x
              </span>
              <span className="text-stone-700 truncate">
                {item.menuItemName}
              </span>
            </div>
            <span className="text-sm font-semibold text-stone-800 tabular-nums shrink-0 ml-3">
              {fmtPrice(item.unitPrice)} XAF
            </span>
          </div>
        ))}
        {order.specialInstructions && (
          <div className="mt-2 pt-2 border-t border-stone-100">
            <p className="text-xs text-stone-500 italic leading-relaxed">
              &ldquo;{order.specialInstructions}&rdquo;
            </p>
          </div>
        )}
      </div>

      {/* Footer: total + actions */}
      <div className="border-t border-stone-100 px-5 py-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-stone-400">
            {customerName && (
              <>
                <User size={12} />
                <span>{customerName}</span>
              </>
            )}
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-[11px] text-stone-400 font-medium uppercase tracking-wider">Total</span>
            <span className="text-base font-black text-stone-800 tabular-nums">{fmtPrice(order.total)} XAF</span>
          </div>
        </div>
        <div>
          {renderActionButtons()}
        </div>
      </div>
    </div>
  );
};

const AcceptForm = ({ onAccept, onCancel, isLoading }: { onAccept: (p?:number)=>void, onCancel:()=>void, isLoading:boolean }) => {
  const [prepMin, setPrepMin] = useState('');
  const handleSubmit = () => onAccept(Number(prepMin) || undefined);
  return (
    <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-3">
      <input
        type="number"
        min="1"
        value={prepMin}
        onChange={e => setPrepMin(e.target.value)}
        placeholder="Est. preparation time (minutes)"
        className="w-full border border-stone-300 rounded-lg px-6 py-2 bg-white"
      />
      <div className="flex gap-3">
        <button type="submit" disabled={isLoading || !prepMin.trim()} onClick={handleSubmit} className="flex-1 bg-green-500 text-white font-bold py-2 rounded-lg hover:bg-green-600 flex items-center justify-center gap-2 disabled:bg-stone-300">
          {isLoading ? <Loader2 className="animate-spin" /> : <CheckCircle2 size={16}/>} Confirm
        </button>
        <button type="button" onClick={onCancel} className="flex-1 bg-stone-200 text-stone-700 font-bold py-2 rounded-lg hover:bg-stone-300">Cancel</button>
      </div>
    </form>
  );
};
const RejectForm = ({ onReject, onCancel, isLoading }: { onReject: (r:string)=>void, onCancel:()=>void, isLoading:boolean }) => {
  const [reason, setReason] = useState('');
  return (
    <div className="space-y-3">
      <input value={reason} onChange={e => setReason(e.target.value)} placeholder="Reason for rejection" className="w-full border border-stone-300 rounded-lg px-6 py-4 bg-white " />
      <div className="flex gap-3">
        <button onClick={() => onReject(reason)} disabled={isLoading || !reason.trim()} className="flex-1 bg-red-500 text-white font-bold py-2 rounded-lg hover:bg-red-600 flex items-center justify-center gap-2 disabled:bg-stone-300">
          {isLoading ? <Loader2 className="animate-spin" /> : <XCircle size={16}/>} Confirm
        </button>
        <button onClick={onCancel} className="flex-1 bg-stone-200 text-stone-700 font-bold py-2 rounded-lg hover:bg-stone-300">Cancel</button>
      </div>
    </div>
  );
};


const HistoryRow = ({ order }: { order: Order }) => {
  const customerName = order.buyerProfile?.user
    ? [order.buyerProfile.user.firstName, order.buyerProfile.user.lastName]
        .filter(Boolean)
        .join(' ')
    : '—';
  return (
    <div className="grid grid-cols-5 items-center gap-4 py-3 px-5 bg-white rounded-lg border border-stone-200/80 hover:shadow-sm hover:border-stone-300 transition-all">
      <p className="font-semibold text-stone-700">#{order.orderNumber.slice(-6)}</p>
      <p className="text-stone-500">{fmtTime(order.createdAt)}</p>
      <p className="text-stone-600 font-semibold truncate">{customerName}</p>
      <StatusBadge status={order.status} />
      <p className="font-bold text-stone-800 text-right tabular-nums">{fmtPrice(order.total)} XAF</p>
    </div>
  );
};

const EmptyState = ({ tab }: { tab: Tab }) => (
  <div className="text-center py-20 lg:py-32 rounded-xl bg-stone-50 border-2 border-dashed border-stone-200">
    <ShoppingBag size={32} className="mx-auto text-stone-300"/>
    <h3 className="mt-4 text-lg font-semibold text-stone-700">No {tab} orders</h3>
    <p className="mt-1 text-sm text-stone-500">
      {tab === 'active' ? 'New orders will appear here as they come in.' : 'Completed or cancelled orders will be shown here.'}
    </p>
  </div>
);

type Tab = "active" | "history";

export default function VendorOrdersPage() {
  useVendorSocket();
  const [activeTab, setActiveTab] = useState<Tab>("active");
  const { activeOrders, isLoadingActiveOrders, refetchActiveOrders } = useActiveOrdersQuery();
  const { orderHistory, isLoadingHistory } = useOrderHistoryQuery();
  const { acceptOrder, isAccepting, acceptingId, rejectOrder, isRejecting, rejectingId, updateOrderStatus, isUpdatingStatus, updatingStatusId } = useOrdersMutation();

  const handleAccept = (id: string, prepMin?: number) => {
    acceptOrder({ id, payload: { estimatedPrepMin: prepMin } });
  };
  const handleReject = (id: string, reason: string) => {
    rejectOrder({ id, payload: { reason } });
  };
  const handleUpdateStatus = (id: string, status: OrderStatus) => {
    updateOrderStatus({ id, payload: { status } });
  };

  const pendingCount = activeOrders.filter(o => o.status === 'PENDING').length;

  return (
    <div className="p-6 lg:p-8 bg-stone-50 min-h-full">
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-stone-800">Orders</h1>
          <p className="text-stone-500 mt-1">Manage incoming and past orders.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-white rounded-lg p-1 border border-stone-200/80 shadow-sm">
            {(["active", "history"] as Tab[]).map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)} className={`px-4 py-2 text-sm font-bold rounded-md transition-colors capitalize flex items-center gap-2 ${activeTab === tab ? "bg-amber-500 text-white" : "text-stone-600 hover:bg-stone-100"}`}>
                {tab}
                {tab === 'active' && pendingCount > 0 && <span className="bg-red-500 text-white text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">{pendingCount}</span>}
              </button>
            ))}
          </div>
          <button onClick={() => refetchActiveOrders()} className="p-3 bg-white rounded-lg border border-stone-200/80 shadow-sm text-stone-600 hover:bg-stone-100 hover:text-amber-600 transition-colors">
            <RefreshCw size={18} />
          </button>
        </div>
      </div>

      <div>
        {activeTab === 'active' && (
          <>
            {isLoadingActiveOrders && <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">{[...Array(3)].map((_, i) => <div key={i} className="h-96 bg-white rounded-xl shadow-sm animate-pulse" />)}</div>}
            {!isLoadingActiveOrders && activeOrders.length === 0 && <EmptyState tab="active" />}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {activeOrders.map(order => (
                <OrderCard key={order.id} order={order} 
                  onAccept={handleAccept} onReject={handleReject} onUpdateStatus={handleUpdateStatus}
                  isAccepting={isAccepting && acceptingId === order.id}
                  isRejecting={isRejecting && rejectingId === order.id}
                  isUpdatingStatus={isUpdatingStatus && updatingStatusId === order.id}
                />
              ))}
            </div>
          </>
        )}
        {activeTab === 'history' && (
          <div className="space-y-3">
             {isLoadingHistory && <div className="space-y-3">{[...Array(5)].map((_, i) => <div key={i} className="h-16 bg-white rounded-lg shadow-sm animate-pulse" />)}</div>}
            {!isLoadingHistory && orderHistory.length === 0 && <EmptyState tab="history" />}
             <div className="hidden md:grid grid-cols-5 items-center gap-4 py-2 px-5 text-xs font-bold uppercase text-stone-500">
                <span>Order ID</span>
                <span>Date</span>
                <span>Customer</span>
                <span>Status</span>
                <span className="text-right">Amount</span>
            </div>
            {orderHistory.map(order => <HistoryRow key={order.id} order={order} />)}
          </div>
        )}
      </div>
    </div>
  );
}
