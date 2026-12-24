export type UserRole = 'ADMIN' | 'CUSTOMER';

export type OrderStatus =
  | 'PENDING'
  | 'PRESCRIPTION_REVIEW'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'PACKED'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'PRESCRIPTION_REJECTED'
  | 'CANCELLED'
  | 'REFUNDED';

export type PaymentMethod = 'UPI' | 'CARD' | 'NET_BANKING' | 'WALLET' | 'COD';
export type PaymentStatus = 'PENDING' | 'AUTHORIZED' | 'CAPTURED' | 'FAILED' | 'REFUNDED';
export type PrescriptionStatus = 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED';

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  fullName: string;
  phone: string;
  isActive: boolean;
  loyaltyPoints: number;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
  productCount?: number;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  country: string;
  isFeatured: boolean;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  slug: string;
  genericName: string;
  description: string;
  composition: string;
  manufacturer: string;
  packSize: string;
  dosageForm: string;
  mrp: number;
  discountPercent: number;
  sellingPrice: number;
  rxRequired: boolean;
  isPopular: boolean;
  isBestSeller: boolean;
  isEssential: boolean;
  minStockThreshold: number;
  imageKey: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  brandId: string;
  brandName: string;
  isArchived: boolean;
  availableStock: number;
  inStock: boolean;
  nextExpiryDate: string | null;
  batchCount: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface CustomerAddress {
  id: string;
  userId: string;
  label: string;
  recipientName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  isDefault: boolean;
}

export interface Prescription {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  doctorName?: string;
  notes?: string;
  status: PrescriptionStatus;
  rejectionReason?: string;
  previewUrl: string;
  reviews: Array<{
    id: string;
    decision: PrescriptionStatus;
    reason?: string;
    notes?: string;
    reviewedBy: string;
    reviewedAt: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  sku: string;
  packSize: string;
  batchNumber: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  rxRequired: boolean;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  prescriptionId?: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  deliveryFee: number;
  taxAmount: number;
  totalAmount: number;
  couponCode?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  shippingAddress: {
    recipientName: string;
    phone: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postalCode: string;
  };
  timeline: Array<{
    status: OrderStatus;
    note: string;
    timestamp: string;
    actor: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  orderId: string;
  orderNumber: string;
  issuedAt: string;
  customerName: string;
  customerEmail: string;
  shippingAddress: Order['shippingAddress'];
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  deliveryFee: number;
  taxAmount: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discountType: 'PERCENT' | 'FLAT';
  discountValue: number;
  minOrderValue: number;
  maxDiscount?: number;
  usageLimit: number;
  usedCount: number;
  expiresAt: string;
  isActive: boolean;
}

export interface AppSettings {
  pharmacyName: string;
  tagline: string;
  address: string;
  supportEmail: string;
  supportPhone: string;
  licenseNumber: string;
  freeDeliveryThreshold: number;
  standardDeliveryFee: number;
  gstPercent: number;
  serviceablePincodes: string[];
  expiryAlertDays: number;
}

export interface SupportTicket {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  subject: string;
  message: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
  response?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StorefrontConfig {
  settings: AppSettings;
  razorpayEnabled: boolean;
  razorpayKeyId: string | null;
  activeCoupons: Array<{
    code: string;
    description: string;
    discountType: 'PERCENT' | 'FLAT';
    discountValue: number;
    minOrderValue: number;
  }>;
}
