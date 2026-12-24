import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  FileUp,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  Tag,
  Truck,
  User,
} from 'lucide-react';
import { getCategoryImageKey, ProductVisual } from '../components/Brand';
import { ProductCard } from '../components/ProductCard';
import { formatINR } from '../lib/api';
import type { AuthUser, Brand, Category, Product, StorefrontConfig } from '../lib/types';

interface HomeViewProps {
  categories: Category[];
  brands: Brand[];
  products: Product[];
  config: StorefrontConfig | null;
  user: AuthUser | null;
  locationPin: string;
  onChangeLocation: (pin: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchSubmit: () => void;
  onSelectCategory: (categoryId: string) => void;
  onSelectBrand: (brandId: string) => void;
  onViewProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  getCartQty: (productId: string) => number;
  wishlistIds: string[];
  onToggleWishlist: (productId: string) => void;
  onOpenShop: () => void;
  onOpenPrescriptions: () => void;
  onOpenOrders: () => void;
  onOpenAuth: () => void;
  onOpenAccount: () => void;
}

const HEALTH_CONCERNS = [
  { label: 'Heart Care', sub: 'BP & cholesterol', categoryId: 'cat-rx', imageKey: 'rx_tablet' },
  { label: 'Diabetes Care', sub: 'Strips & control', categoryId: 'cat-dia', imageKey: 'diabetes' },
  { label: 'Immunity', sub: 'Vitamins & omega', categoryId: 'cat-vit', imageKey: 'vitamins' },
  { label: 'Fever & Pain', sub: 'Fast OTC relief', categoryId: 'cat-otc', imageKey: 'otc_tablet' },
  { label: 'Skin & Derma', sub: 'Barrier repair', categoryId: 'cat-per', imageKey: 'skincare' },
  { label: 'Baby Care', sub: 'Gentle essentials', categoryId: 'cat-bab', imageKey: 'baby_care' },
  { label: 'Stress & Sleep', sub: 'Herbal wellness', categoryId: 'cat-ayu', imageKey: 'ayurvedic' },
  { label: 'First Aid', sub: 'Home emergencies', categoryId: 'cat-aid', imageKey: 'first_aid' },
];

const REVIEWS = [
  {
    name: 'Dr. Kavita Deshmukh',
    role: 'General Physician, Pune',
    quote: 'Batch expiry dates and clean GST invoices make ordering clinic essentials and recommending refills straightforward for my patients.',
  },
  {
    name: 'Suresh Menon',
    role: 'Caregiver, Bengaluru',
    quote: 'Uploading my father’s prescription took under a minute, and our order moved from review to doorstep delivery in less than 24 hours.',
  },
  {
    name: 'Meera Kulkarni',
    role: 'Verified Customer, Mumbai',
    quote: 'Clear pricing without surprise fees, authentic brands, and the reorder button saves time every month on diabetes test strips.',
  },
];

const FAQS = [
  {
    q: 'How does prescription verification work?',
    a: 'Attach a clear PDF, JPG, PNG, or WEBP copy of a valid doctor’s prescription. Authorized pharmacy personnel review it before confirming dispatch.',
  },
  {
    q: 'Are medicine batches and expiry dates tracked?',
    a: 'Yes. Shri Ram Medical And General Stores uses batch-aware FEFO (First-Expiring, First-Out) inventory allocation so orders are fulfilled strictly from valid, unexpired stock.',
  },
  {
    q: 'What payment methods are supported?',
    a: 'We support UPI, credit/debit cards, net banking, supported wallets through Razorpay, and Cash on Delivery (COD).',
  },
  {
    q: 'Can I download GST tax invoices for my orders?',
    a: 'Every order generates an official Sale Bill / itemized GST invoice including batch numbers, license details (DL No. KA-BG2-299632), and tax breakdown, ready to print or save as PDF.',
  },
];

export function HomeView({
  categories,
  brands,
  products,
  config,
  user,
  locationPin,
  onChangeLocation,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onSelectCategory,
  onSelectBrand,
  onViewProduct,
  onAddToCart,
  onUpdateQuantity,
  getCartQty,
  wishlistIds,
  onToggleWishlist,
  onOpenShop,
  onOpenPrescriptions,
  onOpenOrders,
  onOpenAuth,
  onOpenAccount,
}: HomeViewProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [editingPin, setEditingPin] = useState(false);
  const [pinDraft, setPinDraft] = useState(locationPin);
  const [searchFocused, setSearchFocused] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const isServiceable = config?.settings.serviceablePincodes?.includes(locationPin) ?? true;
  const trendingProducts = products.filter((p) => p.isPopular || p.isBestSeller).slice(0, 8);
  const essentialsProducts = products.filter((p) => p.isEssential).slice(0, 4);

  const quickMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.genericName.toLowerCase().includes(q) ||
          p.brandName.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [products, searchQuery]);

