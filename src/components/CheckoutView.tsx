import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Check,
  CheckCircle2,
  CreditCard,
  Globe,
  Lock,
  MapPin,
  MessageSquareText,
  Pencil,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Truck,
} from 'lucide-react';
import {
  calculateOrderTotals,
  formatEstimatedDeliveryWindow,
  getShippingPolicyForCountry,
  MAX_ORDER_NOTE_LENGTH,
  normalizeOrderNote,
} from '../lib/commerce';
import { COUNTRY_LIST, formatMoney, formatMoneyParts, getCountryByCode } from '../lib/countries';
import type { Address, CartItem, PaymentMethod, StorefrontSettings, UserProfile } from '../types';
import { SafeImage } from './SafeImage';

export interface CheckoutOrderPayload {
  shippingMethod: 'standard' | 'express';
  shippingNotes?: string | null;
  countryCode: string;
  currencyCode: string;
  shippingAddress: {
    fullName: string;
    street: string;
    cityStateZip: string;
    postalCode?: string;
    countryCode?: string;
    countryName?: string;
    phone: string;
  };
  paymentSummary: string;
  paymentDetails: {
    method: 'saved' | 'card' | 'paypal' | 'apple_pay' | 'cod';
    savedPaymentId?: string;
    cardNumber?: string;
    cardExpiry?: string;
    cardCvv?: string;
    cardHolder?: string;
    saveCard?: boolean;
  };
  promoCode?: string | null;
}

interface CheckoutViewProps {
  user: UserProfile | null;
  items: CartItem[];
  addresses: Address[];
  paymentMethods: PaymentMethod[];
  promoCode: string;
  currencyCode: string;
  countryCode: string;
  storeSettings?: StorefrontSettings;
  onCountryChange: (countryCode: string) => void;
  onBack: () => void;
  onRequireAuth: () => void;
  onSaveAddress?: (addr: Omit<Address, 'id'>) => Promise<void>;
  onPlaceOrder: (payload: CheckoutOrderPayload) => Promise<void>;
}

const CHECKOUT_STEPS = ['Cart', 'Checkout', 'Payment', 'Complete'];

type PaymentOptionTab = 'saved' | 'card' | 'paypal' | 'apple_pay' | 'cod';

function formatCardInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatExpiryInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length >= 3) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return digits;
}

