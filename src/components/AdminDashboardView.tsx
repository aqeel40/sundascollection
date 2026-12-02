import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Bot,
  CheckCircle2,
  Copy,
  Cpu,
  CreditCard,
  ExternalLink,
  Eye,
  EyeOff,
  FilePlus2,
  FileText,
  FolderPlus,
  GripVertical,
  KeyRound,
  Layers,
  LayoutGrid,
  Mail,
  Package,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  ShieldAlert,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  ABAYA_KAFTAN_IMAGE,
  ACCESSORIES_IMAGE,
  BRIDAL_FESTIVE_IMAGE,
  ELECTRONICS_HEADPHONES_IMAGE,
  ELECTRONICS_SMARTWATCH_IMAGE,
  EVENING_CLUTCH_IMAGE,
  FRAGRANCE_BEAUTY_IMAGE,
  HANDBAG_IMAGE,
  HERO_BRIDAL_COUTURE_IMAGE,
  HERO_EDITORIAL_IMAGE,
  HERO_LUXURY_ABAYA_IMAGE,
  JEWELRY_STUDIO_IMAGE,
  KNIT_LOOK_IMAGE,
  MENSWEAR_IMAGE,
  SILK_DRESS_IMAGE,
  SUEDE_LOAFERS_IMAGE,
} from '../data/catalog';
import {
  DEFAULT_HERO_SLIDES,
  DEFAULT_HOME_SECTIONS,
  DEFAULT_STOREFRONT_SETTINGS,
  ORDER_STEPS,
  getCategoryImagePosition,
  slugifyText,
} from '../lib/commerce';
import { formatMoney, getCountryByCode } from '../lib/countries';
import type {
  AdminDashboardSnapshot,
  AdminUserSummary,
  CustomPage,
  EnvIntegrationItem,
  HeroSlideConfig,
  HomeSectionConfig,
  OrderRecord,
  ScreenId,
  StoreCategory,
  StorefrontSettings,
  UserProfile,
} from '../types';
import { SafeImage } from './SafeImage';

const STUDIO_IMAGE_PRESETS = [
  { label: 'Bridal Silk Campaign', url: HERO_BRIDAL_COUTURE_IMAGE },
  { label: 'Modest Kaftan Hero', url: HERO_LUXURY_ABAYA_IMAGE },
  { label: 'Editorial Blazer', url: HERO_EDITORIAL_IMAGE },
  { label: 'Electronics Headphones', url: ELECTRONICS_HEADPHONES_IMAGE },
  { label: 'Electronics Smartwatch', url: ELECTRONICS_SMARTWATCH_IMAGE },
  { label: 'Abaya & Modest', url: ABAYA_KAFTAN_IMAGE },
  { label: 'Bridal & Festive', url: BRIDAL_FESTIVE_IMAGE },
  { label: 'Jewelry & Watches', url: JEWELRY_STUDIO_IMAGE },
  { label: 'Fragrance & Beauty', url: FRAGRANCE_BEAUTY_IMAGE },
  { label: 'Silk Dress', url: SILK_DRESS_IMAGE },
  { label: 'Menswear', url: MENSWEAR_IMAGE },
  { label: 'Knitwear & Dresses', url: KNIT_LOOK_IMAGE },
  { label: 'Shoes & Loafers', url: SUEDE_LOAFERS_IMAGE },
  { label: 'Signature Handbag', url: HANDBAG_IMAGE },
  { label: 'Evening Clutch', url: EVENING_CLUTCH_IMAGE },
  { label: 'Accessories', url: ACCESSORIES_IMAGE },
];

