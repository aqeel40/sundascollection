import { ArrowRight, Plus, Search, X } from 'lucide-react';
import { DEFAULT_STORE_CATEGORIES } from '../data/catalog';
import { filterProducts, getCategoryImagePosition } from '../lib/commerce';
import type { Product, StoreCategory } from '../types';
import { ProductCard } from './ProductCard';
import { SafeImage } from './SafeImage';

interface DiscoverViewProps {
  products: Product[];
  categories?: StoreCategory[];
  selectedCategory: string;
  searchQuery: string;
  wishlistIds: Set<string>;
  currencyCode: string;
  globalDiscountPct?: number;
  onCategoryChange: (cat: string) => void;
  onSearchChange: (q: string) => void;
  onSelectProduct: (product: Product) => void;
  onToggleWishlist: (product: Product) => void;
  onOpenCatalog: () => void;
}

export function DiscoverView({
  products,
  categories = DEFAULT_STORE_CATEGORIES,
  selectedCategory,
  searchQuery,
  wishlistIds,
  currencyCode,
  globalDiscountPct = 0,
  onCategoryChange,
  onSearchChange,
  onSelectProduct,
  onToggleWishlist,
  onOpenCatalog,
}: DiscoverViewProps) {
  const filterTabs = Array.from(
    new Set([
      'All',
      ...categories.map((c) => c.filterKey || c.name),
      ...products.map((p) => p.category),
    ])
  );
  const filtered = filterProducts(products, { category: selectedCategory, query: searchQuery });

  return (
    <div className="space-y-8 pb-8">
      {/* Header row */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold tracking-[0.22em] text-[#9A7445] uppercase">EXPLORE</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#1C1917]">Discover</h1>
          <p className="text-sm text-[#6B655E]">
            Timeless pieces crafted with rich color variations &amp; seasonal atelier offers.
          </p>
        </div>
        <div className="flex items-center gap-4 pt-1">
          <button
            type="button"
            onClick={onOpenCatalog}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white border border-[#E5DDD1] text-xs font-medium text-[#1C1917] hover:border-[#9A7445] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#9A7445]" />
            <span>Manage Catalog</span>
          </button>
          <p className="hidden md:block font-script text-2xl sm:text-3xl text-[#9A7445] -rotate-6 shrink-0">
            Fashion Lives Here
          </p>
        </div>
      </div>

      {/* Search bar */}
      <div className="relative max-w-2xl">
        <Search className="w-4 h-4 text-[#78716C] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search abayas, bridal, dresses, blazers, jewelry, perfume..."
          aria-label="Search styles, blazers, bags"
          className="w-full h-12 pl-11 pr-10 rounded-full bg-[#F7F5F1] border border-[#ECE7DF] text-sm text-[#1C1917] placeholder:text-[#8C847B] focus:outline-none focus:bg-white focus:border-[#9A7445]"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-[#6B655E] hover:text-[#1C1917] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1" role="tablist" aria-label="Product categories">
        {filterTabs.map((tab) => {
          const active = selectedCategory.toLowerCase() === tab.toLowerCase();
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onCategoryChange(tab)}
              className={`h-10 sm:h-9 px-4 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#9A7445] text-white'
                  : 'bg-[#FAF9F7] border border-[#ECE7DF] text-[#5C564F] hover:border-[#9A7445] hover:text-[#1C1917]'
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* Editorial Category Visual Grid */}
      {selectedCategory === 'All' && !searchQuery.trim() && (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#1C1917]">Curated Departments</h2>
            <span className="text-xs font-sans text-[#6B655E] tabular-nums">{categories.length} categories</span>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {categories.map((tile) => (
              <button
                key={tile.id}
                type="button"
                onClick={() => onCategoryChange(tile.filterKey || tile.name)}
                className="group relative aspect-[4/3] rounded-2xl overflow-hidden border border-[#ECE7DF] bg-[#FAF9F7] text-left cursor-pointer product-sheen"
              >
                <SafeImage
                  src={tile.image}
                  alt={tile.name}
                  objectPosition={getCategoryImagePosition(tile.image)}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-serif text-base sm:text-lg font-medium text-white leading-tight truncate">
                      {tile.name}
                    </p>
                    <p className="text-[11px] text-white/85 line-clamp-1">
                      {tile.description || tile.ctaLabel}
                    </p>
                  </div>
                  <span className="w-8 h-8 rounded-full bg-white text-[#1C1917] flex items-center justify-center shrink-0 group-hover:bg-[#9A7445] group-hover:text-white transition-colors">
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Filtered Catalog Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#1C1917]">
            {selectedCategory === 'All' ? 'All Pieces' : selectedCategory}
            <span className="text-sm font-sans font-normal text-[#78716C] ml-2 tabular-nums">
              ({filtered.length})
            </span>
          </h2>
          {(selectedCategory !== 'All' || searchQuery) && (
            <button
              type="button"
              onClick={() => {
                onCategoryChange('All');
                onSearchChange('');
              }}
              className="text-xs font-medium text-[#9A7445] hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#ECE7DF] p-12 text-center space-y-3">
            <p className="font-serif text-xl text-[#1C1917]">No matching pieces found</p>
            <p className="text-sm text-[#6B655E]">
              Try adjusting your search or exploring another category.
            </p>
            <button
              type="button"
              onClick={() => {
                onCategoryChange('All');
                onSearchChange('');
              }}
              className="mt-2 px-5 py-2.5 rounded-full bg-[#1C1917] text-white text-xs font-medium cursor-pointer"
            >
              View Full Collection
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {filtered.map((product) => (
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
        )}
      </section>
    </div>
  );
}