export function CheckoutView({
  user,
  items,
  addresses,
  paymentMethods,
  promoCode,
  currencyCode,
  countryCode,
  storeSettings,
  onCountryChange,
  onBack,
  onRequireAuth,
  onSaveAddress,
  onPlaceOrder,
}: CheckoutViewProps) {
  const defaultAddr = addresses.find((a) => a.isDefault) || addresses[0];
  const [selectedAddressId, setSelectedAddressId] = useState<string>(defaultAddr?.id || 'custom');
  const [editingAddress, setEditingAddress] = useState(!defaultAddr);

  const [fullName, setFullName] = useState(defaultAddr?.fullName || user?.name || 'Sophia Carter');
  const [street, setStreet] = useState(defaultAddr?.street || '1234 Maple Avenue, Apt 5B');
  const [city, setCity] = useState(defaultAddr?.city || 'New York');
  const [stateRegion, setStateRegion] = useState(defaultAddr?.state || 'NY');
  const [postalCode, setPostalCode] = useState(defaultAddr?.postalCode || '10027');
  const [addrCountryCode, setAddrCountryCode] = useState(defaultAddr?.countryCode || countryCode || 'US');
  const [phone, setPhone] = useState(defaultAddr?.phone || '+1 (917) 555-0134');
  const [saveToAddressBook, setSaveToAddressBook] = useState(false);

  const [shippingMethod, setShippingMethod] = useState<'standard' | 'express'>('standard');
  const [shippingNotes, setShippingNotes] = useState('');

  const cardSavedMethods = paymentMethods.filter((p) => p.brand !== 'PayPal');
  const [paymentTab, setPaymentTab] = useState<PaymentOptionTab>(
    cardSavedMethods.length > 0 ? 'saved' : 'card'
  );
  const [selectedSavedPaymentId, setSelectedSavedPaymentId] = useState<string>(
    cardSavedMethods.find((p) => p.isDefault)?.id || cardSavedMethods[0]?.id || ''
  );

  // New card form inputs
  const [cardHolder, setCardHolder] = useState(user?.name || '');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [saveCard, setSaveCard] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const enableCod = storeSettings?.enableCod ?? true;
  const enableExpressShipping = storeSettings?.enableExpressShipping ?? true;
  const freeThresholdOverrideUsd = storeSettings?.freeShippingThresholdUsd;
  const maintenanceMode = Boolean(storeSettings?.maintenanceMode);

  useEffect(() => {
    setAddrCountryCode(countryCode);
  }, [countryCode]);

  useEffect(() => {
    if (!enableExpressShipping && shippingMethod === 'express') {
      setShippingMethod('standard');
    }
  }, [enableExpressShipping, shippingMethod]);

  useEffect(() => {
    if (!enableCod && paymentTab === 'cod') {
      setPaymentTab(cardSavedMethods.length > 0 ? 'saved' : 'card');
    }
  }, [enableCod, paymentTab, cardSavedMethods.length]);

  const activeCountry = getCountryByCode(addrCountryCode);
  const shippingPolicy = getShippingPolicyForCountry(addrCountryCode, freeThresholdOverrideUsd);
  const standardWindow = formatEstimatedDeliveryWindow('standard', addrCountryCode);
  const expressWindow = formatEstimatedDeliveryWindow('express', addrCountryCode);

  const vipDiscountPct = user?.vipDiscountPct || 0;
  const totals = calculateOrderTotals({
    items,
    shippingMethod,
    promoCode,
    vipDiscountPct,
    freeThresholdOverrideUsd,
    includeTax: true,
    countryCode: addrCountryCode,
  });
  const totalParts = formatMoneyParts(totals.total, currencyCode);

  const composedCityStateZip = [
    city.trim(),
    [stateRegion.trim(), postalCode.trim()].filter(Boolean).join(' '),
    activeCountry.name,
  ]
    .filter(Boolean)
    .join(', ');

  const handleSelectSavedAddress = (addr: Address) => {
    setSelectedAddressId(addr.id);
    setFullName(addr.fullName);
    setStreet(addr.street);
    setCity(addr.city || '');
    setStateRegion(addr.state || '');
    setPostalCode(addr.postalCode || '');
    const code = addr.countryCode || countryCode || 'US';
    setAddrCountryCode(code);
    onCountryChange(code);
    setPhone(addr.phone);
    setEditingAddress(false);
  };

  const handleCountryDropdown = (nextCode: string) => {
    setAddrCountryCode(nextCode);
    onCountryChange(nextCode);
  };

  const getPaymentSummary = (): string => {
    if (paymentTab === 'paypal') return 'PayPal Express';
    if (paymentTab === 'apple_pay') return 'Apple Pay';
    if (paymentTab === 'cod') return 'Cash on Delivery (COD)';
    if (paymentTab === 'card') {
      const digits = cardNumber.replace(/\D/g, '');
      const brand = digits.startsWith('4') ? 'Visa' : digits.startsWith('3') ? 'Amex' : 'Mastercard';
      return `${brand} •••• ${digits.slice(-4) || '0000'}`;
    }
    const chosen = paymentMethods.find((p) => p.id === selectedSavedPaymentId) || cardSavedMethods[0];
    return chosen ? `${chosen.brand} •••• ${chosen.last4}` : 'Mastercard •••• 4242';
  };

  const handleSubmit = async () => {
    if (maintenanceMode) {
      setError('Checkout is temporarily paused by storefront maintenance mode.');
      return;
    }
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!fullName.trim() || !street.trim() || !city.trim() || !phone.trim()) {
      setError('Please complete your full name, street, city, and phone number.');
      setEditingAddress(true);
      return;
    }

    if (paymentTab === 'card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length < 13 || digits.length > 19) {
        setError('Please enter a valid 13–19 digit card number.');
        return;
      }
      if (!/^\d{2}\/\d{2,4}$/.test(cardExpiry.trim())) {
        setError('Please enter card expiry in MM/YY format.');
        return;
      }
      if (cardCvv.replace(/\D/g, '').length < 3) {
        setError('Please enter a valid 3 or 4 digit security CVV.');
        return;
      }
      if (cardHolder.trim().length < 2) {
        setError('Please enter the cardholder name.');
        return;
      }
    }

    setError('');
    setSubmitting(true);
    try {
      if (saveToAddressBook && onSaveAddress && selectedAddressId === 'custom') {
        await onSaveAddress({
          label: 'Checkout',
          fullName: fullName.trim(),
          street: street.trim(),
          city: city.trim(),
          state: stateRegion.trim(),
          postalCode: postalCode.trim(),
          countryCode: activeCountry.code,
          countryName: activeCountry.name,
          cityStateZip: composedCityStateZip,
          phone: phone.trim(),
          isDefault: addresses.length === 0,
        });
      }

      await onPlaceOrder({
        shippingMethod,
        shippingNotes: normalizeOrderNote(shippingNotes),
        countryCode: activeCountry.code,
        currencyCode,
        shippingAddress: {
          fullName: fullName.trim(),
          street: street.trim(),
          cityStateZip: composedCityStateZip || defaultAddr?.cityStateZip || activeCountry.name,
          postalCode: postalCode.trim(),
          countryCode: activeCountry.code,
          countryName: activeCountry.name,
          phone: phone.trim(),
        },
        paymentSummary: getPaymentSummary(),
        paymentDetails: {
          method: paymentTab,
          savedPaymentId: paymentTab === 'saved' ? selectedSavedPaymentId : undefined,
          cardNumber: paymentTab === 'card' ? cardNumber.replace(/\D/g, '') : undefined,
          cardExpiry: paymentTab === 'card' ? cardExpiry.trim() : undefined,
          cardCvv: paymentTab === 'card' ? cardCvv.trim() : undefined,
          cardHolder: paymentTab === 'card' ? cardHolder.trim() : undefined,
          saveCard: paymentTab === 'card' ? saveCard : false,
        },
        promoCode: promoCode || null,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-10">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1C1917] hover:text-[#9A7445] cursor-pointer min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Bag</span>
        </button>

        <div className="inline-flex items-center gap-3 text-xs font-medium text-[#6B655E]">
          <span className="inline-flex items-center gap-1 text-[#1C1917]">
            <span>{activeCountry.flag}</span>
            <span>{activeCountry.code} · {currencyCode}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[#9A7445]" />
            <span>Secure Checkout</span>
          </span>
        </div>
      </div>

      {/* 4-Step Progress Bar */}
      <div className="bg-white rounded-2xl border border-[#ECE7DF] p-4 sm:p-6">
        <div className="relative">
          <div
            aria-hidden="true"
            className="absolute top-4 left-[12.5%] right-[12.5%] h-[2px] bg-[#ECE7DF]"
          />
          <div
            aria-hidden="true"
            className="absolute top-4 left-[12.5%] w-[25%] h-[2px] bg-[#9A7445]"
          />
          <div className="grid grid-cols-4 gap-2 items-center relative">
            {CHECKOUT_STEPS.map((label, idx) => {
              const done = idx === 0;
              const active = idx === 1;
              return (
                <div key={label} className="flex flex-col items-center gap-1.5 text-center relative z-10">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold tabular-nums ${
                      done || active
                        ? 'bg-[#9A7445] text-white'
                        : 'bg-[#F8F6F2] text-[#8C847B] border border-[#E5DDD1]'
                    }`}
                  >
                    {done ? <Check className="w-4 h-4" /> : idx + 1}
                  </div>
                  <span
                    className={`text-[11px] sm:text-xs font-medium ${
                      done || active ? 'text-[#1C1917]' : 'text-[#8C847B]'
                    }`}
                  >
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {!user && (
        <div className="bg-[#F6EFE4] border border-[#E2D3BC] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[#1C1917]">
            Sign in with OAuth2 or your member account to securely place and track your order.
          </p>
          <button
            type="button"
            onClick={onRequireAuth}
            className="px-4 py-2 rounded-full bg-[#1C1917] text-white text-xs font-medium cursor-pointer whitespace-nowrap"
          >
            Sign In to Continue
          </button>
        </div>
      )}

      {maintenanceMode && (
        <div className="bg-[#FDF1EE] border border-[#E8C4BA] text-[#8E3524] rounded-2xl p-4 text-sm font-medium">
          Storefront checkout is currently paused for scheduled maintenance. Please check back shortly.
        </div>
      )}

      {error && (
        <div className="bg-[#FDF1EE] border border-[#E8C4BA] text-[#8E3524] rounded-2xl p-3.5 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          {/* Global Address System */}
          <section className="bg-white rounded-3xl border border-[#ECE7DF] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <MapPin className="w-5 h-5 text-[#9A7445]" />
                <h2 className="font-serif text-xl font-medium text-[#1C1917]">
                  Shipping Country &amp; Address
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingAddress(!editingAddress)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#9A7445] hover:underline cursor-pointer"
              >
                <span>{editingAddress ? 'Done' : 'Edit'}</span>
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>

            {addresses.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {addresses.map((addr) => {
                  const active = selectedAddressId === addr.id && !editingAddress;
                  const c = getCountryByCode(addr.countryCode);
                  return (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => handleSelectSavedAddress(addr)}
                      className={`px-3 py-1.5 rounded-full border text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#FAF5EE] border-[#9A7445] text-[#1C1917]'
                          : 'bg-[#FAF9F7] border-[#ECE7DF] text-[#5C564F] hover:border-[#9A7445]'
                      }`}
                    >
                      {c.flag} {addr.label || 'Saved'} · {addr.street.slice(0, 22)}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAddressId('custom');
                    setEditingAddress(true);
                  }}
                  className={`px-3 py-1.5 rounded-full border text-xs font-medium transition-colors cursor-pointer ${
                    selectedAddressId === 'custom'
                      ? 'bg-[#1C1917] border-[#1C1917] text-white'
                      : 'bg-white border-[#ECE7DF] text-[#5C564F] hover:border-[#9A7445]'
                  }`}
                >
                  + New Address
                </button>
              </div>
            )}

            {editingAddress ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <label className="sm:col-span-2 block space-y-1 text-xs">
                  <span className="text-[#6B655E] flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-[#9A7445]" />
                    <span>Country / Region (All {COUNTRY_LIST.length} countries — auto-updates currency &amp; shipping)</span>
                  </span>
                  <select
                    value={addrCountryCode}
                    onChange={(e) => handleCountryDropdown(e.target.value)}
                    aria-label="Shipping country"
                    className="w-full h-10 px-3 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917] focus:outline-none focus:bg-white focus:border-[#9A7445]"
                  >
                    {COUNTRY_LIST.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.flag} {c.name} ({c.currency})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="sm:col-span-2 block space-y-1 text-xs">
                  <span className="text-[#6B655E]">Full Name</span>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917]"
                  />
                </label>

                <label className="sm:col-span-2 block space-y-1 text-xs">
                  <span className="text-[#6B655E]">Street &amp; Apartment</span>
                  <input
                    type="text"
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917]"
                  />
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="text-[#6B655E]">City</span>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917]"
                  />
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="text-[#6B655E]">State / Province</span>
                  <input
                    type="text"
                    value={stateRegion}
                    onChange={(e) => setStateRegion(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917]"
                  />
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="text-[#6B655E]">Postal / ZIP Code</span>
                  <input
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917]"
                  />
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="text-[#6B655E]">Phone</span>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917]"
                  />
                </label>

                {user && selectedAddressId === 'custom' && (
                  <label className="sm:col-span-2 inline-flex items-center gap-2 text-xs text-[#5C564F] pt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={saveToAddressBook}
                      onChange={(e) => setSaveToAddressBook(e.target.checked)}
                      className="w-4 h-4 accent-[#9A7445]"
                    />
                    <span>Save this address to my account address book</span>
                  </label>
                )}
              </div>
            ) : (
              <div className="text-sm text-[#5C564F] space-y-0.5">
                <p className="font-semibold text-[#1C1917]">{fullName}</p>
                <p>{street}</p>
                <p>
                  {activeCountry.flag} {composedCityStateZip}
                </p>
                <p>{phone}</p>
              </div>
            )}
          </section>

          {/* Delivery Cost Estimator & Free Shipping Eligibility */}
          <section className="bg-white rounded-3xl border border-[#ECE7DF] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Truck className="w-5 h-5 text-[#9A7445]" />
                <h2 className="font-serif text-xl font-medium text-[#1C1917]">
                  Delivery Estimator &amp; Shipping
                </h2>
              </div>
              <span className="text-xs font-medium text-[#6B655E]">
                {activeCountry.flag} {shippingPolicy.zoneLabel}
              </span>
            </div>

            {/* Free Delivery Eligibility Banner */}
            <div className="rounded-2xl bg-[#FAF9F7] border border-[#ECE7DF] p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#1C1917]">
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${
                      totals.freeShippingUnlocked ? 'text-[#2E6225]' : 'text-[#9A7445]'
                    }`}
                  />
                  <span>
                    {totals.freeShippingUnlocked
                      ? `Complimentary Standard Shipping Unlocked (Over ${formatMoney(
                          totals.freeShippingThresholdUsd,
                          currencyCode
                        )})`
                      : `Add ${formatMoney(
                          totals.amountToFreeShippingUsd,
                          currencyCode
                        )} more to unlock free delivery to ${activeCountry.name}`}
                  </span>
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-[#ECE7DF] overflow-hidden">
                <div
                  style={{ width: `${totals.freeShippingProgressPct}%` }}
                  className={`h-full rounded-full ${
                    totals.freeShippingUnlocked ? 'bg-[#2E6225]' : 'bg-[#9A7445]'
                  }`}
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setShippingMethod('standard')}
                className={`w-full p-4 rounded-2xl border text-left flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                  shippingMethod === 'standard'
                    ? 'bg-[#FAF5EE] border-[#9A7445]'
                    : 'bg-white border-[#ECE7DF] hover:border-[#D5C9B6]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                      shippingMethod === 'standard' ? 'border-[#9A7445]' : 'border-[#CFC6B8]'
                    }`}
                  >
                    {shippingMethod === 'standard' && (
                      <span className="w-2.5 h-2.5 rounded-full bg-[#9A7445]" />
                    )}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-[#1C1917]">Standard Courier</p>
                    <p className="text-xs text-[#6B655E]">Est. arrival: {standardWindow}</p>
                  </div>
                </div>
                <span className="text-sm font-semibold text-[#9A7445] tabular-nums">
                  {totals.freeShippingUnlocked
                    ? 'FREE'
                    : formatMoney(shippingPolicy.standardFeeUsd, currencyCode)}
                </span>
              </button>

              {enableExpressShipping && (
                <button
                  type="button"
                  onClick={() => setShippingMethod('express')}
                  className={`w-full p-4 rounded-2xl border text-left flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                    shippingMethod === 'express'
                      ? 'bg-[#FAF5EE] border-[#9A7445]'
                      : 'bg-white border-[#ECE7DF] hover:border-[#D5C9B6]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                        shippingMethod === 'express' ? 'border-[#9A7445]' : 'border-[#CFC6B8]'
                      }`}
                    >
                      {shippingMethod === 'express' && (
                        <span className="w-2.5 h-2.5 rounded-full bg-[#9A7445]" />
                      )}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-[#1C1917]">Express Air Priority</p>
                      <p className="text-xs text-[#6B655E]">Est. arrival: {expressWindow}</p>
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-[#1C1917] tabular-nums">
                    {formatMoney(shippingPolicy.expressFeeUsd, currencyCode)}
                  </span>
                </button>
              )}
            </div>

            {/* Shipping Instructions & Gift Note */}
            <div className="border-t border-[#EFEAE2] pt-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="checkout-shipping-notes"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1C1917]"
                >
                  <MessageSquareText className="w-3.5 h-3.5 text-[#9A7445]" />
                  <span>Shipping Instructions or Gift Note</span>
                  <span className="font-normal text-[#8C847B]">(Optional)</span>
                </label>
                <span className="text-[11px] text-[#8C847B] tabular-nums">
                  {shippingNotes.length}/{MAX_ORDER_NOTE_LENGTH}
                </span>
              </div>
              <textarea
                id="checkout-shipping-notes"
                rows={3}
                maxLength={MAX_ORDER_NOTE_LENGTH}
                value={shippingNotes}
                onChange={(e) => setShippingNotes(e.target.value.slice(0, MAX_ORDER_NOTE_LENGTH))}
                placeholder="Add gate code, courier drop-off instructions, or a complimentary gift note..."
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917] placeholder:text-[#9C948A] resize-y min-h-[84px] focus:outline-none focus:bg-white focus:border-[#9A7445]"
              />
            </div>
          </section>

          {/* Multi-Option Payment System */}
          <section className="bg-white rounded-3xl border border-[#ECE7DF] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <CreditCard className="w-5 h-5 text-[#9A7445]" />
                <h2 className="font-serif text-xl font-medium text-[#1C1917]">Payment System</h2>
              </div>
              <span className="inline-flex items-center gap-1 text-xs text-[#78716C]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#9A7445]" />
                <span>Tokenized &amp; Encrypted</span>
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {cardSavedMethods.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPaymentTab('saved')}
                  className={`p-3 rounded-xl border text-xs font-medium flex items-center gap-2 cursor-pointer ${
                    paymentTab === 'saved'
                      ? 'bg-[#FAF5EE] border-[#9A7445] text-[#1C1917]'
                      : 'bg-white border-[#ECE7DF] text-[#5C564F]'
                  }`}
                >
                  <CreditCard className="w-4 h-4 text-[#9A7445] shrink-0" />
                  <span>Saved Card</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setPaymentTab('card')}
                className={`p-3 rounded-xl border text-xs font-medium flex items-center gap-2 cursor-pointer ${
                  paymentTab === 'card'
                    ? 'bg-[#FAF5EE] border-[#9A7445] text-[#1C1917]'
                    : 'bg-white border-[#ECE7DF] text-[#5C564F]'
                }`}
              >
                <CreditCard className="w-4 h-4 text-[#9A7445] shrink-0" />
                <span>New Card</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentTab('paypal')}
                className={`p-3 rounded-xl border text-xs font-medium flex items-center gap-2 cursor-pointer ${
                  paymentTab === 'paypal'
                    ? 'bg-[#FAF5EE] border-[#9A7445] text-[#1C1917]'
                    : 'bg-white border-[#ECE7DF] text-[#5C564F]'
                }`}
              >
                <Globe className="w-4 h-4 text-[#9A7445] shrink-0" />
                <span>PayPal</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentTab('apple_pay')}
                className={`p-3 rounded-xl border text-xs font-medium flex items-center gap-2 cursor-pointer ${
                  paymentTab === 'apple_pay'
                    ? 'bg-[#FAF5EE] border-[#9A7445] text-[#1C1917]'
                    : 'bg-white border-[#ECE7DF] text-[#5C564F]'
                }`}
              >
                <Smartphone className="w-4 h-4 text-[#9A7445] shrink-0" />
                <span>Apple Pay</span>
              </button>

              {enableCod && (
                <button
                  type="button"
                  onClick={() => setPaymentTab('cod')}
                  className={`p-3 rounded-xl border text-xs font-medium flex items-center gap-2 cursor-pointer ${
                    paymentTab === 'cod'
                      ? 'bg-[#FAF5EE] border-[#9A7445] text-[#1C1917]'
                      : 'bg-white border-[#ECE7DF] text-[#5C564F]'
                  }`}
                >
                  <Banknote className="w-4 h-4 text-[#9A7445] shrink-0" />
                  <span>Cash on Delivery</span>
                </button>
              )}
            </div>

            {paymentTab === 'saved' && (
              <div className="space-y-2.5 pt-1">
                {cardSavedMethods.map((pm) => {
                  const active = (selectedSavedPaymentId || cardSavedMethods[0]?.id) === pm.id;
                  return (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => setSelectedSavedPaymentId(pm.id)}
                      className={`w-full p-3.5 rounded-2xl border text-left flex items-center justify-between gap-3 cursor-pointer ${
                        active ? 'bg-[#FAF5EE] border-[#9A7445]' : 'bg-white border-[#ECE7DF]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                            active ? 'border-[#9A7445]' : 'border-[#CFC6B8]'
                          }`}
                        >
                          {active && <span className="w-2 h-2 rounded-full bg-[#9A7445]" />}
                        </span>
                        <div>
                          <p className="text-sm font-medium text-[#1C1917]">
                            {pm.brand} •••• {pm.last4}
                          </p>
                          <p className="text-xs text-[#6B655E]">Expires {pm.expiry}</p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {paymentTab === 'card' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <label className="sm:col-span-2 block space-y-1 text-xs">
                  <span className="text-[#6B655E]">Cardholder Name</span>
                  <input
                    type="text"
                    placeholder="Sophia Carter"
                    value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917]"
                  />
                </label>

                <label className="sm:col-span-2 block space-y-1 text-xs">
                  <span className="text-[#6B655E]">Card Number</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="4242 4242 4242 4242"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(formatCardInput(e.target.value))}
                    className="w-full h-10 px-3 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917] font-mono tabular-nums"
                  />
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="text-[#6B655E]">Expiry (MM/YY)</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="08/29"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(formatExpiryInput(e.target.value))}
                    className="w-full h-10 px-3 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917] tabular-nums"
                  />
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="text-[#6B655E]">Security Code (CVV)</span>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="123"
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    className="w-full h-10 px-3 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917] tabular-nums"
                  />
                </label>

                <label className="sm:col-span-2 inline-flex items-center gap-2 text-xs text-[#5C564F] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={saveCard}
                    onChange={(e) => setSaveCard(e.target.checked)}
                    className="w-4 h-4 accent-[#9A7445]"
                  />
                  <span>Tokenize and save last 4 digits for faster future checkout</span>
                </label>
              </div>
            )}

            {paymentTab === 'paypal' && (
              <div className="p-4 rounded-2xl bg-[#FAF9F7] border border-[#ECE7DF] text-xs text-[#5C564F] space-y-1">
                <p className="font-semibold text-[#1C1917]">PayPal Express Authorization</p>
                <p>
                  Order total {formatMoney(totals.total, currencyCode)} will be authorized cleanly in{' '}
                  {currencyCode} when you place your order.
                </p>
              </div>
            )}

            {paymentTab === 'apple_pay' && (
              <div className="p-4 rounded-2xl bg-[#FAF9F7] border border-[#ECE7DF] text-xs text-[#5C564F] space-y-1">
                <p className="font-semibold text-[#1C1917]">Apple Pay Digital Wallet</p>
                <p>
                  Instant biometric token authorization in {currencyCode} with zero card numbers shared.
                </p>
              </div>
            )}

            {paymentTab === 'cod' && (
              <div className="p-4 rounded-2xl bg-[#FAF9F7] border border-[#ECE7DF] text-xs text-[#5C564F] space-y-1">
                <p className="font-semibold text-[#1C1917]">Cash on Delivery ({activeCountry.name})</p>
                <p>
                  Pay {formatMoney(totals.total, currencyCode)} in cash or mobile terminal directly to our
                  courier upon delivery. Order is logged as Pending COD in the admin ledger.
                </p>
              </div>
            )}
          </section>
        </div>

        {/* Order Summary */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-white rounded-3xl border border-[#ECE7DF] p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-[#9A7445]" />
              <h2 className="font-serif text-xl font-medium text-[#1C1917]">Order Summary</h2>
            </div>
            <span className="text-xs font-medium text-[#78716C] tabular-nums">
              {totals.itemCount} {totals.itemCount === 1 ? 'Item' : 'Items'}
            </span>
          </div>

          <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
            {items.map((item) => (
              <div key={item.id} className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#FAF9F7] p-1 border border-[#EFEAE2] shrink-0 flex items-center justify-center">
                  <SafeImage
                    src={item.image}
                    alt={item.title}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#1C1917] truncate">{item.title}</p>
                  <p className="text-xs text-[#6B655E]">
                    {item.color} | Size {item.size} | Qty {item.quantity}
                  </p>
                </div>
                <span className="text-sm font-semibold text-[#1C1917] tabular-nums shrink-0">
                  {formatMoney(item.price * item.quantity, currencyCode)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-2 text-sm border-t border-[#EFEAE2] pt-4">
            <div className="flex justify-between text-[#5C564F]">
              <span>Subtotal</span>
              <span className="tabular-nums font-medium text-[#1C1917]">
                {formatMoney(totals.subtotal, currencyCode)}
              </span>
            </div>
            {totals.discount - totals.vipDiscount > 0 && (
              <div className="flex justify-between text-[#5E7448]">
                <span>Promo Discount</span>
                <span className="tabular-nums">
                  −{formatMoney(totals.discount - totals.vipDiscount, currencyCode)}
                </span>
              </div>
            )}
            {totals.vipDiscount > 0 && (
              <div className="flex justify-between text-[#9A7445] font-medium">
                <span>VIP Member Privilege ({vipDiscountPct}%)</span>
                <span className="tabular-nums">−{formatMoney(totals.vipDiscount, currencyCode)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#5C564F]">
              <span>Delivery ({activeCountry.code})</span>
              <span className="tabular-nums font-medium text-[#9A7445]">
                {totals.shippingCost === 0 ? 'FREE' : formatMoney(totals.shippingCost, currencyCode)}
              </span>
            </div>
            <div className="flex justify-between text-[#5C564F]">
              <span>Estimated Tax / VAT ({(shippingPolicy.taxRate * 100).toFixed(1)}%)</span>
              <span className="tabular-nums font-medium text-[#1C1917]">
                {formatMoney(totals.tax, currencyCode)}
              </span>
            </div>
          </div>

          <div className="flex items-baseline justify-between gap-4 border-t border-[#EFEAE2] pt-4">
            <span className="text-base font-semibold tracking-tight text-[#1C1917]">
              Estimated Total
            </span>
            <span
              data-testid="checkout-estimated-total"
              className="font-sans text-xl sm:text-2xl font-bold tracking-tight text-[#1C1917] tabular-nums whitespace-nowrap inline-flex items-baseline gap-1.5"
            >
              {totalParts.prefix && (
                <span className="text-xs font-semibold tracking-wider text-[#78716C] uppercase">
                  {totalParts.prefix}
                </span>
              )}
              <span>{totalParts.amount}</span>
            </span>
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting || items.length === 0 || maintenanceMode}
            className="w-full h-13 rounded-full bg-[#1C1917] text-white text-sm font-medium flex items-center justify-center gap-2 hover:bg-[#332E2A] active:scale-[0.99] transition-all disabled:opacity-50 cursor-pointer"
          >
            <span className="tabular-nums">
              {submitting
                ? 'Processing Payment…'
                : maintenanceMode
                  ? 'Checkout Paused'
                  : paymentTab === 'cod'
                    ? `Confirm COD Order (${formatMoney(totals.total, currencyCode)})`
                    : `Pay ${formatMoney(totals.total, currencyCode)}`}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </aside>
      </div>
    </div>
  );
}
