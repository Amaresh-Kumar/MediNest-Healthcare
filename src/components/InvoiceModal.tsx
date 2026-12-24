import { Printer, X } from 'lucide-react';
import { formatDate, formatINR } from '../lib/api';
import type { AppSettings, Invoice } from '../lib/types';
import { MediNestLogo } from './Brand';

interface InvoiceModalProps {
  invoice: Invoice;
  pharmacy?: AppSettings | null;
  onClose: () => void;
}

export function InvoiceModal({ invoice, pharmacy, onClose }: InvoiceModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4 backdrop-blur-xs">
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#E2E8F0] bg-white p-8 shadow-2xl">
        <div className="mb-6 flex items-center justify-between border-b border-[#E2E8F0] pb-4 no-print">
          <h2 className="font-display text-lg font-semibold text-[#0F172A]">Sale Bill / Tax Invoice</h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0D9488] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#0F766E] transition-colors"
            >
              <Printer className="h-4 w-4" />
              <span>Print / PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg p-2 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
              aria-label="Close invoice"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Content */}
        <div className="space-y-6">
          <div className="overflow-hidden rounded-lg border border-[#0F172A]">
            <div className="border-b border-[#0F172A] bg-[#EFF6FF] px-4 py-1.5 text-right">
              <span className="font-display text-[14px] font-bold tracking-wider text-[#0F172A]">
                SALE BILL
              </span>
            </div>
            <div className="flex flex-wrap items-start justify-between gap-4 p-4">
              <div className="max-w-md space-y-1">
                <div className="flex items-center gap-2.5">
                  <MediNestLogo className="hidden" />
                  <h3 className="font-display text-[18px] font-bold leading-snug text-[#0F172A]">
                    {pharmacy?.pharmacyName ?? 'Shri Ram Medical And General Stores'}
                  </h3>
                </div>
                <p className="text-[12px] leading-relaxed text-[#334155]">
                  {pharmacy?.address ??
                    'RS NO 1222, PLOT NO 36, GROUND FLOOR SHOP NO 06, NALBAND COMPLEX, HALYAL ROAD OPP IDFC BANK, ATHANI'}
                </p>
                <p className="text-[12px] font-medium text-[#0F172A]">
                  Phone : <span className="font-mono">{pharmacy?.supportPhone ?? '9686200816'}</span>
                </p>
                <p className="text-[12px] font-medium text-[#0F172A]">
                  DL No. <span className="font-mono">{pharmacy?.licenseNumber ?? 'KA-BG2-299632'}</span>
                </p>
              </div>
              <div className="text-right">
                <p className="font-mono text-[13px] font-semibold text-[#0F172A]">{invoice.invoiceNumber}</p>
                <p className="mt-1 text-[12px] text-[#64748B]">Order: {invoice.orderNumber}</p>
                <p className="text-[12px] text-[#64748B]">Issued: {formatDate(invoice.issuedAt)}</p>
                <p className="mt-1 text-[12px] font-medium text-[#0F766E]">
                  {invoice.paymentMethod} · {invoice.paymentStatus}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-lg bg-[#F8FAFC] p-4 border border-[#E2E8F0]">
            <p className="text-[12px] font-semibold text-[#475569]">Billed & Shipped To</p>
            <p className="mt-1 text-[14px] font-semibold text-[#0F172A]">{invoice.shippingAddress.recipientName}</p>
            <p className="text-[13px] text-[#475569]">
              {invoice.shippingAddress.line1}
              {invoice.shippingAddress.line2 ? `, ${invoice.shippingAddress.line2}` : ''}
            </p>
            <p className="text-[13px] text-[#475569]">
              {invoice.shippingAddress.city}, {invoice.shippingAddress.state} {invoice.shippingAddress.postalCode}
            </p>
            <p className="text-[12px] text-[#64748B] mt-1">
              {invoice.customerEmail} · {invoice.shippingAddress.phone}
            </p>
          </div>

          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                <th className="py-2 font-medium">Medicine</th>
                <th className="py-2 font-medium">Batch</th>
                <th className="py-2 text-right font-medium">Qty</th>
                <th className="py-2 text-right font-medium">Rate</th>
                <th className="py-2 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {invoice.items.map((item, idx) => (
                <tr key={idx}>
                  <td className="py-3 pr-3">
                    <p className="font-medium text-[#0F172A]">{item.productName}</p>
                    <p className="text-[11px] text-[#64748B]">{item.sku} · {item.packSize}</p>
                  </td>
                  <td className="py-3 font-mono text-[12px] text-[#475569]">{item.batchNumber || '—'}</td>
                  <td className="py-3 text-right font-mono tabular-nums">{item.quantity}</td>
                  <td className="py-3 text-right font-mono tabular-nums">{formatINR(item.unitPrice)}</td>
                  <td className="py-3 text-right font-mono font-medium tabular-nums">{formatINR(item.totalPrice)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="ml-auto w-full max-w-xs space-y-2 border-t border-[#E2E8F0] pt-4 text-[13px]">
            <div className="flex justify-between text-[#475569]">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">{formatINR(invoice.subtotal)}</span>
            </div>
            {invoice.discountAmount > 0 && (
              <div className="flex justify-between text-[#0F766E]">
                <span>Discount</span>
                <span className="font-mono tabular-nums">-{formatINR(invoice.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#475569]">
              <span>GST ({pharmacy?.gstPercent ?? 12}%)</span>
              <span className="font-mono tabular-nums">{formatINR(invoice.taxAmount)}</span>
            </div>
            <div className="flex justify-between text-[#475569]">
              <span>Delivery Fee</span>
              <span className="font-mono tabular-nums">
                {invoice.deliveryFee === 0 ? 'Free' : formatINR(invoice.deliveryFee)}
              </span>
            </div>
            <div className="flex justify-between border-t border-[#E2E8F0] pt-2 text-[15px] font-bold text-[#0F172A]">
              <span>Total Paid / Due</span>
              <span className="font-mono tabular-nums">{formatINR(invoice.totalAmount)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
