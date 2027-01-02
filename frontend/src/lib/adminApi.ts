import { getApiBaseUrl } from "@/lib/api";

const LEGACY_TOKEN_KEY = "admin_token";

export type AdminUser = {
  id: string;
  email: string;
  name: string | null;
};

export type AdminReturn = {
  id: string;
  orderId: string;
  orderNumber: string;
  orderItemId: string;
  submittedAt: string;
  status: string;
  statusLabel: string;
  reason: string;
  customerNotes: string;
  adminNotes: string;
  policyConfirmed: boolean;
  pickupScheduledFor: string | null;
  reversePickupAt: string | null;
  shiprocketReturnOrderId: string | null;
  shiprocketReturnShipmentId: string | null;
  razorpayRefundId: string | null;
  refundStatus: string | null;
  refundAmountPaise: number | null;
  reviewedAt: string | null;
  customer: {
    id: string;
    name: string | null;
    phone: string;
    email: string | null;
  };
  product: {
    slug: string;
    name: string;
    metal: string;
    purity: string;
    size?: string | null;
    price: string;
    image: string;
  };
  productImageUrls: string[];
  packagingImageUrls: string[];
  pickupAddress: {
    name: string;
    line1: string;
    line2: string;
    city: string;
    state: string;
    pincode: string;
    phone: string;
  };
  timeline: {
    id: string;
    status: string;
    label: string;
    note: string | null;
    date: string;
    eventAt: string;
  }[];
};

export type AdminDashboard = {
  counts: {
    totalOrders: number;
    ordersToday: number;
    pendingReturns: number;
    totalProducts: number;
    activeProducts: number;
    outOfStockProducts: number;
    lowStockProducts: number;
    totalCustomers: number;
    revenueToday: string;
    revenueTodayPaise: number;
    labourPercent?: string;
  };
  recentOrders: {
    id: string;
    orderNumber: string;
    status: string;
    total: string;
    placedAt: string;
  }[];
  recentReturns: {
    id: string;
    orderNumber: string;
    status: string;
    submittedAt: string;
  }[];
  lowStockProducts: {
    id: string;
    name: string;
    slug: string;
    stockCount: number;
    lowStockThreshold: number;
    isOutOfStock: boolean;
  }[];
};

function clearLegacyAdminToken() {
  if (typeof window !== "undefined") {
    localStorage.removeItem(LEGACY_TOKEN_KEY);
  }
}

export async function adminFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);

  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(new URL(path, getApiBaseUrl()).toString(), {
    ...options,
    headers,
    credentials: "include",
    cache: "no-store",
  });

  if (response.status === 401) {
    clearLegacyAdminToken();
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/admin/login")) {
      window.location.href = "/admin/login";
    }
    throw new Error("Unauthorized");
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? `API ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export async function adminLogin(email: string, password: string) {
  const response = await fetch(
    new URL("/api/admin/auth/login", getApiBaseUrl()).toString(),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email, password }),
    },
  );

  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? "Invalid email or password");
  }

  const data = (await response.json()) as { admin: AdminUser };
  clearLegacyAdminToken();
  return data.admin;
}

export async function adminLogout() {
  try {
    await adminFetch("/api/admin/auth/logout", { method: "POST" });
  } finally {
    clearLegacyAdminToken();
  }
}

export async function fetchAdminMe() {
  const data = await adminFetch<{ admin: AdminUser }>("/api/admin/auth/me");
  return data.admin;
}

export async function fetchAdminDashboard() {
  const data = await adminFetch<{ dashboard: AdminDashboard }>("/api/admin/dashboard");
  return data.dashboard;
}

export async function fetchAdminReturns(status?: string) {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  const data = await adminFetch<{ returns: AdminReturn[] }>(`/api/admin/returns${query}`);
  return data.returns;
}

export async function patchAdminReturn(id: string, body: { status: string; note?: string }) {
  const data = await adminFetch<{ return: AdminReturn }>(`/api/admin/returns/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
  return data.return;
}

export async function scheduleReturnPickup(id: string, pickupScheduledFor: string) {
  const data = await adminFetch<{ return: AdminReturn }>(`/api/admin/returns/${id}/pickup`, {
    method: "PATCH",
    body: JSON.stringify({ pickupScheduledFor }),
  });
  return data.return;
}