const AI_MODEL_CATALOG = {
  text: [
    { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (Fast & Balanced Default)', billingNote: 'Standard' },
    { id: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash Lite (Ultra Low Latency)', billingNote: 'Standard' },
    { id: 'gemini-4-neon', label: 'Gemini 4 Neon (Complex Reasoning)', billingNote: 'Paid Key' },
    { id: 'gemini-4-carbon', label: 'Gemini 4 Carbon (Deep Architecture & Audits)', billingNote: 'Paid Key' },
    { id: 'gemini-4-argon', label: 'Gemini 4 Argon (High-Capability General)', billingNote: 'Paid Key' },
  ],
  image: [
    { id: 'gemini-3.1-flash-lite-image', label: 'Gemini 3.1 Flash Lite Image (Fast Studio)', billingNote: 'Paid Key' },
    { id: 'gemini-nano-banana-2.1', label: 'Nano Banana 2.1 (4K High-Fidelity Studio)', billingNote: 'Paid Key' },
    { id: 'gemini-3-pro-image', label: 'Gemini 3 Pro Image (Art Direction)', billingNote: 'Paid Key' },
  ],
  speech: [
    { id: 'gemini-3.8-flash-lite-tts', label: 'Gemini 3.8 Flash Lite TTS (Voice Concierge)', billingNote: 'Standard' },
    { id: 'gemini-3.8-flash-tts', label: 'Gemini 3.8 Flash TTS (Custom Personas)', billingNote: 'Standard' },
    { id: 'gemini-3.8-live', label: 'Gemini 3.8 Live (Real-Time Voice & Video)', billingNote: 'Standard' },
  ],
  intelligence: [
    { id: 'gemini-embedding-2', label: 'Gemini Embedding 2 (Semantic Catalog Search)', billingNote: 'Standard' },
    { id: 'gemini-decision-1', label: 'Gemini Decision 1 (Rubric & Routing Checks)', billingNote: 'Standard' },
  ],
};

interface AdminDashboardViewProps {
  currentUser: UserProfile;
  authToken: string | null;
  currencyCode: string;
  apiFetch: <T>(url: string, options?: RequestInit) => Promise<T>;
  onNavigate: (screen: ScreenId) => void;
  onOpenTokenLink: (url: string) => void;
  onStoreSettingsUpdated?: (settings: StorefrontSettings) => void;
  onCategoriesUpdated?: (categories: StoreCategory[]) => void;
  onPagesUpdated?: (pages: CustomPage[]) => void;
  onPreviewPage?: (page: CustomPage) => void;
  onToast: (message: string) => void;
}

type AdminTab =
  | 'overview'
  | 'studio'
  | 'integrations'
  | 'categories'
  | 'pages'
  | 'infrastructure'
  | 'users'
  | 'orders'
  | 'payments'
  | 'outbox';

export function AdminDashboardView({
  currentUser,
  authToken,
  currencyCode,
  apiFetch,
  onNavigate,
  onOpenTokenLink,
  onStoreSettingsUpdated,
  onCategoriesUpdated,
  onPagesUpdated,
  onPreviewPage,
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

  // Drag-and-drop Studio State
  const [dragSectionId, setDragSectionId] = useState<string | null>(null);
  const [dragSlideId, setDragSlideId] = useState<string | null>(null);
  const [dragCatId, setDragCatId] = useState<string | null>(null);
  const [slideDropTargetId, setSlideDropTargetId] = useState<string | null>(null);
  const [slideUploadingId, setSlideUploadingId] = useState<string | null>(null);
  const [reorderingCats, setReorderingCats] = useState(false);

  // AI Hub & API Setup State
  const [envFilter, setEnvFilter] = useState<'All' | EnvIntegrationItem['category']>('All');
  const [aiPrompt, setAiPrompt] = useState(
    'Write a crisp 2-sentence luxury product story for our new Atelier ANC Wireless Headphones in brushed silver.'
  );
  const [aiTestModel, setAiTestModel] = useState('gemini-4-hydrogen');
  const [aiRunning, setAiRunning] = useState(false);
  const [aiResult, setAiResult] = useState<{
    model: string;
    kind: 'text' | 'embedding' | 'image';
    text: string;
    imageDataUrl?: string;
  } | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  // Category CRUD Form State
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catFormOpen, setCatFormOpen] = useState(false);
  const [catSaving, setCatSaving] = useState(false);
  const [catUploading, setCatUploading] = useState(false);
  const [catForm, setCatForm] = useState({
    name: '',
    filterKey: '',
    ctaLabel: 'Shop Now',
    sortOrder: '14',
    description: '',
    image: ABAYA_KAFTAN_IMAGE,
    showOnHome: true,
  });

  // Custom Page Builder Form State
  const [editingPageId, setEditingPageId] = useState<string | null>(null);
  const [pageFormOpen, setPageFormOpen] = useState(false);
  const [pageSaving, setPageSaving] = useState(false);
  const [pageUploading, setPageUploading] = useState(false);
  const [pageForm, setPageForm] = useState({
    title: '',
    slug: '',
    subtitle: '',
    heroImage: BRIDAL_FESTIVE_IMAGE,
    body: '',
    ctaLabel: 'Explore Collection',
    ctaCategory: 'Women',
    showInNav: true,
    published: true,
  });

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
      if (Array.isArray(data.categories)) {
        onCategoriesUpdated?.(data.categories);
      }
      if (Array.isArray(data.pages)) {
        onPagesUpdated?.(data.pages);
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

  const saveStorefrontPatch = async (
    patch: Partial<StorefrontSettings>,
    successMsg: string
  ) => {
    setSavingInfra(true);
    try {
      const nextPayload = { ...infraForm, ...patch };
      const res = await apiFetch<{ settings: StorefrontSettings; snapshot: AdminDashboardSnapshot }>(
        '/api/admin/infrastructure',
        {
          method: 'PATCH',
          body: JSON.stringify(nextPayload),
        }
      );
      setSnapshot(res.snapshot);
      setInfraForm(res.settings);
      onStoreSettingsUpdated?.(res.settings);
      onToast(successMsg);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to save storefront changes.');
    } finally {
      setSavingInfra(false);
    }
  };

  const handleSaveInfrastructure = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveStorefrontPatch(infraForm, 'Storefront infrastructure settings saved');
  };

  const moveItem = <T,>(arr: T[], fromIdx: number, toIdx: number): T[] => {
    if (fromIdx < 0 || toIdx < 0 || fromIdx >= arr.length || toIdx >= arr.length || fromIdx === toIdx) {
      return arr;
    }
    const copy = [...arr];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    return copy;
  };

  const reorderHomeSections = (sourceId: string, targetId: string) => {
    setInfraForm((prev) => {
      const fromIdx = prev.homeSections.findIndex((s) => s.id === sourceId);
      const toIdx = prev.homeSections.findIndex((s) => s.id === targetId);
      return { ...prev, homeSections: moveItem(prev.homeSections, fromIdx, toIdx) };
    });
  };

  const reorderHeroSlides = (sourceId: string, targetId: string) => {
    setInfraForm((prev) => {
      const fromIdx = prev.heroSlides.findIndex((s) => s.id === sourceId);
      const toIdx = prev.heroSlides.findIndex((s) => s.id === targetId);
      return { ...prev, heroSlides: moveItem(prev.heroSlides, fromIdx, toIdx) };
    });
  };

  const updateHeroSlideField = (
    slideId: string,
    updates: Partial<HeroSlideConfig>
  ) => {
    setInfraForm((prev) => ({
      ...prev,
      heroSlides: prev.heroSlides.map((s) => (s.id === slideId ? { ...s, ...updates } : s)),
    }));
  };

  const handleSlideImageUpload = async (slideId: string, file: File) => {
    setSlideUploadingId(slideId);
    try {
      const url = await uploadAdminAsset(file);
      updateHeroSlideField(slideId, { image: url });
      onToast('Hero slide image uploaded');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to upload slide image.');
    } finally {
      setSlideUploadingId(null);
      setSlideDropTargetId(null);
    }
  };

  const handleReorderCategories = async (orderedIds: string[]) => {
    setReorderingCats(true);
    try {
      const res = await apiFetch<{ categories: StoreCategory[]; snapshot: AdminDashboardSnapshot }>(
        '/api/admin/categories/reorder',
        {
          method: 'PATCH',
          body: JSON.stringify({ orderedIds }),
        }
      );
      setSnapshot(res.snapshot);
      onCategoriesUpdated?.(res.categories);
      onToast('Home & Discover category order saved');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to reorder categories.');
    } finally {
      setReorderingCats(false);
    }
  };

  const handleRunAiGeneration = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiError(null);
    setAiResult(null);
    setAiRunning(true);
    try {
      const res = await apiFetch<{
        model: string;
        kind: 'text' | 'embedding' | 'image';
        text: string;
        imageDataUrl?: string;
      }>('/api/admin/ai/generate', {
        method: 'POST',
        body: JSON.stringify({
          model: aiTestModel,
          prompt: aiPrompt,
          systemInstruction: infraForm.aiConfig.systemPrompt,
        }),
      });
      setAiResult(res);
      onToast(`Generated with ${res.model}`);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI generation failed.');
    } finally {
      setAiRunning(false);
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

  const uploadAdminAsset = async (file: File): Promise<string> => {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      throw new Error('Please choose a PNG, JPG, or WEBP image.');
    }
    if (file.size > 4 * 1024 * 1024) {
      throw new Error('Image must be smaller than 4 MB.');
    }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read selected file.'));
      reader.readAsDataURL(file);
    });
    const res = await apiFetch<{ url: string }>('/api/uploads/product-image', {
      method: 'POST',
      body: JSON.stringify({ dataUrl }),
    });
    return res.url;
  };

  const openCreateCategory = () => {
    setEditingCatId(null);
    setCatForm({
      name: '',
      filterKey: '',
      ctaLabel: 'Shop Now',
      sortOrder: String((snapshot?.categories.length || 12) + 1),
      description: '',
      image: ABAYA_KAFTAN_IMAGE,
      showOnHome: true,
    });
    setCatFormOpen(true);
  };

  const openEditCategory = (cat: StoreCategory) => {
    setEditingCatId(cat.id);
    setCatForm({
      name: cat.name,
      filterKey: cat.filterKey,
      ctaLabel: cat.ctaLabel,
      sortOrder: String(cat.sortOrder),
      description: cat.description,
      image: cat.image,
      showOnHome: cat.showOnHome,
    });
    setCatFormOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catForm.name.trim() || catForm.name.trim().length < 2) {
      onToast('Category name must be at least 2 characters.');
      return;
    }
    setCatSaving(true);
    try {
      const payload = {
        name: catForm.name.trim(),
        filterKey: catForm.filterKey.trim() || catForm.name.trim(),
        ctaLabel: catForm.ctaLabel.trim() || `Shop ${catForm.name.trim()}`,
        sortOrder: Number(catForm.sortOrder) || 15,
        description: catForm.description.trim() || 'Curated collection for your seasonal wardrobe.',
        image: catForm.image,
        showOnHome: catForm.showOnHome,
      };
      const res = editingCatId
        ? await apiFetch<{ categories: StoreCategory[]; snapshot: AdminDashboardSnapshot }>(
            `/api/admin/categories/${editingCatId}`,
            { method: 'PATCH', body: JSON.stringify(payload) }
          )
        : await apiFetch<{ categories: StoreCategory[]; snapshot: AdminDashboardSnapshot }>(
            '/api/admin/categories',
            { method: 'POST', body: JSON.stringify(payload) }
          );
      setSnapshot(res.snapshot);
      onCategoriesUpdated?.(res.categories);
      setCatFormOpen(false);
      setEditingCatId(null);
      onToast(editingCatId ? 'Category updated' : 'New category added to storefront');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to save category.');
    } finally {
      setCatSaving(false);
    }
  };

  const handleToggleCategoryHome = async (cat: StoreCategory) => {
    setBusyId(cat.id);
    try {
      const res = await apiFetch<{ categories: StoreCategory[]; snapshot: AdminDashboardSnapshot }>(
        `/api/admin/categories/${cat.id}`,
        { method: 'PATCH', body: JSON.stringify({ showOnHome: !cat.showOnHome }) }
      );
      setSnapshot(res.snapshot);
      onCategoriesUpdated?.(res.categories);
      onToast(
        !cat.showOnHome
          ? `"${cat.name}" is now visible in Home Category Box`
          : `"${cat.name}" hidden from Home Category Box`
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to update category.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteCategory = async (cat: StoreCategory) => {
    setBusyId(`del_cat_${cat.id}`);
    try {
      const res = await apiFetch<{ categories: StoreCategory[]; snapshot: AdminDashboardSnapshot }>(
        `/api/admin/categories/${cat.id}`,
        { method: 'DELETE' }
      );
      setSnapshot(res.snapshot);
      onCategoriesUpdated?.(res.categories);
      onToast(`Removed category "${cat.name}"`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to delete category.');
    } finally {
      setBusyId(null);
    }
  };

  const openCreatePage = () => {
    setEditingPageId(null);
    setPageForm({
      title: '',
      slug: '',
      subtitle: '',
      heroImage: BRIDAL_FESTIVE_IMAGE,
      body: '',
      ctaLabel: 'Explore Collection',
      ctaCategory: snapshot?.categories[0]?.filterKey || 'Women',
      showInNav: true,
      published: true,
    });
    setPageFormOpen(true);
  };

  const openEditPage = (pg: CustomPage) => {
    setEditingPageId(pg.id);
    setPageForm({
      title: pg.title,
      slug: pg.slug,
      subtitle: pg.subtitle,
      heroImage: pg.heroImage || HERO_EDITORIAL_IMAGE,
      body: pg.body,
      ctaLabel: pg.ctaLabel || '',
      ctaCategory: pg.ctaCategory || 'Women',
      showInNav: pg.showInNav,
      published: pg.published,
    });
    setPageFormOpen(true);
  };

  const handleSavePage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pageForm.title.trim() || pageForm.title.trim().length < 2) {
      onToast('Page title must be at least 2 characters.');
      return;
    }
    setPageSaving(true);
    try {
      const payload = {
        title: pageForm.title.trim(),
        slug: pageForm.slug.trim() || slugifyText(pageForm.title),
        subtitle: pageForm.subtitle.trim(),
        heroImage: pageForm.heroImage || null,
        body: pageForm.body.trim() || 'Curated luxury pieces from Sundas Collection .com.',
        ctaLabel: pageForm.ctaLabel.trim() || null,
        ctaCategory: pageForm.ctaCategory.trim() || null,
        showInNav: pageForm.showInNav,
        published: pageForm.published,
      };
      const res = editingPageId
        ? await apiFetch<{ pages: CustomPage[]; snapshot: AdminDashboardSnapshot }>(
            `/api/admin/pages/${editingPageId}`,
            { method: 'PATCH', body: JSON.stringify(payload) }
          )
        : await apiFetch<{ pages: CustomPage[]; snapshot: AdminDashboardSnapshot }>(
            '/api/admin/pages',
            { method: 'POST', body: JSON.stringify(payload) }
          );
      setSnapshot(res.snapshot);
      onPagesUpdated?.(res.pages);
      setPageFormOpen(false);
      setEditingPageId(null);
      onToast(editingPageId ? 'Custom page updated' : 'New page published to storefront');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to save page.');
    } finally {
      setPageSaving(false);
    }
  };

  const handleTogglePagePublish = async (pg: CustomPage) => {
    setBusyId(pg.id);
    try {
      const res = await apiFetch<{ pages: CustomPage[]; snapshot: AdminDashboardSnapshot }>(
        `/api/admin/pages/${pg.id}`,
        { method: 'PATCH', body: JSON.stringify({ published: !pg.published }) }
      );
      setSnapshot(res.snapshot);
      onPagesUpdated?.(res.pages);
      onToast(!pg.published ? `Published "${pg.title}"` : `Moved "${pg.title}" to Draft`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to update page status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeletePage = async (pg: CustomPage) => {
    setBusyId(`del_page_${pg.id}`);
    try {
      const res = await apiFetch<{ pages: CustomPage[]; snapshot: AdminDashboardSnapshot }>(
        `/api/admin/pages/${pg.id}`,
        { method: 'DELETE' }
      );
      setSnapshot(res.snapshot);
      onPagesUpdated?.(res.pages);
      onToast(`Deleted page "${pg.title}"`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to delete page.');
    } finally {
      setBusyId(null);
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
          { id: 'studio' as const, label: 'Site & Hero Studio', icon: Layers },
          { id: 'integrations' as const, label: 'AI & API Setup', icon: Bot },
          { id: 'categories' as const, label: `Categories (${snapshot.categories.length})`, icon: LayoutGrid },
          { id: 'pages' as const, label: `Pages (${snapshot.pages.length})`, icon: FileText },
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
                  name: 'Gemini AI Models (@google/genai)',
                  ok: Boolean(snapshot.systemStatus.geminiConfigured),
                  fallback: 'Add GEMINI_API_KEY in Settings > Secrets',
                },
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
            <button
              type="button"
              onClick={() => setTab('integrations')}
              className="w-full h-10 rounded-full bg-[#FAF7F2] border border-[#E5D7C3] text-xs font-semibold text-[#1C1917] hover:border-[#9A7445] cursor-pointer"
            >
              Open AI Models &amp; Secrets Directory →
            </button>
          </aside>
        </div>
      )}

      {/* TAB: Drag-and-Drop Site & Hero Studio */}
      {tab === 'studio' && (
        <section className="space-y-6">
          {/* Header Banner */}
          <div className="bg-white rounded-3xl border border-[#ECE7DF] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 max-w-2xl">
              <p className="text-[11px] font-semibold tracking-[0.2em] text-[#9A7445] uppercase">
                DRAG &amp; DROP VISUAL STOREFRONT BUILDER
              </p>
              <h2 className="font-sans text-xl sm:text-2xl font-bold tracking-tight text-[#1C1917]">
                Site Sections, Hero Slideshow &amp; Category Order
              </h2>
              <p className="text-xs sm:text-[13px] text-[#57534E]">
                Drag any section, Hero slide, or category to reorder it. Drop PNG/JPG/WEBP images directly onto Hero slide previews to replace photography, then click Save Live Changes.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setInfraForm((prev) => ({
                    ...prev,
                    homeSections: DEFAULT_HOME_SECTIONS,
                    heroSlides: DEFAULT_HERO_SLIDES,
                  }))
                }
                className="h-10 px-4 rounded-full bg-[#FAF7F2] border border-[#E5DDD1] text-xs font-medium text-[#1C1917] hover:border-[#9A7445] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Defaults</span>
              </button>
              <button
                type="button"
                disabled={savingInfra}
                onClick={() =>
                  saveStorefrontPatch(
                    { homeSections: infraForm.homeSections, heroSlides: infraForm.heroSlides },
                    'Live Home layout & Hero slideshow updated'
                  )
                }
                className="h-10 px-5 rounded-full bg-[#1C1917] text-white text-xs font-medium hover:bg-[#332E2A] disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#D4B07A]" />
                <span>{savingInfra ? 'Saving Live…' : 'Save Live Layout & Hero'}</span>
              </button>
            </div>
          </div>

          {/* 1. Drag-and-Drop Home Sections Order & Show/Hide */}
          <div className="bg-white rounded-3xl border border-[#ECE7DF] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-sans text-lg font-bold tracking-tight text-[#1C1917]">
                  1. Home Screen Sections (Drag &amp; Drop Order)
                </h3>
                <p className="text-xs text-[#57534E]">
                  Drag rows to reorder how sections stack on the Home screen, or toggle visibility.
                </p>
              </div>
              <span className="text-xs font-medium text-[#8C6435]">
                {infraForm.homeSections.filter((s) => s.visible).length} of {infraForm.homeSections.length} active
              </span>
            </div>

            <div className="space-y-2.5">
              {infraForm.homeSections.map((sec: HomeSectionConfig, idx: number) => (
                <div
                  key={sec.id}
                  draggable
                  onDragStart={() => setDragSectionId(sec.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragSectionId && dragSectionId !== sec.id) {
                      reorderHomeSections(dragSectionId, sec.id);
                    }
                    setDragSectionId(null);
                  }}
                  onDragEnd={() => setDragSectionId(null)}
                  className={`p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-3 transition-colors cursor-grab active:cursor-grabbing ${
                    dragSectionId === sec.id
                      ? 'border-[#9A7445] bg-[#FAF5EE]'
                      : 'border-[#ECE7DF] bg-[#FAF9F7]/70 hover:border-[#D5C9B6]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <GripVertical className="w-4 h-4 text-[#9A7445] shrink-0" />
                    <span className="w-6 h-6 rounded-full bg-white border border-[#E5DDD1] text-[11px] font-semibold text-[#1C1917] flex items-center justify-center tabular-nums">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1C1917]">{sec.label}</p>
                      <p className="text-[11px] font-mono text-[#6B655E]">section:{sec.id}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      aria-label={`Move ${sec.label} up`}
                      onClick={() =>
                        setInfraForm((prev) => ({
                          ...prev,
                          homeSections: moveItem(prev.homeSections, idx, idx - 1),
                        }))
                      }
                      className="w-8 h-8 rounded-full bg-white border border-[#ECE7DF] flex items-center justify-center text-[#1C1917] disabled:opacity-40 hover:border-[#9A7445] cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === infraForm.homeSections.length - 1}
                      aria-label={`Move ${sec.label} down`}
                      onClick={() =>
                        setInfraForm((prev) => ({
                          ...prev,
                          homeSections: moveItem(prev.homeSections, idx, idx + 1),
                        }))
                      }
                      className="w-8 h-8 rounded-full bg-white border border-[#ECE7DF] flex items-center justify-center text-[#1C1917] disabled:opacity-40 hover:border-[#9A7445] cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setInfraForm((prev) => ({
                          ...prev,
                          homeSections: prev.homeSections.map((item) =>
                            item.id === sec.id ? { ...item, visible: !item.visible } : item
                          ),
                        }))
                      }
                      className={`h-8 px-3 rounded-full text-xs font-medium inline-flex items-center gap-1.5 border cursor-pointer ${
                        sec.visible
                          ? 'bg-[#F3F8F1] border-[#CBE0C3] text-[#2E6225]'
                          : 'bg-white border-[#ECE7DF] text-[#78716C]'
                      }`}
                    >
                      {sec.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      <span>{sec.visible ? 'Visible' : 'Hidden'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Drag-and-Drop Hero Slideshow Editor + Image File Dropzone */}
          <div className="bg-white rounded-3xl border border-[#ECE7DF] p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-sans text-lg font-bold tracking-tight text-[#1C1917]">
                  2. Hero Campaign Slides (Drag Slides &amp; Drop New Images)
                </h3>
                <p className="text-xs text-[#57534E]">
                  Drag slide cards to change slideshow sequence, or drag &amp; drop a PNG/JPG/WEBP image directly onto any preview card.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setInfraForm((prev) => ({
                    ...prev,
                    heroSlides: [
                      ...prev.heroSlides,
                      {
                        id: `slide_${Date.now().toString(36)}`,
                        kicker: 'LIMITED CAPSULE',
                        title: 'New Season Signature Drop',
                        subtitle: 'Crafted pieces designed for everyday poise and modern minimalism.',
                        cta: 'Explore Collection',
                        image: ELECTRONICS_HEADPHONES_IMAGE,
                        objectPosition: '50% 50%',
                        filter: 'All',
                      },
                    ],
                  }))
                }
                className="h-9 px-4 rounded-full bg-[#FAF7F2] border border-[#9A7445] text-xs font-semibold text-[#1C1917] hover:bg-[#F3ECE1] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#9A7445]" />
                <span>Add Hero Slide</span>
              </button>
            </div>

            <div className="space-y-4">
              {infraForm.heroSlides.map((slide, idx) => (
                <article
                  key={slide.id}
                  draggable
                  onDragStart={() => setDragSlideId(slide.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragSlideId && dragSlideId !== slide.id) {
                      reorderHeroSlides(dragSlideId, slide.id);
                    }
                    setDragSlideId(null);
                  }}
                  onDragEnd={() => setDragSlideId(null)}
                  className={`p-4 sm:p-5 rounded-2xl border transition-colors ${
                    dragSlideId === slide.id
                      ? 'border-[#9A7445] bg-[#FAF5EE]'
                      : 'border-[#ECE7DF] bg-[#FAF9F7]/60'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-[#ECE7DF]">
                    <div className="flex items-center gap-2 cursor-grab active:cursor-grabbing">
                      <GripVertical className="w-4 h-4 text-[#9A7445]" />
                      <span className="text-xs font-bold text-[#1C1917] tabular-nums">
                        Hero Slide #{idx + 1}
                      </span>
                      <span className="text-xs text-[#6B655E] truncate max-w-[200px]">
                        — {slide.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        aria-label={`Move slide ${idx + 1} earlier`}
                        onClick={() =>
                          setInfraForm((prev) => ({
                            ...prev,
                            heroSlides: moveItem(prev.heroSlides, idx, idx - 1),
                          }))
                        }
                        className="w-8 h-8 rounded-full bg-white border border-[#ECE7DF] flex items-center justify-center disabled:opacity-40 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === infraForm.heroSlides.length - 1}
                        aria-label={`Move slide ${idx + 1} later`}
                        onClick={() =>
                          setInfraForm((prev) => ({
                            ...prev,
                            heroSlides: moveItem(prev.heroSlides, idx, idx + 1),
                          }))
                        }
                        className="w-8 h-8 rounded-full bg-white border border-[#ECE7DF] flex items-center justify-center disabled:opacity-40 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      {infraForm.heroSlides.length > 1 && (
                        <button
                          type="button"
                          aria-label={`Remove slide ${slide.title}`}
                          onClick={() =>
                            setInfraForm((prev) => ({
                              ...prev,
                              heroSlides: prev.heroSlides.filter((s) => s.id !== slide.id),
                            }))
                          }
                          className="w-8 h-8 rounded-full bg-white border border-[#E8C4BA] text-[#A34232] flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    {/* Image Drag-and-Drop Dropzone */}
                    <div className="lg:col-span-5 space-y-2.5">
                      <div
                        onDragOver={(e) => {
                          if (e.dataTransfer.types.includes('Files')) {
                            e.preventDefault();
                            setSlideDropTargetId(slide.id);
                          }
                        }}
                        onDragLeave={() => setSlideDropTargetId(null)}
                        onDrop={async (e) => {
                          const file = e.dataTransfer.files?.[0];
                          if (!file) return;
                          e.preventDefault();
                          e.stopPropagation();
                          await handleSlideImageUpload(slide.id, file);
                        }}
                        className={`relative aspect-[16/10] rounded-2xl overflow-hidden bg-white border-2 border-dashed transition-colors ${
                          slideDropTargetId === slide.id
                            ? 'border-[#9A7445] ring-2 ring-[#9A7445]/30'
                            : 'border-[#D8CFC2]'
                        }`}
                      >
                        <SafeImage
                          src={slide.image}
                          alt={slide.title}
                          objectPosition={slide.objectPosition || getCategoryImagePosition(slide.image)}
                          className="w-full h-full object-cover"
                        />
                        {slideUploadingId === slide.id && (
                          <div className="absolute inset-0 bg-black/55 text-white text-xs font-medium flex items-center justify-center">
                            Uploading slide photo…
                          </div>
                        )}
                        <div className="absolute bottom-2 left-2 right-2 px-2.5 py-1.5 rounded-xl bg-black/60 text-white text-[11px] flex items-center justify-between gap-2 backdrop-blur-xs">
                          <span>Drag &amp; drop image here</span>
                          <label className="font-semibold text-[#E2C28F] hover:underline cursor-pointer shrink-0">
                            Browse
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (file) await handleSlideImageUpload(slide.id, file);
                              }}
                            />
                          </label>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                        {STUDIO_IMAGE_PRESETS.slice(0, 8).map((preset) => (
                          <button
                            key={preset.url}
                            type="button"
                            title={preset.label}
                            onClick={() => updateHeroSlideField(slide.id, { image: preset.url })}
                            className={`w-10 h-10 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                              slide.image === preset.url ? 'border-[#9A7445]' : 'border-[#ECE7DF]'
                            }`}
                          >
                            <SafeImage src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Slide Copy & Destination Fields */}
                    <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <label className="block space-y-1">
                        <span className="font-medium text-[#5C564F]">Campaign Kicker</span>
                        <input
                          type="text"
                          value={slide.kicker}
                          onChange={(e) => updateHeroSlideField(slide.id, { kicker: e.target.value })}
                          className="w-full h-9 px-3 rounded-xl bg-white border border-[#E5DDD1] text-xs text-[#1C1917]"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="font-medium text-[#5C564F]">Target Category Filter</span>
                        <select
                          value={slide.filter}
                          onChange={(e) => updateHeroSlideField(slide.id, { filter: e.target.value })}
                          className="w-full h-9 px-3 rounded-xl bg-white border border-[#E5DDD1] text-xs text-[#1C1917]"
                        >
                          <option value="All">All Products</option>
                          {snapshot.categories.map((cat) => (
                            <option key={cat.id} value={cat.filterKey || cat.name}>
                              {cat.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="sm:col-span-2 block space-y-1">
                        <span className="font-medium text-[#5C564F]">Hero Headline</span>
                        <input
                          type="text"
                          value={slide.title}
                          onChange={(e) => updateHeroSlideField(slide.id, { title: e.target.value })}
                          className="w-full h-9 px-3 rounded-xl bg-white border border-[#E5DDD1] text-sm font-medium text-[#1C1917]"
                        />
                      </label>
                      <label className="sm:col-span-2 block space-y-1">
                        <span className="font-medium text-[#5C564F]">Subtitle</span>
                        <input
                          type="text"
                          value={slide.subtitle}
                          onChange={(e) => updateHeroSlideField(slide.id, { subtitle: e.target.value })}
                          className="w-full h-9 px-3 rounded-xl bg-white border border-[#E5DDD1] text-xs text-[#1C1917]"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="font-medium text-[#5C564F]">CTA Button Text</span>
                        <input
                          type="text"
                          value={slide.cta}
                          onChange={(e) => updateHeroSlideField(slide.id, { cta: e.target.value })}
                          className="w-full h-9 px-3 rounded-xl bg-white border border-[#E5DDD1] text-xs text-[#1C1917]"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="font-medium text-[#5C564F]">Image Focus Position</span>
                        <select
                          value={slide.objectPosition || '50% 25%'}
                          onChange={(e) =>
                            updateHeroSlideField(slide.id, { objectPosition: e.target.value })
                          }
                          className="w-full h-9 px-3 rounded-xl bg-white border border-[#E5DDD1] text-xs text-[#1C1917]"
                        >
                          <option value="50% 10%">Top Portrait (10%)</option>
                          <option value="50% 16%">Editorial Upper (16%)</option>
                          <option value="50% 25%">Balanced Upper (25%)</option>
                          <option value="50% 50%">Center Studio (50%)</option>
                        </select>
                      </label>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>

          {/* 3. Drag-and-Drop Circular Categories Order */}
          <div className="bg-white rounded-3xl border border-[#ECE7DF] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-sans text-lg font-bold tracking-tight text-[#1C1917]">
                  3. Circular Categories Sequence (Drag &amp; Drop)
                </h3>
                <p className="text-xs text-[#57534E]">
                  Drag circular category cards to reorder how Electronics, Bridal, Women, and all departments appear on Home.
                </p>
              </div>
              {reorderingCats && (
                <span className="text-xs font-medium text-[#9A7445]">Saving order…</span>
              )}
            </div>

            <div className="flex flex-wrap gap-3">
              {snapshot.categories.map((cat, idx) => (
                <div
                  key={cat.id}
                  draggable
                  onDragStart={() => setDragCatId(cat.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragCatId && dragCatId !== cat.id) {
                      const ids = snapshot.categories.map((c) => c.id);
                      const from = ids.indexOf(dragCatId);
                      const to = ids.indexOf(cat.id);
                      const nextOrder = moveItem(ids, from, to);
                      handleReorderCategories(nextOrder);
                    }
                    setDragCatId(null);
                  }}
                  onDragEnd={() => setDragCatId(null)}
                  className={`p-3 rounded-2xl border flex items-center gap-2.5 cursor-grab active:cursor-grabbing ${
                    dragCatId === cat.id
                      ? 'border-[#9A7445] bg-[#FAF5EE]'
                      : 'border-[#ECE7DF] bg-[#FAF9F7] hover:border-[#D5C9B6]'
                  }`}
                >
                  <GripVertical className="w-3.5 h-3.5 text-[#9A7445] shrink-0" />
                  <div className="w-9 h-9 rounded-full overflow-hidden border border-[#E5DDD1] shrink-0">
                    <SafeImage
                      src={cat.image}
                      alt={cat.name}
                      objectPosition={getCategoryImagePosition(cat.image)}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#1C1917] whitespace-nowrap">{cat.name}</p>
                    <p className="text-[10px] text-[#6B655E] tabular-nums">#{idx + 1}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* TAB: AI Models Integration & API Keys / Auth Directory */}
      {tab === 'integrations' && (
        <section className="space-y-6">
          {/* Part A: Gemini AI Models Integration Workbench */}
          <div className="bg-white rounded-3xl border border-[#ECE7DF] p-5 sm:p-7 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFEAE2] pb-4">
              <div className="space-y-1 max-w-2xl">
                <p className="text-[11px] font-semibold tracking-[0.2em] text-[#9A7445] uppercase">
                  ALL AI MODELS INTEGRATION (@GOOGLE/GENAI SERVER HUB)
                </p>
                <h2 className="font-sans text-xl sm:text-2xl font-bold tracking-tight text-[#1C1917]">
                  Gemini AI Model Routing &amp; Live Generation
                </h2>
                <p className="text-xs sm:text-[13px] text-[#57534E]">
                  Configure active Text, Reasoning, Image, Speech, and Embedding models for your storefront. All SDK requests execute strictly on the server using GEMINI_API_KEY from AI Studio Settings &gt; Secrets.
                </p>
              </div>
              <button
                type="button"
                disabled={savingInfra}
                onClick={() =>
                  saveStorefrontPatch(
                    { aiConfig: infraForm.aiConfig },
                    'AI model routing preferences saved'
                  )
                }
                className="h-10 px-5 rounded-full bg-[#1C1917] text-white text-xs font-medium hover:bg-[#332E2A] disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
              >
                <Cpu className="w-3.5 h-3.5 text-[#D4B07A]" />
                <span>{savingInfra ? 'Saving AI Config…' : 'Save AI Model Settings'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <label className="block space-y-1.5">
                <span className="font-semibold text-[#1C1917]">Active Text &amp; Reasoning Model</span>
                <select
                  value={infraForm.aiConfig.activeTextModel}
                  onChange={(e) =>
                    setInfraForm((prev) => ({
                      ...prev,
                      aiConfig: { ...prev.aiConfig, activeTextModel: e.target.value },
                    }))
                  }
                  className="w-full h-11 px-3 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917]"
                >
                  {AI_MODEL_CATALOG.text.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label} · [{m.billingNote}]
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="font-semibold text-[#1C1917]">Active Image Studio Model</span>
                <select
                  value={infraForm.aiConfig.activeImageModel}
                  onChange={(e) =>
                    setInfraForm((prev) => ({
                      ...prev,
                      aiConfig: { ...prev.aiConfig, activeImageModel: e.target.value },
                    }))
                  }
                  className="w-full h-11 px-3 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917]"
                >
                  {AI_MODEL_CATALOG.image.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label} · [{m.billingNote}]
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="font-semibold text-[#1C1917]">Active Speech &amp; Live Audio Model</span>
                <select
                  value={infraForm.aiConfig.activeSpeechModel}
                  onChange={(e) =>
                    setInfraForm((prev) => ({
                      ...prev,
                      aiConfig: { ...prev.aiConfig, activeSpeechModel: e.target.value },
                    }))
                  }
                  className="w-full h-11 px-3 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917]"
                >
                  {AI_MODEL_CATALOG.speech.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label} · [{m.billingNote}]
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="font-semibold text-[#1C1917]">Active Embedding &amp; Classification Model</span>
                <select
                  value={infraForm.aiConfig.activeEmbeddingModel}
                  onChange={(e) =>
                    setInfraForm((prev) => ({
                      ...prev,
                      aiConfig: { ...prev.aiConfig, activeEmbeddingModel: e.target.value },
                    }))
                  }
                  className="w-full h-11 px-3 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917]"
                >
                  {AI_MODEL_CATALOG.intelligence.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label} · [{m.billingNote}]
                    </option>
                  ))}
                </select>
              </label>

              <label className="md:col-span-2 block space-y-1.5">
                <span className="font-semibold text-[#1C1917]">Brand System Prompt / Merchandising Voice</span>
                <textarea
                  rows={2}
                  maxLength={600}
                  value={infraForm.aiConfig.systemPrompt}
                  onChange={(e) =>
                    setInfraForm((prev) => ({
                      ...prev,
                      aiConfig: { ...prev.aiConfig, systemPrompt: e.target.value },
                    }))
                  }
                  className="w-full p-3.5 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917]"
                />
              </label>
            </div>

            {/* Live Server AI Generation Workbench */}
            <form
              onSubmit={handleRunAiGeneration}
              className="p-4 sm:p-5 rounded-2xl bg-[#FAF9F7] border border-[#E5D7C3] space-y-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#1C1917] uppercase tracking-wider inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#9A7445]" />
                  <span>Test Server AI Model Output</span>
                </p>
                <span
                  className={`text-xs font-semibold ${
                    snapshot.systemStatus.geminiConfigured ? 'text-[#2E6225]' : 'text-[#8C6435]'
                  }`}
                >
                  {snapshot.systemStatus.geminiConfigured
                    ? 'GEMINI_API_KEY Active on Server'
                    : 'Add GEMINI_API_KEY in AI Studio → Settings > Secrets'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <select
                  value={aiTestModel}
                  onChange={(e) => setAiTestModel(e.target.value)}
                  aria-label="Choose AI model to test"
                  className="md:col-span-4 h-10 px-3 rounded-xl bg-white border border-[#E5DDD1] text-xs font-medium text-[#1C1917]"
                >
                  {[
                    ...AI_MODEL_CATALOG.text,
                    ...AI_MODEL_CATALOG.intelligence,
                    ...AI_MODEL_CATALOG.image,
                  ].map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.id} ({m.billingNote})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="Enter a product copy, category bio, or campaign headline prompt..."
                  className="md:col-span-6 h-10 px-3.5 rounded-xl bg-white border border-[#E5DDD1] text-sm text-[#1C1917]"
                />
                <button
                  type="submit"
                  disabled={aiRunning}
                  className="md:col-span-2 h-10 px-4 rounded-xl bg-[#1C1917] text-white text-xs font-medium hover:bg-[#332E2A] disabled:opacity-50 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 text-[#D4B07A]" />
                  <span>{aiRunning ? 'Running…' : 'Run Model'}</span>
                </button>
              </div>

              {aiError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-[#FDF2F0] border border-[#E9C4BC] text-xs text-[#8C3325]"
                >
                  {aiError}
                </div>
              )}

              {aiResult && (
                <div className="p-4 rounded-xl bg-white border border-[#ECE7DF] space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#8C6435]">
                    <span>Response from {aiResult.model}</span>
                    <button
                      type="button"
                      onClick={() => handleCopyActionUrl(aiResult.text)}
                      className="inline-flex items-center gap-1 text-[#1C1917] hover:text-[#9A7445] cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </button>
                  </div>
                  {aiResult.imageDataUrl && (
                    <img
                      src={aiResult.imageDataUrl}
                      alt="Generated studio preview"
                      className="w-48 h-48 object-cover rounded-xl border border-[#ECE7DF]"
                    />
                  )}
                  <p className="text-sm text-[#1C1917] whitespace-pre-wrap leading-relaxed">
                    {aiResult.text}
                  </p>
                </div>
              )}
            </form>
          </div>

          {/* Part B: Complete API Keys & Authentication IDs Directory */}
          <div className="bg-white rounded-3xl border border-[#ECE7DF] p-5 sm:p-7 space-y-5">
            <div className="space-y-1.5 border-b border-[#EFEAE2] pb-4">
              <p className="text-[11px] font-semibold tracking-[0.2em] text-[#9A7445] uppercase">
                API KEYS &amp; AUTHENTICATION IDS DIRECTORY
              </p>
              <h2 className="font-sans text-xl sm:text-2xl font-bold tracking-tight text-[#1C1917]">
                Where Every API Key, OAuth Client ID &amp; Callback Goes
              </h2>
              <p className="text-xs sm:text-[13px] text-[#57534E]">
                All secret keys and OAuth client credentials belong in <strong>AI Studio → Settings &gt; Secrets</strong> (or server <code>.env</code>) so credentials remain safely server-side and never leak into browser bundles.
              </p>
            </div>

            {/* Quick Copy OAuth Callback URIs */}
            {snapshot.systemStatus.callbackUrls && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-[#FAF9F7] border border-[#ECE7DF] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#1C1917]">Google OAuth Redirect URI</p>
                    <p className="font-mono text-[11px] text-[#57534E] truncate">
                      {snapshot.systemStatus.callbackUrls.google}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyActionUrl(snapshot.systemStatus.callbackUrls!.google)}
                    className="h-8 px-3 rounded-full bg-white border border-[#ECE7DF] text-xs font-medium hover:border-[#9A7445] inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copy URI</span>
                  </button>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#FAF9F7] border border-[#ECE7DF] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#1C1917]">Apple Sign-In Return URL</p>
                    <p className="font-mono text-[11px] text-[#57534E] truncate">
                      {snapshot.systemStatus.callbackUrls.apple}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyActionUrl(snapshot.systemStatus.callbackUrls!.apple)}
                    className="h-8 px-3 rounded-full bg-white border border-[#ECE7DF] text-xs font-medium hover:border-[#9A7445] inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copy URI</span>
                  </button>
                </div>
              </div>
            )}

            {/* Category Filter Pills */}
            <div className="flex flex-wrap gap-1.5">
              {(['All', 'AI', 'OAuth & Auth', 'Payments', 'Email', 'Domain & Admin'] as const).map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setEnvFilter(cat)}
                    className={`h-8 px-3.5 rounded-full text-xs font-medium cursor-pointer ${
                      envFilter === cat
                        ? 'bg-[#1C1917] text-white'
                        : 'bg-[#FAF9F7] border border-[#ECE7DF] text-[#5C564F] hover:border-[#9A7445]'
                    }`}
                  >
                    {cat}
                  </button>
                )
              )}
            </div>

            {/* Env Variables List */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {(snapshot.systemStatus.envChecklist || [])
                .filter((item) => envFilter === 'All' || item.category === envFilter)
                .map((item) => (
                  <article
                    key={item.key}
                    className="p-4 rounded-2xl border border-[#ECE7DF] bg-[#FAF9F7]/70 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <code className="text-xs font-mono font-bold text-[#1C1917] bg-white px-2 py-0.5 rounded-md border border-[#E5DDD1]">
                            {item.key}
                          </code>
                          <span className="text-[11px] font-medium text-[#8C6435]">
                            {item.category}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-[#1C1917] mt-1">{item.label}</p>
                      </div>

                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${
                          item.configured
                            ? 'bg-[#F3F8F1] text-[#2E6225]'
                            : 'bg-[#FAF5EE] text-[#8C6435]'
                        }`}
                      >
                        {item.configured ? 'Configured' : 'Setup Needed'}
                      </span>
                    </div>

                    <p className="text-xs text-[#57534E] leading-relaxed">{item.description}</p>
                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#ECE7DF] text-[11px]">
                      <span className="font-medium text-[#1C1917]">
                        Where: <span className="text-[#8C6435]">{item.whereToSet}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyActionUrl(item.key)}
                        className="inline-flex items-center gap-1 text-[#5C564F] hover:text-[#1C1917] font-medium shrink-0 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        <span>Copy Key Name</span>
                      </button>
                    </div>
                  </article>
                ))}
            </div>
          </div>
        </section>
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

      {/* TAB: Storefront Categories Manager */}
      {tab === 'categories' && (
        <section className="space-y-5">
          <div className="bg-white rounded-3xl border border-[#ECE7DF] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 max-w-xl">
              <p className="text-[11px] font-semibold tracking-[0.2em] text-[#9A7445] uppercase">
                HOME SCREEN &amp; DISCOVER DEPARTMENTS
              </p>
              <h2 className="font-sans text-xl sm:text-2xl font-bold tracking-tight text-[#1C1917]">
                Store Categories Manager
              </h2>
              <p className="text-xs sm:text-[13px] text-[#57534E]">
                Add new categories, choose studio images, and toggle &ldquo;Show on Home Box&rdquo; to display any category directly inside the Home Screen Category Box.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateCategory}
              className="h-10 px-5 rounded-full bg-[#1C1917] text-white text-xs font-medium hover:bg-[#332E2A] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <FolderPlus className="w-4 h-4 text-[#D4B07A]" />
              <span>Add New Category</span>
            </button>
          </div>

          {catFormOpen && (
            <form
              onSubmit={handleSaveCategory}
              className="bg-white rounded-3xl border border-[#E5D7C3] p-5 sm:p-7 space-y-5 shadow-sm"
            >
              <div className="flex items-center justify-between border-b border-[#EFEAE2] pb-3">
                <h3 className="font-sans text-lg font-bold tracking-tight text-[#1C1917]">
                  {editingCatId ? 'Edit Store Category' : 'Create New Store Category'}
                </h3>
                <button
                  type="button"
                  onClick={() => setCatFormOpen(false)}
                  aria-label="Close category editor"
                  className="w-8 h-8 rounded-full bg-[#FAF7F2] flex items-center justify-center text-[#1C1917] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-4 space-y-3">
                  <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-[#FAF9F7] border border-[#ECE7DF]">
                    <SafeImage
                      src={catForm.image}
                      alt={catForm.name || 'Category preview'}
                      objectPosition={getCategoryImagePosition(catForm.image)}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <label className="w-full h-10 rounded-full bg-[#FAF7F2] border border-[#9A7445] text-xs font-medium text-[#1C1917] hover:bg-[#F3ECE1] inline-flex items-center justify-center gap-2 cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-[#9A7445]" />
                    <span>{catUploading ? 'Uploading Photo…' : 'Upload Category Image'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        setCatUploading(true);
                        try {
                          const url = await uploadAdminAsset(f);
                          setCatForm((prev) => ({ ...prev, image: url }));
                          onToast('Category image uploaded');
                        } catch (err) {
                          onToast(err instanceof Error ? err.message : 'Upload failed');
                        } finally {
                          setCatUploading(false);
                        }
                      }}
                    />
                  </label>

                  <div className="grid grid-cols-4 gap-1.5">
                    {STUDIO_IMAGE_PRESETS.slice(0, 8).map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => setCatForm((prev) => ({ ...prev, image: preset.url }))}
                        title={preset.label}
                        className={`aspect-square rounded-lg overflow-hidden border-2 cursor-pointer ${
                          catForm.image === preset.url ? 'border-[#9A7445]' : 'border-[#ECE7DF]'
                        }`}
                      >
                        <SafeImage src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <label className="block space-y-1">
                    <span className="font-medium text-[#5C564F]">Category Name *</span>
                    <input
                      type="text"
                      required
                      value={catForm.name}
                      onChange={(e) =>
                        setCatForm((prev) => ({
                          ...prev,
                          name: e.target.value,
                          filterKey: editingCatId ? prev.filterKey : e.target.value,
                        }))
                      }
                      placeholder="e.g. Summer Linen, Lawn & Pret, Kids Wear"
                      className="w-full h-10 px-3.5 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917]"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="font-medium text-[#5C564F]">Product Filter Tag</span>
                    <input
                      type="text"
                      value={catForm.filterKey}
                      onChange={(e) => setCatForm((prev) => ({ ...prev, filterKey: e.target.value }))}
                      placeholder="Matches product category / tag"
                      className="w-full h-10 px-3.5 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917]"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="font-medium text-[#5C564F]">Box Subtitle / CTA</span>
                    <input
                      type="text"
                      value={catForm.ctaLabel}
                      onChange={(e) => setCatForm((prev) => ({ ...prev, ctaLabel: e.target.value }))}
                      placeholder="e.g. Shop Linen"
                      className="w-full h-10 px-3.5 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917]"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="font-medium text-[#5C564F]">Display Order</span>
                    <input
                      type="number"
                      min={1}
                      max={999}
                      value={catForm.sortOrder}
                      onChange={(e) => setCatForm((prev) => ({ ...prev, sortOrder: e.target.value }))}
                      className="w-full h-10 px-3.5 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917] tabular-nums"
                    />
                  </label>

                  <label className="sm:col-span-2 block space-y-1">
                    <span className="font-medium text-[#5C564F]">Department Description</span>
                    <textarea
                      rows={2}
                      value={catForm.description}
                      onChange={(e) => setCatForm((prev) => ({ ...prev, description: e.target.value }))}
                      placeholder="Short editorial description shown in Discover & Store pages..."
                      className="w-full p-3 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917]"
                    />
                  </label>

                  <label className="sm:col-span-2 p-3.5 rounded-2xl border border-[#E5D7C3] bg-[#FAF5EE] flex items-center justify-between gap-3 cursor-pointer">
                    <span className="text-xs font-semibold text-[#1C1917]">
                      Show on Home Screen Category Box
                    </span>
                    <input
                      type="checkbox"
                      checked={catForm.showOnHome}
                      onChange={(e) => setCatForm((prev) => ({ ...prev, showOnHome: e.target.checked }))}
                      className="w-4 h-4 accent-[#9A7445]"
                    />
                  </label>

                  <div className="sm:col-span-2 flex justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setCatFormOpen(false)}
                      className="px-4 py-2 rounded-full bg-[#FAF7F2] border border-[#E5DDD1] text-xs font-medium text-[#1C1917] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={catSaving || catUploading}
                      className="px-5 py-2 rounded-full bg-[#1C1917] text-white text-xs font-medium hover:bg-[#332E2A] disabled:opacity-50 cursor-pointer"
                    >
                      {catSaving ? 'Saving…' : editingCatId ? 'Save Category' : 'Add Category to Store'}
                    </button>
                  </div>
                </div>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {snapshot.categories.map((cat) => (
              <article
                key={cat.id}
                className="bg-white rounded-2xl border border-[#ECE7DF] overflow-hidden flex flex-col"
              >
                <div className="aspect-[16/10] bg-[#FAF9F7] relative overflow-hidden border-b border-[#EFEAE2]">
                  <SafeImage
                    src={cat.image}
                    alt={cat.name}
                    objectPosition={getCategoryImagePosition(cat.image)}
                    className="w-full h-full object-cover"
                  />
                  <span
                    className={`absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wide ${
                      cat.showOnHome
                        ? 'bg-[#1C1917] text-white'
                        : 'bg-white/90 text-[#5C564F] border border-[#E5DDD1]'
                    }`}
                  >
                    {cat.showOnHome ? 'On Home Box' : 'Hidden on Home'}
                  </span>
                  <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-white/90 text-[11px] font-semibold text-[#1C1917] tabular-nums">
                    #{cat.sortOrder}
                  </span>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-sans font-bold text-sm text-[#1C1917]">{cat.name}</h3>
                      <span className="text-[11px] font-medium text-[#8C6435]">{cat.ctaLabel}</span>
                    </div>
                    <p className="text-xs text-[#57534E] line-clamp-2">{cat.description}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#F2EDE5]">
                    <button
                      type="button"
                      disabled={busyId === cat.id}
                      onClick={() => handleToggleCategoryHome(cat)}
                      className={`h-8 px-3 rounded-full text-xs font-medium cursor-pointer border ${
                        cat.showOnHome
                          ? 'bg-[#FAF5EE] border-[#E5D7C3] text-[#8C6435]'
                          : 'bg-[#F3F8F1] border-[#CBE0C3] text-[#2E6225]'
                      }`}
                    >
                      {cat.showOnHome ? 'Hide from Home' : 'Show on Home'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditCategory(cat)}
                      className="h-8 px-3 rounded-full bg-[#FAF9F7] border border-[#ECE7DF] text-xs font-medium text-[#1C1917] hover:border-[#9A7445] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Pencil className="w-3 h-3 text-[#9A7445]" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === `del_cat_${cat.id}`}
                      onClick={() => handleDeleteCategory(cat)}
                      aria-label={`Delete category ${cat.name}`}
                      className="w-8 h-8 rounded-full bg-white border border-[#ECE7DF] text-[#78716C] hover:text-[#A34232] hover:border-[#E8C4BA] flex items-center justify-center cursor-pointer ml-auto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* TAB: Custom Storefront Pages Builder */}
      {tab === 'pages' && (
        <section className="space-y-5">
          <div className="bg-white rounded-3xl border border-[#ECE7DF] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 max-w-xl">
              <p className="text-[11px] font-semibold tracking-[0.2em] text-[#9A7445] uppercase">
                STOREFRONT PAGE BUILDER
              </p>
              <h2 className="font-sans text-xl sm:text-2xl font-bold tracking-tight text-[#1C1917]">
                Custom Pages &amp; Campaigns
              </h2>
              <p className="text-xs sm:text-[13px] text-[#57534E]">
                Create new storefront pages (e.g. Eid Edit, Bridal Appointments, Brand Story, Size Guide) and publish them to Header &amp; Mobile Menu.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreatePage}
              className="h-10 px-5 rounded-full bg-[#1C1917] text-white text-xs font-medium hover:bg-[#332E2A] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <FilePlus2 className="w-4 h-4 text-[#D4B07A]" />
              <span>Create New Page</span>
            </button>
          </div>

          {pageFormOpen && (
            <form
              onSubmit={handleSavePage}
              className="bg-white rounded-3xl border border-[#E5D7C3] p-5 sm:p-7 space-y-5 shadow-sm"
            >
              <div className="flex items-center justify-between border-b border-[#EFEAE2] pb-3">
                <h3 className="font-sans text-lg font-bold tracking-tight text-[#1C1917]">
                  {editingPageId ? 'Edit Custom Page' : 'Build New Storefront Page'}
                </h3>
                <button
                  type="button"
                  onClick={() => setPageFormOpen(false)}
                  aria-label="Close page builder"
                  className="w-8 h-8 rounded-full bg-[#FAF7F2] flex items-center justify-center text-[#1C1917] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-4 space-y-3">
                  <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-[#FAF9F7] border border-[#ECE7DF]">
                    <SafeImage
                      src={pageForm.heroImage || HERO_EDITORIAL_IMAGE}
                      alt={pageForm.title || 'Page hero preview'}
                      objectPosition={getCategoryImagePosition(pageForm.heroImage || HERO_EDITORIAL_IMAGE)}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <label className="w-full h-10 rounded-full bg-[#FAF7F2] border border-[#9A7445] text-xs font-medium text-[#1C1917] hover:bg-[#F3ECE1] inline-flex items-center justify-center gap-2 cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-[#9A7445]" />
                    <span>{pageUploading ? 'Uploading Banner…' : 'Upload Hero Banner'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        setPageUploading(true);
                        try {
                          const url = await uploadAdminAsset(f);
                          setPageForm((prev) => ({ ...prev, heroImage: url }));
                          onToast('Hero banner uploaded');
                        } catch (err) {
                          onToast(err instanceof Error ? err.message : 'Upload failed');
                        } finally {
                          setPageUploading(false);
                        }
                      }}
                    />
                  </label>

                  <div className="grid grid-cols-4 gap-1.5">
                    {STUDIO_IMAGE_PRESETS.slice(0, 8).map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => setPageForm((prev) => ({ ...prev, heroImage: preset.url }))}
                        title={preset.label}
                        className={`aspect-square rounded-lg overflow-hidden border-2 cursor-pointer ${
                          pageForm.heroImage === preset.url ? 'border-[#9A7445]' : 'border-[#ECE7DF]'
                        }`}
                      >
                        <SafeImage src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <label className="block space-y-1">
                    <span className="font-medium text-[#5C564F]">Page Title *</span>
                    <input
                      type="text"
                      required
                      value={pageForm.title}
                      onChange={(e) =>
                        setPageForm((prev) => ({
                          ...prev,
                          title: e.target.value,
                          slug: editingPageId ? prev.slug : slugifyText(e.target.value),
                        }))
                      }
                      placeholder="e.g. Eid Festive Edit"
                      className="w-full h-10 px-3.5 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917]"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="font-medium text-[#5C564F]">URL Slug</span>
                    <input
                      type="text"
                      value={pageForm.slug}
                      onChange={(e) => setPageForm((prev) => ({ ...prev, slug: slugifyText(e.target.value) }))}
                      placeholder="eid-festive-edit"
                      className="w-full h-10 px-3.5 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm font-mono text-[#1C1917]"
                    />
                  </label>

                  <label className="sm:col-span-2 block space-y-1">
                    <span className="font-medium text-[#5C564F]">Subtitle / Lead Headline</span>
                    <input
                      type="text"
                      value={pageForm.subtitle}
                      onChange={(e) => setPageForm((prev) => ({ ...prev, subtitle: e.target.value }))}
                      placeholder="Crafted with luminous silks and hand-embroidered details..."
                      className="w-full h-10 px-3.5 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917]"
                    />
                  </label>

                  <label className="sm:col-span-2 block space-y-1">
                    <span className="font-medium text-[#5C564F]">Page Story &amp; Details</span>
                    <textarea
                      rows={4}
                      value={pageForm.body}
                      onChange={(e) => setPageForm((prev) => ({ ...prev, body: e.target.value }))}
                      placeholder="Write your full page description or campaign story here..."
                      className="w-full p-3.5 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917]"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="font-medium text-[#5C564F]">CTA Button Text</span>
                    <input
                      type="text"
                      value={pageForm.ctaLabel}
                      onChange={(e) => setPageForm((prev) => ({ ...prev, ctaLabel: e.target.value }))}
                      placeholder="Shop Festive Edit"
                      className="w-full h-10 px-3.5 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917]"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="font-medium text-[#5C564F]">Link Products From Category</span>
                    <select
                      value={pageForm.ctaCategory}
                      onChange={(e) => setPageForm((prev) => ({ ...prev, ctaCategory: e.target.value }))}
                      className="w-full h-10 px-3 rounded-xl bg-[#FAF9F7] border border-[#E5DDD1] text-sm text-[#1C1917]"
                    >
                      <option value="All">All Products</option>
                      {snapshot.categories.map((cat) => (
                        <option key={cat.id} value={cat.filterKey || cat.name}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="p-3 rounded-2xl border border-[#ECE7DF] bg-[#FAF9F7] flex items-center justify-between gap-2 cursor-pointer">
                    <span className="text-xs font-medium text-[#1C1917]">Show in Header &amp; Mobile Menu</span>
                    <input
                      type="checkbox"
                      checked={pageForm.showInNav}
                      onChange={(e) => setPageForm((prev) => ({ ...prev, showInNav: e.target.checked }))}
                      className="w-4 h-4 accent-[#9A7445]"
                    />
                  </label>

                  <label className="p-3 rounded-2xl border border-[#E5D7C3] bg-[#FAF5EE] flex items-center justify-between gap-2 cursor-pointer">
                    <span className="text-xs font-medium text-[#1C1917]">Published Live</span>
                    <input
                      type="checkbox"
                      checked={pageForm.published}
                      onChange={(e) => setPageForm((prev) => ({ ...prev, published: e.target.checked }))}
                      className="w-4 h-4 accent-[#9A7445]"
                    />
                  </label>

                  <div className="sm:col-span-2 flex justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setPageFormOpen(false)}
                      className="px-4 py-2 rounded-full bg-[#FAF7F2] border border-[#E5DDD1] text-xs font-medium text-[#1C1917] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={pageSaving || pageUploading}
                      className="px-5 py-2 rounded-full bg-[#1C1917] text-white text-xs font-medium hover:bg-[#332E2A] disabled:opacity-50 cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{pageSaving ? 'Saving…' : editingPageId ? 'Save Page Updates' : 'Publish Page'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {snapshot.pages.map((pg) => (
              <article
                key={pg.id}
                className="bg-white rounded-2xl border border-[#ECE7DF] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  {pg.heroImage && (
                    <div className="w-20 h-16 rounded-xl overflow-hidden bg-[#FAF9F7] border border-[#ECE7DF] shrink-0">
                      <SafeImage src={pg.heroImage} alt={pg.title} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-sans font-bold text-sm sm:text-base text-[#1C1917]">
                        {pg.title}
                      </h3>
                      <span className="text-[11px] font-mono text-[#6B655E]">/{pg.slug}</span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          pg.published
                            ? 'bg-[#F3F8F1] text-[#2E6225]'
                            : 'bg-[#FAF5EE] text-[#8C6435]'
                        }`}
                      >
                        {pg.published ? 'Published' : 'Draft'}
                      </span>
                      {pg.showInNav && (
                        <span className="text-[11px] font-medium text-[#8C6435]">· In Menu</span>
                      )}
                    </div>
                    <p className="text-xs text-[#57534E] line-clamp-1">{pg.subtitle || pg.body}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {onPreviewPage && (
                    <button
                      type="button"
                      onClick={() => onPreviewPage(pg)}
                      className="h-8 px-3 rounded-full bg-[#1C1917] text-white text-xs font-medium hover:bg-[#332E2A] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#D4B07A]" />
                      <span>Preview Page</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyId === pg.id}
                    onClick={() => handleTogglePagePublish(pg)}
                    className="h-8 px-3 rounded-full bg-[#FAF9F7] border border-[#ECE7DF] text-xs font-medium text-[#1C1917] hover:border-[#9A7445] cursor-pointer"
                  >
                    {pg.published ? 'Unpublish' : 'Publish'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditPage(pg)}
                    className="h-8 px-3 rounded-full bg-white border border-[#ECE7DF] text-xs font-medium text-[#1C1917] hover:border-[#9A7445] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Pencil className="w-3 h-3 text-[#9A7445]" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === `del_page_${pg.id}`}
                    onClick={() => handleDeletePage(pg)}
                    aria-label={`Delete page ${pg.title}`}
                    className="w-8 h-8 rounded-full bg-white border border-[#ECE7DF] text-[#78716C] hover:text-[#A34232] hover:border-[#E8C4BA] flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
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
