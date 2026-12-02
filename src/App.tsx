import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminDashboardView } from './components/AdminDashboardView';
import { AuthView } from './components/AuthView';
import { CartView } from './components/CartView';
import { CatalogManagerView, type ProductUpsertPayload } from './components/CatalogManagerView';
import { CheckoutView, type CheckoutOrderPayload } from './components/CheckoutView';
import { CookieConsent } from './components/CookieConsent';
import { CurrencyRegionModal } from './components/CurrencyRegionModal';
import { CustomPageView } from './components/CustomPageView';
import { DiscoverView } from './components/DiscoverView';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { LookbookView } from './components/LookbookView';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MobileMenuDrawer } from './components/MobileMenuDrawer';
import { BrandLogo } from './components/BrandLogo';
import { OrderGreetingModal } from './components/OrderGreetingModal';
import { OrderTrackingView } from './components/OrderTrackingView';
import { AndroidApkModal, OfflineIndicator } from './components/PWAInstallControls';
import { ProductDetailView } from './components/ProductDetailView';
import { ProfileView } from './components/ProfileView';
import { WishlistView } from './components/WishlistView';
import {
  DEFAULT_CUSTOM_PAGES,
  DEFAULT_STORE_CATEGORIES,
  getColorVariantFrameIndex,
  PRODUCTS,
} from './data/catalog';
import { DEFAULT_STOREFRONT_SETTINGS, getProductSaleInfo } from './lib/commerce';
import { getCountryByCode } from './lib/countries';
import type {
  Address,
  AuthProvidersInfo,
  CartItem,
  CookieConsentState,
  CustomPage,
  NotificationPrefs,
  OrderRecord,
  PaymentMethod,
  Product,
  ScreenId,
  StoreCategory,
  StorefrontSettings,
  UserProfile,
  WishlistItem,
} from './types';

interface AuthBundleResponse {
  token?: string;
  verificationPreviewUrl?: string;
  user: UserProfile;
  cart: CartItem[];
  wishlist: WishlistItem[];
  addresses: Address[];
  paymentMethods: PaymentMethod[];
  orders: OrderRecord[];
  notifications: NotificationPrefs;
}

