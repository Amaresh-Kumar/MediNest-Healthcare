import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { apiRequest } from '../lib/api';
import type { Brand, Category, Product } from '../lib/types';

interface CatalogViewProps {
  categories: Category[];
  brands: Brand[];
  initialSearch: string;
  initialCategory: string;
  initialBrand: string;
  onViewProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  getCartQty: (productId: string) => number;
  wishlistIds: string[];
  onToggleWishlist: (productId: string) => void;
}

export function CatalogView({
  categories,
  brands,
  initialSearch,
  initialCategory,
  initialBrand,
  onViewProduct,
  onAddToCart,
  onUpdateQuantity,
  getCartQty,
  wishlistIds,
  onToggleWishlist,
}: CatalogViewProps) {
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState(initialCategory || 'all');
  const [brand, setBrand] = useState(initialBrand || 'all');
  const [rxFilter, setRxFilter] = useState<'all' | 'true' | 'false'>('all');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [sort, setSort] = useState('popular');
  const [page, setPage] = useState(1);

  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setSearch(initialSearch);
    setCategory(initialCategory || 'all');
    setBrand(initialBrand || 'all');
    setPage(1);
  }, [initialSearch, initialCategory, initialBrand]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const params = new URLSearchParams({
      sort,
      page: String(page),
      limit: '9',
    });
    if (search.trim()) params.set('q', search.trim());
    if (category !== 'all') params.set('category', category);
    if (brand !== 'all') params.set('brand', brand);
    if (rxFilter !== 'all') params.set('rx', rxFilter);
    if (maxPrice && Number(maxPrice) > 0) params.set('maxPrice', maxPrice);

    apiRequest<{
      products: Product[];
      pagination: { page: number; total: number; totalPages: number };
    }>(`/products?${params.toString()}`)
      .then((res) => {
        if (!active) return;
        setProducts(res.products);
        setTotal(res.pagination.total);
        setTotalPages(res.pagination.totalPages);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load medicines.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, category, brand, rxFilter, maxPrice, sort, page]);

  function resetFilters() {
    setSearch('');
    setCategory('all');
    setBrand('all');
    setRxFilter('all');
    setMaxPrice('');
    setSort('popular');
    setPage(1);
  }

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E8F0] pb-6">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A]">
            All medicines & wellness
          </h1>
          <p className="mt-1 text-[14px] text-[#64748B] tabular-nums">
            Showing {products.length} of {total} verified products
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 focus-within:border-[#0D9488]">
            <Search className="h-4 w-4 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, salt, SKU…"
              className="w-52 bg-transparent px-2 text-[13px] focus:outline-none"
            />
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort products"
            className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-[13px] font-medium text-[#334155] focus:border-[#0D9488] focus:outline-none"
          >
            <option value="popular">Sort: Popular</option>
            <option value="price_asc">Price: Low to high</option>
            <option value="price_desc">Price: High to low</option>
            <option value="discount">Highest discount</option>
            <option value="name">Alphabetical</option>
          </select>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Sidebar filters */}
        <aside className="space-y-6 lg:col-span-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#0F172A]">
              <SlidersHorizontal className="h-4 w-4 text-[#0D9488]" />
              <span>Filters</span>
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="cursor-pointer text-[12px] font-medium text-[#0D9488] hover:underline"
            >
              Reset
            </button>
          </div>

          <div>
            <label className="mb-2 block text-[12px] font-semibold text-[#475569]">Category</label>
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-[13px] focus:border-[#0D9488] focus:outline-none"
            >
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-[12px] font-semibold text-[#475569]">Brand</label>
            <select
              value={brand}
              onChange={(e) => {
                setBrand(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-[13px] focus:border-[#0D9488] focus:outline-none"
            >
              <option value="all">All brands</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-[12px] font-semibold text-[#475569]">Prescription type</label>
            <div className="flex flex-col gap-1.5 rounded-lg bg-[#F1F5F9] p-1">
              {(
                [
                  { id: 'all', label: 'All items' },
                  { id: 'false', label: 'OTC only' },
                  { id: 'true', label: 'Prescription (Rx)' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setRxFilter(opt.id);
                    setPage(1);
                  }}
                  className={`cursor-pointer rounded-md px-3 py-1.5 text-left text-[13px] font-medium transition-colors ${
                    rxFilter === opt.id
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-[12px] font-semibold text-[#475569]">Max price (₹)</label>
            <input
              type="number"
              min={0}
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(e.target.value);
                setPage(1);
              }}
              placeholder="e.g. 1000"
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 font-mono text-[13px] focus:border-[#0D9488] focus:outline-none"
            />
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {error && (
            <div className="mb-6 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4 text-[13px] text-[#B91C1C]">
              {error}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-80 animate-pulse rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-16 text-center">
              <p className="font-display text-lg font-semibold text-[#0F172A]">No matching medicines</p>
              <p className="mt-1 text-[13px] text-[#64748B]">
                Try broadening your search or resetting active filters.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 cursor-pointer rounded-lg bg-[#0D9488] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#0F766E]"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {products.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    cartQuantity={getCartQty(product.id)}
                    wishlisted={wishlistIds.includes(product.id)}
                    onViewProduct={onViewProduct}
                    onAddToCart={onAddToCart}
                    onUpdateQuantity={onUpdateQuantity}
                    onToggleWishlist={onToggleWishlist}
                  />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-8 flex items-center justify-between border-t border-[#E2E8F0] pt-5">
                  <p className="text-[13px] text-[#64748B] tabular-nums">
                    Page {page} of {totalPages}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => p - 1)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-[13px] font-medium disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      <span>Previous</span>
                    </button>
                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => p + 1)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-[13px] font-medium disabled:opacity-40"
                    >
                      <span>Next</span>
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
