import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Gift,
  Globe,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Tag,
  Truck,
  X,
} from 'lucide-react';
import { calculateOrderTotals, validatePromoCode } from '../lib/commerce';
import { formatMoney, formatMoneyParts, getCountryByCode } from '../lib/countries';
import type { CartItem, ScreenId, UserProfile } from '../types';
import { SafeImage } from './SafeImage';

interface CartViewProps {
  items: CartItem[];
  user: UserProfile | null;
  promoCode: string;
  currencyCode: string;
  countryCode: string;
  freeThresholdOverrideUsd?: number;
  onPromoCodeChange: (code: string) => void;
  onUpdateItem: (id: string, updates: { quantity?: number; size?: string }) => Promise<void>;
  onRemoveItem: (id: string) => Promise<void>;
  onNavigate: (screen: ScreenId) => void;
  onOpenRegionModal: () => void;
}

export function CartView({
  items,
  user,
  promoCode,
  currencyCode,
  countryCode,
  freeThresholdOverrideUsd,
  onPromoCodeChange,
  onUpdateItem,
  onRemoveItem,
  onNavigate,
  onOpenRegionModal,
}: CartViewProps) {
  const [promoInput, setPromoInput] = useState(promoCode);
  const [promoFeedback, setPromoFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const country = getCountryByCode(countryCode);
  const vipDiscountPct = user?.vipDiscountPct || 0;
  const totals = calculateOrderTotals({
    items,
    shippingMethod: 'standard',
    promoCode,
    vipDiscountPct,
    freeThresholdOverrideUsd,
    includeTax: false,
    countryCode,
  });

  const estimatedTotalParts = formatMoneyParts(totals.total, currencyCode);
  const firstName = user?.name?.trim().split(/\s+/)[0] || null;

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = promoInput.trim();
    if (!trimmed) {
      onPromoCodeChange('');
      setPromoFeedback(null);
      return;
    }
    const check = validatePromoCode(trimmed, totals.subtotal);
    if (!check.valid) {
      setPromoFeedback({ type: 'err', text: check.error || 'Invalid promo code.' });
      return;
    }
    onPromoCodeChange(check.normalizedCode || '');
    setPromoFeedback({ type: 'ok', text: `${check.normalizedCode} applied (${check.label})` });
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#1C1917]">
            My Bag <span className="text-[#9A7445] tabular-nums">({totals.itemCount})</span>
          </h1>
          <p className="text-sm text-[#6B655E] mt-1">Timeless pieces for a brighter you.</p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('discover')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9A7445] hover:text-[#7D5C34] cursor-pointer whitespace-nowrap"
        >
          <span>Continue Shopping</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Customer Greeting & Concierge Welcome Card */}
      <section className="rounded-2xl bg-gradient-to-r from-[#FAF6EE] via-[#FFFDF9] to-[#F7F1E6] border border-[#EADFCF] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white border border-[#E5D7C3] flex items-center justify-center text-[#9A7445] shrink-0">
            <Gift className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-[#1C1917]">
              {firstName
                ? `Welcome back, ${firstName}! Thank you for shopping with Sundas Collection .com.`
                : 'Welcome to Sundas Collection .com — Complimentary Linen Gift Packaging Included'}
            </p>
            <p className="text-xs text-[#6B655E]">
              {user?.customGreeting
                ? user.customGreeting
                : vipDiscountPct > 0
                  ? `Your ${vipDiscountPct}% VIP Client savings apply automatically at checkout.`
                  : 'Every order includes archival gift wrapping & priority order care notes at checkout.'}
            </p>
          </div>
        </div>
        {vipDiscountPct > 0 && (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#9A7445] bg-white border border-[#E5D7C3] px-3 py-1 rounded-full shrink-0 tabular-nums">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{vipDiscountPct}% VIP Privilege Active</span>
          </span>
        )}
      </section>

      {items.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#EFEAE2] p-12 text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-[#FAF7F2] border border-[#EFEAE2] flex items-center justify-center mx-auto text-[#9A7445]">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h2 className="font-serif text-2xl font-medium text-[#1C1917]">Your bag is currently empty</h2>
            <p className="text-sm text-[#6B655E]">
              Discover our curated blazers, Italian leather handbags, and studio footwear.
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Bag Items List */}
          <div className="lg:col-span-7 space-y-4">
            {items.map((item) => (
              <article
                key={item.id}
                className="group bg-white rounded-2xl border border-[#ECE7DF] p-4 sm:p-5 flex gap-4 items-center hover:border-[#D9CEBC] transition-colors"
              >
                <div className="w-24 h-24 sm:w-26 sm:h-26 rounded-xl overflow-hidden bg-[#FAF9F7] border border-[#EFEAE2] p-1.5 flex items-center justify-center shrink-0">
                  <SafeImage
                    src={item.image}
                    alt={item.title}
                    objectPosition="50% 50%"
                    className="w-full h-full object-contain rounded-lg transition-transform duration-300 group-hover:scale-105"
                  />
                </div>

                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-serif text-lg font-medium text-[#1C1917] truncate">
                      {item.title}
                    </h2>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="font-sans font-bold text-sm sm:text-base text-[#1C1917] tabular-nums">
                        {formatMoney(item.price * item.quantity, currencyCode)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.id)}
                        aria-label={`Remove ${item.title}`}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-[#78716C] hover:text-[#1C1917] hover:bg-[#FAF7F2] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6B655E]">
                    {item.availableSizes.length > 1 ? (
                      <label className="inline-flex items-center gap-1.5">
                        <span>Size:</span>
                        <select
                          value={item.size}
                          onChange={(e) => onUpdateItem(item.id, { size: e.target.value })}
                          aria-label={`Size for ${item.title}`}
                          className="bg-[#FAF7F2] border border-[#E5DDD1] rounded-md px-1.5 py-0.5 text-xs font-medium text-[#1C1917] focus:outline-none focus:border-[#9A7445]"
                        >
                          {item.availableSizes.map((sz) => (
                            <option key={sz} value={sz}>
                              {sz}
                            </option>
                          ))}
                        </select>
                      </label>
                    ) : (
                      <span>Size: {item.size}</span>
                    )}

                    <span className="inline-flex items-center gap-1.5">
                      <span>Color: {item.color}</span>
                      <span
                        style={{ backgroundColor: item.colorHex }}
                        className="w-3.5 h-3.5 rounded-full border border-[#D8CFC2]"
                      />
                    </span>
                  </div>

                  <div className="pt-1">
                    <div className="inline-flex items-center gap-2 bg-[#FAF7F2] border border-[#EFEAE2] rounded-full px-1.5 py-0.5">
                      <button
                        type="button"
                        onClick={() => onUpdateItem(item.id, { quantity: item.quantity - 1 })}
                        aria-label={`Decrease quantity of ${item.title}`}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-[#1C1917] hover:bg-white cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-5 text-center text-xs font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateItem(item.id, { quantity: item.quantity + 1 })}
                        aria-label={`Increase quantity of ${item.title}`}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-[#1C1917] hover:bg-white cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Summary & Promo Panel */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-white rounded-3xl border border-[#ECE7DF] p-6 space-y-5">
            {/* Free Delivery Eligibility Progress Banner */}
            <div className="rounded-2xl bg-[#FAF9F7] border border-[#ECE7DF] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#1C1917]">
                  {totals.freeShippingUnlocked ? (
                    <CheckCircle2 className="w-4 h-4 text-[#2E6225] shrink-0" />
                  ) : (
                    <Truck className="w-4 h-4 text-[#9A7445] shrink-0" />
                  )}
                  <span>
                    {totals.freeShippingUnlocked
                      ? `Free delivery unlocked for ${country.name}!`
                      : `Add ${formatMoney(totals.amountToFreeShippingUsd, currencyCode)} more for free shipping`}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={onOpenRegionModal}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#9A7445] hover:underline shrink-0 cursor-pointer"
                >
                  <Globe className="w-3 h-3" />
                  <span>{country.flag} {country.code}</span>
                </button>
              </div>
              <div className="h-2 rounded-full bg-[#ECE7DF] overflow-hidden">
                <div
                  style={{ width: `${totals.freeShippingProgressPct}%` }}
                  className={`h-full rounded-full transition-all duration-300 ${
                    totals.freeShippingUnlocked ? 'bg-[#2E6225]' : 'bg-[#9A7445]'
                  }`}
                />
              </div>
              <p className="text-[11px] text-[#6B655E] tabular-nums">
                Est. arrival: {totals.estimatedDeliveryRange} ({totals.shippingZoneLabel})
              </p>
            </div>

            <form onSubmit={handleApplyPromo} className="space-y-2">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-4 h-4 text-[#8C847B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Enter promo code (STYLE15)"
                    aria-label="Enter promo code"
                    className="w-full h-11 pl-10 pr-3 rounded-xl bg-[#FAF9F7] border border-[#ECE7DF] text-sm text-[#1C1917] placeholder:text-[#8C847B] focus:outline-none focus:bg-white focus:border-[#9A7445]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 h-11 rounded-xl bg-[#9A7445] text-white text-sm font-medium hover:bg-[#826037] transition-colors cursor-pointer shrink-0"
                >
                  Apply
                </button>
              </div>
              {promoFeedback && (
                <p
                  className={`text-xs ${
                    promoFeedback.type === 'ok' ? 'text-[#5E7448]' : 'text-[#A34232]'
                  }`}
                >
                  {promoFeedback.text}
                </p>
              )}
            </form>

            <div className="space-y-2.5 text-sm border-t border-[#EFEAE2] pt-4">
              <div className="flex items-center justify-between text-[#5C564F]">
                <span>Subtotal ({totals.itemCount} items)</span>
                <span className="font-sans font-semibold text-[#1C1917] tabular-nums">
                  {formatMoney(totals.subtotal, currencyCode)}
                </span>
              </div>

              {totals.discount > 0 && (
                <div className="flex items-center justify-between text-[#2E6225]">
                  <span>
                    Savings {promoCode ? `(${promoCode})` : ''}{vipDiscountPct > 0 ? ` · ${vipDiscountPct}% VIP` : ''}
                  </span>
                  <span className="font-sans font-semibold tabular-nums">
                    −{formatMoney(totals.discount, currencyCode)}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-[#5C564F]">
                <span>Estimated Delivery ({country.code})</span>
                <span className="font-semibold text-[#9A7445] tabular-nums">
                  {totals.shippingCost === 0 ? 'FREE' : formatMoney(totals.shippingCost, currencyCode)}
                </span>
              </div>
            </div>

            {/* Clean, high-legibility Estimated Total row */}
            <div className="flex items-baseline justify-between gap-3 border-t border-[#EFEAE2] pt-4">
              <span className="font-sans text-base sm:text-lg font-semibold text-[#1C1917] tracking-tight">
                Estimated Total
              </span>
              <span
                data-testid="cart-estimated-total"
                className="font-sans text-xl sm:text-2xl font-bold text-[#1C1917] tabular-nums tracking-tight whitespace-nowrap"
              >
                <span
                  className={`text-xs sm:text-sm font-semibold text-[#78716C] uppercase ${
                    estimatedTotalParts.prefix.length > 1 ? 'mr-1.5' : 'mr-0.5'
                  }`}
                >
                  {estimatedTotalParts.prefix}
                </span>
                {estimatedTotalParts.amount}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('checkout')}
              className="w-full h-13 rounded-full bg-[#1C1917] text-white text-sm font-medium flex items-center justify-center gap-2 hover:bg-[#332E2A] active:scale-[0.99] transition-all cursor-pointer"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
