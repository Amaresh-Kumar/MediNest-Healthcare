import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Archive,
  BarChart3,
  Boxes,
  Download,
  FileCheck2,
  FileText,
  History,
  LayoutDashboard,
  Lock,
  LogOut,
  Package,
  Pill,
  Printer,
  Settings,
  Tag,
  Users,
} from 'lucide-react';
import { InvoiceModal } from '../components/InvoiceModal';
import { apiRequest, downloadCSV, formatDate, formatINR, setAuthToken } from '../lib/api';
import type {
  AppSettings,
  AuthUser,
  Brand,
  Category,
  Coupon,
  Invoice,
  Order,
  OrderStatus,
  Prescription,
  Product,
  SupportTicket,
} from '../lib/types';

type AdminTab =
  | 'overview'
  | 'products'
  | 'inventory'
  | 'orders'
  | 'prescriptions'
  | 'customers'
  | 'coupons'
  | 'reports'
  | 'settings'
  | 'audit';

interface AdminDashboardProps {
  user: AuthUser | null;
  onAdminAuthenticated: (user: AuthUser) => void;
  onLogout: () => void;
  onCatalogChanged: () => void;
}

interface OverviewPayload {
  kpis: {
    totalRevenue: number;
    totalOrders: number;
    totalCustomers: number;
    totalMedicines: number;
    pendingOrders: number;
    deliveredOrders: number;
    cancelledOrders: number;
    lowStockCount: number;
    expiringCount: number;
    pendingPrescriptions: number;
  };
  monthlySales: Array<{ month: string; revenue: number; orders: number }>;
  categoryBreakdown: Array<{ name: string; revenue: number }>;
  recentOrders: Order[];
  lowStockProducts: Product[];
  expiringBatches: Array<{
    id: string;
    productName: string;
    batchNumber: string;
    expiryDate: string;
    availableStock: number;
    isExpired: boolean;
  }>;
}

interface BatchRow {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  batchNumber: string;
  manufacturingDate: string;
  expiryDate: string;
  purchasePrice: number;
  sellingPrice: number;
  availableStock: number;
  isLowStock: boolean;
  isExpiringSoon: boolean;
  isExpired: boolean;
}

interface InventoryTx {
  id: string;
  productName: string;
  batchNumber: string;
  type: string;
  quantityDelta: number;
  balanceAfter: number;
  reason: string;
  performedBy: string;
  createdAt: string;
}

interface CustomerRow extends AuthUser {
  orderCount: number;
  totalSpent: number;
}

interface AuditLogRow {
  id: string;
  actorEmail?: string;
  actorRole?: string;
  action: string;
  entity: string;
  details?: string;
  createdAt: string;
}

interface PaymentRow {
  id: string;
  orderNumber: string;
  customerName: string;
  provider: string;
  method: string;
  status: string;
  amount: number;
  createdAt: string;
}

