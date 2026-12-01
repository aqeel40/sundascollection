import { Menu, Search, ShoppingBag, User as UserIcon } from 'lucide-react';
import { getCountryByCode } from '../lib/countries';
import type { CustomPage, ScreenId, UserProfile } from '../types';
import { BrandLogo } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallControls';

interface HeaderProps {
  activeScreen: ScreenId;
  activeCustomPageSlug?: string | null;
  customPages?: CustomPage[];
  cartCount: number;
  user: UserProfile | null;
  countryCode: string;
  currencyCode: string;
  onNavigate: (screen: ScreenId) => void;
  onSelectCustomPage?: (slug: string) => void;
  onOpenSearch: () => void;
  onOpenMobileGuide: () => void;
  onOpenRegionModal: () => void;
  onOpenMobileMenu: () => void;
}

export function Header({
  activeScreen,
  activeCustomPageSlug,
  customPages = [],
  cartCount,
  user,
  countryCode,
  currencyCode,
  onNavigate,
  onSelectCustomPage,
  onOpenSearch,
  onOpenMobileGuide,
  onOpenRegionModal,
  onOpenMobileMenu,
}: HeaderProps) {
  const country = getCountryByCode(countryCode);
  const navItems: Array<{ id: ScreenId; label: string }> = [
    { id: 'home', label: 'Home' },
    { id: 'discover', label: 'Discover' },
    { id: 'lookbook', label: 'Lookbook' },
    { id: 'wishlist', label: 'Wishlist' },
    { id: 'tracking', label: 'Orders' },
    ...(user?.role === 'admin' ? [{ id: 'admin' as ScreenId, label: 'Admin' }] : []),
  ];
  const visibleCustomPages = customPages.filter((p) => p.published && p.showInNav).slice(0, 2);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#ECE7DF]">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-6 lg:gap-8">
        {/* Zone 1: Brand Crest + Sundas Collection .com wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="cursor-pointer focus-visible:outline-2 focus-visible:outline-[#9A7445] rounded shrink-0"
          aria-label="Sundas Collection .com Home"
        >
          <BrandLogo size="md" />
        </button>

        {/* Zone 2: Concise single-line nav links (desktop) */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-5 lg:gap-7">
          {navItems.map((item) => {
            const isActive =
              activeScreen === item.id ||
              (item.id === 'discover' && (activeScreen === 'product' || activeScreen === 'catalog')) ||
              (item.id === 'tracking' && activeScreen === 'checkout');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#9A7445] rounded ${
                  isActive ? 'text-[#1C1917]' : 'text-[#6B655E] hover:text-[#1C1917]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute left-0 right-0 -bottom-0.5 h-[2px] bg-[#9A7445] rounded-full" />
                )}
              </button>
            );
          })}
          {onSelectCustomPage &&
            visibleCustomPages.map((pg) => {
              const isActive = activeScreen === 'page' && activeCustomPageSlug === pg.slug;
              return (
                <button
                  key={pg.id}
                  type="button"
                  onClick={() => onSelectCustomPage(pg.slug)}
                  className={`relative py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#9A7445] rounded ${
                    isActive ? 'text-[#1C1917]' : 'text-[#6B655E] hover:text-[#1C1917]'
                  }`}
                >
                  {pg.title}
                  {isActive && (
                    <span className="absolute left-0 right-0 -bottom-0.5 h-[2px] bg-[#9A7445] rounded-full" />
                  )}
                </button>
              );
            })}
        </nav>

        {/* Zone 3: Action utilities, mobile app menu trigger & account CTA */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenRegionModal}
            aria-label={`Change country (${country.name}) or currency (${currencyCode})`}
            className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-[#FAF9F7] border border-[#ECE7DF] text-xs font-medium text-[#1C1917] hover:border-[#9A7445] hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
          >
            <span aria-hidden="true">{country.flag}</span>
            <span>{currencyCode}</span>
          </button>

          <PWAInstallButton onOpenMobileGuide={onOpenMobileGuide} variant="header" />

          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search catalog"
            className="w-10 h-10 sm:w-9 sm:h-9 rounded-full bg-[#FAF9F7] border border-[#ECE7DF] flex items-center justify-center text-[#1C1917] hover:border-[#9A7445] hover:bg-white transition-colors cursor-pointer shrink-0"
          >
            <Search className="w-[17px] h-[17px]" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('cart')}
            aria-label={`Shopping bag with ${cartCount} items`}
            className="relative w-10 h-10 sm:w-9 sm:h-9 rounded-full bg-[#FAF9F7] border border-[#ECE7DF] flex items-center justify-center text-[#1C1917] hover:border-[#9A7445] hover:bg-white transition-colors cursor-pointer shrink-0"
          >
            <ShoppingBag className="w-[17px] h-[17px]" />
            {cartCount > 0 && (
              <span
                data-testid="header-cart-badge"
                className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#9A7445] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums"
              >
                {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate(user ? 'profile' : 'auth')}
            className="hidden md:inline-flex items-center gap-2 h-9 px-4 rounded-full bg-[#1C1917] text-white text-xs font-medium hover:bg-[#332E2A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <UserIcon className="w-3.5 h-3.5" />
            <span>{user ? user.name.split(' ')[0] : 'Sign In'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open app menu"
            className="md:hidden w-10 h-10 rounded-full bg-[#1C1917] text-white flex items-center justify-center hover:bg-[#332E2A] transition-colors cursor-pointer shrink-0"
          >
            <Menu className="w-[18px] h-[18px]" />
          </button>
        </div>
      </div>
    </header>
  );
}
