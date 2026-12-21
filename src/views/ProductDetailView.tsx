import { ArrowLeft, Heart, Minus, Plus, ShieldCheck } from 'lucide-react';
import { ProductVisual } from '../components/Brand';
import { formatDate, formatINR } from '../lib/api';
import type { Product } from '../lib/types';

interface ProductDetailViewProps {
  product: Product;
  cartQuantity: number;
  wishlisted: boolean;
  onBack: () => void;
  onAddToCart: (product: Product) => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onToggleWishlist: (productId: string) => void;
  onOpenPrescriptions: () => void;
}

export function ProductDetailView({
  product,
  cartQuantity,
  wishlisted,
  onBack,
  onAddToCart,
  onUpdateQuantity,
  onToggleWishlist,
  onOpenPrescriptions,
}: ProductDetailViewProps) {
  return (
    <div className="mx-auto max-w-[1280px] px-6 py-10">
      <button
        type="button"
        onClick={onBack}
        className="mb-6 inline-flex cursor-pointer items-center gap-2 text-[13px] font-medium text-[#475569] hover:text-[#0D9488]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to medicines</span>
      </button>

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
        {/* Sticky left media frame */}
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] aspect-[4/3]">
            <ProductVisual
              imageKey={product.imageKey}
              alt={product.name}
              dosageForm={product.dosageForm}
            />
          </div>
        </div>

        {/* Contiguous purchase module */}
        <div className="lg:col-span-6">
          <div className="flex items-center gap-2 text-[13px] text-[#64748B]">
            <span>{product.categoryName}</span>
            <span aria-hidden="true">·</span>
            <span>{product.brandName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-[12px]">{product.sku}</span>
          </div>

          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0F172A]">
            {product.name}
          </h1>
          {product.genericName && (
            <p className="mt-1 text-[15px] text-[#475569]">{product.genericName}</p>
          )}

          <div className="mt-6 flex items-baseline gap-3 border-y border-[#E2E8F0] py-5">
            <span className="font-mono text-3xl font-bold text-[#0F172A] tabular-nums">
              {formatINR(product.sellingPrice)}
            </span>
            {product.discountPercent > 0 && (
              <>
                <span className="font-mono text-[16px] text-[#94A3B8] line-through tabular-nums">
                  {formatINR(product.mrp)}
                </span>
                <span className="text-[13px] font-semibold text-[#0D9488]">
                  {product.discountPercent}% off MRP
                </span>
              </>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3 text-[13px]">
            <span className={product.inStock ? 'font-semibold text-[#16A34A]' : 'font-semibold text-[#DC2626]'}>
              {product.inStock ? `In stock (${product.availableStock} units)` : 'Currently out of stock'}
            </span>
            <span className="text-[#CBD5E1]">·</span>
            <span className={product.rxRequired ? 'font-semibold text-[#DC2626]' : 'text-[#0F766E]'}>
              {product.rxRequired ? 'Valid prescription required' : 'Available without prescription'}
            </span>
          </div>

          {product.rxRequired && (
            <div className="mt-4 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-3.5 text-[13px] text-[#92400E]">
              This medicine requires verification by authorized pharmacy staff.{' '}
              <button
                type="button"
                onClick={onOpenPrescriptions}
                className="cursor-pointer font-semibold underline"
              >
                Upload prescription
              </button>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {cartQuantity > 0 ? (
              <div className="inline-flex items-center rounded-lg border border-[#0D9488] bg-[#F0FDFA]">
                <button
                  type="button"
                  onClick={() => onUpdateQuantity(product.id, cartQuantity - 1)}
                  className="flex h-11 w-11 cursor-pointer items-center justify-center text-[#0F766E] hover:bg-[#CCFBF1] rounded-l-lg"
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-10 text-center font-mono text-[15px] font-semibold tabular-nums">
                  {cartQuantity}
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateQuantity(product.id, cartQuantity + 1)}
                  disabled={cartQuantity >= product.availableStock}
                  className="flex h-11 w-11 cursor-pointer items-center justify-center text-[#0F766E] hover:bg-[#CCFBF1] disabled:opacity-40 rounded-r-lg"
                  aria-label="Increase quantity"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={!product.inStock}
                onClick={() => onAddToCart(product)}
                className="cursor-pointer rounded-lg bg-[#0D9488] px-8 py-3 text-[14px] font-semibold text-white transition-colors hover:bg-[#0F766E] disabled:opacity-40"
              >
                Add to cart
              </button>
            )}

            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#CBD5E1] px-4 py-3 text-[13px] font-semibold text-[#334155] hover:border-[#DC2626] hover:text-[#DC2626]"
            >
              <Heart className={`h-4 w-4 ${wishlisted ? 'fill-[#DC2626] text-[#DC2626]' : ''}`} />
              <span>{wishlisted ? 'Saved' : 'Save'}</span>
            </button>
          </div>

          <div className="mt-8 space-y-5 border-t border-[#E2E8F0] pt-6">
            <div>
              <h2 className="font-display text-[15px] font-semibold text-[#0F172A]">Description</h2>
              <p className="mt-1.5 text-[14px] leading-relaxed text-[#475569]">{product.description}</p>
            </div>

            <dl className="grid grid-cols-1 gap-4 border-t border-[#F1F5F9] pt-5 text-[13px] sm:grid-cols-2">
              <div>
                <dt className="text-[#64748B]">Composition</dt>
                <dd className="mt-0.5 font-medium text-[#0F172A]">{product.composition || '—'}</dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Manufacturer</dt>
                <dd className="mt-0.5 font-medium text-[#0F172A]">{product.manufacturer}</dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Pack size</dt>
                <dd className="mt-0.5 font-medium text-[#0F172A]">{product.packSize}</dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Dosage form</dt>
                <dd className="mt-0.5 font-medium text-[#0F172A]">{product.dosageForm}</dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Active batches</dt>
                <dd className="mt-0.5 font-mono font-medium text-[#0F172A] tabular-nums">
                  {product.batchCount}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Next batch expiry</dt>
                <dd className="mt-0.5 font-mono font-medium text-[#0F172A] tabular-nums">
                  {product.nextExpiryDate ? formatDate(product.nextExpiryDate) : '—'}
                </dd>
              </div>
            </dl>

            <div className="flex items-start gap-2.5 rounded-lg bg-[#F8FAFC] p-3.5 text-[12px] text-[#475569]">
              <ShieldCheck className="mt-0.5 h-4 w-4 text-[#0D9488] shrink-0" />
              <p>Always follow your physician’s dosage guidance. Store in a cool, dry place away from direct sunlight.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
