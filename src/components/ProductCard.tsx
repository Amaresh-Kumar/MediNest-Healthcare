import { Heart, Minus, Plus } from 'lucide-react';
import { formatINR } from '../lib/api';
import type { Product } from '../lib/types';
import { ProductVisual } from './Brand';

interface ProductCardProps {
  product: Product;
  cartQuantity: number;
  wishlisted: boolean;
  onViewProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onToggleWishlist: (productId: string) => void;
}

export function ProductCard({
  product,
  cartQuantity,
  wishlisted,
  onViewProduct,
  onAddToCart,
  onUpdateQuantity,
  onToggleWishlist,
}: ProductCardProps) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-white/80 bg-white/95 backdrop-blur-xs shadow-[0_8px_24px_-14px_rgba(79,70,229,0.22)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#818CF8] hover:shadow-[0_14px_30px_-10px_rgba(79,70,229,0.34)]">
      {/* Uniform 4:3 product image slot */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-gradient-to-br from-[#CCFBF1] via-[#E0F2FE] to-[#E0E7FF]">
        <button
          type="button"
          onClick={() => onViewProduct(product)}
          className="h-full w-full cursor-pointer block focus:outline-none"
          aria-label={`View details for ${product.name}`}
        >
          <ProductVisual
            imageKey={product.imageKey}
            alt={product.name}
            dosageForm={product.dosageForm}
            className="transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </button>

        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className="absolute right-3 top-3 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/90 text-[#475569] shadow-sm transition-colors hover:bg-white hover:text-[#DC2626]"
        >
          <Heart className={`h-4 w-4 ${wishlisted ? 'fill-[#DC2626] text-[#DC2626]' : ''}`} />
        </button>
      </div>

      {/* Clean unboxed metadata & details */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-1.5 text-[12px] text-[#64748B]">
          <span className="truncate font-medium">{product.brandName}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{product.packSize}</span>
        </div>

        <button
          type="button"
          onClick={() => onViewProduct(product)}
          className="mt-1.5 text-left cursor-pointer focus:outline-none"
        >
          <h3 className="font-display text-[15px] font-semibold leading-snug text-[#0F172A] line-clamp-2 group-hover:text-[#0891B2] transition-colors">
            {product.name}
          </h3>
        </button>

        <div className="mt-1.5 flex items-center gap-2 text-[12px]">
          {product.rxRequired ? (
            <span className="font-medium text-[#DC2626]">Rx required</span>
          ) : (
            <span className="text-[#0F766E]">OTC available</span>
          )}
          <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
          <span className={product.inStock ? 'text-[#16A34A]' : 'text-[#DC2626]'}>
            {product.inStock ? 'In stock' : 'Out of stock'}
          </span>
        </div>

        {/* Baseline-aligned price & cart action */}
        <div className="mt-auto flex items-end justify-between gap-3 pt-4 border-t border-[#F1F5F9] mt-4">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-[16px] font-semibold text-[#0F172A] tabular-nums">
                {formatINR(product.sellingPrice)}
              </span>
              {product.discountPercent > 0 && (
                <span className="font-mono text-[12px] text-[#94A3B8] line-through tabular-nums">
                  {formatINR(product.mrp)}
                </span>
              )}
            </div>
            {product.discountPercent > 0 && (
              <p className="text-[11px] font-semibold text-mn-gradient tabular-nums">
                Save {product.discountPercent}%
              </p>
            )}
          </div>

          {cartQuantity > 0 ? (
            <div className="inline-flex items-center rounded-lg border border-[#0891B2] bg-gradient-to-r from-[#F0FDFA] to-[#EFF6FF]">
              <button
                type="button"
                onClick={() => onUpdateQuantity(product.id, cartQuantity - 1)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center text-[#0F766E] hover:bg-[#CCFBF1] rounded-l-lg transition-colors"
                aria-label="Decrease quantity"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-6 text-center font-mono text-[13px] font-semibold text-[#0F172A] tabular-nums">
                {cartQuantity}
              </span>
              <button
                type="button"
                onClick={() => onUpdateQuantity(product.id, cartQuantity + 1)}
                disabled={cartQuantity >= product.availableStock}
                className="flex h-8 w-8 cursor-pointer items-center justify-center text-[#0E7490] hover:bg-[#DBEAFE] disabled:opacity-40 rounded-r-lg transition-colors"
                aria-label="Increase quantity"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={!product.inStock}
              onClick={() => onAddToCart(product)}
              className="bg-mn-brand cursor-pointer rounded-lg px-4 py-1.5 text-[13px] font-semibold text-white shadow-xs transition-all hover:shadow-md disabled:cursor-not-allowed disabled:bg-none disabled:bg-[#E2E8F0] disabled:text-[#94A3B8] whitespace-nowrap shrink-0"
            >
              Add
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