  function copyCoupon(code: string) {
    navigator.clipboard?.writeText(code).catch(() => undefined);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1800);
  }

  const quickServices = [
    {
      title: 'Medicine',
      subtitle: 'Save up to 18%',
      imageKey: 'rx_capsule',
      tint: 'bg-gradient-to-br from-[#CCFBF1] to-[#E0F2FE]',
      onClick: onOpenShop,
    },
    {
      title: 'Health Devices',
      subtitle: 'Home diagnostics',
      imageKey: 'bp_monitor',
      tint: 'bg-gradient-to-br from-[#DBEAFE] to-[#E0E7FF]',
      onClick: () => onSelectCategory('cat-dev'),
    },
    {
      title: 'Upload Rx',
      subtitle: 'Quick pharmacy desk',
      imageKey: 'rx_tablet',
      tint: 'bg-gradient-to-br from-[#D1FAE5] to-[#CCFBF1]',
      onClick: onOpenPrescriptions,
    },
    {
      title: 'Vitamins',
      subtitle: 'Daily supplements',
      imageKey: 'vitamins',
      tint: 'bg-gradient-to-br from-[#FEF3C7] to-[#CCFBF1]',
      onClick: () => onSelectCategory('cat-vit'),
    },
    {
      title: 'Diabetes Care',
      subtitle: 'Strips & essentials',
      imageKey: 'diabetes',
      tint: 'bg-gradient-to-br from-[#E0F2FE] to-[#DBEAFE]',
      onClick: () => onSelectCategory('cat-dia'),
    },
    {
      title: 'Offers',
      subtitle: 'Active coupons',
      imageKey: 'nutrition',
      tint: 'bg-gradient-to-br from-[#CFFAFE] to-[#E0E7FF]',
      onClick: () => document.getElementById('offers-section')?.scrollIntoView({ behavior: 'smooth' }),
    },
  ];

  return (
    <div className="bg-transparent">
      {/* Slim Delivery Location & Account Sub-bar */}
      <div className="border-b border-white/60 bg-white/55 backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-6 py-2.5">
          <div className="flex items-center gap-2 text-[13px] text-[#334155]">
            <MapPin className="h-4 w-4 text-[#0D9488] shrink-0" />
            {editingPin ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onChangeLocation(pinDraft.trim() || '560038');
                  setEditingPin(false);
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  value={pinDraft}
                  onChange={(e) => setPinDraft(e.target.value)}
                  maxLength={6}
                  className="w-24 rounded border border-[#CBD5E1] bg-white px-2 py-0.5 font-mono text-[12px]"
                  aria-label="Enter delivery PIN code"
                />
                <button type="submit" className="cursor-pointer text-[12px] font-semibold text-[#0D9488]">
                  Save
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setPinDraft(locationPin);
                  setEditingPin(true);
                }}
                className="cursor-pointer hover:text-[#0F172A] whitespace-nowrap"
              >
                Express delivery to{' '}
                <span className="font-mono font-semibold text-[#0F172A]">{locationPin}</span>
                <span className="ml-2 text-[12px] text-[#64748B]">
                  {isServiceable ? '· Same-day available' : '· Standard shipping'}
                </span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-5 text-[13px]">
            <button
              type="button"
              onClick={onOpenOrders}
              className="hidden sm:inline cursor-pointer text-[#475569] hover:text-[#0D9488] whitespace-nowrap"
            >
              Track order
            </button>
            <button
              type="button"
              onClick={user?.role === 'CUSTOMER' ? onOpenAccount : onOpenAuth}
              className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[#0F172A] hover:text-[#0D9488] whitespace-nowrap shrink-0"
            >
              <User className="h-4 w-4 text-[#0D9488]" />
              <span>{user?.role === 'CUSTOMER' ? user.fullName : 'Sign in / Register'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* PharmEasy-style Search-First Hero */}
      <section className="bg-mn-hero border-b border-[#CCFBF1]">
        <div className="mx-auto max-w-[1280px] px-6 pt-10 pb-12">
          <div className="mx-auto max-w-3xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="font-display text-[clamp(1.7rem,3.1vw,2.25rem)] font-bold tracking-tight text-mn-gradient">
                What are you looking for?
              </h1>
              <button
                type="button"
                onClick={onOpenPrescriptions}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white/80 px-3.5 py-1.5 text-[13px] font-semibold text-[#0F766E] shadow-xs transition-colors hover:bg-white whitespace-nowrap"
              >
                <FileUp className="h-4 w-4 text-[#0891B2]" />
                <span>Order with prescription</span>
              </button>
            </div>

            {/* Omnibox Search Bar with Live Autocomplete */}
            <div className="relative mt-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSearchFocused(false);
                  onSearchSubmit();
                }}
                className="flex items-center rounded-full border border-[#99F6E4] bg-white/95 p-1.5 shadow-[0_10px_30px_-14px_rgba(8,145,178,0.35)] transition-shadow focus-within:border-[#0891B2] focus-within:ring-4 focus-within:ring-[#06B6D4]/15"
              >
                <Search className="ml-3.5 h-5 w-5 text-[#0891B2] shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search for medicines, vitamins, devices, or brands…"
                  className="w-full bg-transparent px-3 py-2 text-[15px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none"
                />
                <button
                  type="submit"
                  className="bg-mn-brand cursor-pointer rounded-full px-6 py-2.5 text-[14px] font-semibold text-white shadow-sm transition-all hover:shadow-md whitespace-nowrap shrink-0"
                >
                  Search
                </button>
              </form>

              {searchFocused && quickMatches.length > 0 && (
                <div className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-xl">
                  <div className="divide-y divide-[#F1F5F9]">
                    {quickMatches.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onMouseDown={() => onViewProduct(item)}
                        className="flex w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-[#F8FAFC]"
                      >
                        <div className="h-10 w-12 shrink-0 overflow-hidden rounded-md border border-[#E2E8F0] bg-[#F8FAFC]">
                          <ProductVisual imageKey={item.imageKey} alt={item.name} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[14px] font-semibold text-[#0F172A]">{item.name}</p>
                          <p className="truncate text-[12px] text-[#64748B]">
                            {item.brandName} · {item.packSize}
                          </p>
                        </div>
                        <span className="font-mono text-[13px] font-semibold text-[#0F172A] tabular-nums">
                          {formatINR(item.sellingPrice)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 6 Quick-Access Service Tiles (PharmEasy signature row) */}
          <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {quickServices.map((svc) => (
              <button
                key={svc.title}
                type="button"
                onClick={svc.onClick}
                className="group flex cursor-pointer flex-col items-center rounded-xl border border-[#E2E8F0] bg-white p-3 text-center transition-all hover:-translate-y-0.5 hover:border-[#0D9488] hover:shadow-md"
              >
                <div className={`aspect-[4/3] w-full overflow-hidden rounded-lg ${svc.tint}`}>
                  <ProductVisual
                    imageKey={svc.imageKey}
                    alt={svc.title}
                    className="transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <p className="mt-3 font-display text-[14px] font-semibold text-[#0F172A] group-hover:text-[#0D9488]">
                  {svc.title}
                </p>
                <p className="mt-0.5 text-[12px] font-medium text-[#0D9488]">{svc.subtitle}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Promotional Offer Banners (backed by real active coupons) */}
      <section id="offers-section" className="mx-auto max-w-[1280px] px-6 py-10">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {(config?.activeCoupons ?? []).slice(0, 3).map((cpn, idx) => {
            const cardTones = [
              'bg-gradient-to-br from-[#0D9488] via-[#06B6D4] to-[#0284C7] text-white shadow-[0_14px_30px_-14px_rgba(8,145,178,0.55)]',
              'bg-gradient-to-br from-[#0F172A] via-[#115E59] to-[#0E7490] text-white shadow-[0_14px_30px_-14px_rgba(15,23,42,0.5)]',
              'bg-gradient-to-br from-[#2563EB] via-[#4F46E5] to-[#0891B2] text-white shadow-[0_14px_30px_-14px_rgba(37,99,235,0.55)]',
            ];
            return (
              <div
                key={cpn.code}
                className={`flex flex-col justify-between rounded-2xl p-6 ${cardTones[idx % 3]}`}
              >
                <div>
                  <div className="flex items-center gap-1.5 text-[12px] font-medium opacity-90">
                    <Tag className="h-3.5 w-3.5" />
                    <span>Min order {formatINR(cpn.minOrderValue)}</span>
                  </div>
                  <p className="mt-2 font-display text-lg font-bold leading-snug">
                    {cpn.description}
                  </p>
                </div>
                <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/20 pt-3.5">
                  <span className="font-mono text-[14px] font-semibold tracking-wide">
                    {cpn.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyCoupon(cpn.code)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-white/25"
                  >
                    {copiedCode === cpn.code ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy code</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Order with Prescription — 2-column PharmEasy-style workflow card */}
      <section className="mx-auto max-w-[1280px] px-6 pb-12">
        <div className="bg-mn-rx grid grid-cols-1 overflow-hidden rounded-2xl border border-[#99F6E4] shadow-[0_14px_34px_-18px_rgba(13,148,136,0.3)] lg:grid-cols-12">
          <div className="flex flex-col justify-center p-8 lg:col-span-5">
            <h2 className="font-display text-2xl font-bold text-[#0F172A]">
              Order with prescription
            </h2>
            <p className="mt-2 text-[14px] leading-relaxed text-[#334155]">
              Upload a clear photo or PDF of your doctor’s prescription and our licensed pharmacy team handles the rest.
            </p>
            <div className="mt-5">
              <button
                type="button"
                onClick={onOpenPrescriptions}
                className="bg-mn-brand inline-flex cursor-pointer items-center gap-2 rounded-lg px-5 py-2.5 text-[14px] font-semibold text-white shadow-sm transition-all hover:shadow-md"
              >
                <FileUp className="h-4 w-4" />
                <span>Upload prescription</span>
              </button>
            </div>
          </div>

          <div className="bg-white/90 p-8 backdrop-blur-xs lg:col-span-7">
            <p className="text-[13px] font-semibold text-[#0F172A]">How it works</p>
            <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-3">
              {[
                { num: '1', title: 'Upload document', text: 'Attach PDF, JPG, PNG, or WEBP securely to your account.' },
                { num: '2', title: 'Pharmacy review', text: 'Authorized staff verify validity and link it to your order.' },
                { num: '3', title: 'Doorstep delivery', text: 'Batch-tracked medicines ship fast with GST tax invoice.' },
              ].map((step) => (
                <div key={step.num} className="flex items-start gap-3">
                  <span className="bg-mn-brand flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-[12px] font-bold text-white shadow-xs">
                    {step.num}
                  </span>
                  <div>
                    <p className="text-[13px] font-semibold text-[#0F172A]">{step.title}</p>
                    <p className="mt-1 text-[12px] leading-relaxed text-[#64748B]">{step.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Shop by Categories (visual product thumbnail grid) */}
      <section id="categories-section" className="bg-mn-surface border-y border-[#E2E8F0] py-14">
        <div className="mx-auto max-w-[1280px] px-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
                Shop by categories
              </h2>
              <p className="mt-1 text-[14px] text-[#64748B]">
                Explore verified pharmacy and daily wellness aisles.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenShop}
              className="inline-flex cursor-pointer items-center gap-1 text-[13px] font-semibold text-[#0D9488] hover:underline whitespace-nowrap shrink-0"
            >
              <span>View all</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className="group cursor-pointer overflow-hidden rounded-xl border border-[#E2E8F0] bg-white text-left transition-all hover:-translate-y-0.5 hover:border-[#0D9488] hover:shadow-md"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#F8FAFC]">
                  <ProductVisual
                    imageKey={getCategoryImageKey(cat.slug)}
                    alt={cat.name}
                    className="transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="p-3.5">
                  <p className="font-display text-[14px] font-semibold text-[#0F172A] group-hover:text-[#0D9488] truncate">
                    {cat.name}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-[#64748B] tabular-nums">
                    {cat.productCount ?? 0} products
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Trending Near You / Best Sellers */}
      <section className="mx-auto max-w-[1280px] px-6 py-14">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
              Trending near you
            </h2>
            <p className="mt-1 text-[14px] text-[#64748B]">
              Popular medicines and devices with real-time batch stock.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenShop}
            className="inline-flex cursor-pointer items-center gap-1 text-[13px] font-semibold text-[#0D9488] hover:underline whitespace-nowrap shrink-0"
          >
            <span>Explore catalog</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {trendingProducts.map((product) => (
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
      </section>

      {/* Shop by Health Concerns */}
      <section className="bg-mn-surface border-y border-[#E2E8F0] py-14">
        <div className="mx-auto max-w-[1280px] px-6">
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
            Shop by health concern
          </h2>
          <p className="mt-1 text-[14px] text-[#64748B]">
            Quickly find curated essentials by everyday wellness need.
          </p>

          <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {HEALTH_CONCERNS.map((concern) => (
              <button
                key={concern.label}
                type="button"
                onClick={() => onSelectCategory(concern.categoryId)}
                className="group flex cursor-pointer items-center gap-3.5 rounded-xl border border-[#E2E8F0] bg-white p-3 text-left transition-all hover:border-[#0D9488] hover:shadow-sm"
              >
                <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-[#F1F5F9]">
                  <ProductVisual imageKey={concern.imageKey} alt={concern.label} />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-display text-[14px] font-semibold text-[#0F172A] group-hover:text-[#0D9488]">
                    {concern.label}
                  </p>
                  <p className="truncate text-[12px] text-[#64748B]">{concern.sub}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Healthcare Essentials */}
      <section className="mx-auto max-w-[1280px] px-6 py-14">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
              Healthcare essentials
            </h2>
            <p className="mt-1 text-[14px] text-[#64748B]">
              In-stock home care staples ready for fast dispatch.
            </p>
          </div>
        </div>
        <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {essentialsProducts.map((product) => (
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
      </section>

      {/* Featured Brands */}
      <section className="bg-mn-canvas border-y border-[#E2E8F0] py-12">
        <div className="mx-auto max-w-[1280px] px-6">
          <h2 className="font-display text-xl font-bold text-[#0F172A]">Featured brands</h2>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
            {brands.map((b) => {
              const initials = b.name
                .split(/\s+/)
                .slice(0, 2)
                .map((w) => w[0])
                .join('')
                .toUpperCase();
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onSelectBrand(b.id)}
                  className="group flex cursor-pointer flex-col items-center rounded-xl border border-[#E2E8F0] bg-white/95 p-4 text-center transition-all hover:-translate-y-0.5 hover:border-[#5EEAD4] hover:shadow-md"
                >
                  <span className="bg-mn-brand-soft flex h-11 w-11 items-center justify-center rounded-full font-display text-[14px] font-bold text-[#0F766E] group-hover:bg-[linear-gradient(135deg,#0D9488_0%,#0891B2_52%,#2563EB_100%)] group-hover:text-white transition-all">
                    {initials}
                  </span>
                  <span className="mt-2.5 text-[12px] font-semibold text-[#334155] line-clamp-1">
                    {b.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Trust Strip */}
      <section className="mx-auto max-w-[1280px] px-6 py-12">
        <div className="grid grid-cols-1 gap-6 rounded-2xl border border-[#E2E8F0] bg-white p-8 sm:grid-cols-3">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 text-[#0D9488] shrink-0" />
            <div>
              <p className="text-[14px] font-semibold text-[#0F172A]">Genuine batch-tracked stock</p>
              <p className="mt-0.5 text-[13px] text-[#64748B]">FEFO rotation guarantees unexpired, verified medicines.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Truck className="mt-0.5 h-5 w-5 text-[#2563EB] shrink-0" />
            <div>
              <p className="text-[14px] font-semibold text-[#0F172A]">
                Free delivery over {formatINR(config?.settings.freeDeliveryThreshold ?? 499)}
              </p>
              <p className="mt-0.5 text-[13px] text-[#64748B]">Tamper-evident packaging with live order tracking.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <FileUp className="mt-0.5 h-5 w-5 text-[#0D9488] shrink-0" />
            <div>
              <p className="text-[14px] font-semibold text-[#0F172A]">Protected prescription vault</p>
              <p className="mt-0.5 text-[13px] text-[#64748B]">Private file storage with authorized temporary previews.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Reviews */}
      <section className="mx-auto max-w-[1280px] px-6 pb-14">
        <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
          What customers say
        </h2>
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
          {REVIEWS.map((r) => (
            <blockquote
              key={r.name}
              className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-6"
            >
              <p className="text-[14px] leading-relaxed text-[#334155]">“{r.quote}”</p>
              <footer className="mt-5 border-t border-[#E2E8F0] pt-3.5">
                <p className="text-[14px] font-semibold text-[#0F172A]">{r.name}</p>
                <p className="text-[12px] text-[#64748B]">{r.role}</p>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>

      {/* Store Details & Contact */}
      <section className="mx-auto max-w-[1280px] px-6 pb-14">
        <div className="bg-mn-surface rounded-2xl border border-[#CCFBF1] p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl space-y-2">
              <p className="text-[12px] font-semibold tracking-wide text-[#0F766E] uppercase">
                Visit or Contact Our Store
              </p>
              <h2 className="font-display text-2xl font-bold tracking-tight text-mn-gradient">
                {config?.settings.pharmacyName ?? 'Shri Ram Medical And General Stores'}
              </h2>
              <p className="flex items-start gap-2 text-[14px] leading-relaxed text-[#334155]">
                <MapPin className="mt-1 h-4 w-4 text-[#0D9488] shrink-0" />
                <span>
                  {config?.settings.address ??
                    'RS NO 1222, PLOT NO 36, GROUND FLOOR SHOP NO 06, NALBAND COMPLEX, HALYAL ROAD OPP IDFC BANK, ATHANI'}
                </span>
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:shrink-0">
              <a
                href={`tel:${config?.settings.supportPhone ?? '9686200816'}`}
                className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 shadow-xs transition-colors hover:border-[#0D9488]"
              >
                <span className="bg-mn-brand-soft flex h-9 w-9 items-center justify-center rounded-lg text-[#0F766E]">
                  <Phone className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[11px] font-medium text-[#64748B]">Phone</p>
                  <p className="font-mono text-[14px] font-bold text-[#0F172A]">
                    {config?.settings.supportPhone ?? '9686200816'}
                  </p>
                </div>
              </a>
              <div className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 shadow-xs">
                <span className="bg-mn-brand-soft flex h-9 w-9 items-center justify-center rounded-lg text-[#0F766E]">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[11px] font-medium text-[#64748B]">Drug License</p>
                  <p className="font-mono text-[14px] font-bold text-[#0F172A]">
                    DL No. {config?.settings.licenseNumber ?? 'KA-BG2-299632'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-white/60 bg-mn-surface py-14">
        <div className="mx-auto max-w-3xl px-6">
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
            Frequently asked questions
          </h2>
          <div className="mt-6 divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0] bg-white">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-4 text-left"
                  >
                    <span className="text-[14px] font-semibold text-[#0F172A]">{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-[#64748B] transition-transform shrink-0 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="px-6 pb-5 text-[14px] leading-relaxed text-[#475569]">{item.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
