import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { hashPassword } from './authUtils.ts';
import {
  PRODUCTS,
  HERO_EDITORIAL_IMAGE,
  DEFAULT_STORE_CATEGORIES,
  DEFAULT_CUSTOM_PAGES,
} from '../src/data/catalog.ts';
import {
  calculateOrderTotals,
  DEFAULT_STOREFRONT_SETTINGS,
  formatEstimatedDeliveryWindow,
  getOrderStatusLabel,
  getProductSaleInfo,
  normalizeOrderNote,
  normalizeStorefrontSettings,
  slugifyText,
} from '../src/lib/commerce.ts';
import { convertUsdToCurrency, getCountryByCode, getCurrencyInfo } from '../src/lib/countries.ts';
import type {
  Address,
  AdminActivityEvent,
  AdminDashboardSnapshot,
  AdminUserSummary,
  CartItem,
  CookieConsentState,
  CustomPage,
  NotificationPrefs,
  OrderRecord,
  OutboxEmailRecord,
  PaymentMethod,
  PaymentTransactionRecord,
  Product,
  StoreCategory,
  StorefrontSettings,
  UserProfile,
  WishlistItem,
} from '../src/types.ts';

const dataDir = path.resolve(process.cwd(), '.data');
fs.mkdirSync(dataDir, { recursive: true });
const dbPath = path.join(dataDir, 'akcodes.db');

export const db = new DatabaseSync(dbPath);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

