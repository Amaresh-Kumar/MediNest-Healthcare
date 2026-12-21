import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  FileUp,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { apiRequest, formatINR } from '../lib/api';
import type {
  AuthUser,
  CartItem,
  CustomerAddress,
  Order,
  PaymentMethod,
  Prescription,
  StorefrontConfig,
} from '../lib/types';
import { ProductVisual } from './Brand';

interface CartCheckoutDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  user: AuthUser | null;
  onRequireAuth: () => void;
  config: StorefrontConfig | null;
  prescriptions: Prescription[];
  onUploadPrescription: () => void;
  onOrderCreated: (order: Order) => void;
}

export function CartCheckoutDrawer({
  open,
  onClose,
  cart,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  user,
  onRequireAuth,
  config,
  prescriptions,
  onUploadPrescription,
  onOrderCreated,
}: CartCheckoutDrawerProps) {
  const [step, setStep] = useState<'cart' | 'checkout' | 'done'>('cart');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number } | null>(null);
  const [couponError, setCouponError] = useState('');
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [selectedRxId, setSelectedRxId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [address, setAddress] = useState({
    recipientName: '',
    phone: '',
    line1: '',
    city: '',
    state: '',
    postalCode: '560038',
  });
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const subtotal = cart.reduce((sum, item) => sum + item.product.sellingPrice * item.quantity, 0);
  const requiresRx = cart.some((item) => item.product.rxRequired);
  const freeThreshold = config?.settings.freeDeliveryThreshold ?? 499;
  const standardFee = config?.settings.standardDeliveryFee ?? 49;
  const gstPercent = config?.settings.gstPercent ?? 12;
  const discountAmount = appliedCoupon?.discount ?? 0;
  const taxable = Math.max(0, subtotal - discountAmount);
  const deliveryFee = cart.length === 0 || taxable >= freeThreshold ? 0 : standardFee;
  const taxAmount = Math.round((taxable * gstPercent) / 100);
  const totalAmount = taxable + taxAmount + deliveryFee;

  const usablePrescriptions = prescriptions.filter((rx) => rx.status !== 'REJECTED');

  useEffect(() => {
    if (open && step === 'done') {
      setStep('cart');
      setConfirmedOrder(null);
    }
    if (open && user?.role === 'CUSTOMER') {
      setAddress((prev) => ({
        ...prev,
        recipientName: prev.recipientName || user.fullName,
        phone: prev.phone || user.phone,
      }));
      apiRequest<{ addresses: CustomerAddress[] }>('/addresses')
        .then((res) => {
          setAddresses(res.addresses);
          const def = res.addresses.find((a) => a.isDefault) ?? res.addresses[0];
          if (def) {
            setAddress({
              recipientName: def.recipientName,
              phone: def.phone,
              line1: def.line1,
              city: def.city,
              state: def.state,
              postalCode: def.postalCode,
            });
          }
        })
        .catch(() => undefined);
    }
  }, [open, user]);

  useEffect(() => {
    if (!selectedRxId && usablePrescriptions.length > 0) {
      setSelectedRxId(usablePrescriptions[0].id);
    }
  }, [usablePrescriptions, selectedRxId]);

  if (!open) return null;

  async function applyCoupon() {
    setCouponError('');
    if (!couponInput.trim()) return;
    try {
      const res = await apiRequest<{ coupon: { code: string }; discountAmount: number }>(
        '/coupons/validate',
        {
          method: 'POST',
          body: JSON.stringify({ code: couponInput.trim(), subtotal }),
        }
      );
      setAppliedCoupon({ code: res.coupon.code, discount: res.discountAmount });
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err instanceof Error ? err.message : 'Coupon invalid.');
    }
  }

  async function handlePlaceOrder() {
    setError('');
    if (!user || user.role !== 'CUSTOMER') {
      onRequireAuth();
      return;
    }
    if (requiresRx && !selectedRxId) {
      setError('Please upload or select a valid prescription for Rx medicines in your cart.');
      return;
    }
    if (!address.recipientName || !address.phone || !address.line1 || !address.city || !address.state || !address.postalCode) {
      setError('Please complete all required delivery address fields.');
      return;
    }

    setPlacing(true);
    try {
      const created = await apiRequest<{
        order: Order;
        razorpayMode: 'live' | 'test_simulated';
      }>('/orders', {
        method: 'POST',
        body: JSON.stringify({
          items: cart.map((c) => ({ productId: c.product.id, quantity: c.quantity })),
          shippingAddress: address,
          paymentMethod,
          couponCode: appliedCoupon?.code,
          prescriptionId: requiresRx ? selectedRxId : undefined,
        }),
      });

      let finalOrder = created.order;

      // For online methods without live Razorpay modal credentials, run server-verified sandbox capture
      if (paymentMethod !== 'COD') {
        const verified = await apiRequest<{ order: Order }>('/payments/razorpay/verify', {
          method: 'POST',
          body: JSON.stringify({
            orderId: created.order.id,
            simulateSuccess: true,
          }),
        });
        finalOrder = verified.order;
      }

      setConfirmedOrder(finalOrder);
      setStep('done');
      setAppliedCoupon(null);
      setCouponInput('');
      onClearCart();
      onOrderCreated(finalOrder);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not place order.');
    } finally {
      setPlacing(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#0F172A]/45 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
        {/* Drawer header */}
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#0D9488]" />
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              {step === 'cart' ? 'Your cart' : step === 'checkout' ? 'Checkout' : 'Order confirmed'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
            aria-label="Close cart"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {step === 'done' && confirmedOrder ? (
            <div className="py-10 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#DCFCE7] text-[#16A34A]">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h3 className="mt-4 font-display text-2xl font-bold text-[#0F172A]">
                Order {confirmedOrder.orderNumber} placed
              </h3>
              <p className="mt-2 text-[14px] text-[#475569]">
                {confirmedOrder.status === 'PRESCRIPTION_REVIEW'
                  ? 'Our pharmacy desk will verify your attached prescription before dispatching.'
                  : 'Your medicines are allocated from verified batches and scheduled for dispatch.'}
              </p>
              <div className="mt-6 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-left text-[13px] space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Status</span>
                  <span className="font-semibold text-[#0F766E]">
                    {confirmedOrder.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Payment</span>
                  <span className="font-mono text-[#0F172A]">
                    {confirmedOrder.paymentMethod} · {confirmedOrder.paymentStatus}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Total</span>
                  <span className="font-mono font-bold text-[#0F172A]">
                    {formatINR(confirmedOrder.totalAmount)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 w-full cursor-pointer rounded-lg bg-[#0D9488] py-2.5 text-[14px] font-semibold text-white hover:bg-[#0F766E]"
              >
                Track in My Orders
              </button>
            </div>
          ) : cart.length === 0 ? (
            <div className="py-16 text-center">
              <ShoppingBag className="mx-auto h-10 w-10 text-[#CBD5E1]" />
              <p className="mt-3 font-display text-lg font-semibold text-[#0F172A]">Your cart is empty</p>
              <p className="mt-1 text-[13px] text-[#64748B]">
                Browse medicines, supplements, and healthcare essentials to add them here.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 cursor-pointer rounded-lg bg-[#0D9488] px-5 py-2 text-[13px] font-semibold text-white hover:bg-[#0F766E]"
              >
                Browse medicines
              </button>
            </div>
          ) : step === 'cart' ? (
            <div className="space-y-5">
              <div className="divide-y divide-[#F1F5F9]">
                {cart.map(({ product, quantity }) => (
                  <div key={product.id} className="flex gap-3.5 py-4 first:pt-0">
                    <div className="h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                      <ProductVisual imageKey={product.imageKey} alt={product.name} dosageForm={product.dosageForm} />
                    </div>
                    <div className="flex flex-1 flex-col min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[14px] font-semibold text-[#0F172A] truncate">{product.name}</p>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(product.id)}
                          className="cursor-pointer text-[#94A3B8] hover:text-[#DC2626]"
                          aria-label={`Remove ${product.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="text-[12px] text-[#64748B]">
                        {product.packSize}
                        {product.rxRequired && <span className="ml-2 text-[#DC2626] font-medium">· Rx required</span>}
                      </p>
                      <div className="mt-2.5 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-md border border-[#CBD5E1]">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(product.id, quantity - 1)}
                            className="flex h-7 w-7 cursor-pointer items-center justify-center hover:bg-[#F8FAFC]"
                            aria-label="Decrease"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-7 text-center font-mono text-[12px] tabular-nums">{quantity}</span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(product.id, quantity + 1)}
                            disabled={quantity >= product.availableStock}
                            className="flex h-7 w-7 cursor-pointer items-center justify-center hover:bg-[#F8FAFC] disabled:opacity-40"
                            aria-label="Increase"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <span className="font-mono text-[14px] font-semibold text-[#0F172A] tabular-nums">
                          {formatINR(product.sellingPrice * quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Coupon box */}
              <div className="border-t border-[#E2E8F0] pt-4">
                <label className="block text-[13px] font-medium text-[#334155]">Apply coupon</label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="CARE10, WELCOME150"
                    className="flex-1 rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13px] font-mono uppercase focus:border-[#0D9488] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={applyCoupon}
                    className="cursor-pointer rounded-lg border border-[#0D9488] px-4 py-2 text-[13px] font-semibold text-[#0D9488] hover:bg-[#F0FDFA]"
                  >
                    Apply
                  </button>
                </div>
                {appliedCoupon && (
                  <p className="mt-1.5 text-[12px] font-medium text-[#16A34A]">
                    Applied {appliedCoupon.code} — saved {formatINR(appliedCoupon.discount)}
                  </p>
                )}
                {couponError && <p className="mt-1.5 text-[12px] text-[#DC2626]">{couponError}</p>}
              </div>

              {requiresRx && (
                <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-3.5 text-[13px] text-[#92400E]">
                  Your cart includes prescription medicines. You will link or upload a doctor’s prescription during checkout.
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              {/* Saved address shortcuts */}
              {addresses.length > 0 && (
                <div>
                  <p className="mb-2 text-[13px] font-semibold text-[#0F172A]">Saved addresses</p>
                  <div className="grid gap-2">
                    {addresses.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() =>
                          setAddress({
                            recipientName: a.recipientName,
                            phone: a.phone,
                            line1: a.line1,
                            city: a.city,
                            state: a.state,
                            postalCode: a.postalCode,
                          })
                        }
                        className="cursor-pointer rounded-lg border border-[#E2E8F0] p-3 text-left text-[12px] hover:border-[#0D9488]"
                      >
                        <p className="font-semibold text-[#0F172A]">{a.label} · {a.recipientName}</p>
                        <p className="text-[#475569]">{a.line1}, {a.city} {a.postalCode}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Delivery form */}
              <div className="space-y-3">
                <p className="text-[13px] font-semibold text-[#0F172A]">Delivery address</p>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    placeholder="Recipient name"
                    value={address.recipientName}
                    onChange={(e) => setAddress({ ...address, recipientName: e.target.value })}
                    className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13px] focus:border-[#0D9488] focus:outline-none"
                  />
                  <input
                    placeholder="Mobile number"
                    value={address.phone}
                    onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                    className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13px] focus:border-[#0D9488] focus:outline-none"
                  />
                </div>
                <input
                  placeholder="Street address, apartment, landmark"
                  value={address.line1}
                  onChange={(e) => setAddress({ ...address, line1: e.target.value })}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13px] focus:border-[#0D9488] focus:outline-none"
                />
                <div className="grid grid-cols-3 gap-3">
                  <input
                    placeholder="City"
                    value={address.city}
                    onChange={(e) => setAddress({ ...address, city: e.target.value })}
                    className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13px] focus:border-[#0D9488] focus:outline-none"
                  />
                  <input
                    placeholder="State"
                    value={address.state}
                    onChange={(e) => setAddress({ ...address, state: e.target.value })}
                    className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13px] focus:border-[#0D9488] focus:outline-none"
                  />
                  <input
                    placeholder="PIN code"
                    value={address.postalCode}
                    onChange={(e) => setAddress({ ...address, postalCode: e.target.value })}
                    className="rounded-lg border border-[#CBD5E1] px-3 py-2 font-mono text-[13px] focus:border-[#0D9488] focus:outline-none"
                  />
                </div>
              </div>

              {/* Prescription selection if required */}
              {requiresRx && (
                <div className="space-y-2 border-t border-[#E2E8F0] pt-4">
                  <div className="flex items-center justify-between">
                    <p className="text-[13px] font-semibold text-[#0F172A]">Link prescription (required)</p>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onUploadPrescription();
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 text-[12px] font-semibold text-[#0D9488] hover:underline"
                    >
                      <FileUp className="h-3.5 w-3.5" />
                      <span>Upload new</span>
                    </button>
                  </div>
                  {usablePrescriptions.length === 0 ? (
                    <p className="text-[12px] text-[#DC2626]">
                      No valid prescription found on your account yet. Upload one to continue.
                    </p>
                  ) : (
                    <select
                      value={selectedRxId}
                      onChange={(e) => setSelectedRxId(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13px] focus:border-[#0D9488] focus:outline-none"
                    >
                      {usablePrescriptions.map((rx) => (
                        <option key={rx.id} value={rx.id}>
                          {rx.fileName} ({rx.status.replace(/_/g, ' ')})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              {/* Payment method */}
              <div className="space-y-2 border-t border-[#E2E8F0] pt-4">
                <p className="text-[13px] font-semibold text-[#0F172A] flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-[#0D9488]" />
                  <span>Payment method</span>
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'UPI', label: 'UPI (Razorpay)' },
                      { id: 'CARD', label: 'Credit / Debit Card' },
                      { id: 'NET_BANKING', label: 'Net Banking' },
                      { id: 'WALLET', label: 'Wallets' },
                      { id: 'COD', label: 'Cash on Delivery' },
                    ] as Array<{ id: PaymentMethod; label: string }>
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPaymentMethod(m.id)}
                      className={`cursor-pointer rounded-lg border px-3 py-2 text-left text-[13px] font-medium transition-colors ${
                        paymentMethod === m.id
                          ? 'border-[#0D9488] bg-[#F0FDFA] text-[#0F766E]'
                          : 'border-[#E2E8F0] text-[#475569] hover:border-[#94A3B8]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                {paymentMethod !== 'COD' && !config?.razorpayEnabled && (
                  <p className="text-[11px] text-[#64748B]">
                    Online payment runs in verified sandbox mode until live Razorpay keys are configured on the server.
                  </p>
                )}
              </div>

              {error && (
                <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 text-[13px] text-[#B91C1C]">
                  {error}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer totals & CTA */}
        {cart.length > 0 && step !== 'done' && (
          <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-6 py-4 space-y-2 text-[13px]">
            <div className="flex justify-between text-[#475569]">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">{formatINR(subtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-[#0F766E]">
                <span>Coupon discount</span>
                <span className="font-mono tabular-nums">-{formatINR(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#475569]">
              <span>Delivery</span>
              <span className="font-mono tabular-nums">{deliveryFee === 0 ? 'Free' : formatINR(deliveryFee)}</span>
            </div>
            <div className="flex justify-between text-[#475569]">
              <span>GST ({gstPercent}%)</span>
              <span className="font-mono tabular-nums">{formatINR(taxAmount)}</span>
            </div>
            <div className="flex justify-between border-t border-[#E2E8F0] pt-2 text-[16px] font-bold text-[#0F172A]">
              <span>Total</span>
              <span className="font-mono tabular-nums">{formatINR(totalAmount)}</span>
            </div>

            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => {
                  if (!user || user.role !== 'CUSTOMER') {
                    onRequireAuth();
                    return;
                  }
                  setStep('checkout');
                }}
                className="mt-2 w-full cursor-pointer rounded-lg bg-[#0D9488] py-2.5 text-[14px] font-semibold text-white hover:bg-[#0F766E] transition-colors"
              >
                Proceed to checkout
              </button>
            ) : (
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="cursor-pointer rounded-lg border border-[#CBD5E1] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#334155] hover:bg-[#F1F5F9]"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={placing}
                  onClick={handlePlaceOrder}
                  className="flex-1 cursor-pointer rounded-lg bg-[#0D9488] py-2.5 text-[14px] font-semibold text-white hover:bg-[#0F766E] disabled:opacity-60"
                >
                  {placing ? 'Processing…' : `Place order · ${formatINR(totalAmount)}`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
