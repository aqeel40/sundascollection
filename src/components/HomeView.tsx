import { useState } from 'react';
import {
  ArrowRight,
  CreditCard,
  LayoutGrid,
  Heart,
  PackageCheck,
  ShoppingBag,
  User,
} from 'lucide-react';
import type { Product, ScreenId } from '../types';
import {
  ACCESSORIES_IMAGE,
  EVENING_CLUTCH_IMAGE,
  HERO_EDITORIAL_IMAGE,
  MENSWEAR_IMAGE,
  SILK_DRESS_IMAGE,
  SUEDE_LOAFERS_IMAGE,
} from '../data/catalog';
import { ProductCard } from './ProductCard';
import { SafeImage } from './SafeImage';

interface HomeViewProps {
  products: Product[];
  wishlistIds: Set<string>;
  currencyCode: string;
  globalDiscountPct?: number;
  onSelectProduct: (product: Product) => void;
  onToggleWishlist: (product: Product) => void;
  onNavigate: (screen: ScreenId, categoryFilter?: string) => void;
}

const HERO_SLIDES = [
  {
    kicker: 'NEW SEASON · ATELIER OFFERS',
    title: 'Elevate Your Everyday Style',
    subtitle: 'Timeless silhouettes, mulberry silks & seasonal savings across the house.',
    cta: 'Shop New Arrivals',
    image: HERO_EDITORIAL_IMAGE,
    filter: 'New In',
  },
  {
    kicker: 'SIGNATURE LEATHER',
    title: 'Crafted For Quiet Luxury',
    subtitle: 'Architectural Italian calfskin clutches & brushed brass hardware.',
    cta: 'Explore Bags',
    image: EVENING_CLUTCH_IMAGE,
    filter: 'Bags',
  },
  {
    kicker: 'RIVIERA TAILORING',
    title: 'Effortless Warmth & Form',
    subtitle: 'Breathable Belgian linen & brushed cashmere outerwear.',
    cta: 'Shop Menswear',
    image: MENSWEAR_IMAGE,
    filter: 'Men',
  },
];

const QUICK_CATEGORIES = [
  { label: 'Women', filter: 'Women', image: SILK_DRESS_IMAGE },
  { label: 'Men', filter: 'Men', image: MENSWEAR_IMAGE },
  { label: 'New In', filter: 'New In', image: HERO_EDITORIAL_IMAGE },
  { label: 'Shoes', filter: 'Shoes', image: SUEDE_LOAFERS_IMAGE },
  { label: 'Bags', filter: 'Bags', image: EVENING_CLUTCH_IMAGE },
  { label: 'Accessories', filter: 'Accessories', image: ACCESSORIES_IMAGE },
];

export function HomeView({
  products,
  wishlistIds,
  currencyCode,
  globalDiscountPct = 0,
  onSelectProduct,
  onToggleWishlist,
  onNavigate,
}: HomeViewProps) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [selectedQuickCat, setSelectedQuickCat] = useState('Women');

  const activeSlide = HERO_SLIDES[slideIdx];
  const featured = products.filter((p) => p.isFeatured).slice(0, 6);
  const trending = products.filter((p) => p.isTrending).slice(0, 4);

  return (
    <div className="space-y-11 pb-10">
      {/* Storefront Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-white border border-[#ECE7DF]">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[340px] lg:min-h-[430px]">
          <div className="lg:col-span-6 p-5 sm:p-10 lg:p-12 flex flex-col justify-between z-10 bg-white">
            <div className="space-y-3 sm:space-y-4">
              <p className="text-[11px] font-semibold tracking-[0.22em] text-[#9A7445] uppercase">
                {activeSlide.kicker}
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-[50px] font-medium text-[#1C1917] leading-[1.06] text-balance max-w-md">
                {activeSlide.title}
              </h1>
              <p className="text-sm sm:text-base text-[#5C564F] max-w-sm leading-relaxed">
                {activeSlide.subtitle}
              </p>
              <div className="pt-1 sm:pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('discover', activeSlide.filter)}
                  className="inline-flex items-center gap-2.5 min-h-[44px] h-11 px-6 rounded-full bg-[#1C1917] text-white text-sm font-medium hover:bg-[#332E2A] transition-transform active:scale-[0.98] cursor-pointer whitespace-nowrap"
                >
                  <span>{activeSlide.cta}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-6 sm:pt-8">
              {HERO_SLIDES.map((slide, i) => (
                <button
                  key={slide.kicker}
                  type="button"
                  onClick={() => setSlideIdx(i)}
                  aria-label={`View slide ${i + 1}: ${slide.title}`}
                  className={`h-2.5 rounded-full transition-all cursor-pointer ${
                    i === slideIdx ? 'w-7 bg-[#9A7445]' : 'w-2.5 bg-[#D7CFC2] hover:bg-[#9A7445]/60'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 relative h-64 sm:h-80 lg:h-auto lg:min-h-full bg-[#FAF9F7] p-3 flex items-center justify-center overflow-hidden">
            <SafeImage
              src={activeSlide.image}
              alt={activeSlide.title}
              objectPosition="50% 30%"
              className="w-full h-full object-contain rounded-2xl transition-transform duration-700"
            />
            <div className="hidden sm:block absolute top-6 right-8 text-right pointer-events-none">
              <p className="font-script text-2xl sm:text-3xl text-[#9A7445] -rotate-6 drop-shadow-sm">
                Style Lives Here
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Balanced 6-Tile Category Quick Rail */}
      <section aria-label="Shop by category">
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 sm:gap-5">
          {QUICK_CATEGORIES.map((cat) => {
            const isSelected = selectedQuickCat === cat.label;
            return (
              <button
                key={cat.label}
                type="button"
                onClick={() => {
                  setSelectedQuickCat(cat.label);
                  onNavigate('discover', cat.filter);
                }}
                className={`flex flex-col items-center justify-center gap-2 p-2.5 sm:p-3 rounded-2xl border transition-all group cursor-pointer ${
                  isSelected
                    ? 'bg-[#FCFBF9] border-[#9A7445] shadow-xs'
                    : 'bg-white border-[#ECE7DF] hover:border-[#9A7445]/70'
                }`}
              >
                <div className="w-14 h-14 sm:w-[72px] sm:h-[72px] rounded-xl overflow-hidden bg-[#FAF9F7] border border-[#F0ECE4] p-1 shrink-0 flex items-center justify-center">
                  <SafeImage
                    src={cat.image}
                    alt={cat.label}
                    objectPosition="50% 35%"
                    className="w-full h-full object-contain rounded-lg transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <span
                  className={`text-xs font-medium whitespace-nowrap ${
                    isSelected ? 'text-[#1C1917]' : 'text-[#5C564F] group-hover:text-[#1C1917]'
                  }`}
                >
                  {cat.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Featured Picks */}
      <section className="space-y-5">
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

      {/* Trending Now */}
      <section className="space-y-5">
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

      {/* Quick Atelier Hub */}
      <section className="bg-white rounded-3xl border border-[#ECE7DF] p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold tracking-[0.18em] text-[#9A7445] uppercase">
              ATELIER CONCIERGE
            </p>
            <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#1C1917]">
              Modern Fashion Shopping Experience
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
    </div>
  );
}