function ensureColumn(table: string, column: string, definition: string): void {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    password_hash TEXT,
    avatar_url TEXT NOT NULL,
    bio TEXT NOT NULL DEFAULT 'Style looks better on you.',
    tier TEXT NOT NULL DEFAULT 'ATELIER MEMBER',
    points INTEGER NOT NULL DEFAULT 250,
    role TEXT NOT NULL DEFAULT 'customer',
    status TEXT NOT NULL DEFAULT 'active',
    email_verified INTEGER NOT NULL DEFAULT 0,
    country_code TEXT NOT NULL DEFAULT 'US',
    currency_code TEXT NOT NULL DEFAULT 'USD',
    oauth_provider TEXT,
    oauth_subject TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS addresses (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    label TEXT NOT NULL DEFAULT 'Home',
    full_name TEXT NOT NULL,
    street TEXT NOT NULL,
    city TEXT NOT NULL DEFAULT '',
    state TEXT NOT NULL DEFAULT '',
    postal_code TEXT NOT NULL DEFAULT '',
    country_code TEXT NOT NULL DEFAULT 'US',
    country_name TEXT NOT NULL DEFAULT 'United States',
    city_state_zip TEXT NOT NULL,
    phone TEXT NOT NULL,
    is_default INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS payment_methods (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    brand TEXT NOT NULL,
    last4 TEXT NOT NULL,
    expiry TEXT NOT NULL,
    is_default INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS wishlist_items (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    product_id TEXT NOT NULL,
    selected_color TEXT NOT NULL,
    created_at TEXT NOT NULL,
    UNIQUE(user_id, product_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS cart_items (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    product_id TEXT NOT NULL,
    size TEXT NOT NULL,
    color TEXT NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    UNIQUE(user_id, product_id, size, color),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    order_number TEXT UNIQUE NOT NULL,
    user_id TEXT NOT NULL,
    status TEXT NOT NULL,
    status_step INTEGER NOT NULL DEFAULT 0,
    subtotal REAL NOT NULL,
    discount REAL NOT NULL DEFAULT 0,
    shipping_cost REAL NOT NULL DEFAULT 0,
    tax REAL NOT NULL DEFAULT 0,
    total REAL NOT NULL,
    currency_code TEXT NOT NULL DEFAULT 'USD',
    fx_rate REAL NOT NULL DEFAULT 1,
    country_code TEXT NOT NULL DEFAULT 'US',
    shipping_method TEXT NOT NULL,
    shipping_notes TEXT,
    shipping_address_json TEXT NOT NULL,
    payment_summary TEXT NOT NULL,
    payment_status TEXT NOT NULL DEFAULT 'Captured',
    payment_tx_id TEXT NOT NULL DEFAULT '',
    promo_code TEXT,
    estimated_delivery TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL,
    product_id TEXT NOT NULL,
    title TEXT NOT NULL,
    price REAL NOT NULL,
    size TEXT NOT NULL,
    color TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    image TEXT NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS payment_transactions (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL,
    order_number TEXT NOT NULL,
    user_id TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    method TEXT NOT NULL,
    brand TEXT NOT NULL,
    last4 TEXT NOT NULL,
    amount_usd REAL NOT NULL,
    currency_code TEXT NOT NULL DEFAULT 'USD',
    amount_local REAL NOT NULL,
    status TEXT NOT NULL DEFAULT 'Captured',
    created_at TEXT NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS oauth_states (
    state TEXT PRIMARY KEY,
    provider TEXT NOT NULL,
    code_verifier TEXT NOT NULL,
    redirect_uri TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS notification_prefs (
    user_id TEXT PRIMARY KEY,
    order_updates INTEGER NOT NULL DEFAULT 1,
    new_arrivals INTEGER NOT NULL DEFAULT 1,
    member_exclusives INTEGER NOT NULL DEFAULT 1,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    sub_category TEXT NOT NULL,
    price REAL NOT NULL,
    rating REAL NOT NULL DEFAULT 4.8,
    reviews_count INTEGER NOT NULL DEFAULT 12,
    badge TEXT,
    is_featured INTEGER NOT NULL DEFAULT 0,
    is_trending INTEGER NOT NULL DEFAULT 0,
    is_new_in INTEGER NOT NULL DEFAULT 0,
    description TEXT NOT NULL,
    details_json TEXT NOT NULL,
    delivery_info TEXT NOT NULL,
    colors_json TEXT NOT NULL,
    sizes_json TEXT NOT NULL,
    image TEXT NOT NULL,
    gallery_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS email_verification_tokens (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    email TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS password_reset_tokens (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    email TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS cookie_consents (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    visitor_id TEXT NOT NULL,
    essential INTEGER NOT NULL DEFAULT 1,
    preferences INTEGER NOT NULL DEFAULT 1,
    personalization INTEGER NOT NULL DEFAULT 1,
    analytics INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS email_outbox (
    id TEXT PRIMARY KEY,
    recipient_email TEXT NOT NULL,
    kind TEXT NOT NULL,
    subject TEXT NOT NULL,
    body_preview TEXT NOT NULL,
    action_url TEXT,
    status TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admin_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL,
    message TEXT NOT NULL,
    actor TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS store_settings (
    id TEXT PRIMARY KEY,
    value_json TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    updated_by TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS store_categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    filter_key TEXT NOT NULL,
    description TEXT NOT NULL,
    cta_label TEXT NOT NULL DEFAULT 'Explore',
    image TEXT NOT NULL,
    show_on_home INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 10,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS custom_pages (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    subtitle TEXT NOT NULL DEFAULT '',
    hero_image TEXT,
    body TEXT NOT NULL,
    cta_label TEXT,
    cta_category TEXT,
    show_in_nav INTEGER NOT NULL DEFAULT 1,
    published INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT NOT NULL
  );
`);

// Safe incremental migrations for pre-existing local DBs
ensureColumn('users', 'role', "TEXT NOT NULL DEFAULT 'customer'");
ensureColumn('users', 'status', "TEXT NOT NULL DEFAULT 'active'");
ensureColumn('users', 'email_verified', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('users', 'country_code', "TEXT NOT NULL DEFAULT 'US'");
ensureColumn('users', 'currency_code', "TEXT NOT NULL DEFAULT 'USD'");
ensureColumn('users', 'vip_discount_pct', 'REAL NOT NULL DEFAULT 0');
ensureColumn('users', 'custom_greeting', 'TEXT');
ensureColumn('users', 'concierge_notes', 'TEXT');

ensureColumn('products', 'original_price', 'REAL');
ensureColumn('products', 'offer_badge', 'TEXT');

ensureColumn('addresses', 'label', "TEXT NOT NULL DEFAULT 'Home'");
ensureColumn('addresses', 'city', "TEXT NOT NULL DEFAULT ''");
ensureColumn('addresses', 'state', "TEXT NOT NULL DEFAULT ''");
ensureColumn('addresses', 'postal_code', "TEXT NOT NULL DEFAULT ''");
ensureColumn('addresses', 'country_code', "TEXT NOT NULL DEFAULT 'US'");
ensureColumn('addresses', 'country_name', "TEXT NOT NULL DEFAULT 'United States'");

ensureColumn('orders', 'currency_code', "TEXT NOT NULL DEFAULT 'USD'");
ensureColumn('orders', 'fx_rate', 'REAL NOT NULL DEFAULT 1');
ensureColumn('orders', 'country_code', "TEXT NOT NULL DEFAULT 'US'");
ensureColumn('orders', 'payment_status', "TEXT NOT NULL DEFAULT 'Captured'");
ensureColumn('orders', 'payment_tx_id', "TEXT NOT NULL DEFAULT ''");
ensureColumn('orders', 'shipping_notes', 'TEXT');

export function getStorefrontSettings(): StorefrontSettings {
  const row = db
    .prepare('SELECT value_json, updated_at, updated_by FROM store_settings WHERE id = ?')
    .get('global') as { value_json: string; updated_at: string; updated_by: string } | undefined;

  if (!row) {
    const now = new Date().toISOString();
    const initial = {
      ...DEFAULT_STOREFRONT_SETTINGS,
      updatedAt: now,
      updatedBy: 'system',
    };
    db.prepare(
      'INSERT INTO store_settings (id, value_json, updated_at, updated_by) VALUES (?, ?, ?, ?)'
    ).run('global', JSON.stringify(initial), now, 'system');
    return initial;
  }

  try {
    const parsed = JSON.parse(row.value_json) as Partial<StorefrontSettings>;
    return normalizeStorefrontSettings({
      ...parsed,
      updatedAt: row.updated_at,
      updatedBy: row.updated_by,
    });
  } catch {
    return { ...DEFAULT_STOREFRONT_SETTINGS, updatedAt: row.updated_at, updatedBy: row.updated_by };
  }
}

export function updateStorefrontSettings(
  updates: Partial<StorefrontSettings>,
  actorEmail: string
): StorefrontSettings {
  const current = getStorefrontSettings();
  const now = new Date().toISOString();
  const next = normalizeStorefrontSettings({
    ...current,
    ...updates,
    updatedAt: now,
    updatedBy: actorEmail,
  });

  db.prepare(
    `INSERT INTO store_settings (id, value_json, updated_at, updated_by)
     VALUES ('global', ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       value_json = excluded.value_json,
       updated_at = excluded.updated_at,
       updated_by = excluded.updated_by`
  ).run(JSON.stringify(next), now, actorEmail);

  return next;
}

function seedInitialProducts() {
  const baseTime = Date.now() - PRODUCTS.length * 1000;
  PRODUCTS.forEach((p, idx) => {
    const existing = db
      .prepare('SELECT id, gallery_json, original_price, offer_badge FROM products WHERE id = ?')
      .get(p.id) as
      | { id: string; gallery_json: string; original_price: number | null; offer_badge: string | null }
      | undefined;

    if (!existing) {
      db.prepare(
        `INSERT INTO products (
          id, title, category, sub_category, price, original_price, offer_badge,
          rating, reviews_count, badge, is_featured, is_trending, is_new_in,
          description, details_json, delivery_info, colors_json, sizes_json,
          image, gallery_json, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        p.id,
        p.title,
        p.category,
        p.subCategory,
        p.price,
        p.originalPrice ?? null,
        p.offerBadge ?? null,
        p.rating,
        p.reviewsCount,
        p.badge ?? null,
        p.isFeatured ? 1 : 0,
        p.isTrending ? 1 : 0,
        p.isNewIn ? 1 : 0,
        p.description,
        JSON.stringify(p.details),
        p.deliveryInfo,
        JSON.stringify(p.colors),
        JSON.stringify(p.sizes),
        p.image,
        JSON.stringify(p.gallery),
        new Date(baseTime + idx * 1000).toISOString()
      );
    } else if (!existing.gallery_json.includes('colorName')) {
      // Upgrade seeded products with color-mapped gallery slider frames & offer metadata
      db.prepare(
        `UPDATE products
         SET original_price = COALESCE(original_price, ?),
             offer_badge = COALESCE(offer_badge, ?),
             badge = COALESCE(badge, ?),
             colors_json = ?,
             gallery_json = ?,
             image = ?
         WHERE id = ?`
      ).run(
        p.originalPrice ?? null,
        p.offerBadge ?? null,
        p.badge ?? null,
        JSON.stringify(p.colors),
        JSON.stringify(p.gallery),
        p.image,
        p.id
      );
    }
  });
}

seedInitialProducts();

function seedCategoriesAndPages() {
  const now = new Date().toISOString();
  const catCount = (db.prepare('SELECT COUNT(*) as cnt FROM store_categories').get() as { cnt: number }).cnt;
  if (catCount === 0) {
    for (const cat of DEFAULT_STORE_CATEGORIES) {
      db.prepare(
        `INSERT OR IGNORE INTO store_categories (
          id, name, slug, filter_key, description, cta_label, image, show_on_home, sort_order, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        cat.id,
        cat.name,
        cat.slug,
        cat.filterKey,
        cat.description,
        cat.ctaLabel,
        cat.image,
        cat.showOnHome ? 1 : 0,
        cat.sortOrder,
        now
      );
    }
  } else {
    // Ensure new default store categories (like Abayas & Modest, Bridal & Festive, Jewelry, Fragrance) are added if absent
    for (const cat of DEFAULT_STORE_CATEGORIES) {
      const exists = db
        .prepare('SELECT id FROM store_categories WHERE id = ? OR slug = ?')
        .get(cat.id, cat.slug) as { id: string } | undefined;
      if (!exists) {
        db.prepare(
          `INSERT OR IGNORE INTO store_categories (
            id, name, slug, filter_key, description, cta_label, image, show_on_home, sort_order, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          cat.id,
          cat.name,
          cat.slug,
          cat.filterKey,
          cat.description,
          cat.ctaLabel,
          cat.image,
          cat.showOnHome ? 1 : 0,
          cat.sortOrder,
          now
        );
      }
    }
  }

  const pageCount = (db.prepare('SELECT COUNT(*) as cnt FROM custom_pages').get() as { cnt: number }).cnt;
  if (pageCount === 0) {
    for (const pg of DEFAULT_CUSTOM_PAGES) {
      db.prepare(
        `INSERT OR IGNORE INTO custom_pages (
          id, title, slug, subtitle, hero_image, body, cta_label, cta_category, show_in_nav, published, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        pg.id,
        pg.title,
        pg.slug,
        pg.subtitle,
        pg.heroImage ?? null,
        pg.body,
        pg.ctaLabel ?? null,
        pg.ctaCategory ?? null,
        pg.showInNav ? 1 : 0,
        pg.published ? 1 : 0,
        pg.updatedAt || now
      );
    }
  }
}

seedCategoriesAndPages();

function mapCategoryRow(row: Record<string, unknown>): StoreCategory {
  return {
    id: String(row.id),
    name: String(row.name),
    slug: String(row.slug),
    filterKey: String(row.filter_key),
    description: String(row.description || ''),
    ctaLabel: String(row.cta_label || 'Explore'),
    image: String(row.image || HERO_EDITORIAL_IMAGE),
    showOnHome: Boolean(row.show_on_home),
    sortOrder: Number(row.sort_order ?? 10),
    createdAt: row.created_at ? String(row.created_at) : undefined,
  };
}

export function getAllCategories(): StoreCategory[] {
  const rows = db
    .prepare('SELECT * FROM store_categories ORDER BY sort_order ASC, created_at ASC')
    .all() as Array<Record<string, unknown>>;
  return rows.map(mapCategoryRow);
}

export function getStoreCategoryById(id: string): StoreCategory | undefined {
  const row = db
    .prepare('SELECT * FROM store_categories WHERE id = ?')
    .get(id) as Record<string, unknown> | undefined;
  return row ? mapCategoryRow(row) : undefined;
}

export function upsertStoreCategory(cat: StoreCategory): StoreCategory {
  const existing = getStoreCategoryById(cat.id);
  const now = new Date().toISOString();
  const baseSlug = slugifyText(cat.slug || cat.name) || `cat-${crypto.randomUUID().slice(0, 6)}`;

  let uniqueSlug = baseSlug;
  const slugConflict = db
    .prepare('SELECT id FROM store_categories WHERE slug = ? AND id != ?')
    .get(uniqueSlug, cat.id) as { id: string } | undefined;
  if (slugConflict) {
    uniqueSlug = `${baseSlug}-${crypto.randomUUID().slice(0, 4)}`;
  }

  if (existing) {
    db.prepare(
      `UPDATE store_categories
       SET name = ?, slug = ?, filter_key = ?, description = ?, cta_label = ?, image = ?, show_on_home = ?, sort_order = ?
       WHERE id = ?`
    ).run(
      cat.name,
      uniqueSlug,
      cat.filterKey || cat.name,
      cat.description,
      cat.ctaLabel || 'Explore',
      cat.image,
      cat.showOnHome ? 1 : 0,
      Number.isFinite(cat.sortOrder) ? cat.sortOrder : 10,
      cat.id
    );
  } else {
    db.prepare(
      `INSERT INTO store_categories (
        id, name, slug, filter_key, description, cta_label, image, show_on_home, sort_order, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      cat.id,
      cat.name,
      uniqueSlug,
      cat.filterKey || cat.name,
      cat.description,
      cat.ctaLabel || 'Explore',
      cat.image,
      cat.showOnHome ? 1 : 0,
      Number.isFinite(cat.sortOrder) ? cat.sortOrder : 10,
      now
    );
  }
  return getStoreCategoryById(cat.id)!;
}

export function deleteStoreCategory(id: string): boolean {
  const info = db.prepare('DELETE FROM store_categories WHERE id = ?').run(id);
  return info.changes > 0;
}

export function reorderStoreCategories(orderedIds: string[]): StoreCategory[] {
  const existing = getAllCategories();
  const validIds = new Set(existing.map((c) => c.id));
  const seen = new Set<string>();
  const finalOrder: string[] = [];

  for (const id of orderedIds) {
    if (validIds.has(id) && !seen.has(id)) {
      seen.add(id);
      finalOrder.push(id);
    }
  }
  for (const cat of existing) {
    if (!seen.has(cat.id)) {
      seen.add(cat.id);
      finalOrder.push(cat.id);
    }
  }

  db.exec('BEGIN');
  try {
    const stmt = db.prepare('UPDATE store_categories SET sort_order = ? WHERE id = ?');
    finalOrder.forEach((id, idx) => {
      stmt.run(idx + 1, id);
    });
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  return getAllCategories();
}

function mapCustomPageRow(row: Record<string, unknown>): CustomPage {
  return {
    id: String(row.id),
    title: String(row.title),
    slug: String(row.slug),
    subtitle: String(row.subtitle || ''),
    heroImage: row.hero_image ? String(row.hero_image) : null,
    body: String(row.body || ''),
    ctaLabel: row.cta_label ? String(row.cta_label) : null,
    ctaCategory: row.cta_category ? String(row.cta_category) : null,
    showInNav: Boolean(row.show_in_nav),
    published: Boolean(row.published),
    updatedAt: String(row.updated_at),
  };
}

export function getAllCustomPages(onlyPublished = false): CustomPage[] {
  const rows = (onlyPublished
    ? db.prepare('SELECT * FROM custom_pages WHERE published = 1 ORDER BY updated_at DESC').all()
    : db.prepare('SELECT * FROM custom_pages ORDER BY updated_at DESC').all()) as Array<
    Record<string, unknown>
  >;
  return rows.map(mapCustomPageRow);
}

export function getCustomPageById(id: string): CustomPage | undefined {
  const row = db
    .prepare('SELECT * FROM custom_pages WHERE id = ?')
    .get(id) as Record<string, unknown> | undefined;
  return row ? mapCustomPageRow(row) : undefined;
}

export function upsertCustomPage(page: CustomPage): CustomPage {
  const existing = getCustomPageById(page.id);
  const now = new Date().toISOString();
  const baseSlug = slugifyText(page.slug || page.title) || `page-${crypto.randomUUID().slice(0, 6)}`;

  let uniqueSlug = baseSlug;
  const slugConflict = db
    .prepare('SELECT id FROM custom_pages WHERE slug = ? AND id != ?')
    .get(uniqueSlug, page.id) as { id: string } | undefined;
  if (slugConflict) {
    uniqueSlug = `${baseSlug}-${crypto.randomUUID().slice(0, 4)}`;
  }

  if (existing) {
    db.prepare(
      `UPDATE custom_pages
       SET title = ?, slug = ?, subtitle = ?, hero_image = ?, body = ?, cta_label = ?, cta_category = ?,
           show_in_nav = ?, published = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      page.title,
      uniqueSlug,
      page.subtitle,
      page.heroImage ?? null,
      page.body,
      page.ctaLabel ?? null,
      page.ctaCategory ?? null,
      page.showInNav ? 1 : 0,
      page.published ? 1 : 0,
      now,
      page.id
    );
  } else {
    db.prepare(
      `INSERT INTO custom_pages (
        id, title, slug, subtitle, hero_image, body, cta_label, cta_category, show_in_nav, published, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      page.id,
      page.title,
      uniqueSlug,
      page.subtitle,
      page.heroImage ?? null,
      page.body,
      page.ctaLabel ?? null,
      page.ctaCategory ?? null,
      page.showInNav ? 1 : 0,
      page.published ? 1 : 0,
      now
    );
  }
  return getCustomPageById(page.id)!;
}

export function deleteCustomPage(id: string): boolean {
  const info = db.prepare('DELETE FROM custom_pages WHERE id = ?').run(id);
  return info.changes > 0;
}

function mapProductRow(row: Record<string, unknown>): Product {
  return {
    id: String(row.id),
    title: String(row.title),
    category: String(row.category) as Product['category'],
    subCategory: String(row.sub_category),
    price: Number(row.price),
    originalPrice: row.original_price != null ? Number(row.original_price) : undefined,
    offerBadge: row.offer_badge ? String(row.offer_badge) : undefined,
    rating: Number(row.rating),
    reviewsCount: Number(row.reviews_count),
    badge: row.badge ? String(row.badge) : undefined,
    isFeatured: Boolean(row.is_featured),
    isTrending: Boolean(row.is_trending),
    isNewIn: Boolean(row.is_new_in),
    description: String(row.description),
    details: JSON.parse(String(row.details_json)),
    deliveryInfo: String(row.delivery_info),
    colors: JSON.parse(String(row.colors_json)),
    sizes: JSON.parse(String(row.sizes_json)),
    image: String(row.image),
    gallery: JSON.parse(String(row.gallery_json)),
  };
}

export function getAllProducts(): Product[] {
  const rows = db
    .prepare('SELECT * FROM products ORDER BY created_at DESC')
    .all() as Array<Record<string, unknown>>;
  return rows.map(mapProductRow);
}

export function getCatalogProductById(id: string): Product | undefined {
  const row = db
    .prepare('SELECT * FROM products WHERE id = ?')
    .get(id) as Record<string, unknown> | undefined;
  return row ? mapProductRow(row) : undefined;
}

export function upsertCatalogProduct(product: Product): Product {
  const existing = getCatalogProductById(product.id);
  const createdAt = existing ? undefined : new Date().toISOString();

  if (existing) {
    db.prepare(
      `UPDATE products SET
        title = ?, category = ?, sub_category = ?, price = ?, original_price = ?, offer_badge = ?,
        badge = ?, is_featured = ?, is_trending = ?, is_new_in = ?, description = ?,
        details_json = ?, delivery_info = ?, colors_json = ?, sizes_json = ?,
        image = ?, gallery_json = ?
       WHERE id = ?`
    ).run(
      product.title,
      product.category,
      product.subCategory,
      product.price,
      product.originalPrice ?? null,
      product.offerBadge ?? null,
      product.badge ?? null,
      product.isFeatured ? 1 : 0,
      product.isTrending ? 1 : 0,
      product.isNewIn ? 1 : 0,
      product.description,
      JSON.stringify(product.details),
      product.deliveryInfo,
      JSON.stringify(product.colors),
      JSON.stringify(product.sizes),
      product.image,
      JSON.stringify(product.gallery),
      product.id
    );
  } else {
    db.prepare(
      `INSERT INTO products (
        id, title, category, sub_category, price, original_price, offer_badge,
        rating, reviews_count, badge, is_featured, is_trending, is_new_in,
        description, details_json, delivery_info, colors_json, sizes_json,
        image, gallery_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      product.id,
      product.title,
      product.category,
      product.subCategory,
      product.price,
      product.originalPrice ?? null,
      product.offerBadge ?? null,
      product.rating,
      product.reviewsCount,
      product.badge ?? null,
      product.isFeatured ? 1 : 0,
      product.isTrending ? 1 : 0,
      product.isNewIn ? 1 : 0,
      product.description,
      JSON.stringify(product.details),
      product.deliveryInfo,
      JSON.stringify(product.colors),
      JSON.stringify(product.sizes),
      product.image,
      JSON.stringify(product.gallery),
      createdAt!
    );
  }
  return getCatalogProductById(product.id)!;
}

export function deleteCatalogProduct(id: string): boolean {
  const result = db.prepare('DELETE FROM products WHERE id = ?').run(id);
  db.prepare('DELETE FROM cart_items WHERE product_id = ?').run(id);
  db.prepare('DELETE FROM wishlist_items WHERE product_id = ?').run(id);
  return Number(result.changes) > 0;
}

export const DEMO_USER_ID = 'usr_sophia_carter';
export const DEMO_USER_EMAIL = 'sophia@akcodes.style';
export const OWNER_ADMIN_EMAILS = new Set(
  ['sophia@akcodes.style', 'aqeelnawaz885@gmail.com', process.env.ADMIN_EMAIL || '']
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
);

function seedDemoAccount() {
  const existing = db.prepare('SELECT id FROM users WHERE id = ?').get(DEMO_USER_ID) as
    | { id: string }
    | undefined;
  const now = new Date().toISOString();

  if (!existing) {
    const demoPassHash = hashPassword('Style2026!');

    db.prepare(
      `INSERT INTO users (
        id, email, name, password_hash, avatar_url, bio, tier, points,
        role, status, email_verified, country_code, currency_code, oauth_provider, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      DEMO_USER_ID,
      DEMO_USER_EMAIL,
      'Sophia Carter',
      demoPassHash,
      HERO_EDITORIAL_IMAGE,
      'Style looks better on you.',
      'GOLD MEMBER',
      2450,
      'admin',
      'active',
      1,
      'US',
      'USD',
      null,
      now
    );

    db.prepare(
      `INSERT INTO notification_prefs (user_id, order_updates, new_arrivals, member_exclusives)
       VALUES (?, 1, 1, 1)`
    ).run(DEMO_USER_ID);

    db.prepare(
      `INSERT INTO addresses (
        id, user_id, label, full_name, street, city, state, postal_code, country_code, country_name, city_state_zip, phone, is_default
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
    ).run(
      'addr_sophia_1',
      DEMO_USER_ID,
      'Atelier Residence',
      'Sophia Carter',
      '1234 Maple Avenue, Apt 5B',
      'New York',
      'NY',
      '10027',
      'US',
      'United States',
      'New York, NY 10027, United States',
      '+1 (917) 555-0134'
    );

    db.prepare(
      `INSERT INTO payment_methods (id, user_id, brand, last4, expiry, is_default)
       VALUES (?, ?, ?, ?, ?, 1)`
    ).run('pm_sophia_1', DEMO_USER_ID, 'Mastercard', '4242', '03/2028');

    db.prepare(
      `INSERT INTO payment_methods (id, user_id, brand, last4, expiry, is_default)
       VALUES (?, ?, ?, ?, ?, 0)`
    ).run('pm_sophia_2', DEMO_USER_ID, 'PayPal', 'carter', 'Verified');

    const initialWishlist = [
      ['tailored-blazer', 'Ivory'],
      ['signature-handbag', 'Black'],
      ['classic-sneakers', 'Beige'],
      ['ribbed-knit-top', 'Cream'],
      ['pleated-trousers', 'Ivory'],
      ['classic-sunglasses', 'Obsidian'],
    ];

    for (const [productId, color] of initialWishlist) {
      db.prepare(
        `INSERT INTO wishlist_items (id, user_id, product_id, selected_color, created_at)
         VALUES (?, ?, ?, ?, ?)`
      ).run(`wl_${crypto.randomUUID().slice(0, 8)}`, DEMO_USER_ID, productId, color, now);
    }

    const initialCart: Array<[string, string, string, number]> = [
      ['tailored-blazer', 'M', 'Ivory', 1],
      ['signature-handbag', 'One Size', 'Black', 1],
      ['classic-sneakers', '38', 'Beige', 1],
    ];

    for (const [productId, size, color, qty] of initialCart) {
      db.prepare(
        `INSERT INTO cart_items (id, user_id, product_id, size, color, quantity)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(`ci_${crypto.randomUUID().slice(0, 8)}`, DEMO_USER_ID, productId, size, color, qty);
    }

    const blazer = getCatalogProductById('tailored-blazer')!;
    db.prepare(
      `INSERT INTO orders (
        id, order_number, user_id, status, status_step, subtotal, discount, shipping_cost, tax, total,
        currency_code, fx_rate, country_code, shipping_method, shipping_address_json,
        payment_summary, payment_status, payment_tx_id, promo_code, estimated_delivery, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      'ord_akc10245',
      'AKC10245',
      DEMO_USER_ID,
      'Shipped',
      2,
      129,
      0,
      0,
      0,
      129,
      'USD',
      1,
      'US',
      'standard',
      JSON.stringify({
        fullName: 'Sophia Carter',
        street: '1234 Maple Avenue, Apt 5B',
        cityStateZip: 'New York, NY 10027, United States',
        countryCode: 'US',
        countryName: 'United States',
        postalCode: '10027',
        phone: '+1 (917) 555-0134',
      }),
      'Mastercard •••• 4242',
      'Captured',
      'tx_akc10245',
      null,
      'Mon, Mar 18, 2024',
      '2024-03-12T10:15:00.000Z'
    );

    db.prepare(
      `INSERT INTO order_items (id, order_id, product_id, title, price, size, color, quantity, image)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      'oi_akc10245_1',
      'ord_akc10245',
      blazer.id,
      blazer.title,
      blazer.price,
      'M',
      'Ivory',
      1,
      blazer.image
    );
  } else {
    // Ensure Sophia stays an active verified admin across upgrades
    db.prepare('UPDATE users SET role = ?, status = ?, email_verified = 1 WHERE id = ?').run(
      'admin',
      'active',
      DEMO_USER_ID
    );
  }

  // Ensure initial payment ledger entry and initial admin activity log exist
  const txExists = db
    .prepare('SELECT id FROM payment_transactions WHERE id = ?')
    .get('tx_akc10245') as { id: string } | undefined;
  if (!txExists) {
    db.prepare(
      `INSERT INTO payment_transactions (
        id, order_id, order_number, user_id, customer_email, method, brand, last4,
        amount_usd, currency_code, amount_local, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      'tx_akc10245',
      'ord_akc10245',
      'AKC10245',
      DEMO_USER_ID,
      DEMO_USER_EMAIL,
      'card',
      'Mastercard',
      '4242',
      129,
      'USD',
      129,
      'Captured',
      '2024-03-12T10:15:00.000Z'
    );
  }

  const evtCount = db.prepare('SELECT COUNT(*) as cnt FROM admin_events').get() as { cnt: number };
  if (evtCount.cnt === 0) {
    db.prepare(
      'INSERT INTO admin_events (type, message, actor, created_at) VALUES (?, ?, ?, ?)'
    ).run('system.ready', 'Atelier live operations console initialized', 'system', now);
  }
}

seedDemoAccount();

function migrateLegacyDemoImages() {
  const legacyPrefix = '%179602472%';
  for (const prod of PRODUCTS) {
    db.prepare(
      `UPDATE products SET image = ?, gallery_json = ? WHERE id = ? AND (image LIKE ? OR gallery_json LIKE ?)`
    ).run(prod.image, JSON.stringify(prod.gallery), prod.id, legacyPrefix, legacyPrefix);

    db.prepare(
      `UPDATE order_items SET image = ? WHERE product_id = ? AND image LIKE ?`
    ).run(prod.image, prod.id, legacyPrefix);
  }
  db.prepare(`UPDATE users SET avatar_url = ? WHERE avatar_url LIKE ?`).run(
    HERO_EDITORIAL_IMAGE,
    legacyPrefix
  );
}

migrateLegacyDemoImages();

export function mapUserRow(row: Record<string, unknown>): UserProfile {
  return {
    id: String(row.id),
    email: String(row.email),
    name: String(row.name),
    bio: String(row.bio || 'Style looks better on you.'),
    avatarUrl: String(row.avatar_url || HERO_EDITORIAL_IMAGE),
    tier: String(row.tier || 'ATELIER MEMBER'),
    points: Number(row.points || 0),
    role: row.role === 'admin' ? 'admin' : 'customer',
    status: row.status === 'suspended' ? 'suspended' : 'active',
    emailVerified: Boolean(row.email_verified),
    countryCode: String(row.country_code || 'US'),
    currencyCode: String(row.currency_code || 'USD'),
    oauthProvider: row.oauth_provider ? String(row.oauth_provider) : null,
    vipDiscountPct: row.vip_discount_pct != null ? Number(row.vip_discount_pct) : 0,
    customGreeting: row.custom_greeting ? String(row.custom_greeting) : null,
    conciergeNotes: row.concierge_notes ? String(row.concierge_notes) : null,
  };
}

export function getUserById(userId: string): UserProfile | null {
  const row = db
    .prepare(
      `SELECT id, email, name, avatar_url, bio, tier, points, role, status, email_verified,
              country_code, currency_code, oauth_provider, vip_discount_pct, custom_greeting, concierge_notes
       FROM users WHERE id = ?`
    )
    .get(userId) as Record<string, unknown> | undefined;
  return row ? mapUserRow(row) : null;
}

export function createUserAccount(params: {
  email: string;
  name: string;
  passwordHash?: string | null;
  avatarUrl?: string;
  oauthProvider?: string | null;
  oauthSubject?: string | null;
  emailVerified?: boolean;
  countryCode?: string;
  currencyCode?: string;
}): UserProfile {
  const id = `usr_${crypto.randomUUID().slice(0, 12)}`;
  const now = new Date().toISOString();
  const normalizedEmail = params.email.toLowerCase().trim();
  const avatar = params.avatarUrl || HERO_EDITORIAL_IMAGE;
  const isOwner = OWNER_ADMIN_EMAILS.has(normalizedEmail);
  const country = getCountryByCode(params.countryCode || 'US');
  const currency = getCurrencyInfo(params.currencyCode || country.currency).code;

  db.prepare(
    `INSERT INTO users (
      id, email, name, password_hash, avatar_url, bio, tier, points,
      role, status, email_verified, country_code, currency_code, oauth_provider, oauth_subject, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    normalizedEmail,
    params.name.trim(),
    params.passwordHash ?? null,
    avatar,
    'Style looks better on you.',
    isOwner ? 'GOLD MEMBER' : 'ATELIER MEMBER',
    250,
    isOwner ? 'admin' : 'customer',
    'active',
    params.emailVerified ? 1 : 0,
    country.code,
    currency,
    params.oauthProvider ?? null,
    params.oauthSubject ?? null,
    now
  );

  db.prepare(
    `INSERT INTO notification_prefs (user_id, order_updates, new_arrivals, member_exclusives)
     VALUES (?, 1, 1, 1)`
  ).run(id);

  db.prepare(
    `INSERT INTO addresses (
      id, user_id, label, full_name, street, city, state, postal_code, country_code, country_name, city_state_zip, phone, is_default
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
  ).run(
    `addr_${crypto.randomUUID().slice(0, 8)}`,
    id,
    'Home',
    params.name.trim(),
    '420 Mercer Street, Suite 4A',
    'New York',
    'NY',
    '10013',
    country.code,
    country.name,
    `New York, NY 10013, ${country.name}`,
    '+1 (212) 555-0188'
  );

  db.prepare(
    `INSERT INTO payment_methods (id, user_id, brand, last4, expiry, is_default)
     VALUES (?, ?, ?, ?, ?, 1)`
  ).run(`pm_${crypto.randomUUID().slice(0, 8)}`, id, 'Visa', '8421', '09/2028');

  return getUserById(id)!;
}

export function getUserCart(userId: string): CartItem[] {
  const rows = db
    .prepare('SELECT id, product_id, size, color, quantity FROM cart_items WHERE user_id = ?')
    .all(userId) as Array<{
    id: string;
    product_id: string;
    size: string;
    color: string;
    quantity: number;
  }>;

  const settings = getStorefrontSettings();
  const items: CartItem[] = [];
  for (const row of rows) {
    const product = getCatalogProductById(row.product_id);
    if (!product) continue;
    const colorObj = product.colors.find((c) => c.name === row.color) || product.colors[0];
    const sale = getProductSaleInfo(product, settings.globalDiscountPct);
    const variantImage =
      colorObj?.image ||
      product.gallery.find((g) => g.colorName?.toLowerCase() === colorObj.name.toLowerCase())?.url ||
      product.image;
    items.push({
      id: row.id,
      productId: product.id,
      title: product.title,
      price: sale.effectivePrice,
      size: row.size,
      color: colorObj.name,
      colorHex: colorObj.hex,
      quantity: row.quantity,
      image: variantImage,
      availableSizes: product.sizes,
    });
  }
  return items;
}

export function getUserWishlist(userId: string): WishlistItem[] {
  const rows = db
    .prepare(
      'SELECT product_id, selected_color, created_at FROM wishlist_items WHERE user_id = ? ORDER BY created_at DESC'
    )
    .all(userId) as Array<{ product_id: string; selected_color: string; created_at: string }>;

  return rows
    .filter((r) => Boolean(getCatalogProductById(r.product_id)))
    .map((r) => ({
      productId: r.product_id,
      selectedColor: r.selected_color,
      createdAt: r.created_at,
    }));
}

export function getUserAddresses(userId: string): Address[] {
  const rows = db
    .prepare(
      `SELECT id, label, full_name, street, city, state, postal_code, country_code, country_name,
              city_state_zip, phone, is_default
       FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC`
    )
    .all(userId) as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: String(r.id),
    label: String(r.label || 'Home'),
    fullName: String(r.full_name),
    street: String(r.street),
    city: String(r.city || ''),
    state: String(r.state || ''),
    postalCode: String(r.postal_code || ''),
    countryCode: String(r.country_code || 'US'),
    countryName: String(r.country_name || 'United States'),
    cityStateZip: String(r.city_state_zip),
    phone: String(r.phone),
    isDefault: Boolean(r.is_default),
  }));
}

export function getUserPaymentMethods(userId: string): PaymentMethod[] {
  const rows = db
    .prepare(
      'SELECT id, brand, last4, expiry, is_default FROM payment_methods WHERE user_id = ? ORDER BY is_default DESC'
    )
    .all(userId) as Array<{
    id: string;
    brand: string;
    last4: string;
    expiry: string;
    is_default: number;
  }>;

  return rows.map((r) => ({
    id: r.id,
    brand: r.brand as PaymentMethod['brand'],
    last4: r.last4,
    expiry: r.expiry,
    isDefault: Boolean(r.is_default),
  }));
}

function mapOrderRow(row: Record<string, unknown>): OrderRecord {
  const itemRows = db
    .prepare('SELECT product_id, title, price, size, color, quantity, image FROM order_items WHERE order_id = ?')
    .all(String(row.id)) as Array<Record<string, unknown>>;

  return {
    id: String(row.id),
    orderNumber: String(row.order_number),
    userId: String(row.user_id),
    userName: row.user_name ? String(row.user_name) : undefined,
    userEmail: row.user_email ? String(row.user_email) : undefined,
    status: String(row.status),
    statusStep: Number(row.status_step),
    subtotal: Number(row.subtotal),
    discount: Number(row.discount),
    shippingCost: Number(row.shipping_cost),
    tax: Number(row.tax),
    total: Number(row.total),
    currencyCode: String(row.currency_code || 'USD'),
    fxRate: Number(row.fx_rate || 1),
    countryCode: String(row.country_code || 'US'),
    shippingMethod: (String(row.shipping_method) as 'standard' | 'express') || 'standard',
    shippingNotes: row.shipping_notes ? String(row.shipping_notes) : null,
    shippingAddress: JSON.parse(String(row.shipping_address_json)),
    paymentSummary: String(row.payment_summary),
    paymentStatus: (String(row.payment_status || 'Captured') as OrderRecord['paymentStatus']),
    paymentTxId: String(row.payment_tx_id || ''),
    promoCode: row.promo_code ? String(row.promo_code) : null,
    estimatedDelivery: String(row.estimated_delivery),
    createdAt: String(row.created_at),
    items: itemRows.map((ir) => ({
      productId: String(ir.product_id),
      title: String(ir.title),
      price: Number(ir.price),
      size: String(ir.size),
      color: String(ir.color),
      quantity: Number(ir.quantity),
      image: String(ir.image),
    })),
  };
}

export function getUserOrders(userId: string): OrderRecord[] {
  const orderRows = db
    .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId) as Array<Record<string, unknown>>;
  return orderRows.map(mapOrderRow);
}

export function getUserNotificationPrefs(userId: string): NotificationPrefs {
  const row = db
    .prepare('SELECT order_updates, new_arrivals, member_exclusives FROM notification_prefs WHERE user_id = ?')
    .get(userId) as { order_updates: number; new_arrivals: number; member_exclusives: number } | undefined;

  if (!row) {
    return { orderUpdates: true, newArrivals: true, memberExclusives: true };
  }
  return {
    orderUpdates: Boolean(row.order_updates),
    newArrivals: Boolean(row.new_arrivals),
    memberExclusives: Boolean(row.member_exclusives),
  };
}

export function createOrderFromServerCart(params: {
  userId: string;
  shippingMethod: 'standard' | 'express';
  shippingNotes?: string | null;
  countryCode?: string;
  currencyCode?: string;
  shippingAddress: {
    fullName: string;
    street: string;
    cityStateZip: string;
    phone: string;
    countryCode?: string;
    countryName?: string;
    postalCode?: string;
  };
  paymentMethodType: 'card' | 'saved' | 'paypal' | 'apple_pay' | 'cod';
  paymentBrand: string;
  paymentLast4: string;
  paymentSummary: string;
  promoCode?: string | null;
  itemsOverride?: Array<{ productId: string; size: string; color: string; quantity: number }>;
}): OrderRecord {
  const user = getUserById(params.userId);
  if (!user) {
    throw new Error('Account not found.');
  }

  const serverCart = getUserCart(params.userId);
  const sourceItems =
    serverCart.length > 0
      ? serverCart.map((c) => ({
          product: getCatalogProductById(c.productId)!,
          size: c.size,
          color: c.color,
          quantity: c.quantity,
        }))
      : (params.itemsOverride || [])
          .map((item) => {
            const p = getCatalogProductById(item.productId);
            if (!p) return null;
            return {
              product: p,
              size: item.size || p.sizes[0],
              color: item.color || p.colors[0].name,
              quantity: Math.max(1, Math.min(20, Math.floor(item.quantity || 1))),
            };
          })
          .filter((x): x is NonNullable<typeof x> => Boolean(x));

  if (sourceItems.length === 0) {
    throw new Error('Cannot place order with an empty bag.');
  }

  const country = getCountryByCode(params.countryCode || params.shippingAddress.countryCode || user.countryCode);
  const currency = getCurrencyInfo(params.currencyCode || country.currency);
  const settings = getStorefrontSettings();
  if (settings.maintenanceMode) {
    throw new Error('Checkout is temporarily paused for atelier maintenance.');
  }

  // Authoritative server-side pricing using catalog USD prices + active store sale + VIP discount + zone & tax
  const totals = calculateOrderTotals({
    items: sourceItems.map((s) => ({
      price: getProductSaleInfo(s.product, settings.globalDiscountPct).effectivePrice,
      quantity: s.quantity,
    })),
    shippingMethod: params.shippingMethod,
    promoCode: params.promoCode,
    vipDiscountPct: user.vipDiscountPct || 0,
    freeThresholdOverrideUsd: settings.freeShippingThresholdUsd,
    includeTax: true,
    countryCode: country.code,
  });

  const orderId = `ord_${crypto.randomUUID().slice(0, 10)}`;
  const orderNumber = `AKC${Math.floor(10000 + crypto.randomInt(89999))}`;
  const txId = `tx_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  const now = new Date();
  const estimatedDelivery = formatEstimatedDeliveryWindow(params.shippingMethod, country.code, now);
  const paymentStatus = params.paymentMethodType === 'cod' ? 'Pending COD' : 'Captured';
  const amountLocal = convertUsdToCurrency(totals.total, currency.code);

  const sanitizedShippingNotes = normalizeOrderNote(params.shippingNotes);

  db.exec('BEGIN');
  try {
    db.prepare(
      `INSERT INTO orders (
        id, order_number, user_id, status, status_step, subtotal, discount, shipping_cost, tax, total,
        currency_code, fx_rate, country_code, shipping_method, shipping_notes, shipping_address_json,
        payment_summary, payment_status, payment_tx_id, promo_code, estimated_delivery, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      orderId,
      orderNumber,
      params.userId,
      getOrderStatusLabel(0),
      0,
      totals.subtotal,
      totals.discount,
      totals.shippingCost,
      totals.tax,
      totals.total,
      currency.code,
      currency.rateFromUsd,
      country.code,
      params.shippingMethod,
      sanitizedShippingNotes,
      JSON.stringify({
        ...params.shippingAddress,
        countryCode: country.code,
        countryName: country.name,
      }),
      params.paymentSummary,
      paymentStatus,
      txId,
      params.promoCode ? params.promoCode.trim().toUpperCase() : null,
      estimatedDelivery,
      now.toISOString()
    );

    db.prepare(
      `INSERT INTO payment_transactions (
        id, order_id, order_number, user_id, customer_email, method, brand, last4,
        amount_usd, currency_code, amount_local, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      txId,
      orderId,
      orderNumber,
      params.userId,
      user.email,
      params.paymentMethodType,
      params.paymentBrand,
      params.paymentLast4,
      totals.total,
      currency.code,
      amountLocal,
      paymentStatus,
      now.toISOString()
    );

    for (const entry of sourceItems) {
      db.prepare(
        `INSERT INTO order_items (id, order_id, product_id, title, price, size, color, quantity, image)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        `oi_${crypto.randomUUID().slice(0, 10)}`,
        orderId,
        entry.product.id,
        entry.product.title,
        entry.product.price,
        entry.size,
        entry.color,
        entry.quantity,
        entry.product.image
      );
    }

    db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(params.userId);
    db.prepare('UPDATE users SET points = points + ? WHERE id = ?').run(totals.pointsEarned, params.userId);
    const updatedUser = db.prepare('SELECT points FROM users WHERE id = ?').get(params.userId) as {
      points: number;
    };
    if (updatedUser && updatedUser.points >= 2000) {
      db.prepare('UPDATE users SET tier = ? WHERE id = ?').run('GOLD MEMBER', params.userId);
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return getUserOrders(params.userId).find((o) => o.id === orderId)!;
}

export function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function recordOutboxEmail(params: {
  recipientEmail: string;
  kind: 'verification' | 'password_reset' | 'order_confirmation';
  subject: string;
  bodyPreview: string;
  actionUrl?: string | null;
  status: string;
}): OutboxEmailRecord {
  const id = `mail_${crypto.randomUUID().slice(0, 10)}`;
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO email_outbox (id, recipient_email, kind, subject, body_preview, action_url, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    params.recipientEmail.toLowerCase(),
    params.kind,
    params.subject,
    params.bodyPreview,
    params.actionUrl ?? null,
    params.status,
    now
  );
  return {
    id,
    recipientEmail: params.recipientEmail.toLowerCase(),
    kind: params.kind,
    subject: params.subject,
    bodyPreview: params.bodyPreview,
    actionUrl: params.actionUrl ?? null,
    status: params.status,
    createdAt: now,
  };
}

export function logAdminEvent(type: string, message: string, actor: string): AdminActivityEvent {
  const now = new Date().toISOString();
  const res = db
    .prepare('INSERT INTO admin_events (type, message, actor, created_at) VALUES (?, ?, ?, ?)')
    .run(type, message, actor, now);
  return {
    id: Number(res.lastInsertRowid),
    type,
    message,
    actor,
    createdAt: now,
  };
}

export function saveCookieConsent(params: {
  userId?: string | null;
  visitorId: string;
  preferences: boolean;
  personalization: boolean;
  analytics: boolean;
}): CookieConsentState {
  const now = new Date().toISOString();
  const existing = db
    .prepare('SELECT id FROM cookie_consents WHERE visitor_id = ?')
    .get(params.visitorId) as { id: string } | undefined;

  if (existing) {
    db.prepare(
      `UPDATE cookie_consents
       SET user_id = COALESCE(?, user_id), essential = 1, preferences = ?, personalization = ?, analytics = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      params.userId ?? null,
      params.preferences ? 1 : 0,
      params.personalization ? 1 : 0,
      params.analytics ? 1 : 0,
      now,
      existing.id
    );
  } else {
    db.prepare(
      `INSERT INTO cookie_consents (id, user_id, visitor_id, essential, preferences, personalization, analytics, updated_at)
       VALUES (?, ?, ?, 1, ?, ?, ?, ?)`
    ).run(
      `ck_${crypto.randomUUID().slice(0, 10)}`,
      params.userId ?? null,
      params.visitorId,
      params.preferences ? 1 : 0,
      params.personalization ? 1 : 0,
      params.analytics ? 1 : 0,
      now
    );
  }

  return {
    decided: true,
    essential: true,
    preferences: params.preferences,
    personalization: params.personalization,
    analytics: params.analytics,
    updatedAt: now,
  };
}

export function getAdminDashboardSnapshot(systemStatus: AdminDashboardSnapshot['systemStatus']): AdminDashboardSnapshot {
  const userRows = db
    .prepare(
      `SELECT u.id, u.email, u.name, u.avatar_url, u.bio, u.tier, u.points, u.role, u.status,
              u.email_verified, u.country_code, u.currency_code, u.oauth_provider,
              u.vip_discount_pct, u.custom_greeting, u.concierge_notes, u.created_at,
              COUNT(o.id) as orders_count, COALESCE(SUM(o.total), 0) as total_spent
       FROM users u
       LEFT JOIN orders o ON o.user_id = u.id
       GROUP BY u.id
       ORDER BY u.created_at DESC`
    )
    .all() as Array<Record<string, unknown>>;

  const users: AdminUserSummary[] = userRows.map((row) => ({
    ...mapUserRow(row),
    createdAt: String(row.created_at),
    ordersCount: Number(row.orders_count || 0),
    totalSpentUsd: Number(row.total_spent || 0),
  }));

  const orderRows = db
    .prepare(
      `SELECT o.*, u.name as user_name, u.email as user_email
       FROM orders o
       JOIN users u ON u.id = o.user_id
       ORDER BY o.created_at DESC
       LIMIT 100`
    )
    .all() as Array<Record<string, unknown>>;
  const orders = orderRows.map(mapOrderRow);

  const txRows = db
    .prepare('SELECT * FROM payment_transactions ORDER BY created_at DESC LIMIT 100')
    .all() as Array<Record<string, unknown>>;
  const payments: PaymentTransactionRecord[] = txRows.map((r) => ({
    id: String(r.id),
    orderId: String(r.order_id),
    orderNumber: String(r.order_number),
    userId: String(r.user_id),
    customerEmail: String(r.customer_email || ''),
    method: String(r.method),
    brand: String(r.brand),
    last4: String(r.last4),
    amountUsd: Number(r.amount_usd),
    currencyCode: String(r.currency_code || 'USD'),
    amountLocal: Number(r.amount_local),
    status: String(r.status) as PaymentTransactionRecord['status'],
    createdAt: String(r.created_at),
  }));

  const mailRows = db
    .prepare('SELECT * FROM email_outbox ORDER BY created_at DESC LIMIT 60')
    .all() as Array<Record<string, unknown>>;
  const outbox: OutboxEmailRecord[] = mailRows.map((r) => ({
    id: String(r.id),
    recipientEmail: String(r.recipient_email),
    kind: String(r.kind) as OutboxEmailRecord['kind'],
    subject: String(r.subject),
    bodyPreview: String(r.body_preview),
    actionUrl: r.action_url ? String(r.action_url) : null,
    status: String(r.status),
    createdAt: String(r.created_at),
  }));

  const eventRows = db
    .prepare('SELECT * FROM admin_events ORDER BY id DESC LIMIT 40')
    .all() as Array<Record<string, unknown>>;
  const events: AdminActivityEvent[] = eventRows.map((r) => ({
    id: Number(r.id),
    type: String(r.type),
    message: String(r.message),
    actor: String(r.actor),
    createdAt: String(r.created_at),
  }));

  const productCount = (db.prepare('SELECT COUNT(*) as cnt FROM products').get() as { cnt: number }).cnt;
  const cookieTotal = (db.prepare('SELECT COUNT(*) as cnt FROM cookie_consents').get() as { cnt: number }).cnt;
  const cookieOptIn = (
    db.prepare('SELECT COUNT(*) as cnt FROM cookie_consents WHERE analytics = 1').get() as { cnt: number }
  ).cnt;

  const totalRevenueUsd = orders
    .filter((o) => o.paymentStatus !== 'Refunded')
    .reduce((sum, o) => sum + o.total, 0);

  return {
    kpis: {
      totalRevenueUsd: Math.round(totalRevenueUsd * 100) / 100,
      totalOrders: orders.length,
      pendingOrders: orders.filter((o) => o.statusStep < 4).length,
      totalUsers: users.length,
      verifiedUsers: users.filter((u) => u.emailVerified).length,
      suspendedUsers: users.filter((u) => u.status === 'suspended').length,
      totalProducts: productCount,
      cookieOptInRate: cookieTotal > 0 ? Math.round((cookieOptIn / cookieTotal) * 100) : 100,
    },
    users,
    orders,
    payments,
    outbox,
    events,
    storeSettings: getStorefrontSettings(),
    categories: getAllCategories(),
    pages: getAllCustomPages(false),
    systemStatus,
  };
}

export function cleanupExpiredOauthStates(): void {
  const cutoff = Date.now() - 10 * 60 * 1000;
  db.prepare('DELETE FROM oauth_states WHERE created_at < ?').run(cutoff);
  const now = Date.now();
  db.prepare('DELETE FROM email_verification_tokens WHERE expires_at < ?').run(now);
  db.prepare('DELETE FROM password_reset_tokens WHERE expires_at < ?').run(now);
}

export { PRODUCTS };
