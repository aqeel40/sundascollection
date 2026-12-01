import { Heart, Home, Search, ShoppingBag, User } from 'lucide-react';
import type { ScreenId } from '../types';

interface MobileBottomNavProps {
  activeScreen: ScreenId;
  cartCount: number;
  onNavigate: (screen: ScreenId) => void;
}

const MOBILE_TABS: Array<{ id: ScreenId; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'discover', label: 'Discover', icon: Search },
  { id: 'wishlist', label: 'Wishlist', icon: Heart },
  { id: 'cart', label: 'Bag', icon: ShoppingBag },
  { id: 'profile', label: 'Account', icon: User },
];

export function MobileBottomNav({ activeScreen, cartCount, onNavigate }: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/96 backdrop-blur-md border-t border-[#ECE7DF] pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(28,25,23,0.05)]"
    >
      <div className="grid grid-cols-5 h-14 max-w-md mx-auto">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive =
            activeScreen === tab.id ||
            (tab.id === 'discover' && (activeScreen === 'product' || activeScreen === 'catalog' || activeScreen === 'lookbook')) ||
            (tab.id === 'profile' && (activeScreen === 'auth' || activeScreen === 'admin')) ||
            (tab.id === 'cart' && (activeScreen === 'checkout' || activeScreen === 'tracking'));

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.id)}
              className={`relative flex flex-col items-center justify-center min-h-[44px] transition-colors cursor-pointer ${
                isActive ? 'text-[#9A7445]' : 'text-[#78716C] hover:text-[#1C1917]'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              {isActive && (
                <span className="absolute top-0 w-7 h-[2.5px] rounded-b-full bg-[#9A7445]" />
              )}
              <div className="relative">
                <Icon
                  className="w-[19px] h-[19px]"
                  fill={isActive && (tab.id === 'wishlist' || tab.id === 'home') ? 'currentColor' : 'none'}
                />
                {tab.id === 'cart' && cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#9A7445] text-white text-[9px] font-semibold flex items-center justify-center tabular-nums">
                    {cartCount}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-medium tracking-tight mt-0.5 whitespace-nowrap">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