export async function updateReturnStatus(
  id: string,
  body: { status: string; pickupScheduledFor?: string; note?: string },
) {
  const data = await adminFetch<{ return: AdminReturn }>(`/api/admin/returns/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
  return data.return;
}

export async function saveAdminReturnNotes(id: string, adminNotes: string) {
  const data = await adminFetch<{ return: AdminReturn }>(`/api/admin/returns/${id}/notes`, {
    method: "POST",
    body: JSON.stringify({ adminNotes }),
  });
  return data.return;
}

export type AdminOrderListItem = {
  id: string;
  orderNumber: string;
  status: string;
  statusCode: string;
  placedOn: string;
  total: string;
  priceBreakdown: {
    subtotalBeforeDiscount: string;
    discount: string;
    couponCode?: string;
    total: string;
  };
  customer: { name: string | null; phone: string };
  placedAt: string;
  cancellation: import("@/lib/cancellation").CancellationInfo;
  cancellationCountdown: string;
};

export type AdminOrderDetail = {
  id: string;
  orderNumber: string;
  placedOn: string;
  status: string;
  statusCode: string;
  total: string;
  customer: {
    id: string;
    name: string | null;
    phone: string;
    email: string | null;
  };
  deliveryAddress: {
    name: string;
    line1: string;
    line2: string;
    city: string;
    state: string;
    pincode: string;
    phone: string;
  };
  items: {
    slug: string;
    name: string;
    image: string;
    alt: string;
    metal: string;
    purity: string;
    size?: string;
    weight: string;
    quantity: number;
    unitPrice: string;
    lineTotal: string;
  }[];
  payment: {
    method: string;
    status: string;
    transactionId: string;
    razorpayPaymentId: string;
    paid: boolean;
  };
  priceBreakdown: {
    goldValue: string;
    makingCharges: string;
    gst: string;
    shipping: string;
    subtotalBeforeDiscount: string;
    discount: string;
    couponCode?: string;
    total: string;
  };
  shipping: {
    courier: string;
    trackingNumber: string;
    expectedDelivery: string;
  };
  shiprocketOrderId?: number | null;
  shiprocketShipmentId?: number | null;
  warehousePickup: {
    date: string;
    time: string;
    scheduledAt: string | null;
  };
  shiprocketFulfillmentLog: ShiprocketLogEntry[] | null;
  statusHistory: {
    id: string;
    status: string;
    statusLabel: string;
    label: string;
    note: string | null;
    date: string;
  }[];
  placedAt: string;
  cancellation: import("@/lib/cancellation").CancellationInfo;
  cancellationCountdown: string;
  cancelRefundAmount?: string | null;
  cancelReason?: string | null;
  cancelNote?: string | null;
  cancelRefundStatus?: string | null;
  cancelRefundStatusLabel?: string | null;
  refundTimeline?: import("@/data/accountOrders").TimelineStep[];
};

export async function fetchAdminOrders() {
  const data = await adminFetch<{ orders: AdminOrderListItem[] }>("/api/admin/orders");
  return data.orders;
}

export async function fetchAdminOrderById(orderId: string) {
  const data = await adminFetch<{ order: AdminOrderDetail }>(`/api/admin/orders/${orderId}`);
  return data.order;
}

export async function downloadAdminOrderInvoice(
  orderId: string,
  orderNumber: string,
): Promise<void> {
  const response = await fetch(
    new URL(`/api/admin/orders/${orderId}/invoice`, getApiBaseUrl()).toString(),
    { credentials: "include", cache: "no-store" },
  );

  if (response.status === 401) {
    throw new Error("LOGIN_REQUIRED");
  }

  if (!response.ok) {
    throw new Error("Failed to download invoice");
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `invoice-${orderNumber}.pdf`;
  link.click();
  URL.revokeObjectURL(url);
}

export async function syncAdminOrderShiprocket(orderId: string) {
  const data = await adminFetch<{ order: AdminOrderDetail; synced: boolean }>(
    `/api/admin/orders/${orderId}/sync-shiprocket`,
    { method: "POST" },
  );
  return data.order;
}

export type ShiprocketLogEntry = {
  step: string;
  ok: boolean;
  summary: string;
  response?: unknown;
  error?: string;
};

export class AdminOrderStatusError extends Error {
  order?: AdminOrderDetail;
  shiprocketLog?: ShiprocketLogEntry[];
  shiprocketFailed?: boolean;

  constructor(
    message: string,
    extra?: { order?: AdminOrderDetail; shiprocketLog?: ShiprocketLogEntry[] },
  ) {
    super(message);
    this.name = "AdminOrderStatusError";
    this.order = extra?.order;
    this.shiprocketLog = extra?.shiprocketLog;
    this.shiprocketFailed = true;
  }
}

export async function updateAdminOrderStatus(orderId: string, status: string) {
  const response = await fetch(
    new URL(`/api/admin/orders/${orderId}`, getApiBaseUrl()).toString(),
    {
      method: "PATCH",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ status }),
    },
  );

  const body = (await response.json().catch(() => ({}))) as {
    error?: string;
    order?: AdminOrderDetail;
    shiprocketLog?: ShiprocketLogEntry[];
    shiprocketFailed?: boolean;
  };

  if (response.status === 422 && body.shiprocketFailed) {
    throw new AdminOrderStatusError(body.error ?? "Shiprocket fulfillment failed", {
      order: body.order,
      shiprocketLog: body.shiprocketLog,
    });
  }

  if (!response.ok) {
    throw new Error(body.error ?? "Failed to update order status");
  }

  return body as {
    order: AdminOrderDetail;
    shiprocketLog?: ShiprocketLogEntry[];
  };
}

export type AdminProduct = {
  id: string;
  slug: string;
  name: string;
  category: string;
  image: string;
  alt: string;
  price: string;
  sku: string;
  weight: string;
  weightGrams: number;
  metal: string;
  metalCode: string;
  purity: string;
  purityCode: string;
  grossWeightGrams?: number | null;
  stoneWeightGrams?: number | null;
  description: string;
  gallery: string[];
  ringSize?: string;
  makingCharge: { type: "percentage" | "fixed"; value: number };
  makingChargeKind: string;
  makingChargeValue: number;
  gstPercent: number;
  pricePaise: number;
  fixedPricePaise?: number | null;
  fixedPriceRupees?: number | null;
  stockCount: number;
  lowStockThreshold: number;
  inStock: boolean;
  lowStock: boolean;
  bothMenAndWomen?: boolean;
  isActive: boolean;
};

export type AdminProductPayload = {
  slug: string;
  name: string;
  category: string;
  image: string;
  alt: string;
  metal: string;
  purity: string;
  weightGrams: number;
  grossWeightGrams?: number | null;
  stoneWeightGrams?: number | null;
  sku?: string;
  ringSize?: string | null;
  description: string;
  gallery?: string[];
  makingChargeKind: string;
  makingChargeValue: number;
  gstPercent: number;
  fixedPriceRupees?: number | null;
  stockCount: number;
  lowStockThreshold: number;
  bothMenAndWomen?: boolean;
  isActive: boolean;
};

export async function fetchAdminProducts(category?: string) {
  const query = category ? `?category=${encodeURIComponent(category)}` : "";
  const data = await adminFetch<{ products: AdminProduct[] }>(
    `/api/admin/products${query}`,
  );
  return data.products;
}

export async function fetchAdminProductById(id: string) {
  const data = await adminFetch<{ product: AdminProduct }>(`/api/admin/products/${id}`);
  return data.product;
}

export async function createAdminProduct(payload: AdminProductPayload) {
  const data = await adminFetch<{ product: AdminProduct }>("/api/admin/products", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data.product;
}

export async function updateAdminProduct(id: string, payload: Partial<AdminProductPayload>) {
  const data = await adminFetch<{ product: AdminProduct }>(`/api/admin/products/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return data.product;
}

export async function deleteAdminProduct(id: string) {
  const data = await adminFetch<{ product: AdminProduct }>(`/api/admin/products/${id}`, {
    method: "DELETE",
  });
  return data.product;
}

export async function permanentlyDeleteAdminProduct(id: string) {
  return adminFetch<{ ok: boolean; id: string }>(
    `/api/admin/products/${id}?permanent=true`,
    { method: "DELETE" },
  );
}

export type BulkImportResult = {
  created: number;
  skipped: number;
  failed: number;
  skippedItems: { row: number; name: string; slug: string; reason: string }[];
  errors: { row: number; message: string }[];
};

export async function bulkImportAdminProducts(
  products: Partial<AdminProductPayload>[],
) {
  return adminFetch<BulkImportResult>("/api/admin/products/bulk", {
    method: "POST",
    body: JSON.stringify({ products }),
  });
}

export async function importGoogleSheetAdminProducts(sheetUrl: string) {
  return adminFetch<BulkImportResult>("/api/admin/products/import-sheet", {
    method: "POST",
    body: JSON.stringify({ sheetUrl }),
  });
}

export async function generateAdminProductDescription(payload: {
  imageUrl: string;
  name: string;
  category?: string;
  metal?: string;
  purity?: string;
  weightGrams?: number;
}) {
  return adminFetch<{ description: string; source: "gemini" | "fallback" }>(
    "/api/admin/products/generate-description",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

export type AnalyzedImageDraft = {
  name: string;
  slug: string;
  category: string;
  metal: "YELLOW_GOLD" | "ROSE_GOLD" | "WHITE_GOLD";
  alt: string;
  description: string;
  keywords: string[];
};

export async function analyzeAdminProductImage(
  imageUrl: string,
  excludeNames: string[] = [],
) {
  return adminFetch<AnalyzedImageDraft>("/api/admin/products/analyze-image", {
    method: "POST",
    body: JSON.stringify({ imageUrl, excludeNames }),
  });
}

export async function checkAdminProductAvailability(params: {
  name?: string;
  slug?: string;
  excludeId?: string;
}) {
  const qs = new URLSearchParams();
  if (params.name?.trim()) qs.set("name", params.name.trim());
  if (params.slug?.trim()) qs.set("slug", params.slug.trim());
  if (params.excludeId) qs.set("excludeId", params.excludeId);
  return adminFetch<{ nameTaken: boolean; slugTaken: boolean }>(
    `/api/admin/products/check-availability?${qs.toString()}`,
  );
}

export type HomepageSectionCode =
  | "NEW_ARRIVALS"
  | "TOP_STYLES"
  | "ELEGANCE_IN_MOTION"
  | "PROMO_SPLIT"
  | "HERO_BANNER"
  | "SHOP_BY_CATEGORY"
  | "PROMO_BANNER"
  | "SHOP_BY_RECIPIENT"
  | "AUDIENCE_COLLECTIONS";

export type AdminHomepageFeature = {
  id: string;
  section: HomepageSectionCode;
  sortOrder: number;
  isActive: boolean;
  productId: string | null;
  videoUrl: string | null;
  posterUrl: string | null;
  caption: string | null;
  linkUrl: string | null;
  product: {
    id: string;
    name: string;
    slug: string;
    category: string;
    image: string;
    price: string;
    isActive: boolean;
  } | null;
};

export async function fetchAdminHomepageFeatures(section?: HomepageSectionCode) {
  const query = section ? `?section=${section}` : "";
  const data = await adminFetch<{ features: AdminHomepageFeature[] }>(
    `/api/admin/homepage${query}`,
  );
  return data.features;
}

export async function createAdminHomepageFeature(payload: {
  section: HomepageSectionCode;
  productId?: string;
  videoUrl?: string;
  posterUrl?: string;
  caption?: string;
  linkUrl?: string;
}) {
  const data = await adminFetch<{ feature: AdminHomepageFeature }>("/api/admin/homepage", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data.feature;
}

export async function updateAdminHomepageFeature(
  id: string,
  payload: Partial<{
    videoUrl: string | null;
    posterUrl: string | null;
    caption: string | null;
    linkUrl: string | null;
    isActive: boolean;
  }>,
) {
  const data = await adminFetch<{ feature: AdminHomepageFeature }>(
    `/api/admin/homepage/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) },
  );
  return data.feature;
}

export async function deleteAdminHomepageFeature(id: string) {
  await adminFetch(`/api/admin/homepage/${id}`, { method: "DELETE" });
}

export async function reorderAdminHomepageFeatures(
  section: HomepageSectionCode,
  orderedIds: string[],
) {
  const data = await adminFetch<{ features: AdminHomepageFeature[] }>(
    "/api/admin/homepage/reorder",
    { method: "POST", body: JSON.stringify({ section, orderedIds }) },
  );
  return data.features;
}

export type AdminCoupon = {
  id: string;
  code: string;
  type: "PERCENTAGE" | "FIXED_AMOUNT";
  value: number;
  valueLabel: string;
  minOrderPaise: number | null;
  minOrder: string | null;
  maxDiscountPaise: number | null;
  maxDiscount: string | null;
  usageLimit: number | null;
  usageLimitPerUser: number | null;
  usedCount: number;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type AdminCouponPayload = {
  code: string;
  type: "PERCENTAGE" | "FIXED_AMOUNT";
  value: number;
  minOrderRupees?: number | null;
  maxDiscountRupees?: number | null;
  usageLimit?: number | null;
  usageLimitPerUser?: number | null;
  startsAt?: string | null;
  endsAt?: string | null;
  isActive?: boolean;
};

export async function fetchAdminCoupons() {
  const data = await adminFetch<{ coupons: AdminCoupon[] }>("/api/admin/coupons");
  return data.coupons;
}

export async function fetchAdminCouponById(id: string) {
  const data = await adminFetch<{ coupon: AdminCoupon }>(`/api/admin/coupons/${id}`);
  return data.coupon;
}

export async function createAdminCoupon(payload: AdminCouponPayload) {
  const data = await adminFetch<{ coupon: AdminCoupon }>("/api/admin/coupons", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data.coupon;
}

export async function updateAdminCoupon(id: string, payload: Partial<AdminCouponPayload>) {
  const data = await adminFetch<{ coupon: AdminCoupon }>(`/api/admin/coupons/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return data.coupon;
}

export async function deactivateAdminCoupon(id: string) {
  const data = await adminFetch<{ coupon: AdminCoupon }>(`/api/admin/coupons/${id}`, {
    method: "DELETE",
  });
  return data.coupon;
}

export type AdminAbandonedCheckout = {
  id: string;
  razorpayOrderId: string;
  status: "expired" | "pending";
  statusLabel: string;
  startedAt: string;
  startedOn: string;
  startedAtLabel: string;
  expiresAt: string;
  expiresAtLabel: string;
  subtotal: string;
  discount: string | null;
  amount: string;
  couponCode: string | null;
  addressSummary: string;
  customer: {
    id: string;
    name: string | null;
    phone: string;
    email: string | null;
  };
};

export async function fetchAdminAbandonedCheckouts() {
  const data = await adminFetch<{ sessions: AdminAbandonedCheckout[] }>(
    "/api/admin/abandoned-checkouts",
  );
  return data.sessions;
}

export async function fetchAdminCustomers() {
  const data = await adminFetch<{
    customers: {
      id: string;
      name: string | null;
      phone: string;
      email: string | null;
      orderCount: number;
      addressCount: number;
    }[];
  }>("/api/admin/customers");
  return data.customers;
}

export type AdminGoldRates = {
  rate24ktPerGram: number;
  derivedRates: {
    "9kt"?: number;
    "12kt"?: number;
    "14kt": number;
    "18kt": number;
    "22kt": number;
  };
  purityFactors: {
    "14kt": number;
    "18kt": number;
    "22kt": number;
  };
};

export async function fetchAdminGoldRates(): Promise<AdminGoldRates> {
  const data = await adminFetch<{ rates: AdminGoldRates }>("/api/admin/gold-rates");
  return data.rates;
}

export async function updateAdminGoldRates(rate24ktPerGram: number) {
  return adminFetch<{
    rates: AdminGoldRates;
    productsUpdated: number;
  }>("/api/admin/gold-rates", {
    method: "PUT",
    body: JSON.stringify({ rate24ktPerGram }),
  });
}
