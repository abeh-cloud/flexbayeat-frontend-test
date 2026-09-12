// src/features/Rider/types.ts

export type VehicleType = 'BICYCLE' | 'MOTORCYCLE' | 'CAR' | 'VAN';

export type RiderStatus =
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'SUSPENDED'
  | 'ACTIVE'
  | 'INACTIVE';


// ── Profile ──────────────────────────────────────────────────────────────────
export interface RiderProfile {
  id?: string;
  userId?: string;
  status?: RiderStatus;
  deliveries: [];
  user?: {
    id?: string;
    firstName?: string;
    lastName?: string;
    email?: string;
    avatarUrl?: string | null;
  };
  nationalIdUrl?: string | null;
  licenseUrl?: string | null;
  vehicleType?: VehicleType;
  vehiclePlate?: string;
  vehicleNumber?: string;       // from spec DTO
  vehicleModel?: string;
  phoneNumber?: string;
  licenseNumber?: string;
  isAvailable?: boolean;
  backgroundCheckDone?: boolean;
  isLocationEnabled?: boolean;
  currentLatitude?: number | null;
  currentLongitude?: number | null;
  lastLocationAt?: string;
  averageRating?: string;
  totalReviews?: number;
  totalDeliveries?: number;
  completionRate?: string;
  rejectionReason?: string | null;
  suspensionReason?: string | null;
  createdAt?: string;
  updatedAt?: string;
  wallet?: RiderWallet;
}

export interface RiderWallet {
  id?: string;
  riderProfileId?: string;
  balance?: string;
  currency?: string;
  totalEarned?: string;
  totalPaidOut?: string;
}

export interface RiderProfilePayload {
  vehicleType?: VehicleType;
  vehicleNumber?: string;
  vehiclePlate?: string;
  vehicleModel?: string;
  licenseNumber?: string;
  phoneNumber?: string;
  nationalId?: File;
  license?: File;
}

export interface UpdateRiderProfilePayload {
  vehicleType?: VehicleType;
  phoneNumber?: string;
  status?: RiderStatus;
}

// ── Location ─────────────────────────────────────────────────────────────────
export interface RiderLocationPayload {
  latitude: number;
  longitude: number;
  accuracy?: number;
  speed?: number;
  heading?: number;
  isBackground?: boolean;
}

export interface RiderCurrentLocation {
  id?: string;
  riderProfileId?: string;
  latitude?: number;
  longitude?: number;
  accuracy?: number;
  speed?: number;
  heading?: number;
  timestamp?: string;
  updatedAt?: string;
}

// ── Delivery ─────────────────────────────────────────────────────────────────
export type DeliveryStatus =
  | 'PENDING'
  | 'ASSIGNED'
  | 'PICKED_UP'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'FAILED'
  | 'RETURNED';

export interface VendorInfo {
  id?: string;
  businessName?: string;
  name?: string;               // spec fallback
  addressLine1?: string;
  address?: string;            // spec fallback
  city?: string;
  latitude?: number;
  longitude?: number;
  phone?: string | null;
  logoUrl?: string;
}

export interface DeliveryAddressInfo {
  id?: string;
  addressLine1?: string;
  street?: string;             // spec fallback
  addressLine2?: string;
  city?: string;
  region?: string;
  country?: string;
  latitude?: number;
  longitude?: number;
  deliveryInstructions?: string;
}

export interface BuyerProfileInfo {
  id?: string;
  user?: {
    firstName?: string;
    lastName?: string;
    phone?: string | null;
  };
}

export interface OrderItemInfo {
  id?: string;
  menuItemName?: string;
  variantName?: string | null;
  quantity?: number;
  unitPrice?: string;
  totalPrice?: string;
  notes?: string;
}

export interface EstimatedEarnings {
  base?: number;
  bonus?: number;
  commission?: number;
  netEarning?: number;
}

