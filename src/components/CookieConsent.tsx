import { useState } from 'react';
import { Cookie, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import type { CookieConsentState } from '../types';

interface CookieConsentProps {
  consent: CookieConsentState;
  preferencesOpen: boolean;
  onOpenPreferences: () => void;
  onClosePreferences: () => void;
  onSaveConsent: (next: {
    preferences: boolean;
    personalization: boolean;
    analytics: boolean;
  }) => Promise<void>;
}

export function CookieConsent({
  consent,
  preferencesOpen,
  onOpenPreferences,
  onClosePreferences,
  onSaveConsent,
}: CookieConsentProps) {
  const [preferences, setPreferences] = useState(consent.preferences);
  const [personalization, setPersonalization] = useState(consent.personalization);
  const [analytics, setAnalytics] = useState(consent.analytics);
  const [saving, setSaving] = useState(false);

  const handleAcceptAll = async () => {
    setSaving(true);
    try {
      await onSaveConsent({ preferences: true, personalization: true, analytics: true });
      onClosePreferences();
    } finally {
      setSaving(false);
    }
  };

  const handleEssentialOnly = async () => {
    setSaving(true);
    try {
      await onSaveConsent({ preferences: false, personalization: false, analytics: false });
      onClosePreferences();
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCustom = async () => {
    setSaving(true);
    try {
      await onSaveConsent({ preferences, personalization, analytics });
      onClosePreferences();
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {!consent.decided && !preferencesOpen && (
        <aside
          aria-label="Cookie consent"
          className="fixed bottom-[62px] md:bottom-4 left-3 right-3 md:left-auto md:right-6 md:max-w-lg z-40 bg-white/98 backdrop-blur-md rounded-2xl border border-[#ECE7DF] shadow-xl p-3.5 sm:p-5 space-y-2.5 sm:space-y-3"
        >
          <div className="flex items-start gap-2.5 sm:gap-3">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#FAF8F4] border border-[#ECE7DF] flex items-center justify-center text-[#9A7445] shrink-0">
              <Cookie className="w-4 h-4" />
            </div>
            <div className="space-y-0.5 sm:space-y-1 min-w-0">
              <p className="text-xs sm:text-sm font-medium text-[#1C1917]">Cookie &amp; Currency Preferences</p>
              <p className="text-[11px] sm:text-xs text-[#6B655E] leading-snug sm:leading-relaxed">
                Essential cookies power secure sign-in; optional cookies save your region &amp; currency.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => {
                setPreferences(consent.preferences);
                setPersonalization(consent.personalization);
                setAnalytics(consent.analytics);
                onOpenPreferences();
              }}
              className="h-9 px-2.5 sm:px-3.5 rounded-full bg-white border border-[#E5DDD1] text-[11px] sm:text-xs font-medium text-[#5C564F] hover:border-[#9A7445] hover:text-[#1C1917] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span>Settings</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleEssentialOnly}
              className="h-9 px-3 sm:px-3.5 rounded-full bg-[#FAF9F7] border border-[#E5DDD1] text-[11px] sm:text-xs font-medium text-[#1C1917] hover:border-[#9A7445] cursor-pointer whitespace-nowrap"
            >
              Essential
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleAcceptAll}
              className="h-9 px-3.5 sm:px-4 rounded-full bg-[#1C1917] text-white text-[11px] sm:text-xs font-medium hover:bg-[#332E2A] cursor-pointer whitespace-nowrap"
            >
              Accept All
            </button>
          </div>
        </aside>
      )}

      {preferencesOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Cookie Preferences"
        >
          <div className="bg-white rounded-3xl border border-[#ECE7DF] max-w-md w-full p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#9A7445]" />
                <h2 className="font-serif text-xl font-medium text-[#1C1917]">Cookie Settings</h2>
              </div>
              <button
                type="button"
                onClick={onClosePreferences}
                aria-label="Close cookie preferences"
                className="w-9 h-9 rounded-full bg-[#FAF9F7] border border-[#ECE7DF] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="p-3.5 rounded-2xl bg-[#FAF9F7] border border-[#ECE7DF] flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-[#1C1917]">Strictly Necessary</p>
                  <p className="text-xs text-[#6B655E]">Encrypted HttpOnly auth &amp; CSRF security cookies.</p>
                </div>
                <span className="text-xs font-semibold text-[#9A7445] shrink-0">Always Active</span>
              </div>

              {[
                {
                  label: 'Region & Automatic Currency',
                  desc: 'Remembers your selected shipping country and local currency rate.',
                  checked: preferences,
                  onChange: setPreferences,
                },
                {
                  label: 'Style Personalization',
                  desc: 'Saves browsing filters, wishlist sync, and sizing preferences.',
                  checked: personalization,
                  onChange: setPersonalization,
                },
                {
                  label: 'Storefront Analytics',
                  desc: 'Aggregated catalog demand metrics visible in the admin console.',
                  checked: analytics,
                  onChange: setAnalytics,
                },
              ].map((item) => (
                <label
                  key={item.label}
                  className="p-3.5 rounded-2xl bg-white border border-[#ECE7DF] flex items-center justify-between gap-3 cursor-pointer hover:border-[#9A7445]/60"
                >
                  <div>
                    <p className="text-sm font-medium text-[#1C1917]">{item.label}</p>
                    <p className="text-xs text-[#6B655E]">{item.desc}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={(e) => item.onChange(e.target.checked)}
                    className="w-5 h-5 accent-[#9A7445] shrink-0"
                  />
                </label>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={saving}
                onClick={handleEssentialOnly}
                className="h-10 px-4 rounded-full bg-white border border-[#E5DDD1] text-xs font-medium text-[#1C1917] cursor-pointer"
              >
                Essential Only
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveCustom}
                className="h-10 px-5 rounded-full bg-[#1C1917] text-white text-xs font-medium cursor-pointer"
              >
                {saving ? 'Saving…' : 'Save Preferences'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
