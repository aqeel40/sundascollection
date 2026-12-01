import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  KeyRound,
  Mail,
  Package,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { DEFAULT_STOREFRONT_SETTINGS, ORDER_STEPS } from '../lib/commerce';
import { formatMoney, getCountryByCode } from '../lib/countries';
import type {
  AdminDashboardSnapshot,
  AdminUserSummary,
  OrderRecord,
  ScreenId,
  StorefrontSettings,
  UserProfile,
} from '../types';

interface AdminDashboardViewProps {
  currentUser: UserProfile;
  authToken: string | null;
  currencyCode: string;
  apiFetch: <T>(url: string, options?: RequestInit) => Promise<T>;
  onNavigate: (screen: ScreenId) => void;
  onOpenTokenLink: (url: string) => void;
  onStoreSettingsUpdated?: (settings: StorefrontSettings) => void;
  onToast: (message: string) => void;
}

type AdminTab = 'overview' | 'infrastructure' | 'users' | 'orders' | 'payments' | 'outbox';

export function AdminDashboardView({
  currentUser,
  authToken,
  currencyCode,
  apiFetch,
  onNavigate,
  onOpenTokenLink,
  onStoreSettingsUpdated,
  onToast,
}: AdminDashboardViewProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [snapshot, setSnapshot] = useState<AdminDashboardSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [streamStatus, setStreamStatus] = useState<'connecting' | 'live' | 'offline'>('connecting');
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState<'all' | 'admin' | 'suspended' | 'unverified'>('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [infraForm, setInfraForm] = useState<StorefrontSettings>(DEFAULT_STOREFRONT_SETTINGS);
  const [savingInfra, setSavingInfra] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUserSummary | null>(null);
  const [userCustomForm, setUserCustomForm] = useState({
    role: 'customer' as 'admin' | 'customer',
    status: 'active' as 'active' | 'suspended',
    emailVerified: true,
    tier: 'ATELIER MEMBER',
    points: '0',
    vipDiscountPct: '0',
    customGreeting: '',
    conciergeNotes: '',
  });

  const loadSnapshot = async () => {
    try {
      const data = await apiFetch<AdminDashboardSnapshot>('/api/admin/overview');
      setSnapshot(data);
      if (data.storeSettings) {
        setInfraForm(data.storeSettings);
        onStoreSettingsUpdated?.(data.storeSettings);
      }
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to load admin console.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSnapshot();
    const streamUrl = authToken
      ? `/api/admin/stream?token=${encodeURIComponent(authToken)}`
      : '/api/admin/stream';
    const es = new EventSource(streamUrl, { withCredentials: true });
    es.addEventListener('connected', () => setStreamStatus('live'));
    es.addEventListener('admin_update', () => {
      loadSnapshot();
    });
    es.onerror = () => {
      setStreamStatus('offline');
    };
    return () => {
      es.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authToken]);

  const filteredUsers = useMemo(() => {
    if (!snapshot) return [];
    const q = userSearch.trim().toLowerCase();
    return snapshot.users.filter((u) => {
      if (userFilter === 'admin' && u.role !== 'admin') return false;
      if (userFilter === 'suspended' && u.status !== 'suspended') return false;
      if (userFilter === 'unverified' && u.emailVerified) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.tier.toLowerCase().includes(q)
      );
    });
  }, [snapshot, userSearch, userFilter]);

  const filteredOrders = useMemo(() => {
    if (!snapshot) return [];
    const q = orderSearch.trim().toLowerCase();
    if (!q) return snapshot.orders;
    return snapshot.orders.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(q) ||
        (o.userEmail || '').toLowerCase().includes(q) ||
        (o.userName || '').toLowerCase().includes(q) ||
        o.status.toLowerCase().includes(q)
    );
  }, [snapshot, orderSearch]);

  const handleUpdateUser = async (
    target: AdminUserSummary,
    updates: Partial<{
      role: 'admin' | 'customer';
      status: 'active' | 'suspended';
      emailVerified: boolean;
      points: number;
      tier: string;
      vipDiscountPct: number;
      customGreeting: string | null;
      conciergeNotes: string | null;
    }>
  ) => {
    setBusyId(target.id);
    try {
      const res = await apiFetch<{ snapshot: AdminDashboardSnapshot }>(`/api/admin/users/${target.id}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
      setSnapshot(res.snapshot);
      onToast(`Updated controls for ${target.name}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to update user.');
    } finally {
      setBusyId(null);
    }
  };

  const openUserCustomControl = (target: AdminUserSummary) => {
    setEditingUser(target);
    setUserCustomForm({
      role: target.role,
      status: target.status,
      emailVerified: target.emailVerified,
      tier: target.tier || 'ATELIER MEMBER',
      points: String(target.points ?? 0),
      vipDiscountPct: String(target.vipDiscountPct ?? 0),
      customGreeting: target.customGreeting || '',
      conciergeNotes: target.conciergeNotes || '',
    });
  };

  const handleSaveCustomUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    await handleUpdateUser(editingUser, {
      role: userCustomForm.role,
      status: userCustomForm.status,
      emailVerified: userCustomForm.emailVerified,
      tier: userCustomForm.tier.trim() || 'ATELIER MEMBER',
      points: Math.max(0, Math.floor(Number(userCustomForm.points) || 0)),
      vipDiscountPct: Math.max(0, Math.min(50, Math.round(Number(userCustomForm.vipDiscountPct) || 0))),
      customGreeting: userCustomForm.customGreeting.trim() || null,
      conciergeNotes: userCustomForm.conciergeNotes.trim() || null,
    });
    setEditingUser(null);
  };

  const toggleSelectUser = (id: string) => {
    setSelectedUserIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkUserAction = async (
    action: string,
    extra: Record<string, unknown> = {}
  ) => {
    if (selectedUserIds.length === 0) return;
    setBulkBusy(true);
    try {
      const res = await apiFetch<{ updatedCount: number; snapshot: AdminDashboardSnapshot }>(
        '/api/admin/users/bulk',
        {
          method: 'POST',
          body: JSON.stringify({
            userIds: selectedUserIds,
            action,
            ...extra,
          }),
        }
      );
      setSnapshot(res.snapshot);
      onToast(`Batch action "${action}" applied to ${res.updatedCount} account(s)`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to apply multi-user action.');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleSaveInfrastructure = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingInfra(true);
    try {
      const res = await apiFetch<{ settings: StorefrontSettings; snapshot: AdminDashboardSnapshot }>(
        '/api/admin/infrastructure',
        {
          method: 'PATCH',
          body: JSON.stringify(infraForm),
        }
      );
      setSnapshot(res.snapshot);
      setInfraForm(res.settings);
      onStoreSettingsUpdated?.(res.settings);
      onToast('Storefront infrastructure settings saved');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to save infrastructure settings.');
    } finally {
      setSavingInfra(false);
    }
  };

  const handleSendUserReset = async (target: AdminUserSummary) => {
    setBusyId(`reset_${target.id}`);
    try {
      const res = await apiFetch<{ snapshot: AdminDashboardSnapshot }>(
        `/api/admin/users/${target.id}/send-reset`,
        { method: 'POST' }
      );
      setSnapshot(res.snapshot);
      onToast(`Password reset link queued for ${target.email}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to queue reset link.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSendUserVerify = async (target: AdminUserSummary) => {
    setBusyId(`verify_${target.id}`);
    try {
      const res = await apiFetch<{ snapshot: AdminDashboardSnapshot }>(
        `/api/admin/users/${target.id}/send-verification`,
        { method: 'POST' }
      );
      setSnapshot(res.snapshot);
      onToast(`Verification link queued for ${target.email}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to send verification.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteUser = async (target: AdminUserSummary) => {
    setBusyId(`del_${target.id}`);
    try {
      const res = await apiFetch<{ snapshot: AdminDashboardSnapshot }>(`/api/admin/users/${target.id}`, {
        method: 'DELETE',
      });
      setSnapshot(res.snapshot);
      onToast(`Removed user ${target.email}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to delete user.');
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdateOrder = async (
    order: OrderRecord,
    updates: { statusStep?: number; paymentStatus?: 'Captured' | 'Pending COD' | 'Refunded' }
  ) => {
    setBusyId(order.orderNumber);
    try {
      const res = await apiFetch<{ snapshot: AdminDashboardSnapshot }>(
        `/api/admin/orders/${order.orderNumber}`,
        {
          method: 'PATCH',
          body: JSON.stringify(updates),
        }
      );
      setSnapshot(res.snapshot);
      onToast(`Updated Order #${order.orderNumber}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to update order.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCopyActionUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      onToast('Link copied to clipboard');
    } catch {
      onToast('Use "Open Link" to test in-app');
    }
  };

  if (loading && !snapshot) {
    return (
      <div className="space-y-6 pb-10">
        <div className="h-10 w-64 rounded-xl bg-[#F7F5F1] animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-[#F7F5F1] border border-[#ECE7DF] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (!snapshot) return null;

  return (
    <div className="space-y-6 pb-12">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#ECE7DF] pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B655E] hover:text-[#1C1917] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Account</span>
            </button>
            <span className="text-[#D8CFC2]">/</span>
            <span className="text-xs font-medium text-[#9A7445]">Live Admin Console</span>
          </div>
          <h1 className="font-sans text-2xl sm:text-3xl font-bold tracking-tight text-[#1C1917]">
            Operations &amp; User Control
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-2 h-9 px-3.5 rounded-full border text-xs font-medium whitespace-nowrap ${
              streamStatus === 'live'
                ? 'bg-[#F3F8F1] border-[#CBE0C3] text-[#2E6225]'
                : 'bg-[#FAF9F7] border-[#ECE7DF] text-[#57534E]'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                streamStatus === 'live' ? 'bg-[#2E6225] animate-pulse' : 'bg-[#8C847B]'
              }`}
            />
            <span>{streamStatus === 'live' ? 'Live SSE Stream' : 'Sync Ready'}</span>
          </span>

          <button
            type="button"
            onClick={loadSnapshot}
            className="h-9 px-3.5 rounded-full bg-white border border-[#ECE7DF] text-xs font-medium text-[#1C1917] hover:border-[#9A7445] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#9A7445]" />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className="h-9 px-4 rounded-full bg-[#1C1917] text-white text-xs font-medium hover:bg-[#332E2A] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Catalog Studio</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-[#ECE7DF] p-4 sm:p-5 space-y-1">
          <p className="text-xs sm:text-[13px] font-medium text-[#57534E]">Total Revenue</p>
          <p className="font-sans text-xl sm:text-3xl font-bold tracking-tight text-[#1C1917] tabular-nums">
            {formatMoney(snapshot.kpis.totalRevenueUsd, currencyCode)}
          </p>
          <p className="text-xs text-[#57534E] tabular-nums">
            Base USD: ${snapshot.kpis.totalRevenueUsd.toFixed(2)}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#ECE7DF] p-4 sm:p-5 space-y-1">
          <p className="text-xs sm:text-[13px] font-medium text-[#57534E]">Orders &amp; Fulfillment</p>
          <p className="font-sans text-2xl sm:text-3xl font-bold tracking-tight text-[#1C1917] tabular-nums">
            {snapshot.kpis.totalOrders}
          </p>
          <p className="text-xs font-medium text-[#8C6435] tabular-nums">
            {snapshot.kpis.pendingOrders} active shipments
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#ECE7DF] p-4 sm:p-5 space-y-1">
          <p className="text-xs sm:text-[13px] font-medium text-[#57534E]">Users &amp; Verification</p>
          <p className="font-sans text-2xl sm:text-3xl font-bold tracking-tight text-[#1C1917] tabular-nums">
            {snapshot.kpis.totalUsers}
          </p>
          <p className="text-xs text-[#57534E] tabular-nums">
            {snapshot.kpis.verifiedUsers} verified · {snapshot.kpis.suspendedUsers} suspended
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#ECE7DF] p-4 sm:p-5 space-y-1">
          <p className="text-xs sm:text-[13px] font-medium text-[#57534E]">Catalog &amp; Consent</p>
          <p className="font-sans text-2xl sm:text-3xl font-bold tracking-tight text-[#1C1917] tabular-nums">
            {snapshot.kpis.totalProducts} pieces
          </p>
          <p className="text-xs text-[#57534E] tabular-nums">
            {snapshot.kpis.cookieOptInRate}% analytics opt-in
          </p>
        </div>
      </section>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1" role="tablist">
        {[
          { id: 'overview' as const, label: 'Live Feed', icon: Activity },
          { id: 'infrastructure' as const, label: 'Infrastructure', icon: SlidersHorizontal },
          { id: 'users' as const, label: `User Control (${snapshot.users.length})`, icon: Users },
          { id: 'orders' as const, label: `Orders (${snapshot.orders.length})`, icon: Package },
          { id: 'payments' as const, label: `Payments (${snapshot.payments.length})`, icon: CreditCard },
          { id: 'outbox' as const, label: `Mail Outbox (${snapshot.outbox.length})`, icon: Mail },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`h-9 px-4 rounded-full text-xs font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-[#1C1917] text-white'
                  : 'bg-[#FAF9F7] border border-[#ECE7DF] text-[#5C564F] hover:border-[#9A7445] hover:text-[#1C1917]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Live Feed & Integration Status */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-8 bg-white rounded-3xl border border-[#ECE7DF] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-sans text-lg sm:text-xl font-semibold tracking-tight text-[#1C1917]">Live Event Stream</h2>
              <span className="text-xs font-medium text-[#57534E] tabular-nums">{snapshot.events.length} recent events</span>
            </div>

            <div className="divide-y divide-[#F2EDE5]">
              {snapshot.events.map((evt) => (
                <div key={evt.id} className="py-3 flex items-start justify-between gap-4">
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-sm font-medium text-[#1C1917]">{evt.message}</p>
                    <p className="text-xs text-[#57534E]">
                      {evt.type} · by {evt.actor}
                    </p>
                  </div>
                  <span className="text-xs font-mono text-[#57534E] tabular-nums shrink-0">
                    {new Date(evt.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <aside className="lg:col-span-4 bg-white rounded-3xl border border-[#ECE7DF] p-6 space-y-4">
            <h2 className="font-sans text-lg sm:text-xl font-semibold tracking-tight text-[#1C1917]">Integration Readiness</h2>
            <div className="space-y-2.5 text-xs">
              {[
                {
                  name: 'Email Delivery (Resend / SMTP)',
                  ok: snapshot.systemStatus.smtpConfigured,
                  fallback: 'Using Built-in Mail Outbox',
                },
                {
                  name: 'Payment Processor (Stripe / Ledger)',
                  ok: snapshot.systemStatus.stripeConfigured,
                  fallback: 'Using Server Tokenized Ledger',
                },
                {
                  name: 'Google OAuth2',
                  ok: snapshot.systemStatus.googleOAuthConfigured,
                  fallback: 'Add GOOGLE_CLIENT_ID in Secrets',
                },
                {
                  name: 'Apple Sign-In',
                  ok: snapshot.systemStatus.appleOAuthConfigured,
                  fallback: 'Add APPLE_CLIENT_ID in Secrets',
                },
              ].map((row) => (
                <div
                  key={row.name}
                  className="p-3.5 rounded-2xl bg-[#FAF9F7] border border-[#ECE7DF] space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#1C1917]">{row.name}</span>
                    <span className={row.ok ? 'text-[#2E6225] font-semibold' : 'text-[#8C6435] font-semibold'}>
                      {row.ok ? 'Live' : 'Sandbox'}
                    </span>
                  </div>
                  <p className="text-[#57534E]">{row.ok ? 'Environment secret configured' : row.fallback}</p>
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}

      {/* TAB 1B: Infrastructure & Storefront Controls */}
      {tab === 'infrastructure' && (
        <form
          onSubmit={handleSaveInfrastructure}
          className="bg-white rounded-3xl border border-[#ECE7DF] p-5 sm:p-7 space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFEAE2] pb-4">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.2em] text-[#9A7445] uppercase">
                STOREFRONT INFRASTRUCTURE
              </p>
              <h2 className="font-sans text-xl sm:text-2xl font-bold tracking-tight text-[#1C1917]">
                Global Promotions, Delivery Rules &amp; Order Greetings
              </h2>
            </div>
            <button
              type="submit"
              disabled={savingInfra}
              className="h-10 px-5 rounded-full bg-[#1C1917] text-white text-xs font-medium hover:bg-[#332E2A] disabled:opacity-50 cursor-pointer"
            >
              {savingInfra ? 'Saving Changes…' : 'Save Storefront Infrastructure'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <label className="md:col-span-2 block space-y-1.5 text-xs">
              <span className="font-medium text-[#1C1917]">Top Storefront Announcement Banner</span>
              <input
                type="text"
                maxLength={180}
                value={infraForm.announcementBanner}
                onChange={(e) =>
                  setInfraForm((prev) => ({ ...prev, announcementBanner: e.target.value }))
                }
                placeholder="e.g. Autumn Private Sale — 20% off + complimentary worldwide gift wrapping"
                className="w-full h-11 px-3.5 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917]"
              />
            </label>

            <div className="space-y-2">
              <label className="block space-y-1.5 text-xs">
                <span className="font-medium text-[#1C1917]">
                  Sitewide Global Sale Discount (%)
                </span>
                <input
                  type="number"
                  min={0}
                  max={75}
                  value={infraForm.globalDiscountPct}
                  onChange={(e) =>
                    setInfraForm((prev) => ({
                      ...prev,
                      globalDiscountPct: Math.max(0, Math.min(75, Number(e.target.value) || 0)),
                    }))
                  }
                  className="w-full h-11 px-3.5 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917] tabular-nums"
                />
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[0, 10, 15, 20, 30].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setInfraForm((prev) => ({ ...prev, globalDiscountPct: pct }))}
                    className={`h-7 px-3 rounded-full text-xs font-medium cursor-pointer tabular-nums ${
                      infraForm.globalDiscountPct === pct
                        ? 'bg-[#9A7445] text-white'
                        : 'bg-[#FAF9F7] border border-[#ECE7DF] text-[#5C564F]'
                    }`}
                  >
                    {pct === 0 ? 'No Global Sale' : `${pct}% OFF`}
                  </button>
                ))}
              </div>
            </div>

            <label className="block space-y-1.5 text-xs">
              <span className="font-medium text-[#1C1917]">
                Free Standard Shipping Threshold (USD)
              </span>
              <input
                type="number"
                min={0}
                max={2000}
                value={infraForm.freeShippingThresholdUsd}
                onChange={(e) =>
                  setInfraForm((prev) => ({
                    ...prev,
                    freeShippingThresholdUsd: Math.max(0, Math.min(2000, Number(e.target.value) || 0)),
                  }))
                }
                className="w-full h-11 px-3.5 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917] tabular-nums"
              />
              <span className="text-[11px] text-[#78716C] block">
                Orders above this USD amount unlock complimentary courier delivery in Cart &amp; Checkout.
              </span>
            </label>

            <label className="md:col-span-2 block space-y-1.5 text-xs">
              <span className="font-medium text-[#1C1917]">Order Greeting Headline</span>
              <input
                type="text"
                maxLength={120}
                value={infraForm.orderGreetingTitle}
                onChange={(e) =>
                  setInfraForm((prev) => ({ ...prev, orderGreetingTitle: e.target.value }))
                }
                className="w-full h-11 px-3.5 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917]"
              />
            </label>

            <label className="md:col-span-2 block space-y-1.5 text-xs">
              <span className="font-medium text-[#1C1917]">Order Celebration Greeting Message</span>
              <textarea
                rows={3}
                maxLength={400}
                value={infraForm.orderGreetingMessage}
                onChange={(e) =>
                  setInfraForm((prev) => ({ ...prev, orderGreetingMessage: e.target.value }))
                }
                className="w-full p-3.5 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#EFEAE2]">
            <label className="p-3.5 rounded-2xl border border-[#ECE7DF] bg-[#FAF9F7] flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-xs font-medium text-[#1C1917]">Cash on Delivery (COD)</span>
              <input
                type="checkbox"
                checked={infraForm.enableCod}
                onChange={(e) => setInfraForm((prev) => ({ ...prev, enableCod: e.target.checked }))}
                className="w-4 h-4 accent-[#9A7445]"
              />
            </label>

            <label className="p-3.5 rounded-2xl border border-[#ECE7DF] bg-[#FAF9F7] flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-xs font-medium text-[#1C1917]">Express Air Shipping</span>
              <input
                type="checkbox"
                checked={infraForm.enableExpressShipping}
                onChange={(e) =>
                  setInfraForm((prev) => ({ ...prev, enableExpressShipping: e.target.checked }))
                }
                className="w-4 h-4 accent-[#9A7445]"
              />
            </label>

            <label className="p-3.5 rounded-2xl border border-[#E8C4BA] bg-[#FDF8F6] flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-xs font-medium text-[#8E3524]">Checkout Maintenance Pause</span>
              <input
                type="checkbox"
                checked={infraForm.maintenanceMode}
                onChange={(e) =>
                  setInfraForm((prev) => ({ ...prev, maintenanceMode: e.target.checked }))
                }
                className="w-4 h-4 accent-[#A34232]"
              />
            </label>
          </div>
        </form>
      )}

      {/* TAB 2: Single-User & Multi-User Control */}
      {tab === 'users' && (
        <section className="bg-white rounded-3xl border border-[#ECE7DF] p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:flex-1 sm:min-w-[220px] sm:max-w-md">
              <Search className="w-4 h-4 text-[#57534E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search users by name, email, or tier..."
                aria-label="Search users"
                className="w-full h-10 pl-10 pr-4 rounded-xl bg-[#FAF9F7] border border-[#ECE7DF] text-sm text-[#1C1917] placeholder:text-[#78716C]"
              />
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { id: 'all' as const, label: 'All' },
                { id: 'admin' as const, label: 'Admins' },
                { id: 'unverified' as const, label: 'Unverified' },
                { id: 'suspended' as const, label: 'Suspended' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setUserFilter(f.id)}
                  className={`h-8 px-3 rounded-full text-xs font-medium cursor-pointer ${
                    userFilter === f.id
                      ? 'bg-[#9A7445] text-white'
                      : 'bg-[#FAF9F7] border border-[#ECE7DF] text-[#5C564F]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  const allIds = filteredUsers.map((u) => u.id);
                  const everySelected =
                    allIds.length > 0 && allIds.every((id) => selectedUserIds.includes(id));
                  setSelectedUserIds(everySelected ? [] : allIds);
                }}
                className="h-8 px-3 rounded-full bg-white border border-[#D8CFC2] text-xs font-medium text-[#1C1917] hover:border-[#9A7445] cursor-pointer"
              >
                {filteredUsers.length > 0 &&
                filteredUsers.every((u) => selectedUserIds.includes(u.id))
                  ? 'Clear Selection'
                  : 'Select All Filtered'}
              </button>
            </div>
          </div>

          {/* Multi-User Bulk Control Toolbar */}
          {selectedUserIds.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-[#FAF5EE] border border-[#E5D7C3] flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-semibold text-[#1C1917] tabular-nums">
                Multi-User Control: {selectedUserIds.length} selected
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => handleBulkUserAction('verify')}
                  className="h-8 px-3 rounded-full bg-white border border-[#E5D7C3] text-xs font-medium text-[#1C1917] hover:border-[#9A7445] cursor-pointer"
                >
                  Verify All
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => handleBulkUserAction('add_points', { points: 500 })}
                  className="h-8 px-3 rounded-full bg-white border border-[#E5D7C3] text-xs font-medium text-[#1C1917] hover:border-[#9A7445] cursor-pointer"
                >
                  +500 pts
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => handleBulkUserAction('set_tier', { tier: 'GOLD MEMBER' })}
                  className="h-8 px-3 rounded-full bg-white border border-[#E5D7C3] text-xs font-medium text-[#1C1917] hover:border-[#9A7445] cursor-pointer"
                >
                  Gold Tier
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => handleBulkUserAction('set_vip_discount', { vipDiscountPct: 10 })}
                  className="h-8 px-3 rounded-full bg-white border border-[#E5D7C3] text-xs font-medium text-[#9A7445] hover:border-[#9A7445] cursor-pointer"
                >
                  VIP 10%
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => handleBulkUserAction('set_vip_discount', { vipDiscountPct: 20 })}
                  className="h-8 px-3 rounded-full bg-white border border-[#E5D7C3] text-xs font-medium text-[#9A7445] hover:border-[#9A7445] cursor-pointer"
                >
                  VIP 20%
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => handleBulkUserAction('send_reset')}
                  className="h-8 px-3 rounded-full bg-white border border-[#E5D7C3] text-xs font-medium text-[#1C1917] hover:border-[#9A7445] cursor-pointer"
                >
                  Send Reset
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => handleBulkUserAction('reactivate')}
                  className="h-8 px-3 rounded-full bg-[#F3F8F1] border border-[#CBE0C3] text-xs font-medium text-[#2E6225] cursor-pointer"
                >
                  Reactivate
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => handleBulkUserAction('suspend')}
                  className="h-8 px-3 rounded-full bg-[#FDF1EE] border border-[#E8C4BA] text-xs font-medium text-[#A34232] cursor-pointer"
                >
                  Suspend
                </button>
              </div>
            </div>
          )}

          <div className="space-y-3">
            {filteredUsers.map((u) => {
              const isSelf = u.id === currentUser.id;
              const country = getCountryByCode(u.countryCode);
              const isSelected = selectedUserIds.includes(u.id);
              return (
                <article
                  key={u.id}
                  className={`p-4 rounded-2xl border flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors ${
                    isSelected
                      ? 'border-[#9A7445] bg-[#FAF5EE]/70'
                      : 'border-[#ECE7DF] bg-[#FAF9F7]/60'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelectUser(u.id)}
                      aria-label={`Select ${u.name}`}
                      className="w-4 h-4 mt-1 accent-[#9A7445] shrink-0 cursor-pointer"
                    />
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-sm sm:text-[15px] text-[#1C1917]">{u.name}</p>
                        <span className="text-xs sm:text-[13px] font-medium text-[#44403C]">{u.email}</span>
                        {isSelf && (
                          <span className="text-xs font-semibold text-[#8C6435]">(Current Session)</span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-[13px] text-[#44403C] tabular-nums">
                        <span>
                          Role:{' '}
                          <strong className={u.role === 'admin' ? 'text-[#8C6435]' : 'text-[#1C1917]'}>
                            {u.role.toUpperCase()}
                          </strong>
                        </span>
                        <span className="text-[#A8A29E]">·</span>
                        <span>
                          Status:{' '}
                          <strong className={u.status === 'suspended' ? 'text-[#A34232]' : 'text-[#2E6225]'}>
                            {u.status === 'suspended' ? 'Suspended' : 'Active'}
                          </strong>
                        </span>
                        <span className="text-[#A8A29E]">·</span>
                        <span>
                          Email:{' '}
                          <strong className={u.emailVerified ? 'text-[#2E6225]' : 'text-[#8C6435]'}>
                            {u.emailVerified ? 'Verified' : 'Pending Verification'}
                          </strong>
                        </span>
                        <span className="text-[#A8A29E]">·</span>
                        <span className="font-medium text-[#1C1917]">
                          {country.flag} {u.countryCode} / {u.currencyCode}
                        </span>
                        <span className="text-[#A8A29E]">·</span>
                        <span className="font-medium text-[#1C1917]">
                          {u.ordersCount} orders · {formatMoney(u.totalSpentUsd, currencyCode)} · {u.points} pts
                        </span>
                        {(u.vipDiscountPct || 0) > 0 && (
                          <>
                            <span className="text-[#A8A29E]">·</span>
                            <strong className="text-[#8C6435]">VIP {u.vipDiscountPct}% OFF</strong>
                          </>
                        )}
                      </div>
                      {u.customGreeting && (
                        <p className="text-xs font-medium text-[#7A592C] italic truncate max-w-xl">
                          Greeting: &ldquo;{u.customGreeting}&rdquo;
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 pl-7 lg:pl-0">
                    <button
                      type="button"
                      onClick={() => openUserCustomControl(u)}
                      className="h-8 px-3 rounded-full bg-[#1C1917] text-white text-xs font-medium hover:bg-[#332E2A] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <SlidersHorizontal className="w-3 h-3 text-[#D4B07A]" />
                      <span>Custom Control</span>
                    </button>

                    <button
                      type="button"
                      disabled={busyId === u.id}
                      onClick={() => handleUpdateUser(u, { emailVerified: !u.emailVerified })}
                      className="h-8 px-3 rounded-full bg-white border border-[#ECE7DF] text-xs font-medium text-[#1C1917] hover:border-[#9A7445] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#9A7445]" />
                      <span>{u.emailVerified ? 'Unverify' : 'Verify Email'}</span>
                    </button>

                    {!u.emailVerified && (
                      <button
                        type="button"
                        disabled={busyId === `verify_${u.id}`}
                        onClick={() => handleSendUserVerify(u)}
                        className="h-8 px-3 rounded-full bg-white border border-[#ECE7DF] text-xs font-medium text-[#1C1917] hover:border-[#9A7445] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        <Mail className="w-3.5 h-3.5 text-[#9A7445]" />
                        <span>Send Verify</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busyId === `reset_${u.id}`}
                      onClick={() => handleSendUserReset(u)}
                      className="h-8 px-3 rounded-full bg-white border border-[#ECE7DF] text-xs font-medium text-[#1C1917] hover:border-[#9A7445] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-[#9A7445]" />
                      <span>Reset Link</span>
                    </button>

                    <button
                      type="button"
                      disabled={busyId === u.id}
                      onClick={() =>
                        handleUpdateUser(u, {
                          points: u.points + 500,
                          tier: u.points + 500 >= 2000 ? 'GOLD MEMBER' : u.tier,
                        })
                      }
                      className="h-8 px-3 rounded-full bg-white border border-[#ECE7DF] text-xs font-medium text-[#1C1917] hover:border-[#9A7445] cursor-pointer whitespace-nowrap tabular-nums"
                    >
                      +500 pts
                    </button>

                    {!isSelf && (
                      <>
                        <button
                          type="button"
                          disabled={busyId === u.id}
                          onClick={() =>
                            handleUpdateUser(u, { role: u.role === 'admin' ? 'customer' : 'admin' })
                          }
                          className="h-8 px-3 rounded-full bg-white border border-[#ECE7DF] text-xs font-medium text-[#1C1917] hover:border-[#9A7445] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <Shield className="w-3.5 h-3.5 text-[#9A7445]" />
                          <span>{u.role === 'admin' ? 'Set Customer' : 'Make Admin'}</span>
                        </button>

                        <button
                          type="button"
                          disabled={busyId === u.id}
                          onClick={() =>
                            handleUpdateUser(u, {
                              status: u.status === 'active' ? 'suspended' : 'active',
                            })
                          }
                          className={`h-8 px-3 rounded-full border text-xs font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                            u.status === 'active'
                              ? 'bg-white border-[#E8C4BA] text-[#A34232] hover:bg-[#FDF1EE]'
                              : 'bg-[#F3F8F1] border-[#CBE0C3] text-[#2E6225]'
                          }`}
                        >
                          {u.status === 'active' ? (
                            <>
                              <ShieldAlert className="w-3.5 h-3.5" />
                              <span>Suspend</span>
                            </>
                          ) : (
                            <>
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>Reactivate</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          disabled={busyId === `del_${u.id}`}
                          onClick={() => handleDeleteUser(u)}
                          aria-label={`Delete user ${u.email}`}
                          className="w-8 h-8 rounded-full bg-white border border-[#ECE7DF] text-[#78716C] hover:text-[#A34232] hover:border-[#E8C4BA] flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 3: Orders & Fulfillment */}
      {tab === 'orders' && (
        <section className="bg-white rounded-3xl border border-[#ECE7DF] p-5 sm:p-6 space-y-4">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-[#57534E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={orderSearch}
              onChange={(e) => setOrderSearch(e.target.value)}
              placeholder="Search order #, customer, or status..."
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-[#FAF9F7] border border-[#ECE7DF] text-sm text-[#1C1917] placeholder:text-[#78716C]"
            />
          </div>

          <div className="space-y-3">
            {filteredOrders.map((order) => (
              <div
                key={order.id}
                className="p-4 rounded-2xl border border-[#ECE7DF] flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-sans text-sm sm:text-base font-bold tracking-tight text-[#1C1917] tabular-nums">
                      #{order.orderNumber}
                    </span>
                    <span className="text-xs sm:text-[13px] font-medium text-[#44403C]">
                      {order.userName || 'Member'} ({order.userEmail})
                    </span>
                    <span className="text-xs font-semibold text-[#8C6435]">{order.status}</span>
                  </div>
                  <p className="text-xs sm:text-[13px] text-[#57534E] tabular-nums">
                    Total <strong className="text-[#1C1917] font-semibold">{formatMoney(order.total, currencyCode)}</strong> ·{' '}
                    {order.paymentSummary} ({order.paymentStatus || 'Captured'}) · {order.shippingAddress.cityStateZip}
                  </p>
                  {order.shippingNotes && (
                    <p className="text-xs font-medium text-[#7A592C] bg-[#FAF5EE] border border-[#EFE3D0] rounded-lg px-2.5 py-1 inline-block max-w-xl whitespace-pre-wrap break-words">
                      Note: {order.shippingNotes}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <select
                    value={order.statusStep}
                    disabled={busyId === order.orderNumber}
                    onChange={(e) =>
                      handleUpdateOrder(order, { statusStep: Number(e.target.value) })
                    }
                    aria-label={`Fulfillment stage for order ${order.orderNumber}`}
                    className="h-9 px-3 rounded-xl bg-[#FAF9F7] border border-[#ECE7DF] text-xs sm:text-[13px] font-medium text-[#1C1917]"
                  >
                    {ORDER_STEPS.map((label, idx) => (
                      <option key={label} value={idx}>
                        {label}
                      </option>
                    ))}
                  </select>

                  <select
                    value={order.paymentStatus || 'Captured'}
                    disabled={busyId === order.orderNumber}
                    onChange={(e) =>
                      handleUpdateOrder(order, {
                        paymentStatus: e.target.value as 'Captured' | 'Pending COD' | 'Refunded',
                      })
                    }
                    aria-label={`Payment status for order ${order.orderNumber}`}
                    className="h-9 px-3 rounded-xl bg-[#FAF9F7] border border-[#ECE7DF] text-xs sm:text-[13px] font-medium text-[#1C1917]"
                  >
                    <option value="Captured">Captured</option>
                    <option value="Pending COD">Pending COD</option>
                    <option value="Refunded">Refunded</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 4: Payment Transactions Ledger */}
      {tab === 'payments' && (
        <section className="bg-white rounded-3xl border border-[#ECE7DF] p-5 sm:p-6 overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-[13px] tabular-nums">
            <thead>
              <tr className="border-b border-[#ECE7DF] text-[#57534E]">
                <th className="py-3 font-semibold">Transaction ID</th>
                <th className="py-3 font-semibold">Order</th>
                <th className="py-3 font-semibold">Customer</th>
                <th className="py-3 font-semibold">Method</th>
                <th className="py-3 font-semibold text-right">Amount</th>
                <th className="py-3 font-semibold text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EFE9]">
              {snapshot.payments.map((tx) => (
                <tr key={tx.id}>
                  <td className="py-3 font-mono text-xs text-[#1C1917]">{tx.id}</td>
                  <td className="py-3 font-semibold text-[#1C1917]">#{tx.orderNumber}</td>
                  <td className="py-3 text-[#44403C]">{tx.customerEmail}</td>
                  <td className="py-3 text-[#1C1917]">
                    {tx.brand} {tx.last4 ? `•••• ${tx.last4}` : ''}
                  </td>
                  <td className="py-3 text-right font-semibold text-[#1C1917]">
                    {formatMoney(tx.amountUsd, currencyCode)}
                    <span className="block text-xs font-normal text-[#57534E]">
                      Charged {tx.amountLocal} {tx.currencyCode}
                    </span>
                  </td>
                  <td className="py-3 text-right">
                    <span
                      className={`font-semibold ${
                        tx.status === 'Captured'
                          ? 'text-[#2E6225]'
                          : tx.status === 'Refunded'
                            ? 'text-[#A34232]'
                            : 'text-[#8C6435]'
                      }`}
                    >
                      {tx.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* TAB 5: System Mail Outbox */}
      {tab === 'outbox' && (
        <section className="bg-white rounded-3xl border border-[#ECE7DF] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-sans text-lg sm:text-xl font-semibold tracking-tight text-[#1C1917]">
                Transactional Mail Outbox
              </h2>
              <p className="text-xs sm:text-[13px] text-[#57534E]">
                Verification links, password reset tokens, and order receipts dispatched by the server.
              </p>
            </div>
            <span className="text-xs text-[#78716C]">
              {snapshot.systemStatus.smtpConfigured ? 'Live Resend/SMTP Enabled' : 'Preview Outbox Mode'}
            </span>
          </div>

          {snapshot.outbox.length === 0 ? (
            <p className="text-sm text-[#6B655E] py-8 text-center">
              No outbound emails logged yet. Trigger a verification email, password reset link, or order checkout.
            </p>
          ) : (
            <div className="space-y-3">
              {snapshot.outbox.map((mail) => (
                <div
                  key={mail.id}
                  className="p-4 rounded-2xl border border-[#ECE7DF] bg-[#FAF9F7]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-[#9A7445] uppercase">
                        {mail.kind.replace('_', ' ')}
                      </span>
                      <span className="text-xs text-[#6B655E]">→ {mail.recipientEmail}</span>
                      <span className="text-[11px] text-[#78716C] tabular-nums">
                        {new Date(mail.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-[#1C1917]">{mail.subject}</p>
                    <p className="text-xs text-[#5C564F]">{mail.bodyPreview}</p>
                  </div>

                  {mail.actionUrl && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopyActionUrl(mail.actionUrl!)}
                        className="h-8 px-3 rounded-full bg-white border border-[#ECE7DF] text-xs font-medium text-[#1C1917] hover:border-[#9A7445] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        <span>Copy Link</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenTokenLink(mail.actionUrl!)}
                        className="h-8 px-3 rounded-full bg-[#1C1917] text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Open Link</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
      {/* Single-User Custom Control Modal */}
      {editingUser && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Custom Control for ${editingUser.name}`}
        >
          <form
            onSubmit={handleSaveCustomUser}
            className="bg-white rounded-3xl border border-[#EFEAE2] max-w-lg w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#EFEAE2] pb-3">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.18em] text-[#9A7445] uppercase inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  <span>SINGLE-USER CUSTOM CONTROL</span>
                </p>
                <h3 className="font-sans text-lg font-bold tracking-tight text-[#1C1917]">{editingUser.name}</h3>
                <p className="text-xs sm:text-[13px] text-[#57534E]">{editingUser.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                aria-label="Close user custom control"
                className="w-9 h-9 rounded-full bg-[#FAF7F2] flex items-center justify-center text-[#1C1917] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <label className="block space-y-1">
                <span className="font-medium text-[#5C564F]">Membership Tier</span>
                <select
                  value={userCustomForm.tier}
                  onChange={(e) => setUserCustomForm((prev) => ({ ...prev, tier: e.target.value }))}
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917]"
                >
                  <option value="ATELIER MEMBER">ATELIER MEMBER</option>
                  <option value="SILVER MEMBER">SILVER MEMBER</option>
                  <option value="GOLD MEMBER">GOLD MEMBER</option>
                  <option value="PLATINUM VIP">PLATINUM VIP</option>
                  <option value="HOUSE FOUNDER">HOUSE FOUNDER</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="font-medium text-[#5C564F]">Loyalty Points</span>
                <input
                  type="number"
                  min={0}
                  value={userCustomForm.points}
                  onChange={(e) => setUserCustomForm((prev) => ({ ...prev, points: e.target.value }))}
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917] tabular-nums"
                />
              </label>

              <div className="sm:col-span-2 space-y-1.5">
                <label className="block space-y-1">
                  <span className="font-medium text-[#5C564F]">
                    Personal VIP Checkout Discount (%) — applied automatically in Bag &amp; Checkout
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={userCustomForm.vipDiscountPct}
                    onChange={(e) =>
                      setUserCustomForm((prev) => ({ ...prev, vipDiscountPct: e.target.value }))
                    }
                    className="w-full h-10 px-3 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917] tabular-nums"
                  />
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[0, 5, 10, 15, 25].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() =>
                        setUserCustomForm((prev) => ({ ...prev, vipDiscountPct: String(pct) }))
                      }
                      className={`h-7 px-2.5 rounded-full text-xs font-medium cursor-pointer tabular-nums ${
                        Number(userCustomForm.vipDiscountPct) === pct
                          ? 'bg-[#9A7445] text-white'
                          : 'bg-[#FAF9F7] border border-[#ECE7DF] text-[#5C564F]'
                      }`}
                    >
                      {pct === 0 ? 'None' : `${pct}% VIP`}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block space-y-1">
                <span className="font-medium text-[#5C564F]">Account Role</span>
                <select
                  value={userCustomForm.role}
                  disabled={editingUser.id === currentUser.id}
                  onChange={(e) =>
                    setUserCustomForm((prev) => ({
                      ...prev,
                      role: e.target.value as 'admin' | 'customer',
                    }))
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917] disabled:opacity-60"
                >
                  <option value="customer">Customer</option>
                  <option value="admin">Admin</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="font-medium text-[#5C564F]">Account Status</span>
                <select
                  value={userCustomForm.status}
                  disabled={editingUser.id === currentUser.id}
                  onChange={(e) =>
                    setUserCustomForm((prev) => ({
                      ...prev,
                      status: e.target.value as 'active' | 'suspended',
                    }))
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917] disabled:opacity-60"
                >
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                </select>
              </label>

              <label className="sm:col-span-2 block space-y-1">
                <span className="font-medium text-[#5C564F]">
                  Personal Greeting Message (shown in Customer Bag &amp; Order Celebration)
                </span>
                <input
                  type="text"
                  maxLength={240}
                  value={userCustomForm.customGreeting}
                  onChange={(e) =>
                    setUserCustomForm((prev) => ({ ...prev, customGreeting: e.target.value }))
                  }
                  placeholder="e.g. Thank you for being our treasured client — complimentary gift wrap included!"
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917]"
                />
              </label>

              <label className="sm:col-span-2 block space-y-1">
                <span className="font-medium text-[#5C564F]">Internal Concierge Notes (Admin Only)</span>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={userCustomForm.conciergeNotes}
                  onChange={(e) =>
                    setUserCustomForm((prev) => ({ ...prev, conciergeNotes: e.target.value }))
                  }
                  placeholder="Preferred sizing, fabric preferences, or VIP handling notes..."
                  className="w-full p-3 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-xs text-[#1C1917]"
                />
              </label>

              <label className="sm:col-span-2 inline-flex items-center gap-2 text-xs text-[#1C1917] cursor-pointer">
                <input
                  type="checkbox"
                  checked={userCustomForm.emailVerified}
                  onChange={(e) =>
                    setUserCustomForm((prev) => ({ ...prev, emailVerified: e.target.checked }))
                  }
                  className="w-4 h-4 accent-[#9A7445]"
                />
                <span>Email Address Verified</span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#EFEAE2]">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="px-4 py-2 rounded-full bg-[#FAF7F2] border border-[#E5DDD1] text-xs font-medium text-[#1C1917] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === editingUser.id}
                className="px-5 py-2 rounded-full bg-[#1C1917] text-white text-xs font-medium hover:bg-[#332E2A] disabled:opacity-50 cursor-pointer"
              >
                {busyId === editingUser.id ? 'Saving…' : 'Save User Controls'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
