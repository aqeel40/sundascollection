import { useState } from 'react';
import {
  Activity,
  ArrowRight,
  Bell,
  Box,
  CheckCircle2,
  ChevronRight,
  Cookie,
  CreditCard,
  Crown,
  Globe,
  Heart,
  KeyRound,
  LogOut,
  Mail,
  MapPin,
  Pencil,
  Plus,
  Settings,
  Shield,
  ShoppingBag,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import { HANDBAG_IMAGE } from '../data/catalog';
import { COUNTRY_LIST, getCountryByCode } from '../lib/countries';
import type {
  Address,
  NotificationPrefs,
  OrderRecord,
  PaymentMethod,
  ScreenId,
  UserProfile,
} from '../types';
import { BrandLogo } from './BrandLogo';
import { SafeImage } from './SafeImage';

interface ProfileViewProps {
  user: UserProfile;
  addresses: Address[];
  paymentMethods: PaymentMethod[];
  orders: OrderRecord[];
  wishlistCount: number;
  productCount: number;
  notifications: NotificationPrefs;
  currencyCode: string;
  countryCode: string;
  onUpdateProfile: (name: string, bio: string) => Promise<void>;
  onAddAddress: (addr: Omit<Address, 'id'>) => Promise<void>;
  onSetDefaultAddress: (id: string) => Promise<void>;
  onDeleteAddress: (id: string) => Promise<void>;
  onAddPaymentMethod: (pm: Omit<PaymentMethod, 'id'>) => Promise<void>;
  onDeletePaymentMethod: (id: string) => Promise<void>;
  onUpdateNotifications: (prefs: NotificationPrefs) => Promise<void>;
  onRequestVerification: () => Promise<{
    alreadyVerified?: boolean;
    previewUrl?: string;
    deliveredVia?: string;
  }>;
  onChangePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  onClaimAdmin: (passcode: string) => Promise<void>;
  onOpenTokenLink: (url: string) => void;
  onOpenRegionModal: () => void;
  onOpenCookieSettings: () => void;
  onNavigate: (screen: ScreenId) => void;
  onOpenMobileGuide: () => void;
  onLogout: () => Promise<void>;
}

type ActivePanel = null | 'edit' | 'addresses' | 'payments' | 'notifications' | 'settings';

export function ProfileView({
  user,
  addresses,
  paymentMethods,
  orders,
  wishlistCount,
  productCount,
  notifications,
  currencyCode,
  countryCode,
  onUpdateProfile,
  onAddAddress,
  onSetDefaultAddress,
  onDeleteAddress,
  onAddPaymentMethod,
  onDeletePaymentMethod,
  onUpdateNotifications,
  onRequestVerification,
  onChangePassword,
  onClaimAdmin,
  onOpenTokenLink,
  onOpenRegionModal,
  onOpenCookieSettings,
  onNavigate,
  onOpenMobileGuide,
  onLogout,
}: ProfileViewProps) {
  const [panel, setPanel] = useState<ActivePanel>(null);
  const [editName, setEditName] = useState(user.name);
  const [editBio, setEditBio] = useState(user.bio);
  const [saving, setSaving] = useState(false);

  // Email verification preview feedback
  const [sendingVerify, setSendingVerify] = useState(false);
  const [verifyPreviewUrl, setVerifyPreviewUrl] = useState<string | null>(null);

  // Structured international address form state
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrName, setAddrName] = useState(user.name);
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrPostal, setAddrPostal] = useState('');
  const [addrCountry, setAddrCountry] = useState(countryCode || 'US');
  const [addrPhone, setAddrPhone] = useState('');

  // Payment form state
  const [pmBrand, setPmBrand] = useState<'Visa' | 'Mastercard' | 'Amex'>('Visa');
  const [pmLast4, setPmLast4] = useState('');
  const [pmExpiry, setPmExpiry] = useState('12/2028');

  // Security / password / admin claim state
  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [adminPasscode, setAdminPasscode] = useState('');
  const [securityMsg, setSecurityMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const activeCountry = getCountryByCode(countryCode);
  const pointsProgress = Math.min(100, Math.round((user.points / 5000) * 100));

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onUpdateProfile(editName, editBio);
      setPanel(null);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrName || !addrStreet || !addrCity || !addrPhone) return;
    const countryInfo = getCountryByCode(addrCountry);
    const composed = [
      addrCity.trim(),
      [addrState.trim(), addrPostal.trim()].filter(Boolean).join(' '),
      countryInfo.name,
    ]
      .filter(Boolean)
      .join(', ');

    await onAddAddress({
      label: addrLabel.trim() || 'Home',
      fullName: addrName.trim(),
      street: addrStreet.trim(),
      city: addrCity.trim(),
      state: addrState.trim(),
      postalCode: addrPostal.trim(),
      countryCode: countryInfo.code,
      countryName: countryInfo.name,
      cityStateZip: composed,
      phone: addrPhone.trim(),
      isDefault: addresses.length === 0,
    });
    setAddrStreet('');
    setAddrCity('');
    setAddrState('');
    setAddrPostal('');
    setAddrPhone('');
  };

  const handleSavePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pmLast4.trim().length < 4) return;
    await onAddPaymentMethod({
      brand: pmBrand,
      last4: pmLast4.trim().slice(-4),
      expiry: pmExpiry.trim() || '12/2028',
      isDefault: paymentMethods.length === 0,
    });
    setPmLast4('');
  };

  const handleTriggerVerify = async () => {
    setSendingVerify(true);
    try {
      const res = await onRequestVerification();
      if (res.previewUrl) {
        setVerifyPreviewUrl(res.previewUrl);
      }
    } finally {
      setSendingVerify(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityMsg(null);
    try {
      await onChangePassword(currPass, newPass);
      setCurrPass('');
      setNewPass('');
      setSecurityMsg({ type: 'ok', text: 'Password updated securely.' });
    } catch (err) {
      setSecurityMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to update password.',
      });
    }
  };

  const handleClaimAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityMsg(null);
    try {
      await onClaimAdmin(adminPasscode);
      setAdminPasscode('');
      setSecurityMsg({ type: 'ok', text: 'Admin console access enabled for this account.' });
    } catch (err) {
      setSecurityMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Invalid admin passcode.',
      });
    }
  };

  const menuCards = [
    ...(user.role === 'admin'
      ? [
          {
            title: 'Live Admin Dashboard',
            subtitle: 'Real-time orders, payments, outbox & user control',
            icon: Activity,
            onClick: () => onNavigate('admin'),
          },
        ]
      : []),
    {
      title: 'Manage Products',
      subtitle: `Add, edit & upload photos (${productCount} pieces)`,
      icon: ShoppingBag,
      onClick: () => onNavigate('catalog'),
    },
    {
      title: 'Country & Currency',
      subtitle: `${activeCountry.flag} ${activeCountry.name} · ${currencyCode} (auto)`,
      icon: Globe,
      onClick: onOpenRegionModal,
    },
    {
      title: 'Addresses',
      subtitle: `${addresses.length} saved international ${addresses.length === 1 ? 'address' : 'addresses'}`,
      icon: MapPin,
      onClick: () => setPanel('addresses'),
    },
    {
      title: 'Payment Methods',
      subtitle: `${paymentMethods.length} tokenized billing ${paymentMethods.length === 1 ? 'method' : 'methods'}`,
      icon: CreditCard,
      onClick: () => setPanel('payments'),
    },
    {
      title: 'Orders',
      subtitle: `${orders.length} active or past ${orders.length === 1 ? 'order' : 'orders'}`,
      icon: Box,
      onClick: () => onNavigate('tracking'),
    },
    {
      title: 'Wishlist',
      subtitle: `${wishlistCount} saved ${wishlistCount === 1 ? 'item' : 'items'}`,
      icon: Heart,
      onClick: () => onNavigate('wishlist'),
    },
    {
      title: 'Mobile App & APK',
      subtitle: 'Install PWA or build Android .apk',
      icon: Smartphone,
      onClick: onOpenMobileGuide,
    },
    {
      title: 'Notifications',
      subtitle: 'Manage alerts and updates',
      icon: Bell,
      onClick: () => setPanel('notifications'),
    },
    {
      title: 'Security & Privacy',
      subtitle: 'Password, email verification & cookies',
      icon: Settings,
      onClick: () => setPanel('settings'),
    },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-10">
      {/* User Hero Header */}
      <section className="bg-white rounded-3xl border border-[#ECE7DF] p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 sm:gap-5">
          <div className="w-20 h-20 sm:w-22 sm:h-22 rounded-full overflow-hidden border-2 border-[#E5D7C3] bg-white shrink-0">
            <SafeImage
              src={user.avatarUrl}
              alt={user.name}
              objectPosition="50% 16%"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[11px] font-semibold tracking-[0.2em] text-[#9A7445] uppercase">
                HELLO,
              </p>
              {user.emailVerified && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2E6225]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Verified Email</span>
                </span>
              )}
              {user.role === 'admin' && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#9A7445]">
                  <Shield className="w-3.5 h-3.5" />
                  <span>Administrator</span>
                </span>
              )}
            </div>
            <h1 className="font-sans text-2xl sm:text-3xl font-bold tracking-tight text-[#1C1917]">{user.name}</h1>
            <p className="text-sm text-[#57534E]">{user.bio}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditName(user.name);
            setEditBio(user.bio);
            setPanel('edit');
          }}
          className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-[#FAF9F7] border border-[#E5DDD1] text-xs font-medium text-[#1C1917] hover:border-[#9A7445] hover:bg-white cursor-pointer whitespace-nowrap"
        >
          <Pencil className="w-3.5 h-3.5 text-[#9A7445]" />
          <span>Edit Profile</span>
        </button>
      </section>

      {/* Email Verification Banner if not verified */}
      {!user.emailVerified && (
        <section className="rounded-2xl bg-[#FAF4EA] border border-[#E2CFAF] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Mail className="w-5 h-5 text-[#9A7445] mt-0.5 shrink-0" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-[#1C1917]">Verify your email address ({user.email})</p>
              <p className="text-xs text-[#6B655E]">
                Confirm your inbox to unlock priority recovery links and instant order notifications.
              </p>
              {verifyPreviewUrl && (
                <button
                  type="button"
                  onClick={() => onOpenTokenLink(verifyPreviewUrl)}
                  className="text-xs font-semibold text-[#9A7445] hover:underline cursor-pointer"
                >
                  Open Verification Link Now →
                </button>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={sendingVerify}
            onClick={handleTriggerVerify}
            className="h-9 px-4 rounded-full bg-[#1C1917] text-white text-xs font-medium hover:bg-[#332E2A] cursor-pointer whitespace-nowrap"
          >
            {sendingVerify ? 'Sending…' : 'Send Verification Link'}
          </button>
        </section>
      )}

      {/* Gold Member Card */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#FFFFFF] via-[#FBF7F0] to-[#F1E6D4] border border-[#E5D7C3] p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <BrandLogo size="sm" />
            <p className="text-xs font-semibold tracking-[0.18em] text-[#9A7445] uppercase">
              {user.tier}
            </p>
            <p className="text-sm text-[#5C564F]">
              Exclusive perks. Early access. A more stylish you.
            </p>
          </div>

          <div className="w-11 h-11 rounded-full bg-[#9A7445] text-white flex items-center justify-center shrink-0">
            <Crown className="w-5 h-5" />
          </div>
        </div>

        <div className="mt-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-[#1C1917] tabular-nums">
            <span>{user.points.toLocaleString()} / 5,000 pts</span>
            <span className="text-[#6B655E]">{pointsProgress}% to Atelier Privé</span>
          </div>
          <div className="h-2 rounded-full bg-white/80 overflow-hidden">
            <div
              style={{ width: `${pointsProgress}%` }}
              className="h-full rounded-full bg-[#9A7445] transition-all duration-300"
            />
          </div>
        </div>
      </section>

      {/* Interactive Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {menuCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.title}
              type="button"
              onClick={card.onClick}
              className="bg-white rounded-2xl border border-[#ECE7DF] p-5 min-h-[84px] flex items-center justify-between gap-4 text-left hover:border-[#9A7445] hover:shadow-xs transition-all cursor-pointer"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-full bg-[#FAF8F4] border border-[#ECE7DF] flex items-center justify-center text-[#9A7445] shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-sm sm:text-[15px] text-[#1C1917]">{card.title}</p>
                  <p className="text-xs sm:text-[13px] text-[#57534E] truncate">{card.subtitle}</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#8C847B] shrink-0" />
            </button>
          );
        })}
      </section>

      {/* Member Exclusives Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-white border border-[#ECE7DF]">
        <div className="grid grid-cols-1 sm:grid-cols-12 items-center">
          <div className="sm:col-span-7 p-6 sm:p-8 space-y-2.5">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#9A7445] uppercase">
              STYLE LIVES HERE
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#1C1917]">
              Member Exclusives
            </h2>
            <p className="text-sm text-[#5C564F]">Early access, special offers and more.</p>
            <button
              type="button"
              onClick={() => onNavigate('lookbook')}
              className="mt-1 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1C1917] text-white text-xs font-medium hover:bg-[#332E2A] cursor-pointer"
            >
              <span>Explore Benefits</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="sm:col-span-5 h-44 sm:h-48 bg-white p-3 flex items-center justify-center">
            <SafeImage
              src={HANDBAG_IMAGE}
              alt="Member exclusives handbag"
              className="w-full h-full object-contain"
            />
          </div>
        </div>
      </section>

      {/* Sign Out Bar */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full bg-white border border-[#E5DDD1] text-xs font-medium text-[#6B655E] hover:text-[#1C1917] hover:border-[#9A7445] cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Management Modal */}
      {panel && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-3xl border border-[#EFEAE2] max-w-lg w-full p-6 space-y-5 shadow-xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-sans text-lg sm:text-xl font-bold tracking-tight text-[#1C1917]">
                {panel === 'edit' && 'Edit Profile'}
                {panel === 'addresses' && 'International Address Book'}
                {panel === 'payments' && 'Payment Methods'}
                {panel === 'notifications' && 'Notification Preferences'}
                {panel === 'settings' && 'Security, Password & Privacy'}
              </h2>
              <button
                type="button"
                onClick={() => setPanel(null)}
                aria-label="Close modal"
                className="w-9 h-9 rounded-full bg-[#FAF7F2] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {panel === 'edit' && (
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <label className="block space-y-1 text-xs">
                  <span className="text-[#6B655E]">Display Name</span>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#FAF7F2] border border-[#E5DDD1] text-sm text-[#1C1917]"
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-[#6B655E]">Style Tagline</span>
                  <input
                    type="text"
                    value={editBio}
                    onChange={(e) => setEditBio(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#FAF7F2] border border-[#E5DDD1] text-sm text-[#1C1917]"
                  />
                </label>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full h-11 rounded-full bg-[#1C1917] text-white text-sm font-medium cursor-pointer"
                >
                  {saving ? 'Saving…' : 'Save Changes'}
                </button>
              </form>
            )}

            {panel === 'addresses' && (
              <div className="space-y-4">
                <div className="space-y-2.5">
                  {addresses.map((addr) => {
                    const c = getCountryByCode(addr.countryCode);
                    return (
                      <div
                        key={addr.id}
                        className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#EFEAE2] flex items-start justify-between gap-3"
                      >
                        <div className="text-xs space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-[#1C1917]">
                              {c.flag} {addr.label || 'Address'} · {addr.fullName}
                            </span>
                            {addr.isDefault && (
                              <span className="text-[11px] font-semibold text-[#9A7445]">Default</span>
                            )}
                          </div>
                          <p className="text-[#5C564F]">{addr.street}</p>
                          <p className="text-[#5C564F]">{addr.cityStateZip}</p>
                          <p className="text-[#6B655E]">{addr.phone}</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {!addr.isDefault && (
                            <button
                              type="button"
                              onClick={() => onSetDefaultAddress(addr.id)}
                              className="px-2.5 py-1 rounded-full bg-white border border-[#E5DDD1] text-[11px] font-medium text-[#1C1917] hover:border-[#9A7445] cursor-pointer"
                            >
                              Set Default
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeleteAddress(addr.id)}
                            aria-label={`Delete address ${addr.street}`}
                            className="text-[#78716C] hover:text-[#A34232] p-1.5 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <form onSubmit={handleSaveAddress} className="space-y-2.5 border-t border-[#EFEAE2] pt-4">
                  <p className="text-xs font-semibold text-[#1C1917]">Add Worldwide Address</p>
                  <select
                    value={addrCountry}
                    onChange={(e) => setAddrCountry(e.target.value)}
                    aria-label="Country"
                    className="w-full h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD1] text-xs text-[#1C1917]"
                  >
                    {COUNTRY_LIST.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.flag} {c.name} ({c.currency})
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Label (Home, Office)"
                      value={addrLabel}
                      onChange={(e) => setAddrLabel(e.target.value)}
                      className="h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD1] text-xs"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Full Name"
                      value={addrName}
                      onChange={(e) => setAddrName(e.target.value)}
                      className="h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD1] text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Street & Apt"
                    value={addrStreet}
                    onChange={(e) => setAddrStreet(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD1] text-xs"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      placeholder="City"
                      value={addrCity}
                      onChange={(e) => setAddrCity(e.target.value)}
                      className="h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD1] text-xs"
                    />
                    <input
                      type="text"
                      placeholder="State / Province"
                      value={addrState}
                      onChange={(e) => setAddrState(e.target.value)}
                      className="h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD1] text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Postal / ZIP Code"
                      value={addrPostal}
                      onChange={(e) => setAddrPostal(e.target.value)}
                      className="h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD1] text-xs"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Phone"
                      value={addrPhone}
                      onChange={(e) => setAddrPhone(e.target.value)}
                      className="h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD1] text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full h-10 rounded-full bg-[#1C1917] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Save Address</span>
                  </button>
                </form>
              </div>
            )}

            {panel === 'payments' && (
              <div className="space-y-4">
                <div className="space-y-2.5">
                  {paymentMethods.map((pm) => (
                    <div
                      key={pm.id}
                      className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#EFEAE2] flex items-center justify-between gap-3"
                    >
                      <div className="text-xs">
                        <p className="font-semibold text-[#1C1917]">
                          {pm.brand === 'PayPal' ? 'PayPal' : `${pm.brand} •••• ${pm.last4}`}
                        </p>
                        <p className="text-[#6B655E]">Expires {pm.expiry}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeletePaymentMethod(pm.id)}
                        aria-label={`Remove ${pm.brand} ${pm.last4}`}
                        className="text-[#78716C] hover:text-[#A34232] p-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleSavePayment} className="space-y-2.5 border-t border-[#EFEAE2] pt-4">
                  <p className="text-xs font-semibold text-[#1C1917]">Add Tokenized Card</p>
                  <div className="grid grid-cols-3 gap-2">
                    <select
                      value={pmBrand}
                      onChange={(e) => setPmBrand(e.target.value as 'Visa' | 'Mastercard' | 'Amex')}
                      className="h-10 px-2.5 rounded-xl bg-[#FAF7F2] border border-[#E5DDD1] text-xs"
                    >
                      <option value="Visa">Visa</option>
                      <option value="Mastercard">Mastercard</option>
                      <option value="Amex">Amex</option>
                    </select>
                    <input
                      type="text"
                      required
                      maxLength={4}
                      placeholder="Last 4 digits"
                      value={pmLast4}
                      onChange={(e) => setPmLast4(e.target.value)}
                      className="h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD1] text-xs"
                    />
                    <input
                      type="text"
                      required
                      placeholder="MM/YYYY"
                      value={pmExpiry}
                      onChange={(e) => setPmExpiry(e.target.value)}
                      className="h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD1] text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full h-10 rounded-full bg-[#1C1917] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Card</span>
                  </button>
                </form>
              </div>
            )}

            {panel === 'notifications' && (
              <div className="space-y-3">
                {[
                  {
                    key: 'orderUpdates' as const,
                    label: 'Order & Shipment Updates',
                    desc: 'Live delivery milestones and courier alerts.',
                  },
                  {
                    key: 'newArrivals' as const,
                    label: 'Weekly New Arrivals',
                    desc: 'Friday capsule releases and restocks.',
                  },
                  {
                    key: 'memberExclusives' as const,
                    label: 'Gold Member Exclusives',
                    desc: 'Private previews and seasonal promo codes.',
                  },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-4 p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#EFEAE2] cursor-pointer"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#1C1917]">{item.label}</p>
                      <p className="text-xs text-[#6B655E]">{item.desc}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={notifications[item.key]}
                      onChange={(e) =>
                        onUpdateNotifications({ ...notifications, [item.key]: e.target.checked })
                      }
                      className="w-5 h-5 accent-[#9A7445]"
                    />
                  </label>
                ))}
              </div>
            )}

            {panel === 'settings' && (
              <div className="space-y-4 text-sm">
                <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#EFEAE2] space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-[#6B655E]">Account Email</p>
                    <span
                      className={`text-[11px] font-semibold ${
                        user.emailVerified ? 'text-[#2E6225]' : 'text-[#9A7445]'
                      }`}
                    >
                      {user.emailVerified ? 'Verified' : 'Unverified'}
                    </span>
                  </div>
                  <p className="font-medium text-[#1C1917]">{user.email}</p>
                  <p className="text-xs text-[#9A7445]">
                    {user.oauthProvider
                      ? `Connected via ${user.oauthProvider.toUpperCase()} OAuth2`
                      : 'Protected with scrypt credential hash & HttpOnly session'}
                  </p>
                </div>

                {securityMsg && (
                  <div
                    className={`p-3 rounded-xl border text-xs ${
                      securityMsg.type === 'ok'
                        ? 'bg-[#F3F8F1] border-[#CBE0C3] text-[#2E6225]'
                        : 'bg-[#FDF1EE] border-[#E8C4BA] text-[#8E3524]'
                    }`}
                  >
                    {securityMsg.text}
                  </div>
                )}

                <form onSubmit={handlePasswordSubmit} className="space-y-2.5 border-t border-[#EFEAE2] pt-3">
                  <p className="text-xs font-semibold text-[#1C1917] flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-[#9A7445]" />
                    <span>Change Password</span>
                  </p>
                  <input
                    type="password"
                    placeholder="Current Password (blank if OAuth2-only)"
                    value={currPass}
                    onChange={(e) => setCurrPass(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD1] text-xs"
                  />
                  <input
                    type="password"
                    required
                    minLength={8}
                    placeholder="New Password (min 8 chars)"
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD1] text-xs"
                  />
                  <button
                    type="submit"
                    className="w-full h-10 rounded-full bg-[#1C1917] text-white text-xs font-medium cursor-pointer"
                  >
                    Update Password
                  </button>
                </form>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setPanel(null);
                      onOpenRegionModal();
                    }}
                    className="h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#ECE7DF] text-xs font-medium text-[#1C1917] hover:border-[#9A7445] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Globe className="w-3.5 h-3.5 text-[#9A7445]" />
                    <span>Country &amp; FX</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPanel(null);
                      onOpenCookieSettings();
                    }}
                    className="h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#ECE7DF] text-xs font-medium text-[#1C1917] hover:border-[#9A7445] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Cookie className="w-3.5 h-3.5 text-[#9A7445]" />
                    <span>Cookie Settings</span>
                  </button>
                </div>

                {user.role !== 'admin' && (
                  <form onSubmit={handleClaimAdminSubmit} className="space-y-2 border-t border-[#EFEAE2] pt-3">
                    <p className="text-xs font-medium text-[#6B655E]">Administrator Access Claim</p>
                    <div className="flex gap-2">
                      <input
                        type="password"
                        placeholder="Enter ADMIN_PASSCODE"
                        value={adminPasscode}
                        onChange={(e) => setAdminPasscode(e.target.value)}
                        className="flex-1 h-9 px-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD1] text-xs"
                      />
                      <button
                        type="submit"
                        className="h-9 px-4 rounded-xl bg-[#9A7445] text-white text-xs font-medium cursor-pointer"
                      >
                        Claim
                      </button>
                    </div>
                  </form>
                )}

                <button
                  type="button"
                  onClick={onLogout}
                  className="w-full h-11 rounded-full bg-white border border-[#E5DDD1] text-[#1C1917] text-xs font-medium hover:border-[#9A7445] cursor-pointer"
                >
                  Sign Out of Session
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
