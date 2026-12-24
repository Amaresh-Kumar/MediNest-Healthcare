import { ShoppingBag } from 'lucide-react';
import { MediNestLogo } from './Brand';

export type AppView =
  | 'home'
  | 'shop'
  | 'product'
  | 'prescriptions'
  | 'orders'
  | 'account'
  | 'admin';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  cartCount: number;
  onOpenCart: () => void;
}

export function Header({ activeView, onNavigate, cartCount, onOpenCart }: HeaderProps) {
  const navItems: Array<{ id: AppView; label: string }> = [
    { id: 'shop', label: 'Medicines' },
    { id: 'home', label: 'Categories' },
    { id: 'prescriptions', label: 'Prescriptions' },
    { id: 'orders', label: 'My Orders' },
    { id: 'admin', label: 'Admin' },
  ];

  return (
    <header className="bg-mn-header sticky top-0 z-40 h-16 no-print shadow-[0_6px_24px_-6px_rgba(79,70,229,0.4)]">
      <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-8 px-6">
        {/* Zone 1: Single-line brand mark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80 rounded-md"
          aria-label="Shri Ram Medical And General Stores home"
        >
          <MediNestLogo inverted />
        </button>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {navItems.map((item) => {
            const isActive =
              activeView === item.id ||
              (item.id === 'home' && activeView === 'home' && false);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.label === 'Categories') {
                    onNavigate('home');
                    setTimeout(() => {
                      document.getElementById('categories-section')?.scrollIntoView({ behavior: 'smooth' });
                    }, 40);
                  } else {
                    onNavigate(item.id);
                  }
                }}
                className={`cursor-pointer whitespace-nowrap shrink-0 text-[14px] font-medium transition-colors pb-0.5 ${
                  isActive
                    ? 'text-white font-semibold border-b-2 border-[#99F6E4]'
                    : 'text-white/85 hover:text-white border-b-2 border-transparent hover:border-white/50'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary cart action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/40 bg-white/20 px-4 py-2 text-[13px] font-semibold text-white shadow-sm backdrop-blur-xs transition-all hover:bg-white hover:text-[#0F766E] whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <ShoppingBag className="h-4 w-4 shrink-0" />
            <span>Cart</span>
            <span className="font-mono text-[12px] opacity-95 tabular-nums">({cartCount})</span>
          </button>
        </div>
      </div>
      <div className="border-mn-top-accent h-[3px] w-full" aria-hidden="true" />
    </header>
  );
}
