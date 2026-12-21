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
    <header className="sticky top-0 z-40 h-16 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-md no-print">
      <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-8 px-6">
        {/* Zone 1: Single-line brand mark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] rounded-md"
          aria-label="MediNest home"
        >
          <MediNestLogo />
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
                    ? 'text-[#0D9488] border-b-2 border-[#0D9488]'
                    : 'text-[#475569] hover:text-[#0F172A] border-b-2 border-transparent hover:border-[#CBD5E1]'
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
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0D9488] px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#0F766E] whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2"
          >
            <ShoppingBag className="h-4 w-4 shrink-0" />
            <span>Cart</span>
            <span className="font-mono text-[12px] opacity-95 tabular-nums">({cartCount})</span>
          </button>
        </div>
      </div>
    </header>
  );
}
