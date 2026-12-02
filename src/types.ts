export type ScreenId =
  | 'home'
  | 'discover'
  | 'product'
  | 'wishlist'
  | 'cart'
  | 'checkout'
  | 'tracking'
  | 'profile'
  | 'auth'
  | 'lookbook'
  | 'catalog'
  | 'admin'
  | 'page';

export interface ProductColor {
  name: string;
  hex: string;
  image?: string;
  galleryIndex?: number;
}

export interface ProductGalleryFrame {
  url: string;
  objectPosition?: string;
  scale?: number;
  label: string;
  colorName?: string;
}

export interface Product {
  id: string;
  title: string;
  category: string;
  subCategory: string;
  price: number;
  originalPrice?: number;
  offerBadge?: string;
  rating: number;
  reviewsCount: number;
  badge?: string;
  isFeatured?: boolean;
  isTrending?: boolean;
  isNewIn?: boolean;
  description: string;
  details: string[];
  deliveryInfo: string;
  colors: ProductColor[];
  sizes: string[];
  image: string;
  gallery: ProductGalleryFrame[];
}

export interface CartItem {
  id: string;
  productId: string;
  title: string;
  price: number;
  size: string;
  color: string;
  colorHex: string;
  quantity: number;
  image: string;
  availableSizes: string[];
}

export interface WishlistItem {
  productId: string;
  selectedColor: string;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  bio: string;
  avatarUrl: string;
  tier: string;
  points: number;
  role: 'admin' | 'customer';
  status: 'active' | 'suspended';
  emailVerified: boolean;
  countryCode: string;
  currencyCode: string;
  oauthProvider?: string | null;
  vipDiscountPct?: number;
  customGreeting?: string | null;
  conciergeNotes?: string | null;
}

export type HomeSectionId = 'hero' | 'categories' | 'featured' | 'trending' | 'concierge';

export interface HeroSlideConfig {
  id: string;
  kicker: string;
  title: string;
  subtitle: string;
  cta: string;
  image: string;
  objectPosition?: string;
  filter: string;
}

export interface HomeSectionConfig {
  id: HomeSectionId;
  label: string;
  visible: boolean;
}

export interface AiModelIntegrationConfig {
  activeTextModel: string;
  activeImageModel: string;
  activeSpeechModel: string;
  activeEmbeddingModel: string;
  systemPrompt: string;
  enableProductCopywriter: boolean;
  enablePageStoryGenerator: boolean;
  enableCategoryCopyGenerator: boolean;
}

export interface StorefrontSettings {
  announcementBanner: string;
  globalDiscountPct: number;
  freeShippingThresholdUsd: number;
  enableCod: boolean;
  enableExpressShipping: boolean;
  orderGreetingTitle: string;
  orderGreetingMessage: string;
  maintenanceMode: boolean;
  heroSlides: HeroSlideConfig[];
  homeSections: HomeSectionConfig[];
  aiConfig: AiModelIntegrationConfig;
  updatedAt: string;
  updatedBy: string;
}

export interface StoreCategory {
  id: string;
  name: string;
  slug: string;
  filterKey: string;
  description: string;
  ctaLabel: string;
  image: string;
  showOnHome: boolean;
  sortOrder: number;
  createdAt?: string;
}

export interface CustomPage {
  id: string;
  title: string;
  slug: string;
  subtitle: string;
  heroImage?: string | null;
  body: string;
  ctaLabel?: string | null;
  ctaCategory?: string | null;
  showInNav: boolean;
  published: boolean;
  updatedAt: string;
}

export interface Address {
  id: string;
  label?: string;
  fullName: string;
  street: string;
  city?: string;
  state?: string;
  postalCode?: string;
  countryCode?: string;
  countryName?: string;
  cityStateZip: string;
  phone: string;
  isDefault: boolean;
}

export interface PaymentMethod {
  id: string;
  brand: 'Mastercard' | 'Visa' | 'Amex' | 'PayPal' | 'ApplePay' | 'COD';
  last4: string;
  expiry: string;
  isDefault: boolean;
}

export interface OrderItem {
  productId: string;
  title: string;
  price: number;
  size: string;
  color: string;
  quantity: number;
  image: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId?: string;
  userName?: string;
  userEmail?: string;
  status: string;
  statusStep: number;
  subtotal: number;
  discount: number;
  shippingCost: number;
  tax: number;
  total: number;
  currencyCode?: string;
  fxRate?: number;
  countryCode?: string;
  shippingMethod: 'standard' | 'express';
  shippingNotes?: string | null;
  shippingAddress: {
    fullName: string;
    street: string;
    cityStateZip: string;
    phone: string;
    countryCode?: string;
    countryName?: string;
    postalCode?: string;
  };
  paymentSummary: string;
  paymentStatus?: 'Captured' | 'Pending COD' | 'Refunded';
  paymentTxId?: string;
  promoCode?: string | null;
  estimatedDelivery: string;
  createdAt: string;
  items: OrderItem[];
}

export interface NotificationPrefs {
  orderUpdates: boolean;
  newArrivals: boolean;
  memberExclusives: boolean;
}

export interface AuthProvidersInfo {
  google: { configured: boolean };
  apple: { configured: boolean };
  callbackUrls: {
    google: string;
    apple: string;
  };
}

export interface CookieConsentState {
  decided: boolean;
  essential: boolean;
  preferences: boolean;
  personalization: boolean;
  analytics: boolean;
  updatedAt: string;
}

export interface OutboxEmailRecord {
  id: string;
  recipientEmail: string;
  kind: 'verification' | 'password_reset' | 'order_confirmation';
  subject: string;
  bodyPreview: string;
  actionUrl: string | null;
  status: string;
  createdAt: string;
}

export interface PaymentTransactionRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  userId: string;
  customerEmail?: string;
  method: string;
  brand: string;
  last4: string;
  amountUsd: number;
  currencyCode: string;
  amountLocal: number;
  status: 'Captured' | 'Pending COD' | 'Refunded';
  createdAt: string;
}

export interface AdminUserSummary extends UserProfile {
  createdAt: string;
  ordersCount: number;
  totalSpentUsd: number;
}

export interface AdminActivityEvent {
  id: number;
  type: string;
  message: string;
  actor: string;
  createdAt: string;
}

export interface EnvIntegrationItem {
  key: string;
  label: string;
  category: 'AI' | 'OAuth & Auth' | 'Payments' | 'Email' | 'Domain & Admin';
  configured: boolean;
  whereToSet: string;
  description: string;
}

export interface AdminDashboardSnapshot {
  kpis: {
    totalRevenueUsd: number;
    totalOrders: number;
    pendingOrders: number;
    totalUsers: number;
    verifiedUsers: number;
    suspendedUsers: number;
    totalProducts: number;
    cookieOptInRate: number;
  };
  users: AdminUserSummary[];
  orders: OrderRecord[];
  payments: PaymentTransactionRecord[];
  outbox: OutboxEmailRecord[];
  events: AdminActivityEvent[];
  storeSettings: StorefrontSettings;
  categories: StoreCategory[];
  pages: CustomPage[];
  systemStatus: {
    smtpConfigured: boolean;
    stripeConfigured: boolean;
    googleOAuthConfigured: boolean;
    appleOAuthConfigured: boolean;
    geminiConfigured?: boolean;
    adminPasscodeConfigured?: boolean;
    appUrl?: string;
    callbackUrls?: {
      google: string;
      apple: string;
    };
    envChecklist?: EnvIntegrationItem[];
  };
}
