import { useEffect } from 'react';
import {
  Activity,
  ChevronRight,
  Cookie,
  FileText,
  Globe,
  Heart,
  Home,
  LayoutGrid,
  LogOut,
  Package,
  Search,
  ShoppingBag,
  Smartphone,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import { DEFAULT_STORE_CATEGORIES } from '../data/catalog';
import { getCountryByCode } from '../lib/countries';
import type { CustomPage, ScreenId, StoreCategory, UserProfile } from '../types';
import { BrandLogo } from './BrandLogo';
import { SafeImage } from './SafeImage';

interface MobileMenuDrawerProps {
  open: boolean;
  activeScreen: ScreenId;
  activeCustomPageSlug?: string | null;
  categories?: StoreCategory[];
  customPages?: CustomPage[];
  cartCount: number;
  wishlistCount: number;
  user: UserProfile | null;
  countryCode: string;
  currencyCode: string;
  onClose: () => void;
  onNavigate: (screen: ScreenId, categoryFilter?: string) => void;
  onSelectCustomPage?: (slug: string) => void;
  onOpenRegionModal: () => void;
  onOpenCookieSettings: () => void;
  onOpenMobileGuide: () => void;
  onLogout: () => Promise<void>;
}

export function MobileMenuDrawer({
  open,
  activeScreen,
  activeCustomPageSlug,
  categories = DEFAULT_STORE_CATEGORIES,
  customPages = [],
  cartCount,
  wishlistCount,
  user,
  countryCode,
  currencyCode,
  onClose,
  onNavigate,
  onSelectCustomPage,
  onOpenRegionModal,
  onOpenCookieSettings,
  onOpenMobileGuide,
  onLogout,
}: MobileMenuDrawerProps) {
  const country = getCountryByCode(countryCode);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const navigateAndClose = (screen: ScreenId, categoryFilter?: string) => {
    onClose();
    onNavigate(screen, categoryFilter);
  };

  const navDestinations: Array<{
    id: ScreenId;
    label: string;
    subtitle: string;
    icon: typeof Home;
    badge?: number;
  }> = [
    { id: 'home', label: 'Storefront Home', subtitle: 'Featured & trending arrivals', icon: Home },
    { id: 'discover', label: 'Discover Catalog', subtitle: 'Search & filter full edit', icon: Search },
    { id: 'lookbook', label: 'Editorial Lookbook', subtitle: 'Seasonal atelier capsules', icon: Sparkles },
    { id: 'wishlist', label: 'Saved Wishlist', subtitle: 'Your personal wardrobe edit', icon: Heart, badge: wishlistCount },
    { id: 'cart', label: 'Shopping Bag', subtitle: 'Review items & promo codes', icon: ShoppingBag, badge: cartCount },
    { id: 'tracking', label: 'Orders & Tracking', subtitle: 'Live courier milestones', icon: Package },
    ...(user
      ? [{ id: 'catalog' as ScreenId, label: 'Catalog Studio', subtitle: 'Add & edit collection pieces', icon: LayoutGrid }]
      : []),
    ...(user?.role === 'admin'
      ? [{ id: 'admin' as ScreenId, label: 'Admin Console', subtitle: 'Live orders, payments & users', icon: Activity }]
      : []),
  ];

  return (
    <div
      className="md:hidden fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Mobile app navigation menu"
    >
      {/* Backdrop */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close navigation menu"
        className="fixed inset-0 bg-black/45 backdrop-blur-xs cursor-pointer"
      />

      {/* Native App-Style Sheet Drawer */}
      <aside className="relative z-10 w-[88vw] max-w-[360px] h-full bg-[#FAF9F7] shadow-2xl border-l border-[#ECE7DF] flex flex-col overflow-hidden">
        {/* Drawer Header */}
        <div className="bg-white px-5 py-4 border-b border-[#ECE7DF] flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={() => navigateAndClose('home')}
            className="cursor-pointer text-left"
          >
            <BrandLogo size="sm" showTagline />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="w-11 h-11 rounded-full bg-[#FAF9F7] border border-[#ECE7DF] flex items-center justify-center text-[#1C1917] hover:border-[#9A7445] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5 pb-8">
          {/* Account Banner Card */}
          {user ? (
            <button
              type="button"
              onClick={() => navigateAndClose('profile')}
              className="w-full bg-gradient-to-br from-white via-[#FBF7F0] to-[#F3E8D6] rounded-2xl border border-[#E5D7C3] p-4 flex items-center justify-between gap-3 text-left cursor-pointer min-h-[68px]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-[#9A7445]/50 bg-white shrink-0">
                  <SafeImage
                    src={user.avatarUrl}
                    alt={user.name}
                    objectPosition="50% 18%"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold tracking-[0.18em] text-[#9A7445] uppercase">
                    {user.tier}
                  </p>
                  <p className="font-serif text-base font-semibold text-[#1C1917] truncate">
                    {user.name}
                  </p>
                  <p className="text-xs text-[#6B655E] truncate">{user.email}</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#9A7445] shrink-0" />
            </button>
          ) : (
            <div className="bg-white rounded-2xl border border-[#ECE7DF] p-4 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#FAF5EE] border border-[#E5D7C3] flex items-center justify-center text-[#9A7445] shrink-0">
                  <UserIcon className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-serif text-base font-medium text-[#1C1917]">
                    Sundas Member Club
                  </p>
                  <p className="text-xs text-[#6B655E]">
                    Sign in to sync bag, wishlist &amp; orders
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigateAndClose('auth')}
                className="w-full min-h-[44px] rounded-full bg-[#1C1917] text-white text-xs font-medium flex items-center justify-center gap-2 hover:bg-[#332E2A] cursor-pointer"
              >
                <UserIcon className="w-3.5 h-3.5" />
                <span>Sign In or Create Account</span>
              </button>
            </div>
          )}

          {/* Quick Shop Departments */}
          <section className="space-y-2.5">
            <p className="px-1 text-[11px] font-semibold tracking-[0.2em] text-[#9A7445] uppercase">
              SHOP DEPARTMENTS ({categories.length})
            </p>
            <div className="grid grid-cols-2 gap-2">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => navigateAndClose('discover', cat.filterKey || cat.name)}
                  className="min-h-[44px] px-3 rounded-xl bg-white border border-[#ECE7DF] hover:border-[#9A7445] flex items-center justify-between gap-1 text-xs font-medium text-[#1C1917] cursor-pointer text-left"
                >
                  <span className="truncate">{cat.name}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-[#9A7445] shrink-0" />
                </button>
              ))}
            </div>
          </section>

          {/* Storefront Custom Pages */}
          {onSelectCustomPage && customPages.filter((p) => p.published).length > 0 && (
            <section className="space-y-2">
              <p className="px-1 text-[11px] font-semibold tracking-[0.2em] text-[#9A7445] uppercase">
                ATELIER PAGES
              </p>
              <div className="bg-white rounded-2xl border border-[#ECE7DF] divide-y divide-[#F2EDE5] overflow-hidden">
                {customPages
                  .filter((p) => p.published)
                  .map((pg) => {
                    const isCurrent = activeScreen === 'page' && activeCustomPageSlug === pg.slug;
                    return (
                      <button
                        key={pg.id}
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectCustomPage(pg.slug);
                        }}
                        className={`w-full min-h-[46px] px-4 py-2 flex items-center justify-between gap-3 text-left cursor-pointer ${
                          isCurrent ? 'bg-[#FAF5EE]' : 'hover:bg-[#FAF9F7]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileText className="w-4 h-4 text-[#9A7445] shrink-0" />
                          <span className="text-xs font-medium text-[#1C1917] truncate">
                            {pg.title}
                          </span>
                        </div>
                        <ChevronRight className="w-4 h-4 text-[#9C948A] shrink-0" />
                      </button>
                    );
                  })}
              </div>
            </section>
          )}

          {/* App Destinations */}
          <section className="space-y-2">
            <p className="px-1 text-[11px] font-semibold tracking-[0.2em] text-[#9A7445] uppercase">
              EXPLORE &amp; ORDERS
            </p>
            <div className="bg-white rounded-2xl border border-[#ECE7DF] divide-y divide-[#F2EDE5] overflow-hidden">
              {navDestinations.map((item) => {
                const Icon = item.icon;
                const isActive = activeScreen === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateAndClose(item.id)}
                    className={`w-full min-h-[54px] px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                      isActive ? 'bg-[#FAF5EE]' : 'hover:bg-[#FAF9F7]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          isActive
                            ? 'bg-[#9A7445] text-white'
                            : 'bg-[#FAF9F7] border border-[#ECE7DF] text-[#9A7445]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#1C1917] truncate">{item.label}</p>
                        <p className="text-[11px] text-[#78716C] truncate">{item.subtitle}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {typeof item.badge === 'number' && item.badge > 0 && (
                        <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#1C1917] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                          {item.badge}
                        </span>
                      )}
                      <ChevronRight className="w-4 h-4 text-[#9C948A]" />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Preferences & App Setup */}
          <section className="space-y-2">
            <p className="px-1 text-[11px] font-semibold tracking-[0.2em] text-[#9A7445] uppercase">
              APP &amp; PREFERENCES
            </p>
            <div className="bg-white rounded-2xl border border-[#ECE7DF] divide-y divide-[#F2EDE5] overflow-hidden">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenRegionModal();
                }}
                className="w-full min-h-[50px] px-4 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#FAF9F7] cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Globe className="w-4 h-4 text-[#9A7445] shrink-0" />
                  <span className="text-xs font-medium text-[#1C1917] truncate">
                    Country &amp; Currency
                  </span>
                </div>
                <span className="text-xs font-medium text-[#6B655E] shrink-0 tabular-nums">
                  {country.flag} {country.code} · {currencyCode}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenMobileGuide();
                }}
                className="w-full min-h-[50px] px-4 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#FAF9F7] cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Smartphone className="w-4 h-4 text-[#9A7445] shrink-0" />
                  <span className="text-xs font-medium text-[#1C1917] truncate">
                    Install Mobile App &amp; APK
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#9C948A] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCookieSettings();
                }}
                className="w-full min-h-[50px] px-4 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#FAF9F7] cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Cookie className="w-4 h-4 text-[#9A7445] shrink-0" />
                  <span className="text-xs font-medium text-[#1C1917] truncate">
                    Privacy &amp; Cookie Settings
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#9C948A] shrink-0" />
              </button>

              {user && (
                <button
                  type="button"
                  onClick={async () => {
                    onClose();
                    await onLogout();
                  }}
                  className="w-full min-h-[50px] px-4 py-2.5 flex items-center justify-between gap-3 text-left text-[#A34232] hover:bg-[#FDF2F0] cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <LogOut className="w-4 h-4 shrink-0" />
                    <span className="text-xs font-medium">Sign Out</span>
                  </div>
                </button>
              )}
            </div>
          </section>
        </div>

        {/* Footer domain signature */}
        <div className="bg-white px-5 py-3 border-t border-[#ECE7DF] flex items-center justify-between text-[11px] text-[#78716C] shrink-0">
          <span className="font-medium text-[#1C1917]">sundascollection.com</span>
          <span>Global Luxury Store</span>
        </div>
      </aside>
    </div>
  );
}