export default function App() {
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [categories, setCategories] = useState<StoreCategory[]>(DEFAULT_STORE_CATEGORIES);
  const [customPages, setCustomPages] = useState<CustomPage[]>(DEFAULT_CUSTOM_PAGES);
  const [activeCustomPageSlug, setActiveCustomPageSlug] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('slug');
  });
  const [pendingResetToken, setPendingResetToken] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('resetToken');
  });

  const [activeScreen, setActiveScreen] = useState<ScreenId>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('resetToken')) {
      return 'auth';
    }
    const screenParam = params.get('screen') as ScreenId | null;
    const validScreens: ScreenId[] = [
      'home',
      'discover',
      'product',
      'wishlist',
      'cart',
      'checkout',
      'tracking',
      'profile',
      'auth',
      'lookbook',
      'catalog',
      'admin',
      'page',
    ];
    if (screenParam && validScreens.includes(screenParam)) {
      return screenParam;
    }
    return 'home';
  });

  const [selectedProduct, setSelectedProduct] = useState<Product>(PRODUCTS[0]);
  const [catalogEditProductId, setCatalogEditProductId] = useState<string | null>(null);
  const [mobileGuideOpen, setMobileGuideOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [discoverCategory, setDiscoverCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [storeSettings, setStoreSettings] = useState<StorefrontSettings>(
    DEFAULT_STOREFRONT_SETTINGS
  );
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [greetingOrder, setGreetingOrder] = useState<OrderRecord | null>(null);

  // Region, Country & Automatic Currency State
  const [countryCode, setCountryCode] = useState('US');
  const [currencyCode, setCurrencyCode] = useState('USD');
  const [autoCurrency, setAutoCurrency] = useState(true);
  const [regionModalOpen, setRegionModalOpen] = useState(false);

  // Cookie Consent State
  const [cookieConsent, setCookieConsent] = useState<CookieConsentState>({
    decided: true,
    essential: true,
    preferences: true,
    personalization: true,
    analytics: false,
    updatedAt: '',
  });
  const [cookiePrefsOpen, setCookiePrefsOpen] = useState(false);

  // Auth & User State (Bearer token held strictly in memory, backed by HttpOnly cookie)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [providers, setProviders] = useState<AuthProvidersInfo | null>(null);

  // Storefront data (works seamlessly in guest mode and syncs with backend when signed in)
  const [cart, setCart] = useState<CartItem[]>([
    {
      id: 'guest_1',
      productId: PRODUCTS[0].id,
      title: PRODUCTS[0].title,
      price: PRODUCTS[0].price,
      size: 'M',
      color: 'Ivory',
      colorHex: PRODUCTS[0].colors[0].hex,
      quantity: 1,
      image: PRODUCTS[0].image,
      availableSizes: PRODUCTS[0].sizes,
    },
    {
      id: 'guest_2',
      productId: PRODUCTS[1].id,
      title: PRODUCTS[1].title,
      price: PRODUCTS[1].price,
      size: 'One Size',
      color: 'Black',
      colorHex: PRODUCTS[1].colors[0].hex,
      quantity: 1,
      image: PRODUCTS[1].image,
      availableSizes: PRODUCTS[1].sizes,
    },
    {
      id: 'guest_3',
      productId: PRODUCTS[2].id,
      title: PRODUCTS[2].title,
      price: PRODUCTS[2].price,
      size: '38',
      color: 'Beige',
      colorHex: PRODUCTS[2].colors[0].hex,
      quantity: 1,
      image: PRODUCTS[2].image,
      availableSizes: PRODUCTS[2].sizes,
    },
  ]);

  const [wishlist, setWishlist] = useState<WishlistItem[]>([
    { productId: 'tailored-blazer', selectedColor: 'Ivory', createdAt: new Date().toISOString() },
    { productId: 'signature-handbag', selectedColor: 'Black', createdAt: new Date().toISOString() },
    { productId: 'classic-sneakers', selectedColor: 'Beige', createdAt: new Date().toISOString() },
    { productId: 'ribbed-knit-top', selectedColor: 'Cream', createdAt: new Date().toISOString() },
    { productId: 'pleated-trousers', selectedColor: 'Ivory', createdAt: new Date().toISOString() },
    { productId: 'classic-sunglasses', selectedColor: 'Obsidian', createdAt: new Date().toISOString() },
  ]);

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationPrefs>({
    orderUpdates: true,
    newArrivals: true,
    memberExclusives: true,
  });

  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  }, []);

  const apiFetch = useCallback(
    async <T,>(url: string, options: RequestInit = {}): Promise<T> => {
      const headers = new Headers(options.headers || {});
      headers.set('X-Requested-With', 'XMLHttpRequest');
      if (options.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      if (authToken) {
        headers.set('Authorization', `Bearer ${authToken}`);
      }
      const res = await fetch(url, {
        ...options,
        headers,
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Request failed');
      }
      return data as T;
    },
    [authToken]
  );

  const applyAuthBundle = useCallback((bundle: AuthBundleResponse) => {
    if (bundle.token) {
      setAuthToken(bundle.token);
    }
    setUser(bundle.user);
    setCart(bundle.cart);
    setWishlist(bundle.wishlist);
    setAddresses(bundle.addresses);
    setPaymentMethods(bundle.paymentMethods);
    setOrders(bundle.orders);
    setNotifications(bundle.notifications);
    if (bundle.user?.countryCode) {
      setCountryCode(bundle.user.countryCode);
    }
    if (bundle.user?.currencyCode) {
      setCurrencyCode(bundle.user.currencyCode);
    }
  }, []);

  const confirmVerificationToken = useCallback(
    async (token: string) => {
      try {
        const res = await fetch('/api/auth/verify-email/confirm', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
          credentials: 'include',
          body: JSON.stringify({ token }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || 'Verification failed.');
        }
        if (data.user) {
          setUser((prev) => (prev && prev.id === data.user.id ? data.user : prev));
        }
        showToast('Email address verified successfully');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to verify email.');
      }
    },
    [showToast]
  );

  // Hydrate catalog, session, OAuth providers, locale, cookie consent, and URL verification/reset tokens
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
        const [prodRes, meRes, provRes, locRes, cookieRes, cfgRes, catRes, pagesRes] =
          await Promise.all([
            fetch('/api/products', { credentials: 'include' }),
            fetch('/api/auth/me', { credentials: 'include' }),
            fetch('/api/auth/providers', { credentials: 'include' }),
            fetch(`/api/locale?tz=${encodeURIComponent(tz)}`, { credentials: 'include' }),
            fetch('/api/cookies/consent', { credentials: 'include' }),
            fetch('/api/storefront/config', { credentials: 'include' }),
            fetch('/api/categories', { credentials: 'include' }),
            fetch('/api/pages', { credentials: 'include' }),
          ]);

        if (cfgRes.ok && active) {
          const cfgData = await cfgRes.json();
          if (cfgData.settings) {
            setStoreSettings(cfgData.settings);
          }
        }

        if (catRes.ok && active) {
          const catData = await catRes.json();
          if (Array.isArray(catData.categories) && catData.categories.length > 0) {
            setCategories(catData.categories);
          }
        }

        if (pagesRes.ok && active) {
          const pagesData = await pagesRes.json();
          if (Array.isArray(pagesData.pages)) {
            setCustomPages(pagesData.pages);
          }
        }

        if (prodRes.ok && active) {
          const prodData = await prodRes.json();
          if (Array.isArray(prodData.products) && prodData.products.length > 0) {
            setProducts(prodData.products);
            setSelectedProduct((prev) => {
              const updated = prodData.products.find((p: Product) => p.id === prev.id);
              return updated || prodData.products[0];
            });
          }
        }
        if (provRes.ok && active) {
          setProviders(await provRes.json());
        }
        if (cookieRes.ok && active) {
          setCookieConsent(await cookieRes.json());
        }

        let authenticatedUser = false;
        if (meRes.ok && active) {
          const meData = await meRes.json();
          if (meData.authenticated && meData.user) {
            authenticatedUser = true;
            applyAuthBundle(meData);
          }
        }

        if (!authenticatedUser && locRes.ok && active) {
          const locData = await locRes.json();
          if (locData.detectedCountry) setCountryCode(locData.detectedCountry);
          if (locData.detectedCurrency) setCurrencyCode(locData.detectedCurrency);
        }

        const params = new URLSearchParams(window.location.search);
        const verifyToken = params.get('verifyToken');
        if (verifyToken && active) {
          await confirmVerificationToken(verifyToken);
          params.delete('verifyToken');
          const nextSearch = params.toString();
          window.history.replaceState({}, '', `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}`);
        }
      } catch {
        // Offline / startup fallback
      }
    })();
    return () => {
      active = false;
    };
  }, [applyAuthBundle, confirmVerificationToken]);

  // Listen for OAuth2 popup postMessage callback
  useEffect(() => {
    const handleMessage = async (event: MessageEvent) => {
      const origin = event.origin;
      if (
        !origin.endsWith('.run.app') &&
        !origin.includes('localhost') &&
        !origin.includes('127.0.0.1')
      ) {
        return;
      }

      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        try {
          const token = event.data.token as string | undefined;
          if (token) setAuthToken(token);
          const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};
          const res = await fetch('/api/auth/me', { headers, credentials: 'include' });
          if (res.ok) {
            const bundle = await res.json();
            if (bundle.authenticated) {
              applyAuthBundle({ ...bundle, token });
              setActiveScreen('profile');
              showToast(`Signed in as ${bundle.user.name}`);
            }
          }
        } catch {
          showToast('Signed in via OAuth2');
        }
      } else if (event.data?.type === 'OAUTH_AUTH_ERROR') {
        showToast(event.data.error || 'OAuth2 authentication cancelled');
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [applyAuthBundle, showToast]);

  const wishlistIds = useMemo(() => new Set(wishlist.map((w) => w.productId)), [wishlist]);
  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);

  const handleNavigate = (screen: ScreenId, categoryFilter?: string) => {
    if (categoryFilter) {
      setDiscoverCategory(categoryFilter);
    }
    if ((screen === 'profile' || screen === 'admin') && !user) {
      setActiveScreen('auth');
      return;
    }
    if (screen === 'admin' && user?.role !== 'admin') {
      showToast('Administrator privileges required');
      setActiveScreen('profile');
      return;
    }
    setActiveScreen(screen);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleSelectCustomPage = (slug: string) => {
    setActiveCustomPageSlug(slug);
    setActiveScreen('page');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleSelectCountry = async (nextCountryCode: string) => {
    const country = getCountryByCode(nextCountryCode);
    setCountryCode(country.code);
    const nextCurrency = autoCurrency ? country.currency : currencyCode;
    if (autoCurrency) {
      setCurrencyCode(country.currency);
    }
    showToast(
      autoCurrency
        ? `Region: ${country.flag} ${country.name} · ${country.currency}`
        : `Shipping country: ${country.flag} ${country.name}`
    );
    if (user) {
      try {
        const res = await apiFetch<{ user: UserProfile }>('/api/profile', {
          method: 'PATCH',
          body: JSON.stringify({ countryCode: country.code, currencyCode: nextCurrency }),
        });
        setUser(res.user);
      } catch {
        // Keep local preference if offline
      }
    }
  };

  const handleSelectCurrency = async (nextCurrencyCode: string) => {
    setCurrencyCode(nextCurrencyCode);
    showToast(`Display currency updated to ${nextCurrencyCode}`);
    if (user) {
      try {
        const res = await apiFetch<{ user: UserProfile }>('/api/profile', {
          method: 'PATCH',
          body: JSON.stringify({ currencyCode: nextCurrencyCode }),
        });
        setUser(res.user);
      } catch {
        // Keep local preference if offline
      }
    }
  };

  const handleToggleAutoCurrency = (enabled: boolean) => {
    setAutoCurrency(enabled);
    if (enabled) {
      const country = getCountryByCode(countryCode);
      setCurrencyCode(country.currency);
      showToast(`Auto currency enabled (${country.currency})`);
    }
  };

  const handleSaveCookieConsent = async (next: {
    preferences: boolean;
    personalization: boolean;
    analytics: boolean;
  }) => {
    const res = await apiFetch<CookieConsentState>('/api/cookies/consent', {
      method: 'POST',
      body: JSON.stringify(next),
    });
    setCookieConsent(res);
    showToast('Cookie preferences saved');
  };

  const handleOpenTokenLink = async (rawUrl: string) => {
    try {
      const parsed = new URL(rawUrl, window.location.origin);
      const verifyToken = parsed.searchParams.get('verifyToken');
      const resetToken = parsed.searchParams.get('resetToken');
      const screenParam = parsed.searchParams.get('screen') as ScreenId | null;
      if (verifyToken) {
        await confirmVerificationToken(verifyToken);
        if (user) {
          setActiveScreen('profile');
        }
        return;
      }
      if (resetToken) {
        setPendingResetToken(resetToken);
        setActiveScreen('auth');
        showToast('Password reset token loaded');
        return;
      }
      if (screenParam) {
        handleNavigate(screenParam);
      }
    } catch {
      showToast('Invalid action link');
    }
  };

  const handleSelectProduct = (product: Product) => {
    setSelectedProduct(product);
    setActiveScreen('product');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleToggleWishlist = async (product: Product) => {
    const exists = wishlistIds.has(product.id);
    if (user) {
      if (exists) {
        const res = await apiFetch<{ wishlist: WishlistItem[] }>(`/api/wishlist/${product.id}`, {
          method: 'DELETE',
        });
        setWishlist(res.wishlist);
        showToast(`Removed ${product.title} from wishlist`);
      } else {
        const res = await apiFetch<{ wishlist: WishlistItem[] }>('/api/wishlist', {
          method: 'POST',
          body: JSON.stringify({ productId: product.id, selectedColor: product.colors[0].name }),
        });
        setWishlist(res.wishlist);
        showToast(`Saved ${product.title} to wishlist`);
      }
    } else {
      setWishlist((prev) =>
        exists
          ? prev.filter((w) => w.productId !== product.id)
          : [
              { productId: product.id, selectedColor: product.colors[0].name, createdAt: new Date().toISOString() },
              ...prev,
            ]
      );
      showToast(exists ? `Removed ${product.title} from wishlist` : `Saved ${product.title} to wishlist`);
    }
  };

  const handleAddToBag = async ({
    product,
    size,
    color,
    quantity,
  }: {
    product: Product;
    size: string;
    color: string;
    quantity: number;
  }) => {
    if (user) {
      const res = await apiFetch<{ cart: CartItem[] }>('/api/cart', {
        method: 'POST',
        body: JSON.stringify({ productId: product.id, size, color, quantity }),
      });
      setCart(res.cart);
    } else {
      const colorObj = product.colors.find((c) => c.name === color) || product.colors[0];
      const sale = getProductSaleInfo(product, storeSettings.globalDiscountPct);
      const variantFrameIdx = getColorVariantFrameIndex(product, colorObj.name);
      const variantImage =
        colorObj.image || product.gallery?.[variantFrameIdx]?.url || product.image;
      setCart((prev) => {
        const idx = prev.findIndex(
          (i) => i.productId === product.id && i.size === size && i.color === colorObj.name
        );
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], quantity: Math.min(20, next[idx].quantity + quantity) };
          return next;
        }
        return [
          ...prev,
          {
            id: `guest_${Date.now()}`,
            productId: product.id,
            title: product.title,
            price: sale.effectivePrice,
            size,
            color: colorObj.name,
            colorHex: colorObj.hex,
            quantity,
            image: variantImage,
            availableSizes: product.sizes,
          },
        ];
      });
    }
    showToast(`Added ${product.title} to bag`);
  };

  const handleUpdateCartItem = async (id: string, updates: { quantity?: number; size?: string }) => {
    if (user) {
      const res = await apiFetch<{ cart: CartItem[] }>(`/api/cart/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
      setCart(res.cart);
    } else {
      setCart((prev) =>
        prev
          .map((item) => {
            if (item.id !== id) return item;
            const qty = updates.quantity !== undefined ? updates.quantity : item.quantity;
            if (qty <= 0) return null;
            return { ...item, quantity: qty, size: updates.size || item.size };
          })
          .filter((x): x is CartItem => Boolean(x))
      );
    }
  };

  const handleRemoveCartItem = async (id: string) => {
    if (user) {
      const res = await apiFetch<{ cart: CartItem[] }>(`/api/cart/${id}`, { method: 'DELETE' });
      setCart(res.cart);
    } else {
      setCart((prev) => prev.filter((i) => i.id !== id));
    }
    showToast('Removed item from bag');
  };

  const handleMoveToBag = async (productId: string, color: string) => {
    if (user) {
      const res = await apiFetch<{ wishlist: WishlistItem[]; cart: CartItem[] }>(
        '/api/wishlist/move-to-bag',
        {
          method: 'POST',
          body: JSON.stringify({ productId, color }),
        }
      );
      setWishlist(res.wishlist);
      setCart(res.cart);
      showToast('Moved item to My Bag');
    } else {
      const product = products.find((p) => p.id === productId);
      if (!product) return;
      const size = product.sizes.includes('M') ? 'M' : product.sizes[0];
      await handleAddToBag({ product, size, color, quantity: 1 });
      setWishlist((prev) => prev.filter((w) => w.productId !== productId));
    }
  };

  const handleMoveAllToBag = async () => {
    if (user) {
      const res = await apiFetch<{ wishlist: WishlistItem[]; cart: CartItem[] }>(
        '/api/wishlist/move-all-to-bag',
        { method: 'POST' }
      );
      setWishlist(res.wishlist);
      setCart(res.cart);
      showToast('Moved all saved pieces to My Bag');
    } else {
      for (const item of wishlist) {
        const product = products.find((p) => p.id === item.productId);
        if (product) {
          const size = product.sizes.includes('M') ? 'M' : product.sizes[0];
          await handleAddToBag({ product, size, color: item.selectedColor, quantity: 1 });
        }
      }
      setWishlist([]);
      showToast('Moved all saved pieces to My Bag');
    }
  };

  const handleLogin = async (email: string, password: string) => {
    const bundle = await apiFetch<AuthBundleResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    applyAuthBundle(bundle);
    setActiveScreen('profile');
    showToast(`Welcome back, ${bundle.user.name}`);
  };

  const handleRegister = async (name: string, email: string, password: string) => {
    const bundle = await apiFetch<AuthBundleResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, countryCode, currencyCode }),
    });
    applyAuthBundle(bundle);
    setActiveScreen('profile');
    showToast(`Welcome to Sundas Collection .com, ${bundle.user.name} — verify your email in Account`);
  };

  const handleForgotPassword = async (email: string) => {
    return apiFetch<{ message: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  };

  const handleResetPassword = async (token: string, newPassword: string) => {
    const res = await apiFetch<{ ok: boolean; message: string }>('/api/auth/reset-password/confirm', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword }),
    });
    showToast('Password updated — please sign in');
    return res;
  };

  const handleDemoLogin = async () => {
    const bundle = await apiFetch<AuthBundleResponse>('/api/auth/demo', { method: 'POST' });
    applyAuthBundle(bundle);
    setActiveScreen('profile');
    showToast(`Signed in as ${bundle.user.name}`);
  };

  const handleStartOAuth = async (provider: 'google' | 'apple') => {
    const res = await apiFetch<{ configured: boolean; url?: string; callbackUrl?: string }>(
      `/api/auth/oauth/${provider}/url`
    );
    if (!res.configured || !res.url) {
      return { configured: false, callbackUrl: res.callbackUrl };
    }
    const popup = window.open(res.url, 'sundas_collection_oauth', 'width=560,height=680');
    if (!popup) {
      showToast('Please allow popups to complete OAuth2 sign in.');
    }
    return { configured: true };
  };

  const handleLogout = async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    setAuthToken(null);
    setUser(null);
    setAddresses([]);
    setPaymentMethods([]);
    setOrders([]);
    setActiveScreen('auth');
    showToast('Signed out securely');
  };

  const handlePlaceOrder = async (payload: CheckoutOrderPayload) => {
    const res = await apiFetch<{
      order: OrderRecord;
      orders: OrderRecord[];
      cart: CartItem[];
      paymentMethods?: PaymentMethod[];
      user: UserProfile;
    }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        items: cart.map((c) => ({
          productId: c.productId,
          size: c.size,
          color: c.color,
          quantity: c.quantity,
        })),
      }),
    });
    setOrders(res.orders);
    setCart(res.cart);
    if (res.paymentMethods) {
      setPaymentMethods(res.paymentMethods);
    }
    setUser(res.user);
    setPromoCode('');
    setGreetingOrder(res.order);
    setActiveScreen('tracking');
    showToast(`Order #${res.order.orderNumber} confirmed`);
  };

  const handleAdvanceOrder = async (orderNumber: string) => {
    const res = await apiFetch<{ orders: OrderRecord[] }>(`/api/orders/${orderNumber}/advance`, {
      method: 'PATCH',
    });
    setOrders(res.orders);
    showToast(`Updated tracking status for #${orderNumber}`);
  };

  const handleUploadProductImage = async (dataUrl: string) => {
    const res = await apiFetch<{ url: string }>('/api/uploads/product-image', {
      method: 'POST',
      body: JSON.stringify({ dataUrl }),
    });
    showToast('Photo uploaded');
    return res.url;
  };

  const handleCreateProduct = async (payload: ProductUpsertPayload) => {
    const res = await apiFetch<{ product: Product; products: Product[] }>('/api/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setProducts(res.products);
    setSelectedProduct(res.product);
    showToast(`Published ${res.product.title}`);
    return res.product;
  };

  const handleUpdateProduct = async (id: string, payload: ProductUpsertPayload) => {
    const res = await apiFetch<{ product: Product; products: Product[] }>(`/api/products/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    setProducts(res.products);
    setSelectedProduct((prev) => (prev.id === id ? res.product : prev));
    showToast(`Updated ${res.product.title}`);
    return res.product;
  };

  const handleDeleteProduct = async (id: string) => {
    const res = await apiFetch<{ products: Product[] }>(`/api/products/${id}`, {
      method: 'DELETE',
    });
    setProducts(res.products);
    if (selectedProduct.id === id && res.products.length > 0) {
      setSelectedProduct(res.products[0]);
    }
    showToast('Product removed from catalog');
  };

  const showTopAnnouncement =
    !bannerDismissed &&
    (Boolean(storeSettings.announcementBanner) ||
      storeSettings.globalDiscountPct > 0 ||
      storeSettings.maintenanceMode);

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#1C1917] pb-20 md:pb-0 overflow-x-clip">
      {showTopAnnouncement && (
        <div className="bg-[#1C1917] text-white text-[11px] sm:text-xs px-4 py-1.5 flex items-center justify-center gap-3 relative">
          <p className="truncate text-center font-medium">
            {storeSettings.maintenanceMode
              ? 'Scheduled Storefront Maintenance — Checkout is temporarily paused.'
              : storeSettings.globalDiscountPct > 0
                ? `${storeSettings.globalDiscountPct}% OFF Storewide · ${storeSettings.announcementBanner}`
                : storeSettings.announcementBanner}
          </p>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label="Dismiss announcement"
            className="text-white/70 hover:text-white text-xs leading-none px-1 cursor-pointer shrink-0"
          >
            ✕
          </button>
        </div>
      )}

      <Header
        activeScreen={activeScreen}
        activeCustomPageSlug={activeCustomPageSlug}
        customPages={customPages}
        cartCount={cartCount}
        user={user}
        countryCode={countryCode}
        currencyCode={currencyCode}
        onNavigate={(screen) => handleNavigate(screen)}
        onSelectCustomPage={handleSelectCustomPage}
        onOpenSearch={() => handleNavigate('discover')}
        onOpenMobileGuide={() => setMobileGuideOpen(true)}
        onOpenRegionModal={() => setRegionModalOpen(true)}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        {activeScreen === 'home' && (
          <HomeView
            products={products}
            categories={categories}
            storeSettings={storeSettings}
            wishlistIds={wishlistIds}
            currencyCode={currencyCode}
            globalDiscountPct={storeSettings.globalDiscountPct}
            onSelectProduct={handleSelectProduct}
            onToggleWishlist={handleToggleWishlist}
            onNavigate={handleNavigate}
          />
        )}

        {activeScreen === 'discover' && (
          <DiscoverView
            products={products}
            categories={categories}
            selectedCategory={discoverCategory}
            searchQuery={searchQuery}
            wishlistIds={wishlistIds}
            currencyCode={currencyCode}
            globalDiscountPct={storeSettings.globalDiscountPct}
            onCategoryChange={setDiscoverCategory}
            onSearchChange={setSearchQuery}
            onSelectProduct={handleSelectProduct}
            onToggleWishlist={handleToggleWishlist}
            onOpenCatalog={() => handleNavigate('catalog')}
          />
        )}

        {activeScreen === 'product' && (
          <ProductDetailView
            key={selectedProduct.id}
            product={selectedProduct}
            isWishlisted={wishlistIds.has(selectedProduct.id)}
            currencyCode={currencyCode}
            countryCode={countryCode}
            globalDiscountPct={storeSettings.globalDiscountPct}
            freeThresholdOverrideUsd={storeSettings.freeShippingThresholdUsd}
            onBack={() => handleNavigate('discover')}
            onToggleWishlist={handleToggleWishlist}
            onAddToBag={handleAddToBag}
            onEditProduct={
              user
                ? (prod) => {
                    setCatalogEditProductId(prod.id);
                    handleNavigate('catalog');
                  }
                : undefined
            }
          />
        )}

        {activeScreen === 'catalog' && (
          <CatalogManagerView
            user={user}
            products={products}
            categories={categories}
            initialEditProductId={catalogEditProductId}
            onClearInitialEdit={() => setCatalogEditProductId(null)}
            onBack={() => handleNavigate('discover')}
            onRequireAuth={() => handleNavigate('auth')}
            onViewProduct={handleSelectProduct}
            onUploadImage={handleUploadProductImage}
            onCreateProduct={handleCreateProduct}
            onUpdateProduct={handleUpdateProduct}
            onDeleteProduct={handleDeleteProduct}
          />
        )}

        {activeScreen === 'wishlist' && (
          <WishlistView
            wishlist={wishlist}
            products={products}
            currencyCode={currencyCode}
            globalDiscountPct={storeSettings.globalDiscountPct}
            onSelectProduct={handleSelectProduct}
            onRemoveWishlist={(id) => {
              const prod = products.find((p) => p.id === id);
              if (prod) handleToggleWishlist(prod);
            }}
            onMoveToBag={handleMoveToBag}
            onMoveAllToBag={handleMoveAllToBag}
            onNavigate={(screen) => handleNavigate(screen)}
          />
        )}

        {activeScreen === 'cart' && (
          <CartView
            items={cart}
            user={user}
            promoCode={promoCode}
            currencyCode={currencyCode}
            countryCode={countryCode}
            freeThresholdOverrideUsd={storeSettings.freeShippingThresholdUsd}
            onPromoCodeChange={setPromoCode}
            onUpdateItem={handleUpdateCartItem}
            onRemoveItem={handleRemoveCartItem}
            onNavigate={(screen) => handleNavigate(screen)}
            onOpenRegionModal={() => setRegionModalOpen(true)}
          />
        )}

        {activeScreen === 'checkout' && (
          <CheckoutView
            user={user}
            items={cart}
            addresses={addresses}
            paymentMethods={paymentMethods}
            promoCode={promoCode}
            currencyCode={currencyCode}
            countryCode={countryCode}
            storeSettings={storeSettings}
            onCountryChange={handleSelectCountry}
            onBack={() => handleNavigate('cart')}
            onRequireAuth={() => handleNavigate('auth')}
            onSaveAddress={
              user
                ? async (addr) => {
                    const res = await apiFetch<{ addresses: Address[] }>('/api/addresses', {
                      method: 'POST',
                      body: JSON.stringify(addr),
                    });
                    setAddresses(res.addresses);
                  }
                : undefined
            }
            onPlaceOrder={handlePlaceOrder}
          />
        )}

        {activeScreen === 'tracking' && (
          <OrderTrackingView
            orders={orders}
            currencyCode={currencyCode}
            greetingTitle={storeSettings.orderGreetingTitle}
            greetingMessage={storeSettings.orderGreetingMessage}
            personalGreeting={user?.customGreeting}
            onAdvanceOrder={handleAdvanceOrder}
            onNavigate={(screen) => handleNavigate(screen)}
          />
        )}

        {activeScreen === 'lookbook' && <LookbookView onNavigate={handleNavigate} />}

        {activeScreen === 'page' && (
          <CustomPageView
            page={
              customPages.find((p) => p.slug === activeCustomPageSlug) ||
              customPages.find((p) => p.published) ||
              null
            }
            products={products}
            wishlistIds={wishlistIds}
            currencyCode={currencyCode}
            globalDiscountPct={storeSettings.globalDiscountPct}
            onBack={() => handleNavigate('home')}
            onNavigate={handleNavigate}
            onSelectProduct={handleSelectProduct}
            onToggleWishlist={handleToggleWishlist}
          />
        )}

        {activeScreen === 'admin' && user?.role === 'admin' && (
          <AdminDashboardView
            currentUser={user}
            authToken={authToken}
            currencyCode={currencyCode}
            apiFetch={apiFetch}
            onNavigate={(screen) => handleNavigate(screen)}
            onOpenTokenLink={handleOpenTokenLink}
            onStoreSettingsUpdated={setStoreSettings}
            onCategoriesUpdated={setCategories}
            onPagesUpdated={(nextPages) =>
              setCustomPages(nextPages.filter((p) => p.published))
            }
            onPreviewPage={(pg) => {
              setCustomPages((prev) => {
                const others = prev.filter((item) => item.id !== pg.id);
                return [pg, ...others];
              });
              handleSelectCustomPage(pg.slug);
            }}
            onToast={showToast}
          />
        )}

        {activeScreen === 'profile' && user && (
          <ProfileView
            user={user}
            addresses={addresses}
            paymentMethods={paymentMethods}
            orders={orders}
            wishlistCount={wishlist.length}
            productCount={products.length}
            notifications={notifications}
            currencyCode={currencyCode}
            countryCode={countryCode}
            onUpdateProfile={async (name, bio) => {
              const res = await apiFetch<{ user: UserProfile }>('/api/profile', {
                method: 'PATCH',
                body: JSON.stringify({ name, bio }),
              });
              setUser(res.user);
              showToast('Profile updated');
            }}
            onAddAddress={async (addr) => {
              const res = await apiFetch<{ addresses: Address[] }>('/api/addresses', {
                method: 'POST',
                body: JSON.stringify(addr),
              });
              setAddresses(res.addresses);
              showToast('Address saved');
            }}
            onSetDefaultAddress={async (id) => {
              const res = await apiFetch<{ addresses: Address[] }>(`/api/addresses/${id}`, {
                method: 'PATCH',
                body: JSON.stringify({ isDefault: true }),
              });
              setAddresses(res.addresses);
              showToast('Default shipping address updated');
            }}
            onDeleteAddress={async (id) => {
              const res = await apiFetch<{ addresses: Address[] }>(`/api/addresses/${id}`, {
                method: 'DELETE',
              });
              setAddresses(res.addresses);
            }}
            onAddPaymentMethod={async (pm) => {
              const res = await apiFetch<{ paymentMethods: PaymentMethod[] }>(
                '/api/payment-methods',
                {
                  method: 'POST',
                  body: JSON.stringify(pm),
                }
              );
              setPaymentMethods(res.paymentMethods);
              showToast('Payment method added');
            }}
            onDeletePaymentMethod={async (id) => {
              const res = await apiFetch<{ paymentMethods: PaymentMethod[] }>(
                `/api/payment-methods/${id}`,
                { method: 'DELETE' }
              );
              setPaymentMethods(res.paymentMethods);
            }}
            onUpdateNotifications={async (prefs) => {
              const res = await apiFetch<{ notifications: NotificationPrefs }>('/api/notifications', {
                method: 'PATCH',
                body: JSON.stringify(prefs),
              });
              setNotifications(res.notifications);
              showToast('Preferences saved');
            }}
            onRequestVerification={async () => {
              const res = await apiFetch<{
                alreadyVerified?: boolean;
                previewUrl?: string;
                deliveredVia?: string;
              }>('/api/auth/verify-email/request', { method: 'POST' });
              showToast(
                res.deliveredVia === 'resend'
                  ? 'Verification email dispatched'
                  : 'Verification link prepared'
              );
              return res;
            }}
            onChangePassword={async (currentPassword, newPassword) => {
              await apiFetch('/api/auth/change-password', {
                method: 'POST',
                body: JSON.stringify({ currentPassword, newPassword }),
              });
              showToast('Password updated');
            }}
            onClaimAdmin={async (passcode) => {
              const res = await apiFetch<{ user: UserProfile }>('/api/admin/claim', {
                method: 'POST',
                body: JSON.stringify({ passcode }),
              });
              setUser(res.user);
              showToast('Admin privileges enabled');
            }}
            onOpenTokenLink={handleOpenTokenLink}
            onOpenRegionModal={() => setRegionModalOpen(true)}
            onOpenCookieSettings={() => setCookiePrefsOpen(true)}
            onNavigate={(screen) => handleNavigate(screen)}
            onOpenMobileGuide={() => setMobileGuideOpen(true)}
            onLogout={handleLogout}
          />
        )}

        {(activeScreen === 'auth' ||
          ((activeScreen === 'profile' || activeScreen === 'admin') && !user)) && (
          <AuthView
            providers={providers}
            initialResetToken={pendingResetToken}
            onClearResetToken={() => {
              setPendingResetToken(null);
              const params = new URLSearchParams(window.location.search);
              if (params.has('resetToken')) {
                params.delete('resetToken');
                const nextSearch = params.toString();
                window.history.replaceState(
                  {},
                  '',
                  `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}`
                );
              }
            }}
            onLogin={handleLogin}
            onRegister={handleRegister}
            onForgotPassword={handleForgotPassword}
            onResetPassword={handleResetPassword}
            onDemoLogin={handleDemoLogin}
            onStartOAuth={handleStartOAuth}
          />
        )}
      </main>

      {/* Clean Footer */}
      <footer className="hidden md:block border-t border-[#ECE7DF] bg-white mt-14">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#78716C]">
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="cursor-pointer"
          >
            <BrandLogo size="sm" />
          </button>
          <span>sundascollection.com · {currencyCode} · Global Luxury Storefront</span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setRegionModalOpen(true)}
              className="hover:text-[#1C1917] cursor-pointer"
            >
              {getCountryByCode(countryCode).flag} {countryCode} / {currencyCode}
            </button>
            <button
              type="button"
              onClick={() => setCookiePrefsOpen(true)}
              className="hover:text-[#1C1917] cursor-pointer"
            >
              Cookie Settings
            </button>
            {customPages
              .filter((p) => p.published)
              .slice(0, 3)
              .map((pg) => (
                <button
                  key={pg.id}
                  type="button"
                  onClick={() => handleSelectCustomPage(pg.slug)}
                  className="hover:text-[#1C1917] cursor-pointer"
                >
                  {pg.title}
                </button>
              ))}
            <button
              type="button"
              onClick={() => handleNavigate('lookbook')}
              className="hover:text-[#1C1917] cursor-pointer"
            >
              Lookbook
            </button>
            {user?.role === 'admin' && (
              <button
                type="button"
                onClick={() => handleNavigate('admin')}
                className="text-[#9A7445] font-medium hover:underline cursor-pointer"
              >
                Admin Console
              </button>
            )}
            <button
              type="button"
              onClick={() => handleNavigate(user ? 'profile' : 'auth')}
              className="hover:text-[#1C1917] cursor-pointer"
            >
              {user ? 'Account' : 'Sign In'}
            </button>
          </div>
        </div>
      </footer>

      <MobileMenuDrawer
        open={mobileMenuOpen}
        activeScreen={activeScreen}
        activeCustomPageSlug={activeCustomPageSlug}
        categories={categories}
        customPages={customPages}
        cartCount={cartCount}
        wishlistCount={wishlist.length}
        user={user}
        countryCode={countryCode}
        currencyCode={currencyCode}
        onClose={() => setMobileMenuOpen(false)}
        onNavigate={handleNavigate}
        onSelectCustomPage={handleSelectCustomPage}
        onOpenRegionModal={() => setRegionModalOpen(true)}
        onOpenCookieSettings={() => setCookiePrefsOpen(true)}
        onOpenMobileGuide={() => setMobileGuideOpen(true)}
        onLogout={handleLogout}
      />

      <MobileBottomNav
        activeScreen={activeScreen}
        cartCount={cartCount}
        onNavigate={(screen) => handleNavigate(screen)}
      />

      <CurrencyRegionModal
        open={regionModalOpen}
        countryCode={countryCode}
        currencyCode={currencyCode}
        autoCurrency={autoCurrency}
        onSelectCountry={handleSelectCountry}
        onSelectCurrency={handleSelectCurrency}
        onToggleAutoCurrency={handleToggleAutoCurrency}
        onClose={() => setRegionModalOpen(false)}
      />

      <CookieConsent
        consent={cookieConsent}
        preferencesOpen={cookiePrefsOpen}
        onOpenPreferences={() => setCookiePrefsOpen(true)}
        onClosePreferences={() => setCookiePrefsOpen(false)}
        onSaveConsent={handleSaveCookieConsent}
      />

      <AndroidApkModal open={mobileGuideOpen} onClose={() => setMobileGuideOpen(false)} />
      <OfflineIndicator />

      <OrderGreetingModal
        open={Boolean(greetingOrder)}
        order={greetingOrder}
        customerName={user?.name || greetingOrder?.shippingAddress.fullName || 'Valued Client'}
        greetingTitle={storeSettings.orderGreetingTitle}
        greetingMessage={storeSettings.orderGreetingMessage}
        personalGreeting={user?.customGreeting}
        currencyCode={currencyCode}
        onClose={() => setGreetingOrder(null)}
        onTrackOrder={() => {
          setGreetingOrder(null);
          handleNavigate('tracking');
        }}
        onContinueShopping={() => {
          setGreetingOrder(null);
          handleNavigate('discover');
        }}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-16 right-4 sm:right-6 z-50 bg-[#1C1917] text-white px-4 py-2.5 rounded-full text-xs font-medium shadow-lg pointer-events-none"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
