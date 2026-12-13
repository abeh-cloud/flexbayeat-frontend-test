// src/features/Buyer/utils/orderStatus.ts

interface StatusConfig {
  label: string;
  className: string;
}

const STATUS_CONFIG: Record<string, StatusConfig> = {
  PENDING: { label: 'Pending confirmation', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  ACCEPTED: { label: 'Accepted', className: 'bg-blue-50 text-blue-700 border-blue-200' },
  REJECTED: { label: 'Rejected', className: 'bg-red-50 text-red-700 border-red-200' },
  PREPARING: { label: 'Preparing', className: 'bg-purple-50 text-purple-700 border-purple-200' },
  READY: { label: 'Ready for pickup', className: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  READY_FOR_PICKUP: { label: 'Ready for pickup', className: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  RIDER_ASSIGNED: { label: 'Rider assigned', className: 'bg-teal-50 text-teal-700 border-teal-200' },
  PICKED_UP: { label: 'Picked up', className: 'bg-teal-50 text-teal-700 border-teal-200' },
  OUT_FOR_DELIVERY: { label: 'Out for delivery', className: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  DELIVERED: { label: 'Delivered', className: 'bg-green-50 text-green-700 border-green-200' },
  CANCELLED: { label: 'Cancelled', className: 'bg-red-50 text-red-700 border-red-200' },
  DISPUTED: { label: 'Disputed', className: 'bg-orange-50 text-orange-700 border-orange-200' },
};

export function getStatusConfig(status: string): StatusConfig {
  return STATUS_CONFIG[status] ?? { label: status, className: 'bg-neutral-50 text-neutral-700 border-neutral-200' };
}