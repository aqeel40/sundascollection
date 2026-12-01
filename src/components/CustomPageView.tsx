import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react';
import { filterProducts } from '../lib/commerce';
import type { CustomPage, Product, ScreenId } from '../types';
import { ProductCard } from './ProductCard';
import { SafeImage } from './SafeImage';

interface CustomPageViewProps {
  page: CustomPage | null;
  products: Product[];
  wishlistIds: Set<string>;
  currencyCode: string;
  globalDiscountPct?: number;
  onBack: () => void;
  onNavigate: (screen: ScreenId, categoryFilter?: string) => void;
  onSelectProduct: (product: Product) => void;
  onToggleWishlist: (product: Product) => void;
}

export function CustomPageView({
  page,
  products,
  wishlistIds,
  currencyCode,
  globalDiscountPct = 0,
  onBack,
  onNavigate,
  onSelectProduct,
  onToggleWishlist,
}: CustomPageViewProps) {
  if (!page) {
    return (
      <div className="max-w-2xl mx-auto py-16 text-center space-y-4">
        <div className="bg-white rounded-3xl border border-[#ECE7DF] p-8 sm:p-10 space-y-4">
          <p className="text-[11px] font-semibold tracking-[0.22em] text-[#9A7445] uppercase">
            SUNDAS COLLECTION .COM
          </p>
          <h1 className="font-serif text-3xl font-medium text-[#1C1917]">Page Not Found</h1>
          <p className="text-sm text-[#5C564F]">
            This storefront page may have been unpublished or moved in Admin Pages Builder.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#1C1917] text-white text-xs font-medium hover:bg-[#332E2A] cursor-pointer"
          >
            <span>Return Home</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  const paragraphs = page.body
    .split(/\n{2,}|\r\n\r\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const curatedProducts = page.ctaCategory
    ? filterProducts(products, { category: page.ctaCategory }).slice(0, 4)
    : products.filter((p) => p.isFeatured).slice(0, 4);

  return (
    <div className="space-y-10 pb-12">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B655E] hover:text-[#1C1917] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Store</span>
        </button>
        <span className="text-[11px] font-medium text-[#78716C] font-mono">
          /{page.slug}
        </span>
      </div>

      {/* Editorial Hero Card */}
      <section className="bg-white rounded-3xl border border-[#ECE7DF] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div
          className={`${
            page.heroImage ? 'lg:col-span-7' : 'lg:col-span-12'
          } p-6 sm:p-10 lg:p-12 flex flex-col justify-between space-y-6`}
        >
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF5EE] border border-[#E5D7C3] text-[11px] font-semibold tracking-[0.18em] text-[#9A7445] uppercase">
              <Sparkles className="w-3 h-3" />
              <span>ATELIER EDITION</span>
            </span>

            <h1 className="font-serif text-3xl sm:text-4xl lg:text-[46px] font-medium text-[#1C1917] leading-[1.08] text-balance">
              {page.title}
            </h1>

            {page.subtitle && (
              <p className="text-base sm:text-lg text-[#5C564F] leading-relaxed max-w-2xl">
                {page.subtitle}
              </p>
            )}

            <div className="space-y-4 pt-2 text-sm sm:text-[15px] text-[#44403C] leading-relaxed max-w-2xl">
              {paragraphs.map((para, idx) => (
                <p key={idx} className="whitespace-pre-line">
                  {para}
                </p>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {page.ctaLabel && (
              <button
                type="button"
                onClick={() => onNavigate('discover', page.ctaCategory || 'All')}
                className="inline-flex items-center gap-2 min-h-[44px] px-6 rounded-full bg-[#1C1917] text-white text-xs sm:text-sm font-medium hover:bg-[#332E2A] transition-colors cursor-pointer"
              >
                <span>{page.ctaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('discover', 'All')}
              className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-full bg-[#FAF9F7] border border-[#E5DDD1] text-xs sm:text-sm font-medium text-[#1C1917] hover:border-[#9A7445] cursor-pointer"
            >
              <span>Browse Full Catalog</span>
            </button>
          </div>
        </div>

        {page.heroImage && (
          <div className="lg:col-span-5 bg-[#FAF9F7] border-t lg:border-t-0 lg:border-l border-[#ECE7DF] min-h-[280px] lg:min-h-[420px] flex items-center justify-center overflow-hidden">
            <SafeImage
              src={page.heroImage}
              alt={page.title}
              objectPosition="50% 25%"
              className="w-full h-full object-cover"
            />
          </div>
        )}
      </section>

      {/* Related Products Section */}
      {curatedProducts.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.2em] text-[#9A7445] uppercase">
                CURATED SELECTION
              </p>
              <h2 className="font-serif text-2xl font-medium text-[#1C1917]">
                {page.ctaCategory ? `${page.ctaCategory} Highlights` : 'Featured From the House'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('discover', page.ctaCategory || 'All')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9A7445] hover:text-[#7D5C34] cursor-pointer whitespace-nowrap"
            >
              <span>Shop All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {curatedProducts.map((product) => (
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
      )}
    </div>
  );
}
