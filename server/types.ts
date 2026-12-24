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

export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  fullName: string;
  phone: string;
  isActive: boolean;
  isSample?: boolean;
  loyaltyPoints: number;
  createdAt: string;
  updatedAt: string;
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
  createdAt: string;
}

export interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
}

export interface BrandRecord {
  id: string;
  name: string;
  slug: string;
  country: string;
  isFeatured: boolean;
}

export interface ProductRecord {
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
  brandId: string;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MedicineBatchRecord {
  id: string;
  productId: string;
  batchNumber: string;
  manufacturingDate: string;
  expiryDate: string;
  purchasePrice: number;
  sellingPrice: number;
  availableStock: number;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryTransactionRecord {
  id: string;
  batchId: string;
  productId: string;
  productName: string;
  batchNumber: string;
  type: 'STOCK_IN' | 'ORDER_DEDUCTION' | 'ORDER_RESTORE' | 'ADJUSTMENT' | 'EXPIRED_WRITE_OFF';
  quantityDelta: number;
  balanceAfter: number;
  reason: string;
  referenceId?: string;
  performedBy: string;
  createdAt: string;
}

export interface PrescriptionReviewRecord {
  id: string;
  decision: PrescriptionStatus;
  reason?: string;
  notes?: string;
  reviewedBy: string;
  reviewedAt: string;
}

export interface PrescriptionRecord {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  fileName: string;
  storedFileName: string;
  mimeType: string;
  fileSize: number;
  doctorName?: string;
  notes?: string;
  status: PrescriptionStatus;
  rejectionReason?: string;
  reviews: PrescriptionReviewRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface CouponRecord {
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

export interface OrderTimelineEvent {
  status: OrderStatus;
  note: string;
  timestamp: string;
  actor: string;
}

export interface OrderItemRecord {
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

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  prescriptionId?: string;
  status: OrderStatus;
  items: OrderItemRecord[];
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
  timeline: OrderTimelineEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  provider: 'RAZORPAY' | 'COD';
  providerOrderId?: string;
  providerPaymentId?: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  currency: string;
  refunds: Array<{
    id: string;
    amount: number;
    reason: string;
    createdAt: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  orderId: string;
  orderNumber: string;
  issuedAt: string;
  customerName: string;
  customerEmail: string;
  shippingAddress: OrderRecord['shippingAddress'];
  items: OrderItemRecord[];
  subtotal: number;
  discountAmount: number;
  deliveryFee: number;
  taxAmount: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
}

export interface SupportTicketRecord {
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

export interface AuditLogRecord {
  id: string;
  actorId?: string;
  actorEmail?: string;
  actorRole?: UserRole;
  action: string;
  entity: string;
  entityId?: string;
  details?: string;
  createdAt: string;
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

export interface StoreSchema {
  adminConfig: {
    claimed: boolean;
    passwordHash?: string;
    email?: string;
    fullName?: string;
    updatedAt?: string;
  };
  users: UserRecord[];
  addresses: CustomerAddress[];
  categories: CategoryRecord[];
  brands: BrandRecord[];
  products: ProductRecord[];
  batches: MedicineBatchRecord[];
  inventoryTransactions: InventoryTransactionRecord[];
  prescriptions: PrescriptionRecord[];
  wishlists: Record<string, string[]>;
  coupons: CouponRecord[];
  orders: OrderRecord[];
  payments: PaymentRecord[];
  invoices: InvoiceRecord[];
  tickets: SupportTicketRecord[];
  auditLogs: AuditLogRecord[];
  settings: AppSettings;
}
