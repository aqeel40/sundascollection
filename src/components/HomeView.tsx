import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  LayoutGrid,
  Heart,
  PackageCheck,
  ShoppingBag,
  User,
} from 'lucide-react';
import type { HomeSectionId, Product, ScreenId, StoreCategory, StorefrontSettings } from '../types';
import { DEFAULT_STORE_CATEGORIES } from '../data/catalog';
import {
  DEFAULT_HERO_SLIDES,
  DEFAULT_HOME_SECTIONS,
  getCategoryImagePosition,
} from '../lib/commerce';
import { ProductCard } from './ProductCard';
import { SafeImage } from './SafeImage';

interface HomeViewProps {
  products: Product[];
  categories?: StoreCategory[];
  storeSettings?: StorefrontSettings;
  wishlistIds: Set<string>;
  currencyCode: string;
  globalDiscountPct?: number;
  onSelectProduct: (product: Product) => void;
  onToggleWishlist: (product: Product) => void;
  onNavigate: (screen: ScreenId, categoryFilter?: string) => void;
}

export function HomeView({
  products,
  categories = DEFAULT_STORE_CATEGORIES,
  storeSettings,
  wishlistIds,
  currencyCode,
  globalDiscountPct = 0,
  onSelectProduct,
  onToggleWishlist,
  onNavigate,
}: HomeViewProps) {
  const heroSlides =
    storeSettings?.heroSlides && storeSettings.heroSlides.length > 0
      ? storeSettings.heroSlides
      : DEFAULT_HERO_SLIDES;
  const homeSections =
    storeSettings?.homeSections && storeSettings.homeSections.length > 0
      ? storeSettings.homeSections
      : DEFAULT_HOME_SECTIONS;

  const [slideIdx, setSlideIdx] = useState(0);
  const [isHeroPaused, setIsHeroPaused] = useState(false);
  const homeCategories = categories.filter((c) => c.showOnHome);
  const [selectedQuickCat, setSelectedQuickCat] = useState<string>(
    homeCategories[0]?.name || 'Women'
  );

  const safeSlideIdx = slideIdx >= heroSlides.length ? 0 : slideIdx;

  useEffect(() => {
    if (isHeroPaused || heroSlides.length <= 1) return;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % heroSlides.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [isHeroPaused, heroSlides.length]);

  const activeSlide = heroSlides[safeSlideIdx] || heroSlides[0];
  const featured = products.filter((p) => p.isFeatured).slice(0, 6);
  const trending = products.filter((p) => p.isTrending).slice(0, 4);

  const goToPrevSlide = () => {
    setSlideIdx((prev) => (prev - 1 + heroSlides.length) % heroSlides.length);
  };

  const goToNextSlide = () => {
    setSlideIdx((prev) => (prev + 1) % heroSlides.length);
  };

  const renderSection = (sectionId: HomeSectionId) => {
    if (sectionId === 'hero') {
      return (
        <section
          key="hero"
          aria-label="Featured seasonal campaigns"
          onMouseEnter={() => setIsHeroPaused(true)}
          onMouseLeave={() => setIsHeroPaused(false)}
          onFocusCapture={() => setIsHeroPaused(true)}
          onBlurCapture={() => setIsHeroPaused(false)}
          className="relative overflow-hidden rounded-3xl bg-white border border-[#ECE7DF]"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[380px] lg:min-h-[470px]">
            <div className="lg:col-span-5 p-6 sm:p-10 lg:p-11 flex flex-col justify-between z-20 bg-white">
              <div
                key={`${activeSlide.id}-${activeSlide.kicker}`}
                className="space-y-3.5 sm:space-y-4 animate-hero-text"
              >
                <p className="text-[11px] font-semibold tracking-[0.22em] text-[#9A7445] uppercase">
                  {activeSlide.kicker}
                </p>
                <h1 className="font-serif text-[30px] sm:text-4xl lg:text-[46px] font-medium text-[#1C1917] leading-[1.07] text-balance max-w-md">
                  {activeSlide.title}
                </h1>
                <p className="text-sm sm:text-[15px] text-[#5C564F] max-w-sm leading-relaxed">
                  {activeSlide.subtitle}
                </p>
                <div className="pt-1 sm:pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('discover', activeSlide.filter || 'All')}
                    className="inline-flex items-center gap-2.5 min-h-[44px] h-11 px-6 rounded-full bg-[#1C1917] text-white text-sm font-medium hover:bg-[#332E2A] transition-transform active:scale-[0.98] cursor-pointer whitespace-nowrap"
                  >
                    <span>{activeSlide.cta}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-7 sm:pt-8">
                <div className="flex items-center gap-1.5">
                  {heroSlides.map((slide, i) => (
                    <button
                      key={slide.id || slide.kicker}
                      type="button"
                      onClick={() => setSlideIdx(i)}
                      aria-label={`View slide ${i + 1}: ${slide.title}`}
                      className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                        i === safeSlideIdx
                          ? 'w-8 bg-[#9A7445]'
                          : 'w-2.5 bg-[#D7CFC2] hover:bg-[#9A7445]/60'
                      }`}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-medium text-[#6B655E] tabular-nums pr-1">
                    {String(safeSlideIdx + 1).padStart(2, '0')} /{' '}
                    {String(heroSlides.length).padStart(2, '0')}
                  </span>
                  <button
                    type="button"
                    onClick={goToPrevSlide}
                    aria-label="Previous campaign slide"
                    className="w-9 h-9 rounded-full border border-[#E5DDD1] bg-[#FAF9F7] text-[#1C1917] hover:border-[#9A7445] hover:text-[#9A7445] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={goToNextSlide}
                    aria-label="Next campaign slide"
                    className="w-9 h-9 rounded-full border border-[#E5DDD1] bg-[#FAF9F7] text-[#1C1917] hover:border-[#9A7445] hover:text-[#9A7445] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 relative h-[270px] sm:h-[360px] lg:h-auto lg:min-h-full bg-[#FAF9F7] overflow-hidden">
              {heroSlides.map((slide, i) => {
                const isActive = i === safeSlideIdx;
                return (
                  <div
                    key={slide.id || slide.kicker}
                    aria-hidden={!isActive}
                    className={`absolute inset-0 transition-opacity duration-700 ease-out ${
                      isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                    }`}
                  >
                    <div className={`w-full h-full ${isActive ? 'animate-hero-ken-burns' : ''}`}>
                      <SafeImage
                        src={slide.image}
                        alt={slide.title}
                        objectPosition={slide.objectPosition || getCategoryImagePosition(slide.image)}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                );
              })}

              <div className="hidden lg:block absolute inset-y-0 left-0 w-20 bg-gradient-to-r from-white via-white/40 to-transparent pointer-events-none z-20" />
              <div className="hidden sm:block absolute bottom-6 right-7 text-right pointer-events-none z-20">
                <p className="font-script text-2xl sm:text-3xl text-white drop-shadow-[0_2px_10px_rgba(28,25,23,0.65)] -rotate-3">
                  Style Lives Here
                </p>
              </div>
            </div>
          </div>
        </section>
      );
    }

    if (sectionId === 'categories') {
      return (
        <section key="categories" aria-label="Shop by category" className="space-y-6">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.2em] text-[#9A7445] uppercase">
                ONLINE DEPARTMENTS
              </p>
              <h2 className="font-serif text-2xl sm:text-[28px] font-medium text-[#1C1917]">
                Shop by Category
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('discover', 'All')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9A7445] hover:text-[#7D5C34] whitespace-nowrap cursor-pointer"
            >
              <span>All Departments</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex flex-wrap justify-center gap-x-4 gap-y-6 sm:gap-x-6 sm:gap-y-7">
            {homeCategories.map((cat) => {
              const isSelected = selectedQuickCat === cat.name;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedQuickCat(cat.name);
                    onNavigate('discover', cat.filterKey || cat.name);
                  }}
                  className="w-[100px] sm:w-[126px] lg:w-[144px] flex flex-col items-center text-center group cursor-pointer focus-visible:outline-none"
                >
                  <div
                    className={`w-24 h-24 sm:w-28 sm:h-28 lg:w-[118px] lg:h-[118px] rounded-full p-[3px] bg-white transition-all duration-300 ${
                      isSelected
                        ? 'ring-2 ring-[#9A7445] shadow-[0_10px_24px_-8px_rgba(154,116,69,0.36)]'
                        : 'ring-1 ring-[#E5DDD1] group-hover:ring-2 group-hover:ring-[#9A7445] group-hover:shadow-[0_10px_24px_-8px_rgba(154,116,69,0.36)]'
                    }`}
                  >
                    <div className="w-full h-full rounded-full overflow-hidden bg-[#FAF9F7] relative product-sheen">
                      <SafeImage
                        src={cat.image}
                        alt={cat.name}
                        objectPosition={getCategoryImagePosition(cat.image)}
                        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-110"
                      />
                    </div>
                  </div>

                  <div className="mt-3 w-full px-1 space-y-0.5">
                    <p
                      className={`text-xs sm:text-[13px] font-semibold transition-colors line-clamp-1 ${
                        isSelected ? 'text-[#9A7445]' : 'text-[#1C1917] group-hover:text-[#9A7445]'
                      }`}
                    >
                      {cat.name}
                    </p>
                    <p className="text-[11px] text-[#6B655E] line-clamp-1">
                      {cat.ctaLabel || 'Explore'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      );
    }

    if (sectionId === 'featured') {
      return (
        <section key="featured" className="space-y-5">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-serif text-2xl sm:text-[30px] font-medium text-[#1C1917]">
              Featured Picks
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('discover', 'All')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9A7445] hover:text-[#7D5C34] whitespace-nowrap cursor-pointer"
            >
              <span>See All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-6">
            {featured.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isWishlisted={wishlistIds.has(product.id)}
                currencyCode={currencyCode}
                globalDiscountPct={globalDiscountPct}
                onSelectProduct={onSelectProduct}
                onToggleWishlist={onToggleWishlist}
              />
            ))}
          </div>
        </section>
      );
    }

    if (sectionId === 'trending') {
      return (
        <section key="trending" className="space-y-5">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-serif text-2xl sm:text-[30px] font-medium text-[#1C1917]">
              Trending Now
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('discover', 'All')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9A7445] hover:text-[#7D5C34] whitespace-nowrap cursor-pointer"
            >
              <span>See All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {trending.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isWishlisted={wishlistIds.has(product.id)}
                currencyCode={currencyCode}
                globalDiscountPct={globalDiscountPct}
                compact
                onSelectProduct={onSelectProduct}
                onToggleWishlist={onToggleWishlist}
              />
            ))}
          </div>
        </section>
      );
    }

    return (
      <section
        key="concierge"
        className="bg-white rounded-3xl border border-[#ECE7DF] p-6 sm:p-8 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold tracking-[0.18em] text-[#9A7445] uppercase">
              ATELIER CONCIERGE
            </p>
            <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#1C1917]">
              Modern Fashion &amp; Tech Shopping Experience
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('lookbook')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9A7445] hover:text-[#7D5C34] cursor-pointer whitespace-nowrap"
          >
            <span>Explore Lookbook</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {[
            { label: 'Categories', screen: 'discover' as ScreenId, icon: LayoutGrid },
            { label: 'Wishlist', screen: 'wishlist' as ScreenId, icon: Heart },
            { label: 'My Bag', screen: 'cart' as ScreenId, icon: ShoppingBag },
            { label: 'Checkout', screen: 'checkout' as ScreenId, icon: CreditCard },
            { label: 'Tracking', screen: 'tracking' as ScreenId, icon: PackageCheck },
            { label: 'Profile', screen: 'profile' as ScreenId, icon: User },
          ].map((tile) => {
            const Icon = tile.icon;
            return (
              <button
                key={tile.label}
                type="button"
                onClick={() => onNavigate(tile.screen)}
                className="flex flex-col items-center justify-center gap-2.5 p-4 rounded-2xl bg-[#FAF9F7] border border-[#ECE7DF] hover:border-[#9A7445] hover:bg-white transition-colors cursor-pointer min-h-[96px]"
              >
                <div className="w-10 h-10 rounded-xl bg-white border border-[#ECE7DF] flex items-center justify-center text-[#9A7445]">
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-xs font-medium text-[#1C1917] whitespace-nowrap">{tile.label}</span>
              </button>
            );
          })}
        </div>
      </section>
    );
  };

  return (
    <div className="space-y-12 pb-10">
      {homeSections.filter((s) => s.visible).map((s) => renderSection(s.id))}
    </div>
  );
}
