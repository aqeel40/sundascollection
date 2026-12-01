import { useMemo, useState } from 'react';
import { Check, Globe, Search, Truck, X } from 'lucide-react';
import { getShippingPolicyForCountry } from '../lib/commerce';
import { COUNTRY_LIST, CURRENCIES, formatMoney, getCountryByCode } from '../lib/countries';

interface CurrencyRegionModalProps {
  open: boolean;
  countryCode: string;
  currencyCode: string;
  autoCurrency: boolean;
  onSelectCountry: (countryCode: string) => void;
  onSelectCurrency: (currencyCode: string) => void;
  onToggleAutoCurrency: (enabled: boolean) => void;
  onClose: () => void;
}

export function CurrencyRegionModal({
  open,
  countryCode,
  currencyCode,
  autoCurrency,
  onSelectCountry,
  onSelectCurrency,
  onToggleAutoCurrency,
  onClose,
}: CurrencyRegionModalProps) {
  const [query, setQuery] = useState('');

  const filteredCountries = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COUNTRY_LIST;
    return COUNTRY_LIST.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.currency.toLowerCase().includes(q)
    );
  }, [query]);

  if (!open) return null;

  const selectedCountry = getCountryByCode(countryCode);
  const policy = getShippingPolicyForCountry(countryCode);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Country and Currency Settings"
    >
      <div className="bg-white rounded-3xl border border-[#ECE7DF] max-w-2xl w-full p-6 sm:p-7 space-y-5 shadow-xl max-h-[88vh] flex flex-col">
        <div className="flex items-start justify-between gap-4 shrink-0">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#9A7445] uppercase">
              GLOBAL STOREFRONT
            </p>
            <h2 className="font-serif text-2xl font-medium text-[#1C1917]">
              Shipping Country &amp; Currency
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close region selector"
            className="w-9 h-9 rounded-full bg-[#FAF9F7] border border-[#ECE7DF] flex items-center justify-center text-[#1C1917] hover:border-[#9A7445] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Active summary & automatic currency toggle */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 shrink-0">
          <div className="rounded-2xl bg-[#FAF9F7] border border-[#ECE7DF] p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-[#6B655E]">
              <Truck className="w-4 h-4 text-[#9A7445] shrink-0" />
              <span>Delivery Estimate ({selectedCountry.flag} {selectedCountry.name})</span>
            </div>
            <p className="text-sm font-semibold text-[#1C1917] tabular-nums">
              Standard {formatMoney(policy.standardFeeUsd, currencyCode)} · Express {formatMoney(policy.expressFeeUsd, currencyCode)}
            </p>
            <p className="text-xs text-[#6B655E] tabular-nums">
              Free standard shipping on orders over {formatMoney(policy.freeThresholdUsd, currencyCode)}
            </p>
          </div>

          <div className="rounded-2xl bg-[#FAF9F7] border border-[#ECE7DF] p-4 flex flex-col justify-between gap-2">
            <label className="flex items-center justify-between gap-2 cursor-pointer">
              <span className="text-xs font-medium text-[#1C1917]">
                Auto-switch currency by country
              </span>
              <input
                type="checkbox"
                checked={autoCurrency}
                onChange={(e) => onToggleAutoCurrency(e.target.checked)}
                className="w-4 h-4 accent-[#9A7445]"
              />
            </label>
            <label className="flex items-center gap-2 text-xs">
              <Globe className="w-3.5 h-3.5 text-[#9A7445] shrink-0" />
              <select
                value={currencyCode}
                onChange={(e) => onSelectCurrency(e.target.value)}
                aria-label="Display currency"
                className="flex-1 h-9 px-2.5 rounded-xl bg-white border border-[#E5DDD1] text-xs font-medium text-[#1C1917] focus:outline-none focus:border-[#9A7445]"
              >
                {Object.values(CURRENCIES).map((cur) => (
                  <option key={cur.code} value={cur.code}>
                    {cur.code} ({cur.symbol.trim()}) — {cur.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* Search all 195 countries */}
        <div className="relative shrink-0">
          <Search className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search all ${COUNTRY_LIST.length} countries or currencies...`}
            aria-label="Search shipping countries"
            className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#FAF9F7] border border-[#ECE7DF] text-sm text-[#1C1917] placeholder:text-[#8C847B] focus:outline-none focus:bg-white focus:border-[#9A7445]"
          />
        </div>

        <div className="flex-1 overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
          {filteredCountries.map((country) => {
            const selected = country.code === countryCode;
            return (
              <button
                key={country.code}
                type="button"
                onClick={() => onSelectCountry(country.code)}
                className={`p-3 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#FAF5EE] border-[#9A7445]'
                    : 'bg-white border-[#ECE7DF] hover:border-[#9A7445]/70'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-lg leading-none shrink-0" aria-hidden="true">
                    {country.flag}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#1C1917] truncate">{country.name}</p>
                    <p className="text-[11px] text-[#78716C] tabular-nums">
                      {country.currency} · Tax {(country.taxRate * 100).toFixed(0)}%
                    </p>
                  </div>
                </div>
                {selected && <Check className="w-4 h-4 text-[#9A7445] shrink-0" />}
              </button>
            );
          })}
          {filteredCountries.length === 0 && (
            <p className="col-span-2 text-center text-xs text-[#78716C] py-8">
              No countries matched &ldquo;{query}&rdquo;.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
