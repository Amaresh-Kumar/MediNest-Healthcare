import { useCallback, useEffect, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { MediNestLogo } from './components/Brand';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { Header, type AppView } from './components/Header';
import { apiRequest, setAuthToken } from './lib/api';
import type {
  AuthUser,
  Brand,
  CartItem,
  Category,
  Order,
  Prescription,
  Product,
  StorefrontConfig,
} from './lib/types';
import { AdminDashboard } from './views/AdminDashboard';
import { CatalogView } from './views/CatalogView';
import { AccountView, OrdersView, PrescriptionsView } from './views/CustomerPortalViews';
import { HomeView } from './views/HomeView';
import { LoginPage } from './views/LoginPage';
import { ProductDetailView } from './views/ProductDetailView';

export default function App() {
  const [view, setView] = useState<AppView>('home');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  const [config, setConfig] = useState<StorefrontConfig | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [activeBrand, setActiveBrand] = useState('all');
  const [locationPin, setLocationPin] = useState('560038');

  // Local cart preference (no tokens stored in localStorage)
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [toast, setToast] = useState('');

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  }, []);

  const loadStorefront = useCallback(async () => {
    try {
      const [cfg, cat, br, pr] = await Promise.all([
        apiRequest<StorefrontConfig>('/storefront/config'),
        apiRequest<{ categories: Category[] }>('/categories'),
        apiRequest<{ brands: Brand[] }>('/brands'),
        apiRequest<{ products: Product[] }>('/products?limit=48'),
      ]);
      setConfig(cfg);
      setCategories(cat.categories);
      setBrands(br.brands);
      setProducts(pr.products);
    } catch (err) {
      console.error('Failed to load storefront:', err);
    }
  }, []);

  const loadCustomerData = useCallback(async () => {
    if (!user || user.role !== 'CUSTOMER') return;
    try {
      const [rx, ord, wish] = await Promise.all([
        apiRequest<{ prescriptions: Prescription[] }>('/prescriptions'),
        apiRequest<{ orders: Order[] }>('/orders'),
        apiRequest<{ productIds: string[] }>('/wishlist'),
      ]);
      setPrescriptions(rx.prescriptions);
      setOrders(ord.orders);
      setWishlistIds(wish.productIds);
    } catch {
      // ignore if session expired
    }
  }, [user]);

  useEffect(() => {
    loadStorefront();
  }, [loadStorefront]);

  useEffect(() => {
    if (user?.role === 'CUSTOMER') {
      loadCustomerData();
    } else {
      setPrescriptions([]);
      setOrders([]);
      setWishlistIds([]);
    }
  }, [user, loadCustomerData]);

  function handleAddToCart(product: Product) {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.availableStock) return prev;
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    showToast(`Added ${product.name} to cart.`);
  }

  function handleUpdateQuantity(productId: string, quantity: number) {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((i) => i.product.id !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.product.id === productId
          ? { ...i, quantity: Math.min(quantity, i.product.availableStock) }
          : i
      )
    );
  }

  function getCartQty(productId: string): number {
    return cart.find((i) => i.product.id === productId)?.quantity ?? 0;
  }

  async function handleToggleWishlist(productId: string) {
    if (user?.role !== 'CUSTOMER') {
      setAuthModalOpen(true);
      return;
    }
    try {
      const res = await apiRequest<{ productIds: string[] }>(`/wishlist/${productId}`, {
        method: 'POST',
      });
      setWishlistIds(res.productIds);
    } catch {
      showToast('Could not update wishlist.');
    }
  }

  function handleReorder(order: Order) {
    let added = 0;
    for (const item of order.items) {
      const product = products.find((p) => p.id === item.productId && p.inStock);
      if (product) {
        handleAddToCart(product);
        added += 1;
      }
    }
    if (added > 0) {
      setCartOpen(true);
    } else {
      showToast('Those items are currently out of stock.');
    }
  }

  function handleLogout() {
    setAuthToken(null);
    setUser(null);
    setView('home');
    showToast('Signed out.');
  }

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  if (!user) {
    return (
      <LoginPage
        onAuthenticated={(signedInUser) => {
          setUser(signedInUser);
          setView(signedInUser.role === 'ADMIN' ? 'admin' : 'home');
          showToast(`Welcome, ${signedInUser.fullName}.`);
        }}
      />
    );
  }

  return (
    <div className="bg-mn-page flex min-h-screen flex-col text-[#0F172A]">
      <Header
        activeView={view}
        onNavigate={(next) => {
          setView(next);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">
        {view === 'home' && (
          <HomeView
            categories={categories}
            brands={brands}
            products={products}
            config={config}
            user={user}
            locationPin={locationPin}
            onChangeLocation={setLocationPin}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onSearchSubmit={() => {
              setActiveCategory('all');
              setActiveBrand('all');
              setView('shop');
            }}
            onSelectCategory={(catId) => {
              setActiveCategory(catId);
              setActiveBrand('all');
              setView('shop');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSelectBrand={(brandId) => {
              setActiveBrand(brandId);
              setActiveCategory('all');
              setView('shop');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onViewProduct={(p) => {
              setSelectedProduct(p);
              setView('product');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onAddToCart={handleAddToCart}
            onUpdateQuantity={handleUpdateQuantity}
            getCartQty={getCartQty}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
            onOpenShop={() => {
              setActiveCategory('all');
              setActiveBrand('all');
              setView('shop');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenPrescriptions={() => {
              setView('prescriptions');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenOrders={() => {
              setView('orders');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenAuth={() => setAuthModalOpen(true)}
            onOpenAccount={() => setView('account')}
          />
        )}

        {view === 'shop' && (
          <CatalogView
            categories={categories}
            brands={brands}
            initialSearch={searchQuery}
            initialCategory={activeCategory}
            initialBrand={activeBrand}
            onViewProduct={(p) => {
              setSelectedProduct(p);
              setView('product');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onAddToCart={handleAddToCart}
            onUpdateQuantity={handleUpdateQuantity}
            getCartQty={getCartQty}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
          />
        )}

        {view === 'product' && selectedProduct && (
          <ProductDetailView
            product={selectedProduct}
            cartQuantity={getCartQty(selectedProduct.id)}
            wishlisted={wishlistIds.includes(selectedProduct.id)}
            onBack={() => setView('shop')}
            onAddToCart={handleAddToCart}
            onUpdateQuantity={handleUpdateQuantity}
            onToggleWishlist={handleToggleWishlist}
            onOpenPrescriptions={() => setView('prescriptions')}
          />
        )}

        {view === 'prescriptions' && (
          <PrescriptionsView
            user={user}
            prescriptions={prescriptions}
            onRefresh={loadCustomerData}
            onRequireAuth={() => setAuthModalOpen(true)}
          />
        )}

        {view === 'orders' && (
          <OrdersView
            user={user}
            orders={orders}
            products={products}
            onRefresh={loadCustomerData}
            onRequireAuth={() => setAuthModalOpen(true)}
            onReorder={handleReorder}
          />
        )}

        {view === 'account' && user?.role === 'CUSTOMER' && (
          <AccountView
            user={user}
            onUserUpdated={setUser}
            onLogout={handleLogout}
          />
        )}

        {view === 'admin' && (
          <AdminDashboard
            user={user}
            onAdminAuthenticated={(adminUser) => setUser(adminUser)}
            onLogout={handleLogout}
            onCatalogChanged={loadStorefront}
          />
        )}
      </main>

      {/* Gradient Footer */}
      {view !== 'admin' && (
        <footer className="bg-mn-footer text-white no-print">
          <div className="border-mn-top-accent h-[3px] w-full" aria-hidden="true" />
          <div className="mx-auto flex max-w-[1280px] flex-col gap-8 px-6 py-12 md:flex-row md:items-start md:justify-between">
            <div className="max-w-sm">
              <MediNestLogo inverted />
              <p className="mt-3 text-[13px] font-semibold text-white">
                {config?.settings.pharmacyName ?? 'Shri Ram Medical And General Stores'}
              </p>
              <p className="mt-1 text-[12px] leading-relaxed text-[#CBD5E1]">
                {config?.settings.address ??
                  'RS NO 1222, PLOT NO 36, GROUND FLOOR SHOP NO 06, NALBAND COMPLEX, HALYAL ROAD OPP IDFC BANK, ATHANI'}
              </p>
              <p className="mt-2 font-mono text-[11px] text-[#5EEAD4]">
                Phone : {config?.settings.supportPhone ?? '9686200816'}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-[#BAE6FD]">
                DL No. {config?.settings.licenseNumber ?? 'KA-BG2-299632'}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-10 text-[13px] sm:grid-cols-4">
              <div className="space-y-2">
                <p className="font-semibold text-white">Store</p>
                <button type="button" onClick={() => setView('shop')} className="block cursor-pointer text-[#CBD5E1] hover:text-[#5EEAD4]">Medicines</button>
                <button type="button" onClick={() => setView('prescriptions')} className="block cursor-pointer text-[#CBD5E1] hover:text-[#5EEAD4]">Upload Rx</button>
                <button type="button" onClick={() => setView('orders')} className="block cursor-pointer text-[#CBD5E1] hover:text-[#5EEAD4]">Order tracking</button>
              </div>
              <div className="space-y-2">
                <p className="font-semibold text-white">Categories</p>
                {categories.slice(0, 4).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setActiveCategory(cat.id);
                      setActiveBrand('all');
                      setView('shop');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="block cursor-pointer text-left text-[#CBD5E1] hover:text-[#5EEAD4]"
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
              <div className="space-y-2">
                <p className="font-semibold text-white">Cities served</p>
                {[
                  { city: 'Athani', pin: '591304' },
                  { city: 'Bengaluru', pin: '560038' },
                  { city: 'Mumbai', pin: '400050' },
                  { city: 'Hyderabad', pin: '500033' },
                ].map((c) => (
                  <button
                    key={c.pin}
                    type="button"
                    onClick={() => {
                      setLocationPin(c.pin);
                      setView('home');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                      showToast(`Delivery PIN set to ${c.pin} (${c.city}).`);
                    }}
                    className="block cursor-pointer text-left text-[#CBD5E1] hover:text-[#5EEAD4]"
                  >
                    {c.city}
                  </button>
                ))}
              </div>
              <div className="space-y-2">
                <p className="font-semibold text-white">Support</p>
                <p className="text-[#CBD5E1]">Phone : {config?.settings.supportPhone ?? '9686200816'}</p>
                <p className="text-[#CBD5E1]">{config?.settings.supportEmail ?? 'care@medinest.health'}</p>
                <button type="button" onClick={() => setView('admin')} className="block cursor-pointer text-[#CBD5E1] hover:text-[#5EEAD4]">Admin portal</button>
                <a href="/api/v1/docs.json" target="_blank" rel="noreferrer" className="block text-[#CBD5E1] hover:text-[#5EEAD4]">OpenAPI spec</a>
              </div>
            </div>
          </div>
          <div className="border-t border-white/15 py-4 text-center text-[12px] text-[#CBD5E1]">
            © 2026 Shri Ram Medical And General Stores, Athani. All rights reserved.
          </div>
        </footer>
      )}

      {/* Drawers & Modals */}
      <CartCheckoutDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={(productId) => setCart((prev) => prev.filter((i) => i.product.id !== productId))}
        onClearCart={() => setCart([])}
        user={user}
        onRequireAuth={() => {
          setCartOpen(false);
          setAuthModalOpen(true);
        }}
        config={config}
        prescriptions={prescriptions}
        onUploadPrescription={() => setView('prescriptions')}
        onOrderCreated={() => {
          loadCustomerData();
          loadStorefront();
        }}
      />

      {authModalOpen && (
        <AuthModal
          onClose={() => setAuthModalOpen(false)}
          onAuthenticated={(u) => {
            setUser(u);
            showToast(`Welcome, ${u.fullName}.`);
          }}
        />
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-[#0F172A] px-4 py-2.5 text-[13px] font-medium text-white shadow-lg no-print"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
