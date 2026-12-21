import { useEffect, useState, type FormEvent } from 'react';
import {
  FileText,
  FileUp,
  LogOut,
  MapPin,
  Package,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { InvoiceModal } from '../components/InvoiceModal';
import { apiRequest, formatDate, formatINR } from '../lib/api';
import type {
  AppSettings,
  AuthUser,
  CustomerAddress,
  Invoice,
  Order,
  Prescription,
  Product,
  SupportTicket,
} from '../lib/types';

// =========================================================================
// Prescriptions View
// =========================================================================

interface PrescriptionsViewProps {
  user: AuthUser | null;
  prescriptions: Prescription[];
  onRefresh: () => void;
  onRequireAuth: () => void;
}

export function PrescriptionsView({
  user,
  prescriptions,
  onRefresh,
  onRequireAuth,
}: PrescriptionsViewProps) {
  const [file, setFile] = useState<File | null>(null);
  const [doctorName, setDoctorName] = useState('');
  const [notes, setNotes] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  if (!user || user.role !== 'CUSTOMER') {
    return (
      <div className="mx-auto max-w-xl px-6 py-20 text-center">
        <FileUp className="mx-auto h-10 w-10 text-[#0D9488]" />
        <h1 className="mt-4 font-display text-2xl font-bold text-[#0F172A]">
          Secure prescription vault
        </h1>
        <p className="mt-2 text-[14px] text-[#475569]">
          Sign in with your customer account to upload prescriptions and link them directly to medicine orders.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="mt-6 cursor-pointer rounded-lg bg-[#0D9488] px-6 py-2.5 text-[14px] font-semibold text-white hover:bg-[#0F766E]"
        >
          Sign in / Register
        </button>
      </div>
    );
  }

  async function handleUpload(e: FormEvent) {
    e.preventDefault();
    if (!file) {
      setError('Select a PDF, JPG, PNG, or WEBP file.');
      return;
    }
    setError('');
    setSuccess('');
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      if (doctorName.trim()) fd.append('doctorName', doctorName.trim());
      if (notes.trim()) fd.append('notes', notes.trim());
      await apiRequest('/prescriptions', { method: 'POST', body: fd });
      setFile(null);
      setDoctorName('');
      setNotes('');
      setSuccess('Prescription uploaded securely and queued for pharmacy review.');
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-10">
      <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A]">
        Prescriptions
      </h1>
      <p className="mt-1 text-[14px] text-[#64748B]">
        Uploaded files are stored privately and reviewed via authorized temporary links.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <form
          onSubmit={handleUpload}
          className="space-y-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 lg:col-span-5"
        >
          <h2 className="font-display text-lg font-semibold text-[#0F172A]">Upload new prescription</h2>
          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-[#334155]">
              Document (PDF, JPG, PNG, WEBP · max 5 MB)
            </label>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-[13px]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[13px] font-medium text-[#334155]">Doctor’s name (optional)</label>
            <input
              type="text"
              value={doctorName}
              onChange={(e) => setDoctorName(e.target.value)}
              placeholder="Dr. Rajesh Kulkarni"
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-[13px]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[13px] font-medium text-[#334155]">Notes for pharmacist (optional)</label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., 30-day refill requested"
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-[13px]"
            />
          </div>
          {error && <p className="text-[13px] text-[#DC2626]">{error}</p>}
          {success && <p className="text-[13px] text-[#16A34A]">{success}</p>}
          <button
            type="submit"
            disabled={uploading}
            className="w-full cursor-pointer rounded-lg bg-[#0D9488] py-2.5 text-[14px] font-semibold text-white hover:bg-[#0F766E] disabled:opacity-60"
          >
            {uploading ? 'Uploading…' : 'Upload securely'}
          </button>
        </form>

        <div className="space-y-4 lg:col-span-7">
          <h2 className="font-display text-lg font-semibold text-[#0F172A]">
            Your uploaded prescriptions ({prescriptions.length})
          </h2>
          {prescriptions.length === 0 ? (
            <div className="rounded-xl border border-[#E2E8F0] p-10 text-center text-[14px] text-[#64748B]">
              No prescriptions uploaded yet.
            </div>
          ) : (
            <div className="divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0] bg-white">
              {prescriptions.map((rx) => (
                <div key={rx.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
                  <div>
                    <p className="font-medium text-[#0F172A]">{rx.fileName}</p>
                    <p className="mt-0.5 text-[12px] text-[#64748B]">
                      Uploaded {formatDate(rx.createdAt)}
                      {rx.doctorName ? ` · ${rx.doctorName}` : ''}
                    </p>
                    <p
                      className={`mt-1 text-[12px] font-semibold ${
                        rx.status === 'APPROVED'
                          ? 'text-[#16A34A]'
                          : rx.status === 'REJECTED'
                            ? 'text-[#DC2626]'
                            : 'text-[#D97706]'
                      }`}
                    >
                      {rx.status.replace(/_/g, ' ')}
                      {rx.rejectionReason ? ` — ${rx.rejectionReason}` : ''}
                    </p>
                  </div>
                  <a
                    href={rx.previewUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-[12px] font-semibold text-[#334155] hover:border-[#0D9488] hover:text-[#0D9488]"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>Preview</span>
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// My Orders View
// =========================================================================

interface OrdersViewProps {
  user: AuthUser | null;
  orders: Order[];
  products: Product[];
  onRefresh: () => void;
  onRequireAuth: () => void;
  onReorder: (order: Order) => void;
}

const STEPS = ['PENDING', 'PRESCRIPTION_REVIEW', 'CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED', 'DELIVERED'];

export function OrdersView({
  user,
  orders,
  onRefresh,
  onRequireAuth,
  onReorder,
}: OrdersViewProps) {
  const [invoiceModal, setInvoiceModal] = useState<{ invoice: Invoice; pharmacy: AppSettings } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  if (!user || user.role !== 'CUSTOMER') {
    return (
      <div className="mx-auto max-w-xl px-6 py-20 text-center">
        <Package className="mx-auto h-10 w-10 text-[#0D9488]" />
        <h1 className="mt-4 font-display text-2xl font-bold text-[#0F172A]">
          Track your medicine orders
        </h1>
        <p className="mt-2 text-[14px] text-[#475569]">
          Sign in to inspect delivery status, download GST invoices, and reorder in one click.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="mt-6 cursor-pointer rounded-lg bg-[#0D9488] px-6 py-2.5 text-[14px] font-semibold text-white hover:bg-[#0F766E]"
        >
          Sign in / Register
        </button>
      </div>
    );
  }

  async function viewInvoice(orderId: string) {
    setError('');
    try {
      const res = await apiRequest<{ invoice: Invoice; pharmacy: AppSettings }>(`/orders/${orderId}/invoice`);
      if (res.invoice) {
        setInvoiceModal(res);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load invoice.');
    }
  }

  async function cancelOrder(orderId: string) {
    setBusyId(orderId);
    setError('');
    try {
      await apiRequest(`/orders/${orderId}/cancel`, { method: 'POST' });
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not cancel order.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-10">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A]">My orders</h1>
          <p className="mt-1 text-[14px] text-[#64748B]">Track live fulfillment status and download invoices.</p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-[13px] font-medium hover:bg-[#F8FAFC]"
        >
          <RefreshCw className="h-4 w-4" />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div className="mt-4 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 text-[13px] text-[#B91C1C]">
          {error}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="mt-8 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-16 text-center text-[14px] text-[#64748B]">
          You haven’t placed any orders yet.
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          {orders.map((order) => {
            const canCancel = !['SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED'].includes(order.status);
            const activeStepIdx = STEPS.indexOf(order.status);

            return (
              <div key={order.id} className="rounded-xl border border-[#E2E8F0] bg-white p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F1F5F9] pb-4">
                  <div>
                    <p className="font-mono text-[15px] font-bold text-[#0F172A]">{order.orderNumber}</p>
                    <p className="mt-0.5 text-[12px] text-[#64748B]">
                      Placed {formatDate(order.createdAt)} · {order.paymentMethod} · {order.paymentStatus}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-[17px] font-bold text-[#0F172A] tabular-nums">
                      {formatINR(order.totalAmount)}
                    </p>
                    <p
                      className={`text-[12px] font-semibold ${
                        order.status === 'DELIVERED'
                          ? 'text-[#16A34A]'
                          : order.status === 'CANCELLED' || order.status === 'PRESCRIPTION_REJECTED'
                            ? 'text-[#DC2626]'
                            : 'text-[#0D9488]'
                      }`}
                    >
                      {order.status.replace(/_/g, ' ')}
                    </p>
                  </div>
                </div>

                {/* Progress timeline */}
                {activeStepIdx >= 0 && (
                  <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-7">
                    {STEPS.map((st, idx) => (
                      <div key={st} className="space-y-1">
                        <div
                          className={`h-1.5 rounded-full ${
                            idx <= activeStepIdx ? 'bg-[#0D9488]' : 'bg-[#E2E8F0]'
                          }`}
                        />
                        <p className={`text-[10px] ${idx <= activeStepIdx ? 'font-semibold text-[#0F172A]' : 'text-[#94A3B8]'}`}>
                          {st.replace('PRESCRIPTION_', 'RX ').replace(/_/g, ' ')}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                <ul className="mt-5 divide-y divide-[#F1F5F9] text-[13px]">
                  {order.items.map((item, i) => (
                    <li key={i} className="flex justify-between py-2">
                      <span className="text-[#334155]">
                        {item.productName} <span className="text-[#94A3B8]">× {item.quantity}</span>
                      </span>
                      <span className="font-mono tabular-nums text-[#0F172A]">
                        {formatINR(item.totalPrice)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[#F1F5F9] pt-4">
                  <button
                    type="button"
                    onClick={() => viewInvoice(order.id)}
                    className="cursor-pointer rounded-lg border border-[#CBD5E1] px-4 py-1.5 text-[12px] font-semibold text-[#334155] hover:border-[#0D9488] hover:text-[#0D9488]"
                  >
                    Download invoice
                  </button>
                  <button
                    type="button"
                    onClick={() => onReorder(order)}
                    className="cursor-pointer rounded-lg bg-[#0D9488] px-4 py-1.5 text-[12px] font-semibold text-white hover:bg-[#0F766E]"
                  >
                    Reorder medicines
                  </button>
                  {canCancel && (
                    <button
                      type="button"
                      disabled={busyId === order.id}
                      onClick={() => cancelOrder(order.id)}
                      className="cursor-pointer text-[12px] font-semibold text-[#DC2626] hover:underline ml-auto"
                    >
                      {busyId === order.id ? 'Cancelling…' : 'Cancel order'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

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

// =========================================================================
// Customer Profile, Addresses & Support Tickets
// =========================================================================

interface AccountViewProps {
  user: AuthUser;
  onUserUpdated: (user: AuthUser) => void;
  onLogout: () => void;
}

export function AccountView({ user, onUserUpdated, onLogout }: AccountViewProps) {
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone);
  const [profileMsg, setProfileMsg] = useState('');
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [newAddr, setNewAddr] = useState({ label: 'Home', recipientName: user.fullName, phone: user.phone, line1: '', city: '', state: '', postalCode: '' });
  const [ticketForm, setTicketForm] = useState({ subject: '', message: '' });

  async function loadAccountData() {
    const [addrRes, tktRes] = await Promise.all([
      apiRequest<{ addresses: CustomerAddress[] }>('/addresses'),
      apiRequest<{ tickets: SupportTicket[] }>('/tickets'),
    ]);
    setAddresses(addrRes.addresses);
    setTickets(tktRes.tickets);
  }

  useEffect(() => {
    loadAccountData().catch(() => undefined);
  }, []);

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    const res = await apiRequest<{ user: AuthUser }>('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify({ fullName, phone }),
    });
    onUserUpdated(res.user);
    setProfileMsg('Profile saved.');
  }

  async function addAddress(e: FormEvent) {
    e.preventDefault();
    await apiRequest('/addresses', { method: 'POST', body: JSON.stringify(newAddr) });
    setNewAddr({ label: 'Home', recipientName: user.fullName, phone: user.phone, line1: '', city: '', state: '', postalCode: '' });
    loadAccountData();
  }

  async function removeAddress(id: string) {
    await apiRequest(`/addresses/${id}`, { method: 'DELETE' });
    loadAccountData();
  }

  async function createTicket(e: FormEvent) {
    e.preventDefault();
    await apiRequest('/tickets', { method: 'POST', body: JSON.stringify(ticketForm) });
    setTicketForm({ subject: '', message: '' });
    loadAccountData();
  }

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-10 space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] pb-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#0F172A]">{user.fullName}</h1>
          <p className="text-[14px] text-[#64748B]">
            {user.email} · {user.loyaltyPoints} loyalty points
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#CBD5E1] px-4 py-2 text-[13px] font-semibold text-[#334155] hover:border-[#DC2626] hover:text-[#DC2626]"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign out</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <form onSubmit={saveProfile} className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-6">
          <h2 className="font-display text-lg font-semibold text-[#0F172A]">Profile details</h2>
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Full name"
            className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-[14px]"
          />
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone"
            className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-[14px]"
          />
          {profileMsg && <p className="text-[12px] text-[#16A34A]">{profileMsg}</p>}
          <button
            type="submit"
            className="cursor-pointer rounded-lg bg-[#0D9488] px-5 py-2 text-[13px] font-semibold text-white hover:bg-[#0F766E]"
          >
            Save profile
          </button>
        </form>

        <form onSubmit={createTicket} className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-6">
          <h2 className="font-display text-lg font-semibold text-[#0F172A]">Help & support</h2>
          <input
            required
            value={ticketForm.subject}
            onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })}
            placeholder="Subject"
            className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-[13px]"
          />
          <textarea
            required
            minLength={10}
            rows={2}
            value={ticketForm.message}
            onChange={(e) => setTicketForm({ ...ticketForm, message: e.target.value })}
            placeholder="Describe your order or prescription question…"
            className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-[13px]"
          />
          <button
            type="submit"
            className="cursor-pointer rounded-lg border border-[#0D9488] px-5 py-2 text-[13px] font-semibold text-[#0D9488] hover:bg-[#F0FDFA]"
          >
            Submit ticket
          </button>
          {tickets.length > 0 && (
            <div className="divide-y divide-[#F1F5F9] pt-2 text-[12px]">
              {tickets.map((t) => (
                <div key={t.id} className="py-2">
                  <p className="font-semibold text-[#0F172A]">
                    {t.subject} <span className="font-normal text-[#0D9488]">· {t.status}</span>
                  </p>
                  {t.response && <p className="text-[#475569] mt-0.5">Reply: {t.response}</p>}
                </div>
              ))}
            </div>
          )}
        </form>
      </div>

      {/* Saved Addresses */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
        <h2 className="font-display text-lg font-semibold text-[#0F172A] flex items-center gap-2">
          <MapPin className="h-4 w-4 text-[#0D9488]" />
          <span>Delivery addresses</span>
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {addresses.map((a) => (
            <div key={a.id} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-[13px]">
              <div className="flex items-start justify-between">
                <p className="font-semibold text-[#0F172A]">{a.label}</p>
                <button
                  type="button"
                  onClick={() => removeAddress(a.id)}
                  className="cursor-pointer text-[#94A3B8] hover:text-[#DC2626]"
                  aria-label="Delete address"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-1 text-[#334155]">{a.recipientName}</p>
              <p className="text-[#64748B]">{a.line1}, {a.city}, {a.state} {a.postalCode}</p>
            </div>
          ))}
        </div>

        <form onSubmit={addAddress} className="mt-6 grid grid-cols-1 gap-3 border-t border-[#F1F5F9] pt-5 sm:grid-cols-3">
          <input required placeholder="Label (Home/Office)" value={newAddr.label} onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })} className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13px]" />
          <input required placeholder="Street address" value={newAddr.line1} onChange={(e) => setNewAddr({ ...newAddr, line1: e.target.value })} className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13px] sm:col-span-2" />
          <input required placeholder="City" value={newAddr.city} onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13px]" />
          <input required placeholder="State" value={newAddr.state} onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })} className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13px]" />
          <div className="flex gap-2">
            <input required placeholder="PIN code" value={newAddr.postalCode} onChange={(e) => setNewAddr({ ...newAddr, postalCode: e.target.value })} className="flex-1 rounded-lg border border-[#CBD5E1] px-3 py-2 font-mono text-[13px]" />
            <button type="submit" className="cursor-pointer rounded-lg bg-[#0D9488] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#0F766E]">Add</button>
          </div>
        </form>
      </div>
    </div>
  );
}