export interface DeliveryTask {
  id?: string;
  orderId?: string;
  riderProfileId?: string;
  status?: DeliveryStatus;
  // Rider earnings (flat on the delivery — what the rider is paid)
  deliveryFee?: string;
  riderPayout?: string;
  deliveryCommission?: string;
  peakMultiplier?: string;
  // Geometry / timing
  pickupLatitude?: number | null;
  pickupLongitude?: number | null;
  dropLatitude?: number | null;
  dropLongitude?: number | null;
  distanceKm?: string | null;
  estimatedMinutes?: number | null;
  actualMinutes?: number | null;
  // OTP + proof of completion
  deliveryOtp?: string | null;
  deliveryOtpVerified?: boolean;
  pickupPhotoUrl?: string | null;
  deliveryPhotoUrl?: string | null;
  // Timeline
  assignedAt?: string;
  pickedUpAt?: string | null;
  deliveredAt?: string | null;
  failedAt?: string | null;
  failureReason?: string | null;
  incidentReport?: string | null;
  routePolyline?: string | null;
  createdAt?: string;
  updatedAt?: string;
  // Nested order — real API shape
  order?: {
    id?: string;
    orderNumber?: string;
    subtotal?: string;
    deliveryFee?: string;
    serviceFee?: string;
    taxes?: string;
    discount?: string;
    total?: string;
    specialInstructions?: string | null;
    estimatedPrepMin?: number | null;
    estimatedDeliveryMin?: number | null;
    status?: string;
    vendorProfile?: VendorInfo;
    buyerProfile?: BuyerProfileInfo;
    deliveryAddress?: DeliveryAddressInfo;
    orderItems?: OrderItemInfo[];
  };
  // Legacy flat fallbacks — keep for safe navigation on older payloads
  vendor?: VendorInfo;
  vendorProfile?: VendorInfo;
  deliveryAddress?: DeliveryAddressInfo;
  buyerProfile?: BuyerProfileInfo;
  orderItems?: OrderItemInfo[];
  orderNumber?: string;
  subtotal?: string;
  total?: string;
  specialInstructions?: string | null;
  estimatedDistanceKm?: number;
  earnings?: number;            // spec fallback
  estimatedEarnings?: EstimatedEarnings;
}

// ── DTOs ─────────────────────────────────────────────────────────────────────
export interface AcceptDeliveryDto {
  deliveryId: string;
}

export interface DeclineDeliveryDto {
  reason?: string;
  deliveryId?: string;
}

export interface ConfirmPickupDto {
  note?: string;
  photo?: File;
}

export interface ConfirmDeliveryDto {
  otp: string;
  note?: string;
  photo?: File;
  latitude?: number;
  longitude?: number;
}

export interface UpdateDeliveryStatusDto {
  status: DeliveryStatus;
  note?: string;
  latitude?: number;
  longitude?: number;
}

export interface DeliveryActionResponse {
  success?: boolean;
  deliveryId?: string;
  status?: string;
  pickedUpAt?: string;
  deliveredAt?: string;
}

// ── Earnings ──────────────────────────────────────────────────────────────────
export interface EarningsSummary {
  totalEarnings?: number;
  totalBaseFees?: number;
  totalBonuses?: number;
  totalTips?: number;
  totalDeliveries?: number;
  availableBalance?: string;
}

export interface EarningsEntry {
  id?: string;
  deliveryId?: string;
  amount?: string;
  status?: 'PENDING' | 'SETTLED' | 'CANCELLED';
  type?: 'DELIVERY_FEE' | 'BONUS' | 'TIP' | 'WITHDRAWAL';
  description?: string;
  createdAt?: string;
  settledAt?: string;
}

// ── Payouts ───────────────────────────────────────────────────────────────────
export interface Payout {
  id?: string;
  amount?: string;
  status?: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  paymentMethod?: string;
  reference?: string;
  note?: string;
  requestedAt?: string;
  completedAt?: string;
}

export interface RequestPayoutPayload {
  amount: number;
  paymentMethod?: string;
  note?: string;
}

// ── Demand Heatmap ────────────────────────────────────────────────────────────
export interface HeatmapCell {
  lat: number;
  lng: number;
  count: number;
  demandLevel: 1 | 2 | 3 | 4;
}

export interface DemandHeatmapResponse {
  cells: HeatmapCell[];
  center: { latitude: number; longitude: number };
  radiusKm: number;
  gridResolution: number;
}

// ── Issues ────────────────────────────────────────────────────────────────────
export interface ReportIssuePayload {
  issueType: 'WRONG_ADDRESS' | 'MISSING_ITEMS' | 'DAMAGED_ITEMS' | 'CUSTOMER_UNAVAILABLE' | 'OTHER';
  description: string;
  attachments?: string[];
}

// ── Socket events ────────────────────────────────────────────────────────────
export type RiderSocketEvent =
  | 'delivery.accepted'
  | 'delivery.declined'
  | 'delivery.status.updated'
  | 'delivery.completed'
  | 'delivery.picked_up'
  | 'escrow.release'
  | 'rider.location.updated';

export interface DeliveryAcceptedEvent {
  deliveryId?: string;
  orderId?: string;
  status?: string;
  riderId?: string;
  [key: string]: unknown;
}

export interface DeliveryDeclinedEvent {
  deliveryId?: string;
  riderId?: string;
  reason?: string;
  [key: string]: unknown;
}

export interface DeliveryStatusEvent {
  deliveryId?: string;
  status?: DeliveryStatus;
  timestamp?: string;
  [key: string]: unknown;
}

export interface RiderLocationEvent {
  riderId?: string;
  latitude?: number;
  longitude?: number;
  timestamp?: string;
  [key: string]: unknown;
}