export function AdminDashboard({
  user,
  onAdminAuthenticated,
  onLogout,
  onCatalogChanged,
}: AdminDashboardProps) {
  const isAdmin = user?.role === 'ADMIN';
  const [adminStatus, setAdminStatus] = useState<{ needsSetup: boolean; envOverrideActive: boolean; email: string } | null>(null);
  const [authForm, setAuthForm] = useState({ fullName: 'Pharmacy Administrator', email: 'admin@shrirammedical.in', password: '' });
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Admin datasets
  const [overview, setOverview] = useState<OverviewPayload | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [batches, setBatches] = useState<BatchRow[]>([]);
  const [transactions, setTransactions] = useState<InventoryTx[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [report, setReport] = useState<{
    summary: { totalRevenue: number; averageOrderValue: number; capturedPayments: number; pendingCod: number };
    bestSellers: Array<{ name: string; sku: string; unitsSold: number; revenue: number }>;
    inventoryValuation: number;
    potentialRetailValue: number;
  } | null>(null);

  const [invoiceModal, setInvoiceModal] = useState<{ invoice: Invoice; pharmacy: AppSettings } | null>(null);

  // Forms state
  const [newProduct, setNewProduct] = useState({
    sku: '',
    name: '',
    genericName: '',
    description: '',
    manufacturer: '',
    packSize: 'Strip of 10 tablets',
    mrp: '199',
    discountPercent: '10',
    rxRequired: false,
    categoryId: 'cat-otc',
    brandId: 'brd-cipla',
    minStockThreshold: '20',
  });
  const [newBatch, setNewBatch] = useState({
    productId: '',
    batchNumber: '',
    manufacturingDate: '2026-01-15',
    expiryDate: '2028-01-15',
    purchasePrice: '100',
    sellingPrice: '179',
    availableStock: '50',
  });
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    description: '',
    discountType: 'PERCENT' as 'PERCENT' | 'FLAT',
    discountValue: '10',
    minOrderValue: '500',
    usageLimit: '100',
    expiresAt: '2027-06-30',
  });
  const [rxRejectReasons, setRxRejectReasons] = useState<Record<string, string>>({});
  const [orderSearch, setOrderSearch] = useState('');

  useEffect(() => {
    if (!isAdmin) {
      apiRequest<{ needsSetup: boolean; envOverrideActive: boolean; email: string }>('/auth/admin/status')
        .then((res) => {
          setAdminStatus(res);
          if (res.email) setAuthForm((f) => ({ ...f, email: res.email }));
        })
        .catch(() => undefined);
    }
  }, [isAdmin]);

  const loadAllAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setError('');
    try {
      const [ov, pr, cat, br, inv, ord, rx, cust, tkt, pay, cpn, aud, set, rep] =
        await Promise.all([
          apiRequest<OverviewPayload>('/admin/overview'),
          apiRequest<{ products: Product[] }>('/admin/products'),
          apiRequest<{ categories: Category[] }>('/categories'),
          apiRequest<{ brands: Brand[] }>('/brands'),
          apiRequest<{ batches: BatchRow[]; transactions: InventoryTx[] }>('/admin/inventory'),
          apiRequest<{ orders: Order[] }>('/admin/orders'),
          apiRequest<{ prescriptions: Prescription[] }>('/admin/prescriptions'),
          apiRequest<{ customers: CustomerRow[] }>('/admin/customers'),
          apiRequest<{ tickets: SupportTicket[] }>('/admin/tickets'),
          apiRequest<{ payments: PaymentRow[] }>('/admin/payments'),
          apiRequest<{ coupons: Coupon[] }>('/admin/coupons'),
          apiRequest<{ logs: AuditLogRow[] }>('/admin/audit-logs'),
          apiRequest<{ settings: AppSettings }>('/admin/settings'),
          apiRequest<typeof report>('/admin/reports'),
        ]);
      setOverview(ov);
      setProducts(pr.products);
      setCategories(cat.categories);
      setBrands(br.brands);
      setBatches(inv.batches);
      setTransactions(inv.transactions);
      setOrders(ord.orders);
      setPrescriptions(rx.prescriptions);
      setCustomers(cust.customers);
      setTickets(tkt.tickets);
      setPayments(pay.payments);
      setCoupons(cpn.coupons);
      setAuditLogs(aud.logs);
      setSettings(set.settings);
      setReport(rep);
      if (pr.products.length > 0 && !newBatch.productId) {
        setNewBatch((b) => ({ ...b, productId: pr.products[0].id }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin workspace.');
    }
  }, [isAdmin, newBatch.productId]);

  useEffect(() => {
    if (isAdmin) {
      loadAllAdminData();
    }
  }, [isAdmin, loadAllAdminData]);

  async function handleAdminAuth(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const endpoint = adminStatus?.needsSetup ? '/auth/admin/setup' : '/auth/admin/login';
      const body = adminStatus?.needsSetup
        ? authForm
        : { email: authForm.email, password: authForm.password };
      const res = await apiRequest<{ token: string; user: AuthUser }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      setAuthToken(res.token);
      onAdminAuthenticated(res.user);
      setAuthForm((f) => ({ ...f, password: '' }));
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Admin authentication failed.');
    } finally {
      setAuthLoading(false);
    }
  }

  function flash(msg: string) {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3500);
  }

  // Protected Admin Gate (First-Run Setup Claim OR Login)
  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md px-6 py-20">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-8 shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#0F172A] text-white">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-[#0F172A]">
            {adminStatus?.needsSetup ? 'Set up admin access' : 'Admin dashboard sign in'}
          </h1>
          <p className="mt-1.5 text-[13px] leading-relaxed text-[#64748B]">
            {adminStatus?.needsSetup
              ? 'Claim the initial Shri Ram Medical administrator password. This one-time setup locks permanently once saved.'
              : 'Restricted to authorized Shri Ram Medical And General Stores personnel.'}
          </p>

          <form onSubmit={handleAdminAuth} className="mt-6 space-y-4">
            {adminStatus?.needsSetup && (
              <div>
                <label className="mb-1 block text-[13px] font-medium text-[#334155]">Full name</label>
                <input
                  required
                  value={authForm.fullName}
                  onChange={(e) => setAuthForm({ ...authForm, fullName: e.target.value })}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-[14px]"
                />
              </div>
            )}

            {!adminStatus?.envOverrideActive && (
              <div>
                <label className="mb-1 block text-[13px] font-medium text-[#334155]">Admin email</label>
                <input
                  type="email"
                  required
                  value={authForm.email}
                  onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-[14px]"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-[13px] font-medium text-[#334155]">
                {adminStatus?.needsSetup ? 'Choose admin password' : 'Admin password'}
              </label>
              <input
                type="password"
                required
                minLength={adminStatus?.needsSetup ? 8 : 1}
                value={authForm.password}
                onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                placeholder={adminStatus?.needsSetup ? 'Minimum 8 characters' : 'Enter password'}
                className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-[14px]"
              />
            </div>

            {authError && (
              <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 text-[13px] text-[#B91C1C]">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full cursor-pointer rounded-lg bg-[#0F172A] py-2.5 text-[14px] font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60"
            >
              {authLoading
                ? 'Verifying…'
                : adminStatus?.needsSetup
                  ? 'Claim & enter dashboard'
                  : 'Sign in to admin'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  async function handleCreateProduct(e: FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/admin/products', {
        method: 'POST',
        body: JSON.stringify({
          ...newProduct,
          mrp: Number(newProduct.mrp),
          discountPercent: Number(newProduct.discountPercent),
          minStockThreshold: Number(newProduct.minStockThreshold),
        }),
      });
      setNewProduct({ ...newProduct, sku: '', name: '', genericName: '', description: '' });
      flash('Medicine created.');
      await loadAllAdminData();
      onCatalogChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create medicine.');
    }
  }

  async function toggleArchive(productId: string) {
    await apiRequest(`/admin/products/${productId}/archive`, { method: 'PATCH' });
    await loadAllAdminData();
    onCatalogChanged();
  }

  async function handleAddBatch(e: FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/admin/batches', {
        method: 'POST',
        body: JSON.stringify({
          ...newBatch,
          purchasePrice: Number(newBatch.purchasePrice),
          sellingPrice: Number(newBatch.sellingPrice),
          availableStock: Number(newBatch.availableStock),
        }),
      });
      setNewBatch({ ...newBatch, batchNumber: '' });
      flash('Batch added to inventory.');
      await loadAllAdminData();
      onCatalogChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add batch.');
    }
  }

  async function adjustBatch(batchId: string, delta: number) {
    try {
      await apiRequest(`/admin/batches/${batchId}/adjust`, {
        method: 'POST',
        body: JSON.stringify({ delta, reason: delta > 0 ? 'Manual restock' : 'Stock audit correction' }),
      });
      await loadAllAdminData();
      onCatalogChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Stock adjustment failed.');
    }
  }

  async function updateOrderStatus(orderId: string, status: OrderStatus) {
    await apiRequest(`/admin/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    flash(`Order updated to ${status.replace(/_/g, ' ')}.`);
    loadAllAdminData();
  }

  async function issueRefund(orderId: string) {
    await apiRequest(`/admin/orders/${orderId}/refund`, {
      method: 'POST',
      body: JSON.stringify({ reason: 'Admin-approved refund' }),
    });
    flash('Refund processed.');
    loadAllAdminData();
  }

  async function reviewPrescription(rxId: string, decision: 'APPROVED' | 'REJECTED') {
    const reason = rxRejectReasons[rxId]?.trim();
    if (decision === 'REJECTED' && !reason) {
      setError('Enter a rejection reason before rejecting a prescription.');
      return;
    }
    setError('');
    await apiRequest(`/admin/prescriptions/${rxId}/review`, {
      method: 'POST',
      body: JSON.stringify({ decision, reason }),
    });
    flash(`Prescription ${decision.toLowerCase()}.`);
    loadAllAdminData();
  }

  async function handleCreateCoupon(e: FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/admin/coupons', {
        method: 'POST',
        body: JSON.stringify({
          ...newCoupon,
          discountValue: Number(newCoupon.discountValue),
          minOrderValue: Number(newCoupon.minOrderValue),
          usageLimit: Number(newCoupon.usageLimit),
        }),
      });
      setNewCoupon({ ...newCoupon, code: '', description: '' });
      flash('Coupon created.');
      loadAllAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create coupon.');
    }
  }

  async function saveSettings(e: FormEvent) {
    e.preventDefault();
    if (!settings) return;
    await apiRequest('/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
    flash('Application settings saved.');
    onCatalogChanged();
  }

  const sidebarItems: Array<{ id: AdminTab; label: string; Icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
    { id: 'products', label: 'Medicines', Icon: Pill },
    { id: 'inventory', label: 'Inventory', Icon: Boxes },
    { id: 'orders', label: 'Orders', Icon: Package },
    { id: 'prescriptions', label: 'Prescriptions', Icon: FileCheck2 },
    { id: 'customers', label: 'Customers', Icon: Users },
    { id: 'coupons', label: 'Coupons & Pay', Icon: Tag },
    { id: 'reports', label: 'Reports', Icon: BarChart3 },
    { id: 'settings', label: 'Settings', Icon: Settings },
    { id: 'audit', label: 'Audit logs', Icon: History },
  ];

  const filteredOrders = orders.filter((o) => {
    const q = orderSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      o.orderNumber.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.status.toLowerCase().includes(q)
    );
  });

  return (
    <div className="bg-mn-canvas min-h-[calc(100vh-4rem)]">
      <div className="mx-auto flex max-w-[1440px] flex-col lg:flex-row">
        {/* Sidebar */}
        <aside className="w-full border-b border-[#E2E8F0] bg-white/95 p-4 backdrop-blur-xs lg:w-60 lg:shrink-0 lg:border-b-0 lg:border-r lg:min-h-[calc(100vh-4rem)] no-print">
          <div className="mb-4 px-2">
            <p className="font-display text-[14px] font-bold text-mn-gradient">Shri Ram Medical</p>
            <p className="text-[11px] font-medium text-[#475569]">Admin Console · DL No. KA-BG2-299632</p>
            <p className="mt-0.5 truncate text-[12px] text-[#64748B]">{user.email}</p>
          </div>
          <nav className="flex flex-row gap-1 overflow-x-auto lg:flex-col">
            {sidebarItems.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`inline-flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium whitespace-nowrap shrink-0 transition-all ${
                  tab === id
                    ? 'bg-mn-brand text-white shadow-xs'
                    : 'text-[#475569] hover:bg-gradient-to-r hover:from-[#F0FDFA] hover:to-[#EFF6FF] hover:text-[#0F766E]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </nav>
          <button
            type="button"
            onClick={onLogout}
            className="mt-6 hidden w-full cursor-pointer items-center gap-2 rounded-lg border border-[#E2E8F0] px-3 py-2 text-[13px] font-medium text-[#475569] hover:border-[#DC2626] hover:text-[#DC2626] lg:flex"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign out</span>
          </button>
        </aside>

        {/* Main Viewport */}
        <main className="flex-1 p-6 lg:p-8 min-w-0">
          {notice && (
            <div className="mb-5 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-2.5 text-[13px] font-medium text-[#166534]">
              {notice}
            </div>
          )}
          {error && (
            <div className="mb-5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-[13px] text-[#B91C1C]">
              {error}
            </div>
          )}

          {/* OVERVIEW TAB */}
          {tab === 'overview' && overview && (
            <div className="space-y-8">
              <div>
                <h1 className="font-display text-2xl font-bold text-[#0F172A]">Dashboard overview</h1>
                <p className="text-[13px] text-[#64748B]">Live pharmacy metrics computed directly from store data.</p>
              </div>

              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {[
                  { label: 'Total revenue', value: formatINR(overview.kpis.totalRevenue) },
                  { label: 'Total orders', value: String(overview.kpis.totalOrders) },
                  { label: 'Customers', value: String(overview.kpis.totalCustomers) },
                  { label: 'Active medicines', value: String(overview.kpis.totalMedicines) },
                  { label: 'Pending orders', value: String(overview.kpis.pendingOrders) },
                  { label: 'Delivered orders', value: String(overview.kpis.deliveredOrders) },
                  { label: 'Low-stock SKUs', value: String(overview.kpis.lowStockCount), alert: overview.kpis.lowStockCount > 0 },
                  { label: 'Expiring batches', value: String(overview.kpis.expiringCount), alert: overview.kpis.expiringCount > 0 },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-xs"
                  >
                    <div className="border-mn-top-accent h-[3px] w-full" aria-hidden="true" />
                    <div className="p-5">
                      <p className="text-[12px] font-medium text-[#64748B]">{kpi.label}</p>
                      <p
                        className={`mt-2 font-mono text-2xl font-bold tabular-nums ${
                          kpi.alert ? 'text-[#D97706]' : 'text-[#0F172A]'
                        }`}
                      >
                        {kpi.value}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 xl:col-span-8">
                  <h2 className="font-display text-[15px] font-semibold text-[#0F172A]">Monthly revenue (₹)</h2>
                  <div className="mt-4 h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={overview.monthlySales}>
                        <defs>
                          <linearGradient id="mnRevenueBar" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#10B981" />
                            <stop offset="50%" stopColor="#0EA5E9" />
                            <stop offset="100%" stopColor="#6366F1" />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} />
                        <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
                        <Tooltip formatter={(val) => formatINR(Number(val))} />
                        <Bar dataKey="revenue" fill="url(#mnRevenueBar)" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 xl:col-span-4 space-y-4">
                  <h2 className="font-display text-[15px] font-semibold text-[#0F172A] flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-[#D97706]" />
                    <span>Inventory alerts</span>
                  </h2>
                  <div className="divide-y divide-[#F1F5F9] text-[13px]">
                    {overview.lowStockProducts.map((p) => (
                      <div key={p.id} className="py-2.5 flex justify-between gap-2">
                        <span className="truncate text-[#0F172A]">{p.name}</span>
                        <span className="font-mono text-[12px] font-semibold text-[#DC2626] whitespace-nowrap">
                          {p.availableStock} left
                        </span>
                      </div>
                    ))}
                    {overview.expiringBatches.map((b) => (
                      <div key={b.id} className="py-2.5 flex justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-[#0F172A]">{b.productName}</p>
                          <p className="font-mono text-[11px] text-[#64748B]">{b.batchNumber}</p>
                        </div>
                        <span className="font-mono text-[12px] font-semibold text-[#D97706] whitespace-nowrap">
                          Exp {formatDate(b.expiryDate)}
                        </span>
                      </div>
                    ))}
                    {overview.lowStockProducts.length === 0 && overview.expiringBatches.length === 0 && (
                      <p className="py-6 text-[#64748B]">All stock levels and expiry windows are healthy.</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* MEDICINES TAB */}
          {tab === 'products' && (
            <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold text-[#0F172A]">Medicine management</h1>

              <form onSubmit={handleCreateProduct} className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-4">
                <h2 className="font-display text-[15px] font-semibold text-[#0F172A]">Add new medicine</h2>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                  <input required placeholder="SKU (e.g. MN-VIT-099)" value={newProduct.sku} onChange={(e) => setNewProduct({ ...newProduct, sku: e.target.value })} className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13px]" />
                  <input required placeholder="Product name" value={newProduct.name} onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })} className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13px] md:col-span-2" />
                  <input required placeholder="Manufacturer" value={newProduct.manufacturer} onChange={(e) => setNewProduct({ ...newProduct, manufacturer: e.target.value })} className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13px]" />
                  <select value={newProduct.categoryId} onChange={(e) => setNewProduct({ ...newProduct, categoryId: e.target.value })} className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13px]">
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  <select value={newProduct.brandId} onChange={(e) => setNewProduct({ ...newProduct, brandId: e.target.value })} className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13px]">
                    {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                  <input required type="number" placeholder="MRP (₹)" value={newProduct.mrp} onChange={(e) => setNewProduct({ ...newProduct, mrp: e.target.value })} className="rounded-lg border border-[#CBD5E1] px-3 py-2 font-mono text-[13px]" />
                  <input required type="number" placeholder="Discount %" value={newProduct.discountPercent} onChange={(e) => setNewProduct({ ...newProduct, discountPercent: e.target.value })} className="rounded-lg border border-[#CBD5E1] px-3 py-2 font-mono text-[13px]" />
                  <input required placeholder="Description" value={newProduct.description} onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })} className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13px] md:col-span-3" />
                  <label className="flex items-center gap-2 text-[13px] text-[#334155]">
                    <input type="checkbox" checked={newProduct.rxRequired} onChange={(e) => setNewProduct({ ...newProduct, rxRequired: e.target.checked })} />
                    <span>Rx required</span>
                  </label>
                </div>
                <button type="submit" className="cursor-pointer rounded-lg bg-[#0D9488] px-5 py-2 text-[13px] font-semibold text-white hover:bg-[#0F766E]">
                  Create medicine
                </button>
              </form>

              <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
                <table className="w-full text-left text-[13px]">
                  <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Medicine</th>
                      <th className="px-4 py-3 font-medium">Category</th>
                      <th className="px-4 py-3 text-right font-medium">Price</th>
                      <th className="px-4 py-3 text-right font-medium">Stock</th>
                      <th className="px-4 py-3 font-medium">Type</th>
                      <th className="px-4 py-3 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {products.map((p) => (
                      <tr key={p.id} className={p.isArchived ? 'opacity-50' : ''}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#0F172A]">{p.name}</p>
                          <p className="font-mono text-[11px] text-[#64748B]">{p.sku}</p>
                        </td>
                        <td className="px-4 py-3 text-[#475569]">{p.categoryName}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">{formatINR(p.sellingPrice)}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">{p.availableStock}</td>
                        <td className="px-4 py-3 text-[12px]">{p.rxRequired ? 'Rx' : 'OTC'}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => toggleArchive(p.id)}
                            className="inline-flex cursor-pointer items-center gap-1 text-[12px] font-medium text-[#475569] hover:text-[#0D9488]"
                          >
                            <Archive className="h-3.5 w-3.5" />
                            <span>{p.isArchived ? 'Restore' : 'Archive'}</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* INVENTORY TAB */}
          {tab === 'inventory' && (
            <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold text-[#0F172A]">Batch-aware inventory</h1>

              <form onSubmit={handleAddBatch} className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-4">
                <h2 className="font-display text-[15px] font-semibold text-[#0F172A]">Receive new batch</h2>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                  <select required value={newBatch.productId} onChange={(e) => setNewBatch({ ...newBatch, productId: e.target.value })} className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13px] md:col-span-2">
                    {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
                  </select>
                  <input required placeholder="Batch #" value={newBatch.batchNumber} onChange={(e) => setNewBatch({ ...newBatch, batchNumber: e.target.value })} className="rounded-lg border border-[#CBD5E1] px-3 py-2 font-mono text-[13px]" />
                  <input required type="number" placeholder="Qty" value={newBatch.availableStock} onChange={(e) => setNewBatch({ ...newBatch, availableStock: e.target.value })} className="rounded-lg border border-[#CBD5E1] px-3 py-2 font-mono text-[13px]" />
                  <input required type="date" value={newBatch.manufacturingDate} onChange={(e) => setNewBatch({ ...newBatch, manufacturingDate: e.target.value })} className="rounded-lg border border-[#CBD5E1] px-3 py-2 font-mono text-[13px]" />
                  <input required type="date" value={newBatch.expiryDate} onChange={(e) => setNewBatch({ ...newBatch, expiryDate: e.target.value })} className="rounded-lg border border-[#CBD5E1] px-3 py-2 font-mono text-[13px]" />
                  <input required type="number" placeholder="Purchase ₹" value={newBatch.purchasePrice} onChange={(e) => setNewBatch({ ...newBatch, purchasePrice: e.target.value })} className="rounded-lg border border-[#CBD5E1] px-3 py-2 font-mono text-[13px]" />
                  <input required type="number" placeholder="Selling ₹" value={newBatch.sellingPrice} onChange={(e) => setNewBatch({ ...newBatch, sellingPrice: e.target.value })} className="rounded-lg border border-[#CBD5E1] px-3 py-2 font-mono text-[13px]" />
                </div>
                <button type="submit" className="cursor-pointer rounded-lg bg-[#0D9488] px-5 py-2 text-[13px] font-semibold text-white hover:bg-[#0F766E]">
                  Add batch
                </button>
              </form>

              <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
                <table className="w-full text-left text-[13px]">
                  <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Medicine</th>
                      <th className="px-4 py-3 font-medium">Batch #</th>
                      <th className="px-4 py-3 font-medium">Expiry</th>
                      <th className="px-4 py-3 text-right font-medium">Stock</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 text-right font-medium">Adjust</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {batches.map((b) => (
                      <tr key={b.id}>
                        <td className="px-4 py-3 font-medium text-[#0F172A]">{b.productName}</td>
                        <td className="px-4 py-3 font-mono text-[12px]">{b.batchNumber}</td>
                        <td className="px-4 py-3 font-mono text-[12px]">{b.expiryDate}</td>
                        <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">{b.availableStock}</td>
                        <td className="px-4 py-3 text-[12px]">
                          {b.isExpired ? (
                            <span className="font-semibold text-[#DC2626]">Expired</span>
                          ) : b.isExpiringSoon ? (
                            <span className="font-semibold text-[#D97706]">Expiring soon</span>
                          ) : b.isLowStock ? (
                            <span className="font-semibold text-[#D97706]">Low stock</span>
                          ) : (
                            <span className="text-[#16A34A]">Healthy</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <button type="button" onClick={() => adjustBatch(b.id, -5)} className="cursor-pointer rounded border border-[#CBD5E1] px-2 py-0.5 font-mono text-[12px] hover:bg-[#F1F5F9]">-5</button>
                          <button type="button" onClick={() => adjustBatch(b.id, 10)} className="ml-1.5 cursor-pointer rounded border border-[#0D9488] px-2 py-0.5 font-mono text-[12px] text-[#0D9488] hover:bg-[#F0FDFA]">+10</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
                <h2 className="font-display text-[15px] font-semibold text-[#0F172A] mb-3">Recent stock transactions</h2>
                <div className="max-h-60 overflow-y-auto divide-y divide-[#F1F5F9] text-[12px]">
                  {transactions.map((t) => (
                    <div key={t.id} className="flex items-center justify-between gap-4 py-2">
                      <div>
                        <span className="font-medium text-[#0F172A]">{t.productName}</span>
                        <span className="ml-2 font-mono text-[#64748B]">{t.batchNumber}</span>
                        <span className="ml-2 text-[#64748B]">· {t.reason}</span>
                      </div>
                      <span className={`font-mono font-semibold tabular-nums ${t.quantityDelta >= 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}>
                        {t.quantityDelta >= 0 ? `+${t.quantityDelta}` : t.quantityDelta} (bal {t.balanceAfter})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ORDERS TAB */}
          {tab === 'orders' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="font-display text-2xl font-bold text-[#0F172A]">Order management</h1>
                <input
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search order #, customer, status…"
                  className="w-72 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-[13px]"
                />
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
                <table className="w-full text-left text-[13px]">
                  <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Order</th>
                      <th className="px-4 py-3 font-medium">Customer</th>
                      <th className="px-4 py-3 text-right font-medium">Total</th>
                      <th className="px-4 py-3 font-medium">Payment</th>
                      <th className="px-4 py-3 font-medium">Workflow status</th>
                      <th className="px-4 py-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {filteredOrders.map((o) => (
                      <tr key={o.id}>
                        <td className="px-4 py-3">
                          <p className="font-mono font-semibold text-[#0F172A]">{o.orderNumber}</p>
                          <p className="text-[11px] text-[#64748B]">{formatDate(o.createdAt)}</p>
                        </td>
                        <td className="px-4 py-3">{o.customerName}</td>
                        <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">{formatINR(o.totalAmount)}</td>
                        <td className="px-4 py-3 text-[12px]">{o.paymentMethod} · {o.paymentStatus}</td>
                        <td className="px-4 py-3">
                          <select
                            value={o.status}
                            onChange={(e) => updateOrderStatus(o.id, e.target.value as OrderStatus)}
                            className="rounded border border-[#CBD5E1] bg-white px-2 py-1 text-[12px]"
                          >
                            {['PENDING', 'PRESCRIPTION_REVIEW', 'CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED', 'DELIVERED', 'PRESCRIPTION_REJECTED', 'CANCELLED', 'REFUNDED'].map((st) => (
                              <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await apiRequest<{ invoice: Invoice; pharmacy: AppSettings }>(`/orders/${o.id}/invoice`);
                              if (res.invoice) setInvoiceModal(res);
                            }}
                            className="cursor-pointer text-[12px] font-medium text-[#0D9488] hover:underline"
                          >
                            Invoice
                          </button>
                          {o.status !== 'REFUNDED' && o.paymentStatus === 'CAPTURED' && (
                            <button
                              type="button"
                              onClick={() => issueRefund(o.id)}
                              className="cursor-pointer text-[12px] font-medium text-[#DC2626] hover:underline"
                            >
                              Refund
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* PRESCRIPTIONS TAB */}
          {tab === 'prescriptions' && (
            <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold text-[#0F172A]">Prescription verification queue</h1>
              {prescriptions.length === 0 ? (
                <div className="rounded-xl border border-[#E2E8F0] bg-white p-12 text-center text-[14px] text-[#64748B]">
                  No prescriptions uploaded yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {prescriptions.map((rx) => (
                    <div key={rx.id} className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <p className="font-semibold text-[#0F172A]">{rx.fileName}</p>
                          <p className="text-[12px] text-[#64748B]">
                            {rx.customerName} ({rx.customerEmail}) · {formatDate(rx.createdAt)}
                          </p>
                          <p className="mt-1 text-[12px] font-semibold text-[#0D9488]">
                            {rx.status.replace(/_/g, ' ')}
                            {rx.rejectionReason ? ` — ${rx.rejectionReason}` : ''}
                          </p>
                        </div>
                        <a
                          href={rx.previewUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-[12px] font-semibold hover:border-[#0D9488]"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          <span>Secure preview</span>
                        </a>
                      </div>

                      {rx.status === 'PENDING_REVIEW' && (
                        <div className="flex flex-wrap items-center gap-2 border-t border-[#F1F5F9] pt-3">
                          <input
                            placeholder="Rejection reason (required if rejecting)"
                            value={rxRejectReasons[rx.id] ?? ''}
                            onChange={(e) => setRxRejectReasons({ ...rxRejectReasons, [rx.id]: e.target.value })}
                            className="flex-1 min-w-[220px] rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-[13px]"
                          />
                          <button type="button" onClick={() => reviewPrescription(rx.id, 'APPROVED')} className="cursor-pointer rounded-lg bg-[#16A34A] px-4 py-1.5 text-[12px] font-semibold text-white">Approve</button>
                          <button type="button" onClick={() => reviewPrescription(rx.id, 'REJECTED')} className="cursor-pointer rounded-lg bg-[#DC2626] px-4 py-1.5 text-[12px] font-semibold text-white">Reject</button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* CUSTOMERS & TICKETS */}
          {tab === 'customers' && (
            <div className="space-y-8">
              <div>
                <h1 className="font-display text-2xl font-bold text-[#0F172A]">Customers</h1>
                <div className="mt-4 overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
                  <table className="w-full text-left text-[13px]">
                    <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
                      <tr>
                        <th className="px-4 py-3 font-medium">Name</th>
                        <th className="px-4 py-3 font-medium">Email</th>
                        <th className="px-4 py-3 text-right font-medium">Orders</th>
                        <th className="px-4 py-3 text-right font-medium">Total spent</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9]">
                      {customers.map((c) => (
                        <tr key={c.id}>
                          <td className="px-4 py-3 font-medium text-[#0F172A]">{c.fullName}</td>
                          <td className="px-4 py-3 text-[#475569]">{c.email}</td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums">{c.orderCount}</td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums">{formatINR(c.totalSpent)}</td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={async () => {
                                await apiRequest(`/admin/customers/${c.id}/status`, { method: 'PATCH' });
                                loadAllAdminData();
                              }}
                              className={`cursor-pointer text-[12px] font-semibold ${c.isActive ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}
                            >
                              {c.isActive ? 'Active' : 'Suspended'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <h2 className="font-display text-lg font-bold text-[#0F172A]">Support tickets</h2>
                <div className="mt-3 space-y-3">
                  {tickets.map((t) => (
                    <div key={t.id} className="rounded-xl border border-[#E2E8F0] bg-white p-4 text-[13px] flex flex-wrap justify-between gap-4">
                      <div>
                        <p className="font-semibold text-[#0F172A]">{t.subject}</p>
                        <p className="text-[#475569] mt-0.5">{t.message}</p>
                        <p className="text-[11px] text-[#64748B] mt-1">{t.customerName} · {t.status}</p>
                      </div>
                      {t.status !== 'RESOLVED' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await apiRequest(`/admin/tickets/${t.id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ status: 'RESOLVED', response: 'Resolved by Shri Ram Medical And General Stores support desk.' }),
                            });
                            loadAllAdminData();
                          }}
                          className="cursor-pointer self-start rounded-lg border border-[#0D9488] px-3 py-1.5 text-[12px] font-semibold text-[#0D9488]"
                        >
                          Mark resolved
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* COUPONS & PAYMENTS */}
          {tab === 'coupons' && (
            <div className="space-y-8">
              <form onSubmit={handleCreateCoupon} className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-4">
                <h1 className="font-display text-xl font-bold text-[#0F172A]">Coupons & payments</h1>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                  <input required placeholder="Code (e.g. SAVE20)" value={newCoupon.code} onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })} className="rounded-lg border border-[#CBD5E1] px-3 py-2 font-mono text-[13px]" />
                  <input required placeholder="Description" value={newCoupon.description} onChange={(e) => setNewCoupon({ ...newCoupon, description: e.target.value })} className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13px] md:col-span-2" />
                  <input required type="number" placeholder="Value" value={newCoupon.discountValue} onChange={(e) => setNewCoupon({ ...newCoupon, discountValue: e.target.value })} className="rounded-lg border border-[#CBD5E1] px-3 py-2 font-mono text-[13px]" />
                </div>
                <button type="submit" className="cursor-pointer rounded-lg bg-[#0D9488] px-5 py-2 text-[13px] font-semibold text-white">Create coupon</button>
              </form>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {coupons.map((c) => (
                  <div key={c.id} className="rounded-xl border border-[#E2E8F0] bg-white p-4">
                    <div className="flex justify-between">
                      <span className="font-mono font-bold text-[#0D9488]">{c.code}</span>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiRequest(`/admin/coupons/${c.id}/toggle`, { method: 'PATCH' });
                          loadAllAdminData();
                        }}
                        className="cursor-pointer text-[12px] font-semibold text-[#475569]"
                      >
                        {c.isActive ? 'Disable' : 'Enable'}
                      </button>
                    </div>
                    <p className="mt-1 text-[13px] text-[#334155]">{c.description}</p>
                    <p className="mt-2 font-mono text-[11px] text-[#64748B]">
                      Used {c.usedCount}/{c.usageLimit} · Exp {c.expiresAt}
                    </p>
                  </div>
                ))}
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
                <table className="w-full text-left text-[13px]">
                  <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Order</th>
                      <th className="px-4 py-3 font-medium">Customer</th>
                      <th className="px-4 py-3 font-medium">Provider / Method</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 text-right font-medium">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {payments.map((p) => (
                      <tr key={p.id}>
                        <td className="px-4 py-3 font-mono">{p.orderNumber}</td>
                        <td className="px-4 py-3">{p.customerName}</td>
                        <td className="px-4 py-3">{p.provider} · {p.method}</td>
                        <td className="px-4 py-3 font-medium">{p.status}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">{formatINR(p.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* REPORTS TAB */}
          {tab === 'reports' && report && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 no-print">
                <h1 className="font-display text-2xl font-bold text-[#0F172A]">Reports & exports</h1>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      downloadCSV(
                        'shri-ram-medical-orders-report.csv',
                        orders.map((o) => ({
                          OrderNumber: o.orderNumber,
                          Date: o.createdAt,
                          Customer: o.customerName,
                          Status: o.status,
                          Payment: o.paymentMethod,
                          PaymentStatus: o.paymentStatus,
                          TotalINR: o.totalAmount,
                        }))
                      )
                    }
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0D9488] px-4 py-2 text-[13px] font-semibold text-white"
                  >
                    <Download className="h-4 w-4" />
                    <span>Export Excel (CSV)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-[13px] font-semibold text-[#334155]"
                  >
                    <Printer className="h-4 w-4" />
                    <span>Print / PDF</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
                  <p className="text-[12px] text-[#64748B]">Avg order value</p>
                  <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{formatINR(report.summary.averageOrderValue)}</p>
                </div>
                <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
                  <p className="text-[12px] text-[#64748B]">Captured payments</p>
                  <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{formatINR(report.summary.capturedPayments)}</p>
                </div>
                <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
                  <p className="text-[12px] text-[#64748B]">Inventory cost value</p>
                  <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{formatINR(report.inventoryValuation)}</p>
                </div>
                <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
                  <p className="text-[12px] text-[#64748B]">Retail stock value</p>
                  <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{formatINR(report.potentialRetailValue)}</p>
                </div>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-white overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Best-selling medicine</th>
                      <th className="px-4 py-3 font-medium">SKU</th>
                      <th className="px-4 py-3 text-right font-medium">Units sold</th>
                      <th className="px-4 py-3 text-right font-medium">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {report.bestSellers.map((row) => (
                      <tr key={row.sku}>
                        <td className="px-4 py-3 font-medium text-[#0F172A]">{row.name}</td>
                        <td className="px-4 py-3 font-mono text-[12px]">{row.sku}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">{row.unitsSold}</td>
                        <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">{formatINR(row.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SETTINGS TAB */}
          {tab === 'settings' && settings && (
            <form onSubmit={saveSettings} className="max-w-2xl space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-6">
              <h1 className="font-display text-2xl font-bold text-[#0F172A]">Application settings</h1>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#475569]">Pharmacy name</label>
                  <input value={settings.pharmacyName} onChange={(e) => setSettings({ ...settings, pharmacyName: e.target.value })} className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13px]" />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#475569]">Drug license #</label>
                  <input value={settings.licenseNumber} onChange={(e) => setSettings({ ...settings, licenseNumber: e.target.value })} className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 font-mono text-[13px]" />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[12px] font-medium text-[#475569]">Store address</label>
                  <textarea rows={2} value={settings.address ?? ''} onChange={(e) => setSettings({ ...settings, address: e.target.value })} className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13px]" />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#475569]">Support email</label>
                  <input value={settings.supportEmail} onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })} className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13px]" />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#475569]">Support phone</label>
                  <input value={settings.supportPhone} onChange={(e) => setSettings({ ...settings, supportPhone: e.target.value })} className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13px]" />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#475569]">Free delivery threshold (₹)</label>
                  <input type="number" value={settings.freeDeliveryThreshold} onChange={(e) => setSettings({ ...settings, freeDeliveryThreshold: Number(e.target.value) })} className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 font-mono text-[13px]" />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#475569]">GST %</label>
                  <input type="number" value={settings.gstPercent} onChange={(e) => setSettings({ ...settings, gstPercent: Number(e.target.value) })} className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 font-mono text-[13px]" />
                </div>
              </div>
              <button type="submit" className="cursor-pointer rounded-lg bg-[#0D9488] px-6 py-2.5 text-[13px] font-semibold text-white hover:bg-[#0F766E]">
                Save settings
              </button>
            </form>
          )}

          {/* AUDIT LOGS TAB */}
          {tab === 'audit' && (
            <div className="space-y-4">
              <h1 className="font-display text-2xl font-bold text-[#0F172A]">Audit logs</h1>
              <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
                <table className="w-full text-left text-[12px]">
                  <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Timestamp</th>
                      <th className="px-4 py-3 font-medium">Actor</th>
                      <th className="px-4 py-3 font-medium">Action</th>
                      <th className="px-4 py-3 font-medium">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {auditLogs.map((l) => (
                      <tr key={l.id}>
                        <td className="px-4 py-2.5 font-mono text-[#64748B] whitespace-nowrap">{formatDate(l.createdAt)}</td>
                        <td className="px-4 py-2.5">{l.actorEmail ?? 'System'}</td>
                        <td className="px-4 py-2.5 font-mono font-medium text-[#0F172A]">{l.action}</td>
                        <td className="px-4 py-2.5 text-[#475569]">{l.details ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>

      {invoiceModal && (
        <InvoiceModal
          invoice={invoiceModal.invoice}
          pharmacy={invoiceModal.pharmacy}
          onClose={() => setInvoiceModal(null)}
        />
      )}
    </div>
  );
}
