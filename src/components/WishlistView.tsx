import { useState } from 'react';
import { ArrowRight, Heart, ShoppingBag } from 'lucide-react';
import { getColorVariantFrameIndex } from '../data/catalog';
import { getProductSaleInfo } from '../lib/commerce';
import { formatMoney } from '../lib/countries';
import type { Product, ScreenId, WishlistItem } from '../types';
import { SafeImage } from './SafeImage';

interface WishlistViewProps {
  wishlist: WishlistItem[];
  products: Product[];
  currencyCode: string;
  globalDiscountPct?: number;
  onSelectProduct: (product: Product) => void;
  onRemoveWishlist: (productId: string) => void;
  onMoveToBag: (productId: string, color: string) => Promise<void>;
  onMoveAllToBag: () => Promise<void>;
  onNavigate: (screen: ScreenId) => void;
}

export function WishlistView({
  wishlist,
  products,
  currencyCode,
  globalDiscountPct = 0,
  onSelectProduct,
  onRemoveWishlist,
  onMoveToBag,
  onMoveAllToBag,
  onNavigate,
}: WishlistViewProps) {
  const [slideByProduct, setSlideByProduct] = useState<Record<string, { color: string; idx: number }>>({});

  const savedProducts = wishlist
    .map((w) => {
      const product = products.find((p) => p.id === w.productId);
      return product ? { product, selectedColor: w.selectedColor } : null;
    })
    .filter((x): x is { product: Product; selectedColor: string } => Boolean(x));

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#1C1917]">Wishlist</h1>
          <p className="text-sm text-[#6B655E] mt-1 tabular-nums">
            {savedProducts.length} saved {savedProducts.length === 1 ? 'item' : 'items'}
          </p>
        </div>

        {savedProducts.length > 0 && (
          <button
            type="button"
            onClick={onMoveAllToBag}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#F4ECE0] border border-[#E5D7C3] text-xs sm:text-sm font-medium text-[#1C1917] hover:bg-[#EBDFCD] transition-colors cursor-pointer whitespace-nowrap"
          >
            <ShoppingBag className="w-4 h-4 text-[#9A7445]" />
            <span>Move All to Bag</span>
          </button>
        )}
      </div>

      {savedProducts.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#EFEAE2] p-12 text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-[#FAF7F2] border border-[#EFEAE2] flex items-center justify-center mx-auto text-[#9A7445]">
            <Heart className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h2 className="font-serif text-2xl font-medium text-[#1C1917]">Your wishlist is empty</h2>
            <p className="text-sm text-[#6B655E] max-w-sm mx-auto">
              Save your favorite pieces from the collection to curate your personal edit.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('discover')}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#1C1917] text-white text-sm font-medium cursor-pointer"
          >
            <span>Explore Collection</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-6">
          {savedProducts.map(({ product, selectedColor }, idx) => {
            const sale = getProductSaleInfo(product, globalDiscountPct);
            const slides =
              product.gallery && product.gallery.length > 0
                ? product.gallery
                : [{ url: product.image, label: product.title, objectPosition: '50% 50%' }];
            const activeOverride = slideByProduct[product.id];
            const activeColor = activeOverride?.color || selectedColor;
            const slideIdx = activeOverride ? activeOverride.idx : getColorVariantFrameIndex(product, activeColor);
            const cornerTag = sale.offerLabel || product.badge;

            return (
              <article
                key={product.id}
                className="group bg-white rounded-2xl border border-[#ECE7DF] overflow-hidden flex flex-col justify-between h-full transition-all duration-300 hover:-translate-y-1 hover:shadow-md"
              >
                <div className="flex-1 flex flex-col">
                  <div className="relative aspect-[4/4] bg-[#FAF9F7] border-b border-[#F2EFEA] overflow-hidden shrink-0 product-sheen">
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="w-full h-full block cursor-pointer"
                      aria-label={`View ${product.title}`}
                    >
                      <div
                        style={{ transform: `translateX(-${Math.min(slideIdx, slides.length - 1) * 100}%)` }}
                        className="flex w-full h-full transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                      >
                        {slides.map((frame, fIdx) => (
                          <div
                            key={`${product.id}-wl-${fIdx}`}
                            className="w-full h-full shrink-0 p-3 flex items-center justify-center bg-[#FAF9F7]"
                          >
                            <SafeImage
                              src={frame.url}
                              alt={`${product.title} — ${frame.label}`}
                              objectPosition={frame.objectPosition || '50% 50%'}
                              className="w-full h-full object-contain rounded-xl group-hover:scale-[1.06] transition-transform duration-500"
                            />
                          </div>
                        ))}
                      </div>
                    </button>

                    {cornerTag && (
                      <span
                        className={`absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-md text-[10px] font-semibold uppercase ${
                          sale.isOnSale
                            ? 'bg-[#9A7445] text-white'
                            : 'bg-white/95 border border-[#E5DDD1] text-[#5C4324]'
                        }`}
                      >
                        {cornerTag}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => onRemoveWishlist(product.id)}
                      aria-label={`Remove ${product.title} from wishlist`}
                      className="absolute top-2.5 right-2.5 w-9 h-9 rounded-full bg-white/95 border border-[#ECE7DF] flex items-center justify-center text-[#9A7445] cursor-pointer"
                    >
                      <Heart className="w-4 h-4 fill-[#9A7445]" />
                    </button>
                  </div>

                  <div className="p-3.5 sm:p-5 space-y-2 flex-1 flex flex-col justify-between">
                    <div className="space-y-1">
                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="text-left font-medium text-[14px] sm:text-[15px] text-[#1C1917] hover:text-[#9A7445] truncate block w-full cursor-pointer"
                      >
                        {product.title}
                      </button>
                      <div className="flex items-baseline gap-2">
                        <p className="text-[14px] sm:text-[15px] font-bold text-[#1C1917] tabular-nums">
                          {formatMoney(sale.effectivePrice, currencyCode)}
                        </p>
                        {sale.originalPrice && (
                          <span className="text-xs text-[#8C847B] line-through tabular-nums">
                            {formatMoney(sale.originalPrice, currencyCode)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 pt-1">
                      {product.colors.map((c) => {
                        const active = activeColor === c.name;
                        return (
                          <button
                            key={c.name}
                            type="button"
                            title={c.name}
                            aria-label={`Select color ${c.name}`}
                            onClick={() =>
                              setSlideByProduct((prev) => ({
                                ...prev,
                                [product.id]: {
                                  color: c.name,
                                  idx: getColorVariantFrameIndex(product, c.name),
                                },
                              }))
                            }
                            className={`w-5 h-5 rounded-full flex items-center justify-center cursor-pointer ${
                              active ? 'ring-2 ring-[#9A7445] ring-offset-1' : 'ring-1 ring-[#D8CFC2]'
                            }`}
                          >
                            <span
                              style={{ backgroundColor: c.hex }}
                              className="w-3.5 h-3.5 rounded-full border border-black/10"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="px-3.5 sm:px-5 pb-3.5 sm:pb-5">
                  <button
                    type="button"
                    onClick={() => onMoveToBag(product.id, activeColor)}
                    className={`w-full min-h-[44px] sm:min-h-[40px] rounded-full text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      idx === 0
                        ? 'bg-[#9A7445] text-white hover:bg-[#826037]'
                        : 'bg-[#FAF9F7] border border-[#E5DDD1] text-[#1C1917] hover:border-[#9A7445] hover:bg-white'
                    }`}
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Move to Bag</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
