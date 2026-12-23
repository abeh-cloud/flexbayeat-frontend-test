/**
 * Global Feature Module Routing Contract
 * Maps business operations to their self-contained API strings
 */
export const API_ROUTES = {
  // Module: General / Health Operations
  health: "/",

  // Feature: Auth (Colocated under features/Auth/services)
  auth: {
    otpRequest: "/auth/otp/request",
    otpVerify: "/auth/otp/verify",
    signup: "/auth/signup",
    signin: "/auth/signin",
    profile: "/auth/profile",
    logout: "/auth/logout",
    logoutAll: "/auth/logout-all-device",
    changePassword: "/auth/change-password",
    changeEmail: "/auth/change-email",
    forgotPassword: "/auth/forgot-password",
    resetPassword: "/auth/reset-password",
    refresh: "/auth/refresh",
  },

  addresses: {
    getAll: "/user/buyer/addresses",
    getOne: (id: string) => `/user/buyer/addresses/${id}`,
    create: "/user/buyer/addresses",
    update: (id: string) => `/user/buyer/addresses/${id}`,
    delete: (id: string) => `/user/buyer/addresses/${id}`,
  },

  vendor: {
    profile: "/user/vendor/profile",
    categories: "/vendor/category",
    category: (id: string) => `/vendor/category/${id}`,
    items: "/vendor/item",
    item: (id: string) => `/vendor/item/${id}`,
    // Orders
    activeOrders: "/vendor/orders/active",
    orderHistory: "/vendor/orders/history",
    acceptOrder: (id: string) => `/vendor/order/${id}/accept`,
    rejectOrder: (id: string) => `/vendor/order/${id}/reject`,
    updateOrderStatus: (id: string) => `/vendor/order/${id}/status`,
    // Analytics
    analytics: "/vendor/analytics",
    // Wallet & Withdrawals
    wallet: "/vendor/wallet",
    payouts: "/vendor/payouts",
    requestPayout: "/vendor/payouts/request",
  },

  rider: {
    profile: "/user/rider/profile",
    location: "/user/rider/location",
    getLocation: "/rider/location",
    availableDeliveries: "/rider/deliveries/available",
    assignedDeliveries: "/rider/deliveries/assigned",
    acceptDelivery: "/rider/deliveries/accept",
    declineDelivery: (id: string) => `/rider/deliveries/${id}/decline`,
    updateDeliveryStatus: (id: string) => `/rider/deliveries/${id}/status`,
    confirmPickup: (id: string) => `/rider/deliveries/${id}/pickup`,
    confirmDelivery: (id: string) => `/rider/deliveries/${id}/deliver`,
    reportIssue: (id: string) => `/rider/deliveries/${id}/issue`,
    earningsHistory: "/rider/earnings",
    earningsSummary: "/rider/earnings/summary",
    wallet: "/rider/wallet",
    payouts: "/rider/payouts",
    requestPayout: "/rider/payouts/request",
    demandHeatmap: "/rider/demand-heatmap",
  },

  // Add to src/lib/endpoints.ts (inside API_ROUTES)
  product: {
    vendors: "/product/vendors",
    vendorMenu: (id: string) => `/product/vendor/${id}/menu`,
    meal: (id: string) => `/product/meal/${id}`,
  },

  // Add to src/lib/endpoints.ts (inside API_ROUTES)
  buyer: {
    profile: "/user/buyer/profile",
    cart: "/buyer/cart",
    checkout: "/buyer/checkout",
    guestCheckout: "/buyer/guest-checkout",
    orders: "/buyer/orders",
    order: (id: string) => `/buyer/order/${id}`,
    reorder: (id: string) => `/buyer/order/${id}/reorder`,
    review: (id: string) => `/buyer/order/${id}/review`,
    receipt: (id: string) => `/buyer/order/${id}/receipt`,
    generateReceipt: (id: string) => `/buyer/order/${id}/generate-receipt`,
    confirmDelivery: (id: string) => `/buyer/order/${id}/confirm-delivery`,
    cancelOrder: (id: string) => `/buyer/order/${id}/cancel`,
  },

  disputes: {
    base: "/disputes",
    byId: (id: string) => `/disputes/${id}`,
    evidence: (id: string) => `/disputes/${id}/evidence`,
    messages: (id: string) => `/disputes/${id}/messages`,
    status: (id: string) => `/disputes/${id}/status`,
    resolve: (id: string) => `/disputes/${id}/resolve`,
    confirmOrder: (orderId: string) => `/disputes/orders/${orderId}/confirm`,
  },

  notification: {
    test: "/notification/test",
    testAll: "/notification/test-all",
    testWhatsApp: "/notification/test-whatsapp",
    testEmail: "/notification/test-email",
    list: "/notification",
    unreadCount: "/notification/unread-count",
    read: (id: string) => `/notification/${id}/read`,
    readAll: "/notification/read-all",
    preferences: "/notification/preferences",
  },

  admin: {
    profile: "/user/admin/profile",
    pendingVendors: "/user/admin/pending-vendors",
    approveVendor: (id: string) => `/user/admin/approve-vendor/${id}`,
    pendingRiders: "/user/admin/pending-riders",
    approveRider: (id: string) => `/user/admin/approve-rider/${id}`,
    // Vendor & Rider full directory + document review
    vendors: "/user/admin/vendors",
    vendorDocuments: (vendorId: string) => `/user/admin/vendors/${vendorId}/documents`,
    verifyVendorDocument: (vendorId: string, documentId: string) =>
      `/user/admin/vendors/${vendorId}/documents/${documentId}/verify`,
    riders: "/user/admin/riders",
    riderDocuments: (riderId: string) => `/user/admin/riders/${riderId}/documents`,
    // Full order oversight
    orders: "/user/admin/orders",
    orderById: (idOrNumber: string) => `/user/admin/orders/${idOrNumber}`,
    // Delivery / Rider management
    unassignedOrders: "/rider/admin/unassigned-orders",
    assignedOrders: "/rider/admin/assigned-orders",
    manualAssign: (id: string) => `/rider/admin/deliveries/${id}/manual-assign`,
    autoAssign: (id: string) => `/rider/admin/deliveries/${id}/auto-assign`,
    availableRiders: "/rider/admin/available-riders",
  },

  payments: {
    // Buyer Payment & Escrow
    initiate: "/payments/initiate",
    initiateMomo: "/payments/initiate-momo",
    status: (orderId: string) => `/payments/status/${orderId}`,
    verify: (orderId: string) => `/payments/verify/${orderId}`,
    retry: (orderId: string) => `/payments/orders/${orderId}/retry`,
    cancel: (orderId: string) => `/payments/orders/${orderId}/cancel`,
    cancelOrder: (orderId: string) => `/payments/orders/${orderId}/cancel`,
    confirmDelivery: (orderId: string) => `/payments/orders/${orderId}/confirm-delivery`,
    orderDetails: (orderId: string) => `/payments/order/${orderId}`,

    // Admin Payment & Escrow
    adminEscrow: "/payments/admin/escrow",
    adminAllPayments: "/payments/admin/all",
    adminRefund: (orderId: string) => `/payments/orders/${orderId}/refund`,
    adminManualOverride: (orderId: string) => `/payments/order/${orderId}/manual-override`,
    adminPayouts: "/payments/admin/payouts",
    adminProcessPayout: "/payments/admin/payouts/process",
    adminReconciliation: "/payments/admin/reconciliation",
    adminPlatformRevenue: "/payments/admin/platform-revenue",
    adminResolvePayment: (paymentId: string) => `/payments/admin/payments/${paymentId}/resolve`,
  },

  search: {
    global: "/search",
    autocomplete: "/search/autocomplete",
  },

  // buyerAddresses: {
  //   base: '/user/buyer/addresses',
  //   byId: (id: string) => `/user/buyer/addresses/${id}`,
  // },
} as const; // Locked as immutable configurations to prevent downstream runtime edits

// Self-explanatory type check utility
export type ApiRoutesType = typeof API_ROUTES;
