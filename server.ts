import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import {
  cleanupExpiredOauthStates,
  createOrderFromServerCart,
  createUserAccount,
  db,
  deleteCatalogProduct,
  deleteCustomPage,
  deleteStoreCategory,
  DEMO_USER_EMAIL,
  DEMO_USER_ID,
  getAdminDashboardSnapshot,
  getAllCategories,
  getAllCustomPages,
  getAllProducts,
  getCatalogProductById,
  getCustomPageById,
  getStoreCategoryById,
  getStorefrontSettings,
  getUserAddresses,
  getUserById,
  getUserCart,
  getUserNotificationPrefs,
  getUserOrders,
  getUserPaymentMethods,
  getUserWishlist,
  hashToken,
  logAdminEvent,
  OWNER_ADMIN_EMAILS,
  recordOutboxEmail,
  reorderStoreCategories,
  saveCookieConsent,
  updateStorefrontSettings,
  upsertCatalogProduct,
  upsertCustomPage,
  upsertStoreCategory,
} from './server/db.ts';
import {
  createSessionToken,
  generatePkcePair,
  hashPassword,
  isValidEmail,
  parseCookieHeader,
  verifyPassword,
  verifySessionToken,
} from './server/authUtils.ts';
import { HERO_EDITORIAL_IMAGE } from './src/data/catalog.ts';
import { getOrderStatusLabel, normalizeOrderNote, slugifyText } from './src/lib/commerce.ts';
import {
  CURRENCIES,
  COUNTRY_LIST,
  detectCountryFromHints,
  formatMoney,
  getCountryByCode,
  getCurrencyInfo,
} from './src/lib/countries.ts';
import type { CustomPage, Product, StoreCategory, UserProfile } from './src/types.ts';

const SESSION_COOKIE_NAME = 'akcodes_session';
const CONSENT_COOKIE_NAME = 'akcodes_cookie_consent';
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface AuthenticatedRequest extends Request {
  userId?: string;
  currentUser?: UserProfile;
  authViaCookie?: boolean;
}

const adminStreamClients = new Set<Response>();

function broadcastAdminUpdate(type: string, message: string, actor: string): void {
  const evt = logAdminEvent(type, message, actor);
  const payload = JSON.stringify({ event: evt, timestamp: evt.createdAt });
  for (const client of adminStreamClients) {
    try {
      client.write(`event: admin_update\ndata: ${payload}\n\n`);
    } catch {
      adminStreamClients.delete(client);
    }
  }
}

function getAppBaseUrl(): string {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl && envUrl !== 'MY_APP_URL') {
    return envUrl.replace(/\/+$/, '');
  }
  return 'http://localhost:3000';
}

function getOAuthCallbackUrl(provider: 'google' | 'apple'): string {
  return `${getAppBaseUrl()}/auth/callback/${provider}`;
}

function isGoogleOAuthConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim());
}

function isAppleOAuthConfigured(): boolean {
  return Boolean(process.env.APPLE_CLIENT_ID?.trim() && process.env.APPLE_CLIENT_SECRET?.trim());
}

function isResendConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

function isSmtpConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST?.trim() || isResendConfigured());
}

async function dispatchEmail(params: {
  to: string;
  kind: 'verification' | 'password_reset' | 'order_confirmation';
  subject: string;
  bodyPreview: string;
  html: string;
  actionUrl?: string | null;
}): Promise<{ deliveredVia: 'resend' | 'outbox' }> {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.SMTP_FROM?.trim() || 'Sundas Collection .com <onboarding@resend.dev>';

  if (resendKey) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [params.to],
          subject: params.subject,
          html: params.html,
        }),
      });
      if (res.ok) {
        recordOutboxEmail({
          recipientEmail: params.to,
          kind: params.kind,
          subject: params.subject,
          bodyPreview: params.bodyPreview,
          actionUrl: params.actionUrl,
          status: 'Sent via Resend',
        });
        return { deliveredVia: 'resend' };
      }
    } catch {
      // Fall through to Outbox log on transient mail delivery failure
    }
  }

  recordOutboxEmail({
    recipientEmail: params.to,
    kind: params.kind,
    subject: params.subject,
    bodyPreview: params.bodyPreview,
    actionUrl: params.actionUrl,
    status: 'Queued in Outbox',
  });
  return { deliveredVia: 'outbox' };
}

function setBrowserCookie(
  req: Request,
  res: Response,
  name: string,
  value: string,
  options: { httpOnly: boolean; maxAgeSeconds: number }
): void {
  const isHttps =
    req.secure || req.headers['x-forwarded-proto'] === 'https' || getAppBaseUrl().startsWith('https://');
  const cookieParts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    ...(options.httpOnly ? ['HttpOnly'] : []),
    `Max-Age=${options.maxAgeSeconds}`,
  ];
  if (isHttps) {
    cookieParts.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    cookieParts.push('SameSite=Lax');
  }
  res.append('Set-Cookie', cookieParts.join('; '));
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  setBrowserCookie(req, res, SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    maxAgeSeconds: 604800,
  });
}

function clearSessionCookie(req: Request, res: Response): void {
  setBrowserCookie(req, res, SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    maxAgeSeconds: 0,
  });
}

function extractSession(req: AuthenticatedRequest): { userId: string; viaCookie: boolean } | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const payload = verifySessionToken(token, SESSION_SECRET);
    if (payload) {
      return { userId: payload.userId, viaCookie: false };
    }
  }

  const queryToken = typeof req.query.token === 'string' ? req.query.token.trim() : '';
  if (queryToken) {
    const payload = verifySessionToken(queryToken, SESSION_SECRET);
    if (payload) {
      return { userId: payload.userId, viaCookie: false };
    }
  }

  const cookies = parseCookieHeader(req.headers.cookie);
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  if (cookieToken) {
    const payload = verifySessionToken(cookieToken, SESSION_SECRET);
    if (payload) {
      return { userId: payload.userId, viaCookie: true };
    }
  }
  return null;
}

function verifyCsrfForCookieMutation(req: Request): boolean {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    return true;
  }
  if (req.headers['x-requested-with'] === 'XMLHttpRequest') {
    return true;
  }
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host;
  if (!origin || !host) return true;
  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const session = extractSession(req);
  if (!session) {
    res.status(401).json({ error: 'Authentication required. Please sign in to continue.' });
    return;
  }
  if (session.viaCookie && !verifyCsrfForCookieMutation(req)) {
    res.status(403).json({ error: 'Cross-origin request verification failed.' });
    return;
  }
  const user = getUserById(session.userId);
  if (!user) {
    res.status(401).json({ error: 'Session no longer valid.' });
    return;
  }
  if (user.status === 'suspended') {
    res.status(403).json({ error: 'This account has been suspended by an administrator.' });
    return;
  }
  req.userId = user.id;
  req.currentUser = user;
  req.authViaCookie = session.viaCookie;
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (!req.currentUser || req.currentUser.role !== 'admin') {
      res.status(403).json({ error: 'Administrator privileges required.' });
      return;
    }
    next();
  });
}

function buildAuthBundle(userId: string) {
  const user = getUserById(userId)!;
  return {
    user,
    cart: getUserCart(userId),
    wishlist: getUserWishlist(userId),
    addresses: getUserAddresses(userId),
    paymentMethods: getUserPaymentMethods(userId),
    orders: getUserOrders(userId),
    notifications: getUserNotificationPrefs(userId),
  };
}

async function createAndSendEmailVerification(user: UserProfile): Promise<{
  deliveredVia: 'resend' | 'outbox';
  previewUrl?: string;
}> {
  const rawToken = crypto.randomBytes(24).toString('hex');
  const tokenHash = hashToken(rawToken);
  const now = new Date().toISOString();
  const expiresAt = Date.now() + 24 * 60 * 60 * 1000;

  db.prepare('DELETE FROM email_verification_tokens WHERE user_id = ?').run(user.id);
  db.prepare(
    'INSERT INTO email_verification_tokens (token_hash, user_id, email, expires_at, created_at) VALUES (?, ?, ?, ?, ?)'
  ).run(tokenHash, user.id, user.email, expiresAt, now);

  const actionUrl = `${getAppBaseUrl()}/?verifyToken=${encodeURIComponent(rawToken)}`;
  const delivery = await dispatchEmail({
    to: user.email,
    kind: 'verification',
    subject: 'Verify your Sundas Collection .com email address',
    bodyPreview: `Confirm your email address (${user.email}) to activate verified member checkout & recovery.`,
    actionUrl,
    html: `<p>Hello ${user.name},</p><p>Click to verify your email address for Sundas Collection .com:</p><p><a href="${actionUrl}">${actionUrl}</a></p>`,
  });

  return {
    deliveredVia: delivery.deliveredVia,
    previewUrl: delivery.deliveredVia === 'outbox' ? `/?verifyToken=${encodeURIComponent(rawToken)}` : undefined,
  };
}

async function createAndSendPasswordReset(user: UserProfile): Promise<void> {
  const rawToken = crypto.randomBytes(24).toString('hex');
  const tokenHash = hashToken(rawToken);
  const now = new Date().toISOString();
  const expiresAt = Date.now() + 15 * 60 * 1000;

  db.prepare('DELETE FROM password_reset_tokens WHERE user_id = ?').run(user.id);
  db.prepare(
    'INSERT INTO password_reset_tokens (token_hash, user_id, email, expires_at, created_at) VALUES (?, ?, ?, ?, ?)'
  ).run(tokenHash, user.id, user.email, expiresAt, now);

  const actionUrl = `${getAppBaseUrl()}/?resetToken=${encodeURIComponent(rawToken)}`;
  await dispatchEmail({
    to: user.email,
    kind: 'password_reset',
    subject: 'Reset your Sundas Collection .com password',
    bodyPreview: `Password reset link requested for ${user.email} (expires in 15 minutes).`,
    actionUrl,
    html: `<p>Hello ${user.name},</p><p>Reset your password using this 15-minute link:</p><p><a href="${actionUrl}">${actionUrl}</a></p>`,
  });
}

function renderPopupCallbackHtml(payload: { ok: boolean; token?: string; user?: unknown; error?: string }): string {
  const serialized = JSON.stringify(payload).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Sundas Collection .com Authentication</title>
    <style>
      body { font-family: system-ui, sans-serif; background: #FFFFFF; color: #1C1917; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }
      .card { background: #fff; border: 1px solid #ECE7DF; border-radius: 20px; padding: 32px; text-align: center; max-width: 360px; box-shadow: 0 12px 30px rgba(0,0,0,0.06); }
      h1 { font-family: Georgia, serif; font-size: 20px; margin: 12px 0 8px; }
      p { font-size: 14px; color: #6B655E; margin: 0; }
    </style>
  </head>
  <body>
    <div class="card">
      <svg width="48" height="48" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" style="margin:0 auto;display:block">
        <rect x="2" y="2" width="60" height="60" rx="15" fill="#1C1917"/>
        <rect x="5.5" y="5.5" width="53" height="53" rx="12" stroke="#9A7445" stroke-width="1.5"/>
        <path d="M31.5 23.5C31.5 21.1 28.9 19.6 25.5 19.6C21.8 19.6 19.3 21.4 19.3 24.2C19.3 27.2 22.1 28.4 25.8 29.5C29.7 30.7 32.3 32.1 32.3 35.6C32.3 39.1 29.2 41.4 24.9 41.4C21.2 41.4 18.6 39.8 18.2 37.3" stroke="#FAF7F2" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M46.4 25.4C44.9 22.8 42.1 21.3 38.8 21.3C33.7 21.3 30.1 25.2 30.1 30.9C30.1 36.7 33.7 40.7 39 40.7C42.3 40.7 45.1 39.1 46.5 36.4" stroke="#C8A26A" stroke-width="2.8" stroke-linecap="round"/>
      </svg>
      <h1>Sundas Collection<span style="color:#9A7445">.com</span></h1>
      <p id="status">${payload.ok ? 'Authentication verified. Returning to your session…' : 'Authentication could not be completed.'}</p>
    </div>
    <script>
      (function () {
        var result = ${serialized};
        if (window.opener) {
          if (result.ok) {
            window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS', token: result.token, user: result.user }, '*');
          } else {
            window.opener.postMessage({ type: 'OAUTH_AUTH_ERROR', error: result.error || 'OAuth failed' }, '*');
          }
          setTimeout(function () { window.close(); }, 350);
        } else {
          window.location.href = '/';
        }
      })();
    </script>
  </body>
</html>`;
}

const uploadsDir = path.resolve(process.cwd(), '.data', 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

function isSafeImageReference(url: string): boolean {
  const trimmed = url.trim();
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/uploads/')) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function detectImageMagicBytes(buf: Buffer): 'png' | 'jpg' | 'webp' | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'png';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY');
}

function getSystemStatusSnapshot() {
  const appUrl = getAppBaseUrl();
  const googleCb = getOAuthCallbackUrl('google');
  const appleCb = getOAuthCallbackUrl('apple');
  const geminiConfigured = isGeminiConfigured();
  const adminPasscodeConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim());
  const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY?.trim());
  const googleOAuthConfigured = isGoogleOAuthConfigured();
  const appleOAuthConfigured = isAppleOAuthConfigured();
  const resendConfigured = isResendConfigured();
  const smtpConfigured = isSmtpConfigured();

  return {
    smtpConfigured,
    stripeConfigured,
    googleOAuthConfigured,
    appleOAuthConfigured,
    geminiConfigured,
    adminPasscodeConfigured,
    appUrl,
    callbackUrls: {
      google: googleCb,
      apple: appleCb,
    },
    envChecklist: [
      {
        key: 'GEMINI_API_KEY',
        label: 'Google Gemini AI Models API Key',
        category: 'AI' as const,
        configured: geminiConfigured,
        whereToSet: 'AI Studio → Settings > Secrets (or server .env)',
        description: 'Powers all Gemini 4, 3.1 Flash Lite, Imagen / Nano Banana, TTS & Embedding models strictly from server.ts.',
      },
      {
        key: 'GOOGLE_CLIENT_ID',
        label: 'Google OAuth 2.0 Client ID',
        category: 'OAuth & Auth' as const,
        configured: Boolean(process.env.GOOGLE_CLIENT_ID?.trim()),
        whereToSet: 'AI Studio → Settings > Secrets + Google Cloud Console',
        description: `Authorize redirect URI: ${googleCb}`,
      },
      {
        key: 'GOOGLE_CLIENT_SECRET',
        label: 'Google OAuth 2.0 Client Secret',
        category: 'OAuth & Auth' as const,
        configured: Boolean(process.env.GOOGLE_CLIENT_SECRET?.trim()),
        whereToSet: 'AI Studio → Settings > Secrets (never expose in frontend)',
        description: 'Paired with GOOGLE_CLIENT_ID for PKCE server token exchange.',
      },
      {
        key: 'APPLE_CLIENT_ID',
        label: 'Apple Sign-In Service ID',
        category: 'OAuth & Auth' as const,
        configured: Boolean(process.env.APPLE_CLIENT_ID?.trim()),
        whereToSet: 'AI Studio → Settings > Secrets + Apple Developer Portal',
        description: `Authorize return URL: ${appleCb}`,
      },
      {
        key: 'APPLE_CLIENT_SECRET',
        label: 'Apple Sign-In Private Key / Client Secret',
        category: 'OAuth & Auth' as const,
        configured: Boolean(process.env.APPLE_CLIENT_SECRET?.trim()),
        whereToSet: 'AI Studio → Settings > Secrets (server-only)',
        description: 'Paired with APPLE_CLIENT_ID for Sign in with Apple verification.',
      },
      {
        key: 'STRIPE_SECRET_KEY',
        label: 'Stripe Live / Test Secret Key',
        category: 'Payments' as const,
        configured: stripeConfigured,
        whereToSet: 'AI Studio → Settings > Secrets + Stripe Dashboard',
        description: 'Upgrades checkout from Server Tokenized Ledger to live Stripe charges.',
      },
      {
        key: 'RESEND_API_KEY',
        label: 'Resend Transactional Email API Key',
        category: 'Email' as const,
        configured: resendConfigured,
        whereToSet: 'AI Studio → Settings > Secrets + Resend.com',
        description: 'Dispatches verification links, password resets, and order confirmation emails.',
      },
      {
        key: 'SMTP_HOST',
        label: 'Custom SMTP Host / Mail Server',
        category: 'Email' as const,
        configured: Boolean(process.env.SMTP_HOST?.trim()),
        whereToSet: 'AI Studio → Settings > Secrets (SMTP_HOST, SMTP_FROM)',
        description: 'Alternative mail relay when not using Resend API.',
      },
      {
        key: 'ADMIN_PASSCODE',
        label: 'Admin Role Claim Passcode',
        category: 'Domain & Admin' as const,
        configured: adminPasscodeConfigured,
        whereToSet: 'AI Studio → Settings > Secrets (server-only)',
        description: 'Lets authorized team members claim admin access from Account Profile.',
      },
      {
        key: 'APP_URL',
        label: 'Public Storefront Domain URL',
        category: 'Domain & Admin' as const,
        configured: Boolean(process.env.APP_URL?.trim() && process.env.APP_URL?.trim() !== 'MY_APP_URL'),
        whereToSet: 'AI Studio → Settings > Secrets / Cloud Run Env',
        description: `Current base URL: ${appUrl}`,
      },
    ],
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '6mb' }));
  app.use(express.urlencoded({ extended: false }));

  // Serve uploaded product images safely with path confinement
  app.get('/uploads/:filename', (req, res) => {
    const filename = String(req.params.filename || '');
    if (!/^[a-zA-Z0-9_-]+\.(png|jpg|jpeg|webp)$/.test(filename)) {
      res.status(400).send('Invalid filename');
      return;
    }
    const resolved = path.resolve(uploadsDir, filename);
    if (!resolved.startsWith(uploadsDir + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).send('Not found');
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(resolved);
  });

  // Locale & Automatic Currency Detection
  app.get('/api/locale', (req, res) => {
    const geoHeader =
      (req.headers['cf-ipcountry'] as string) ||
      (req.headers['x-appengine-country'] as string) ||
      (req.headers['x-country-code'] as string) ||
      (typeof req.query.country === 'string' ? req.query.country : '');
    const timeZone = typeof req.query.tz === 'string' ? req.query.tz : '';
    const acceptLanguage = req.headers['accept-language'] || '';
    const detected = detectCountryFromHints({
      geoCountry: geoHeader,
      timeZone,
      acceptLanguage,
    });
    res.json({
      detectedCountry: detected.code,
      detectedCurrency: detected.currency,
      country: detected,
      currencies: Object.values(CURRENCIES),
      countriesCount: COUNTRY_LIST.length,
    });
  });

  // Cookie Consent Management
  app.get('/api/cookies/consent', (req, res) => {
    const cookies = parseCookieHeader(req.headers.cookie);
    const raw = cookies[CONSENT_COOKIE_NAME];
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as {
          preferences?: boolean;
          personalization?: boolean;
          analytics?: boolean;
          updatedAt?: string;
        };
        res.json({
          decided: true,
          essential: true,
          preferences: Boolean(parsed.preferences),
          personalization: Boolean(parsed.personalization),
          analytics: Boolean(parsed.analytics),
          updatedAt: parsed.updatedAt || new Date().toISOString(),
        });
        return;
      } catch {
        // Invalid cookie falls back to undecided
      }
    }
    res.json({
      decided: false,
      essential: true,
      preferences: true,
      personalization: true,
      analytics: false,
      updatedAt: '',
    });
  });

  app.post('/api/cookies/consent', (req: AuthenticatedRequest, res) => {
    const session = extractSession(req);
    const cookies = parseCookieHeader(req.headers.cookie);
    const visitorId = cookies.akcodes_vid || `v_${crypto.randomUUID().slice(0, 12)}`;
    const preferences = Boolean(req.body?.preferences ?? true);
    const personalization = Boolean(req.body?.personalization ?? true);
    const analytics = Boolean(req.body?.analytics ?? false);

    const saved = saveCookieConsent({
      userId: session?.userId || null,
      visitorId,
      preferences,
      personalization,
      analytics,
    });

    setBrowserCookie(req, res, 'akcodes_vid', visitorId, {
      httpOnly: true,
      maxAgeSeconds: 31536000,
    });
    setBrowserCookie(
      req,
      res,
      CONSENT_COOKIE_NAME,
      JSON.stringify({
        preferences: saved.preferences,
        personalization: saved.personalization,
        analytics: saved.analytics,
        updatedAt: saved.updatedAt,
      }),
      { httpOnly: false, maxAgeSeconds: 31536000 }
    );

    res.json(saved);
  });

  // Upload product image (authenticated)
  app.post('/api/uploads/product-image', requireAuth, (req: AuthenticatedRequest, res) => {
    const dataUrl = String(req.body?.dataUrl || '');
    const match = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Please upload a valid PNG, JPG, or WEBP image.' });
      return;
    }
    const buf = Buffer.from(match[2], 'base64');
    if (buf.length === 0 || buf.length > 4 * 1024 * 1024) {
      res.status(400).json({ error: 'Image must be smaller than 4 MB.' });
      return;
    }
    const detectedExt = detectImageMagicBytes(buf);
    if (!detectedExt) {
      res.status(400).json({ error: 'Uploaded file is not a recognized image binary.' });
      return;
    }
    const safeName = `prod_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}.${detectedExt}`;
    const targetPath = path.resolve(uploadsDir, safeName);
    if (!targetPath.startsWith(uploadsDir + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }
    fs.writeFileSync(targetPath, buf);
    res.status(201).json({ url: `/uploads/${safeName}` });
  });

  // Public storefront infrastructure config (banners, global discounts, greetings, shipping toggles)
  app.get('/api/storefront/config', (_req, res) => {
    res.json({ settings: getStorefrontSettings() });
  });

  // Public categories & published custom pages
  app.get('/api/categories', (_req, res) => {
    res.json({ categories: getAllCategories() });
  });

  app.get('/api/pages', (_req, res) => {
    res.json({ pages: getAllCustomPages(true) });
  });

  // Public catalog
  app.get('/api/products', (_req, res) => {
    res.json({ products: getAllProducts() });
  });

  // Create product (authenticated)
  app.post('/api/products', requireAuth, (req: AuthenticatedRequest, res) => {
    const title = String(req.body?.title || '').trim();
    const categoryRaw = String(req.body?.category || 'Women').trim().slice(0, 40);
    const category = categoryRaw.length >= 2 ? categoryRaw : 'Women';
    const subCategory = String(req.body?.subCategory || category).trim() || category;
    const price = Number(req.body?.price);
    const description = String(req.body?.description || '').trim();
    const image = String(req.body?.image || HERO_EDITORIAL_IMAGE).trim() || HERO_EDITORIAL_IMAGE;

    if (!title || title.length < 2) {
      res.status(400).json({ error: 'Product title must be at least 2 characters.' });
      return;
    }
    if (!Number.isFinite(price) || price <= 0 || price > 50000) {
      res.status(400).json({ error: 'Please enter a valid price between $1 and $50,000.' });
      return;
    }
    if (!isSafeImageReference(image)) {
      res.status(400).json({ error: 'Invalid product image URL.' });
      return;
    }

    const sizes =
      Array.isArray(req.body?.sizes) && req.body.sizes.length > 0
        ? req.body.sizes.map((s: unknown) => String(s).trim()).filter(Boolean)
        : ['S', 'M', 'L'];
    const colors =
      Array.isArray(req.body?.colors) && req.body.colors.length > 0
        ? req.body.colors.map((c: { name?: string; hex?: string }) => ({
            name: String(c?.name || 'Ivory').trim() || 'Ivory',
            hex: /^#[0-9A-Fa-f]{6}$/.test(String(c?.hex || '')) ? String(c.hex) : '#EBE3D5',
          }))
        : [{ name: 'Ivory', hex: '#EBE3D5' }];

    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 32);
    const id = `${slug || 'item'}-${crypto.randomUUID().slice(0, 6)}`;

    const rawOriginalPrice =
      req.body?.originalPrice !== undefined && req.body?.originalPrice !== null && req.body?.originalPrice !== ''
        ? Number(req.body.originalPrice)
        : undefined;
    const originalPrice =
      rawOriginalPrice !== undefined && Number.isFinite(rawOriginalPrice) && rawOriginalPrice > price
        ? Math.round(rawOriginalPrice * 100) / 100
        : undefined;
    const offerBadge = req.body?.offerBadge ? String(req.body.offerBadge).trim().slice(0, 32) : undefined;

    const newProduct: Product = {
      id,
      title: title.slice(0, 90),
      category,
      subCategory: subCategory.slice(0, 40),
      price: Math.round(price * 100) / 100,
      originalPrice,
      offerBadge,
      rating: 4.9,
      reviewsCount: 1,
      badge: req.body?.badge ? String(req.body.badge).trim().slice(0, 24) : 'New',
      isFeatured: Boolean(req.body?.isFeatured),
      isTrending: Boolean(req.body?.isTrending),
      isNewIn: req.body?.isNewIn !== undefined ? Boolean(req.body.isNewIn) : true,
      description: description || 'Curated atelier piece crafted with timeless tailoring.',
      details:
        Array.isArray(req.body?.details) && req.body.details.length > 0
          ? req.body.details.map((d: unknown) => String(d).trim()).filter(Boolean)
          : ['Atelier curated edition', 'Premium natural materials', '30-day complimentary returns'],
      deliveryInfo: 'Complimentary standard shipping unlocked by destination threshold.',
      colors,
      sizes,
      image,
      gallery: [
        { url: image, objectPosition: '50% 30%', label: `${colors[0]?.name || 'Primary'} — Studio View`, colorName: colors[0]?.name },
        { url: image, objectPosition: '50% 45%', scale: 1.2, label: 'Detail Silhouette' },
      ],
    };

    const created = upsertCatalogProduct(newProduct);
    broadcastAdminUpdate('catalog.created', `New product published: ${created.title}`, req.currentUser?.email || 'member');
    res.status(201).json({ product: created, products: getAllProducts() });
  });

  // Update product (authenticated)
  app.patch('/api/products/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const existing = getCatalogProductById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const title = req.body?.title !== undefined ? String(req.body.title).trim() : existing.title;
    const price = req.body?.price !== undefined ? Number(req.body.price) : existing.price;
    const image = req.body?.image !== undefined ? String(req.body.image).trim() : existing.image;

    if (!title || title.length < 2) {
      res.status(400).json({ error: 'Product title must be at least 2 characters.' });
      return;
    }
    if (!Number.isFinite(price) || price <= 0 || price > 50000) {
      res.status(400).json({ error: 'Please enter a valid price.' });
      return;
    }
    if (!isSafeImageReference(image)) {
      res.status(400).json({ error: 'Invalid product image URL.' });
      return;
    }

    const categoryRaw = req.body?.category ? String(req.body.category).trim().slice(0, 40) : existing.category;
    const category = categoryRaw.length >= 2 ? categoryRaw : existing.category;

    const rawOriginalPrice =
      req.body?.originalPrice !== undefined
        ? req.body.originalPrice === null || req.body.originalPrice === ''
          ? undefined
          : Number(req.body.originalPrice)
        : existing.originalPrice;
    const originalPrice =
      rawOriginalPrice !== undefined && Number.isFinite(rawOriginalPrice) && rawOriginalPrice > price
        ? Math.round(rawOriginalPrice * 100) / 100
        : undefined;

    const updated: Product = {
      ...existing,
      title: title.slice(0, 90),
      category,
      subCategory:
        req.body?.subCategory !== undefined
          ? String(req.body.subCategory).trim() || category
          : existing.subCategory,
      price: Math.round(price * 100) / 100,
      originalPrice,
      offerBadge:
        req.body?.offerBadge !== undefined
          ? String(req.body.offerBadge).trim().slice(0, 32) || undefined
          : existing.offerBadge,
      badge:
        req.body?.badge !== undefined
          ? String(req.body.badge).trim() || undefined
          : existing.badge,
      isFeatured:
        req.body?.isFeatured !== undefined ? Boolean(req.body.isFeatured) : existing.isFeatured,
      isTrending:
        req.body?.isTrending !== undefined ? Boolean(req.body.isTrending) : existing.isTrending,
      isNewIn: req.body?.isNewIn !== undefined ? Boolean(req.body.isNewIn) : existing.isNewIn,
      description:
        req.body?.description !== undefined
          ? String(req.body.description).trim() || existing.description
          : existing.description,
      sizes:
        Array.isArray(req.body?.sizes) && req.body.sizes.length > 0
          ? req.body.sizes.map((s: unknown) => String(s).trim()).filter(Boolean)
          : existing.sizes,
      colors:
        Array.isArray(req.body?.colors) && req.body.colors.length > 0
          ? req.body.colors.map((c: { name?: string; hex?: string }) => ({
              name: String(c?.name || 'Ivory').trim() || 'Ivory',
              hex: /^#[0-9A-Fa-f]{6}$/.test(String(c?.hex || '')) ? String(c.hex) : '#EBE3D5',
            }))
          : existing.colors,
      image,
      gallery:
        image !== existing.image
          ? [
              { url: image, objectPosition: '50% 30%', label: 'Primary View' },
              { url: image, objectPosition: '50% 45%', scale: 1.25, label: 'Detail Crop' },
            ]
          : existing.gallery,
    };

    const saved = upsertCatalogProduct(updated);
    broadcastAdminUpdate('catalog.updated', `Updated product: ${saved.title}`, req.currentUser?.email || 'member');
    res.json({ product: saved, products: getAllProducts() });
  });

  // Delete product (authenticated)
  app.delete('/api/products/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const existing = getCatalogProductById(req.params.id);
    const deleted = deleteCatalogProduct(req.params.id);
    if (!deleted) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    broadcastAdminUpdate('catalog.deleted', `Removed product: ${existing?.title || req.params.id}`, req.currentUser?.email || 'member');
    res.json({ products: getAllProducts() });
  });

  // OAuth2 configuration discovery
  app.get('/api/auth/providers', (_req, res) => {
    res.json({
      google: { configured: isGoogleOAuthConfigured() },
      apple: { configured: isAppleOAuthConfigured() },
      callbackUrls: {
        google: getOAuthCallbackUrl('google'),
        apple: getOAuthCallbackUrl('apple'),
      },
    });
  });

  // OAuth2 Authorization URL generator (PKCE S256 + state CSRF nonce)
  app.get('/api/auth/oauth/:provider/url', (req, res) => {
    const provider = req.params.provider;
    if (provider !== 'google' && provider !== 'apple') {
      res.status(400).json({ error: 'Unsupported OAuth2 provider.' });
      return;
    }

    const callbackUrl = getOAuthCallbackUrl(provider);
    const configured = provider === 'google' ? isGoogleOAuthConfigured() : isAppleOAuthConfigured();

    if (!configured) {
      res.json({
        configured: false,
        provider,
        callbackUrl,
        setupInstructions: `Add ${provider.toUpperCase()}_CLIENT_ID and ${provider.toUpperCase()}_CLIENT_SECRET to AI Studio Secrets and register ${callbackUrl}.`,
      });
      return;
    }

    cleanupExpiredOauthStates();
    const state = crypto.randomBytes(24).toString('hex');
    const { codeVerifier, codeChallenge } = generatePkcePair();

    db.prepare(
      'INSERT INTO oauth_states (state, provider, code_verifier, redirect_uri, created_at) VALUES (?, ?, ?, ?, ?)'
    ).run(state, provider, codeVerifier, callbackUrl, Date.now());

    if (provider === 'google') {
      const params = new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
        redirect_uri: callbackUrl,
        response_type: 'code',
        scope: 'openid email profile',
        state,
        code_challenge: codeChallenge,
        code_challenge_method: 'S256',
        access_type: 'online',
        prompt: 'select_account',
      });
      res.json({
        configured: true,
        provider: 'google',
        url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
      });
      return;
    }

    const params = new URLSearchParams({
      client_id: process.env.APPLE_CLIENT_ID!.trim(),
      redirect_uri: callbackUrl,
      response_type: 'code',
      response_mode: 'form_post',
      scope: 'name email',
      state,
    });
    res.json({
      configured: true,
      provider: 'apple',
      url: `https://appleid.apple.com/auth/authorize?${params.toString()}`,
    });
  });

  // OAuth2 Callback Handler (Google & Apple)
  const handleOAuthCallback = async (req: Request, res: Response) => {
    const provider = req.params.provider;
    if (provider !== 'google' && provider !== 'apple') {
      res.status(400).send(renderPopupCallbackHtml({ ok: false, error: 'Invalid provider.' }));
      return;
    }

    const code = String(req.query.code || req.body?.code || '').trim();
    const state = String(req.query.state || req.body?.state || '').trim();
    const oauthError = String(req.query.error || req.body?.error || '').trim();

    if (oauthError) {
      res.status(400).send(renderPopupCallbackHtml({ ok: false, error: `Provider returned: ${oauthError}` }));
      return;
    }

    if (!code || !state) {
      res.status(400).send(renderPopupCallbackHtml({ ok: false, error: 'Missing authorization code or state.' }));
      return;
    }

    const storedState = db
      .prepare('SELECT state, provider, code_verifier, redirect_uri, created_at FROM oauth_states WHERE state = ?')
      .get(state) as
      | { state: string; provider: string; code_verifier: string; redirect_uri: string; created_at: number }
      | undefined;

    if (!storedState || storedState.provider !== provider || Date.now() - storedState.created_at > 10 * 60 * 1000) {
      res.status(400).send(renderPopupCallbackHtml({ ok: false, error: 'OAuth state expired or invalid.' }));
      return;
    }

    db.prepare('DELETE FROM oauth_states WHERE state = ?').run(state);

    try {
      let email = '';
      let name = '';
      let subject = '';
      let avatar = '';

      if (provider === 'google') {
        const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            code,
            client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
            client_secret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
            redirect_uri: storedState.redirect_uri,
            grant_type: 'authorization_code',
            code_verifier: storedState.code_verifier,
          }).toString(),
        });

        if (!tokenRes.ok) {
          throw new Error('Failed to exchange Google authorization code.');
        }

        const tokenJson = (await tokenRes.json()) as { access_token?: string };
        if (!tokenJson.access_token) {
          throw new Error('Missing Google access token.');
        }

        const profileRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
          headers: { Authorization: `Bearer ${tokenJson.access_token}` },
        });
        if (!profileRes.ok) {
          throw new Error('Failed to retrieve Google user profile.');
        }

        const profile = (await profileRes.json()) as {
          sub: string;
          email: string;
          name?: string;
          picture?: string;
        };
        email = profile.email.toLowerCase();
        name = profile.name || email.split('@')[0];
        subject = profile.sub;
        avatar = profile.picture || '';
      } else {
        const tokenRes = await fetch('https://appleid.apple.com/auth/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            code,
            client_id: process.env.APPLE_CLIENT_ID!.trim(),
            client_secret: process.env.APPLE_CLIENT_SECRET!.trim(),
            redirect_uri: storedState.redirect_uri,
            grant_type: 'authorization_code',
          }).toString(),
        });
        if (!tokenRes.ok) {
          throw new Error('Failed to exchange Apple authorization code.');
        }
        const tokenJson = (await tokenRes.json()) as { id_token?: string };
        if (!tokenJson.id_token) {
          throw new Error('Missing Apple ID token.');
        }
        const payloadPart = tokenJson.id_token.split('.')[1];
        const decoded = JSON.parse(Buffer.from(payloadPart, 'base64url').toString('utf8')) as {
          sub: string;
          email?: string;
        };
        subject = decoded.sub;
        email = (decoded.email || `${subject}@privaterelay.appleid.com`).toLowerCase();
        name = 'Apple Member';
      }

      const existing = db
        .prepare('SELECT id, status FROM users WHERE email = ?')
        .get(email) as { id: string; status: string } | undefined;

      if (existing?.status === 'suspended') {
        res.status(403).send(renderPopupCallbackHtml({ ok: false, error: 'Account suspended.' }));
        return;
      }

      let user: UserProfile;
      if (existing) {
        const roleUpdate = OWNER_ADMIN_EMAILS.has(email) ? 'admin' : undefined;
        if (roleUpdate) {
          db.prepare(
            'UPDATE users SET oauth_provider = ?, oauth_subject = ?, email_verified = 1, role = ? WHERE id = ?'
          ).run(provider, subject, roleUpdate, existing.id);
        } else {
          db.prepare(
            'UPDATE users SET oauth_provider = ?, oauth_subject = ?, email_verified = 1 WHERE id = ?'
          ).run(provider, subject, existing.id);
        }
        user = getUserById(existing.id)!;
      } else {
        user = createUserAccount({
          email,
          name,
          avatarUrl: avatar || undefined,
          oauthProvider: provider,
          oauthSubject: subject,
          emailVerified: true,
        });
        broadcastAdminUpdate('user.registered', `${user.name} (${user.email}) joined via ${provider}`, user.email);
      }

      const sessionToken = createSessionToken({ userId: user.id, email: user.email }, SESSION_SECRET);
      setSessionCookie(req, res, sessionToken);
      res.send(renderPopupCallbackHtml({ ok: true, token: sessionToken, user }));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'OAuth verification failed';
      res.status(500).send(renderPopupCallbackHtml({ ok: false, error: msg }));
    }
  };

  app.get(['/auth/callback/:provider', '/auth/callback/:provider/'], handleOAuthCallback);
  app.post(['/auth/callback/:provider', '/auth/callback/:provider/'], handleOAuthCallback);

  // Standard email/password registration & login
  app.post('/api/auth/register', async (req, res) => {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const countryCode = String(req.body?.countryCode || 'US').trim().toUpperCase();
    const currencyCode = String(req.body?.currencyCode || '').trim().toUpperCase();

    if (!name || name.length < 2) {
      res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email) as { id: string } | undefined;
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
      return;
    }

    const user = createUserAccount({
      email,
      name,
      passwordHash: hashPassword(password),
      emailVerified: OWNER_ADMIN_EMAILS.has(email),
      countryCode,
      currencyCode: currencyCode || undefined,
    });

    const verificationInfo = user.emailVerified ? null : await createAndSendEmailVerification(user);
    broadcastAdminUpdate('user.registered', `New account registered: ${user.name} (${user.email})`, user.email);

    const token = createSessionToken({ userId: user.id, email: user.email }, SESSION_SECRET);
    setSessionCookie(req, res, token);
    res.status(201).json({
      token,
      verificationPreviewUrl: verificationInfo?.previewUrl,
      ...buildAuthBundle(user.id),
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Email address and password are required.' });
      return;
    }

    const row = db
      .prepare('SELECT id, email, password_hash, status FROM users WHERE email = ?')
      .get(email) as { id: string; email: string; password_hash: string | null; status: string } | undefined;

    if (!row || !row.password_hash || !verifyPassword(password, row.password_hash)) {
      res.status(401).json({ error: 'Invalid email address or password.' });
      return;
    }

    if (row.status === 'suspended') {
      res.status(403).json({ error: 'This account has been suspended by an administrator.' });
      return;
    }

    const token = createSessionToken({ userId: row.id, email: row.email }, SESSION_SECRET);
    setSessionCookie(req, res, token);
    res.json({ token, ...buildAuthBundle(row.id) });
  });

  // One-click demo sign in as Sophia Carter for preview usability
  app.post('/api/auth/demo', (req, res) => {
    const user = getUserById(DEMO_USER_ID);
    if (!user) {
      res.status(404).json({ error: 'Demo member account unavailable.' });
      return;
    }
    const token = createSessionToken({ userId: user.id, email: DEMO_USER_EMAIL }, SESSION_SECRET);
    setSessionCookie(req, res, token);
    res.json({ token, ...buildAuthBundle(user.id) });
  });

  app.post('/api/auth/logout', (req, res) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', (req: AuthenticatedRequest, res) => {
    const session = extractSession(req);
    if (!session) {
      res.json({ authenticated: false, user: null });
      return;
    }
    const user = getUserById(session.userId);
    if (!user || user.status === 'suspended') {
      res.json({ authenticated: false, user: null });
      return;
    }
    res.json({ authenticated: true, ...buildAuthBundle(user.id) });
  });

  // Email Verification Endpoints
  app.post('/api/auth/verify-email/request', requireAuth, async (req: AuthenticatedRequest, res) => {
    const user = req.currentUser!;
    if (user.emailVerified) {
      res.json({ ok: true, alreadyVerified: true, user });
      return;
    }
    const delivery = await createAndSendEmailVerification(user);
    broadcastAdminUpdate('user.verification_sent', `Verification link sent to ${user.email}`, user.email);
    res.json({
      ok: true,
      alreadyVerified: false,
      deliveredVia: delivery.deliveredVia,
      previewUrl: delivery.previewUrl,
    });
  });

  app.post('/api/auth/verify-email/confirm', (req, res) => {
    const rawToken = String(req.body?.token || '').trim();
    if (!rawToken) {
      res.status(400).json({ error: 'Verification token is required.' });
      return;
    }
    const tokenHash = hashToken(rawToken);
    const row = db
      .prepare('SELECT user_id, email, expires_at FROM email_verification_tokens WHERE token_hash = ?')
      .get(tokenHash) as { user_id: string; email: string; expires_at: number } | undefined;

    if (!row || row.expires_at < Date.now()) {
      res.status(400).json({ error: 'Verification link is invalid or has expired.' });
      return;
    }

    db.prepare('UPDATE users SET email_verified = 1 WHERE id = ?').run(row.user_id);
    db.prepare('DELETE FROM email_verification_tokens WHERE user_id = ?').run(row.user_id);
    const user = getUserById(row.user_id);
    broadcastAdminUpdate('user.verified', `${row.email} verified their email address`, row.email);
    res.json({ ok: true, user });
  });

  // Forgot Password & Reset Link Endpoints
  app.post('/api/auth/forgot-password', async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    const row = db
      .prepare(
        `SELECT id, email, name, avatar_url, bio, tier, points, role, status, email_verified,
                country_code, currency_code, oauth_provider
         FROM users WHERE email = ?`
      )
      .get(email) as Record<string, unknown> | undefined;

    if (row && row.status !== 'suspended') {
      const user = getUserById(String(row.id))!;
      await createAndSendPasswordReset(user);
      broadcastAdminUpdate('auth.reset_requested', `Password reset link prepared for ${user.email}`, user.email);
    }

    // Always respond uniformly to prevent account enumeration
    res.json({
      ok: true,
      smtpConfigured: isSmtpConfigured(),
      message:
        'If an account matches that email address, a password reset link has been sent (valid for 15 minutes).',
    });
  });

  app.get('/api/auth/reset-password/validate', (req, res) => {
    const rawToken = String(req.query.token || '').trim();
    if (!rawToken) {
      res.json({ valid: false });
      return;
    }
    const row = db
      .prepare('SELECT email, expires_at FROM password_reset_tokens WHERE token_hash = ?')
      .get(hashToken(rawToken)) as { email: string; expires_at: number } | undefined;

    if (!row || row.expires_at < Date.now()) {
      res.json({ valid: false });
      return;
    }
    const [local, domain] = row.email.split('@');
    const masked = `${local.slice(0, 2)}***@${domain || ''}`;
    res.json({ valid: true, maskedEmail: masked });
  });

  app.post('/api/auth/reset-password/confirm', (req, res) => {
    const rawToken = String(req.body?.token || '').trim();
    const newPassword = String(req.body?.newPassword || '');
    if (!rawToken) {
      res.status(400).json({ error: 'Reset token is required.' });
      return;
    }
    if (newPassword.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters long.' });
      return;
    }

    const tokenHash = hashToken(rawToken);
    const row = db
      .prepare('SELECT user_id, email, expires_at FROM password_reset_tokens WHERE token_hash = ?')
      .get(tokenHash) as { user_id: string; email: string; expires_at: number } | undefined;

    if (!row || row.expires_at < Date.now()) {
      res.status(400).json({ error: 'This password reset link is invalid or has expired.' });
      return;
    }

    const nextHash = hashPassword(newPassword);
    db.prepare('UPDATE users SET password_hash = ?, email_verified = 1 WHERE id = ?').run(nextHash, row.user_id);
    db.prepare('DELETE FROM password_reset_tokens WHERE user_id = ?').run(row.user_id);
    broadcastAdminUpdate('auth.password_reset', `${row.email} reset their password via recovery link`, row.email);

    res.json({ ok: true, message: 'Password updated. You may now sign in with your new password.' });
  });

  // Change password for signed-in user
  app.post('/api/auth/change-password', requireAuth, (req: AuthenticatedRequest, res) => {
    const currentPassword = String(req.body?.currentPassword || '');
    const newPassword = String(req.body?.newPassword || '');

    if (newPassword.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters long.' });
      return;
    }

    const row = db
      .prepare('SELECT password_hash FROM users WHERE id = ?')
      .get(req.userId!) as { password_hash: string | null } | undefined;

    if (row?.password_hash && !verifyPassword(currentPassword, row.password_hash)) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }

    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(newPassword), req.userId!);
    res.json({ ok: true });
  });

  // Profile management (including country/currency sync)
  app.patch('/api/profile', requireAuth, (req: AuthenticatedRequest, res) => {
    const existing = req.currentUser!;
    const name = req.body?.name !== undefined ? String(req.body.name).trim() : existing.name;
    const bio = req.body?.bio !== undefined ? String(req.body.bio).trim() : existing.bio;
    const countryCode =
      req.body?.countryCode !== undefined
        ? getCountryByCode(String(req.body.countryCode)).code
        : existing.countryCode;
    const currencyCode =
      req.body?.currencyCode !== undefined
        ? getCurrencyInfo(String(req.body.currencyCode)).code
        : existing.currencyCode;

    if (!name || name.length < 2) {
      res.status(400).json({ error: 'Name must be at least 2 characters.' });
      return;
    }
    db.prepare('UPDATE users SET name = ?, bio = ?, country_code = ?, currency_code = ? WHERE id = ?').run(
      name.slice(0, 80),
      bio.slice(0, 140) || 'Style looks better on you.',
      countryCode,
      currencyCode,
      req.userId!
    );
    res.json({ user: getUserById(req.userId!) });
  });

  // Addresses (full global address book)
  app.get('/api/addresses', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ addresses: getUserAddresses(req.userId!) });
  });

  app.post('/api/addresses', requireAuth, (req: AuthenticatedRequest, res) => {
    const label = String(req.body?.label || 'Home').trim().slice(0, 40) || 'Home';
    const fullName = String(req.body?.fullName || '').trim();
    const street = String(req.body?.street || '').trim();
    const city = String(req.body?.city || '').trim();
    const state = String(req.body?.state || '').trim();
    const postalCode = String(req.body?.postalCode || '').trim();
    const country = getCountryByCode(String(req.body?.countryCode || 'US'));
    const cityStateZip =
      String(req.body?.cityStateZip || '').trim() ||
      [city, [state, postalCode].filter(Boolean).join(' '), country.name].filter(Boolean).join(', ');
    const phone = String(req.body?.phone || '').trim();
    const isDefault = Boolean(req.body?.isDefault);

    if (!fullName || !street || !cityStateZip || !phone) {
      res.status(400).json({ error: 'All address fields are required.' });
      return;
    }

    if (isDefault) {
      db.prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?').run(req.userId!);
    }

    const id = `addr_${crypto.randomUUID().slice(0, 8)}`;
    db.prepare(
      `INSERT INTO addresses (
        id, user_id, label, full_name, street, city, state, postal_code,
        country_code, country_name, city_state_zip, phone, is_default
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      req.userId!,
      label,
      fullName,
      street,
      city,
      state,
      postalCode,
      country.code,
      country.name,
      cityStateZip,
      phone,
      isDefault ? 1 : 0
    );

    res.status(201).json({ addresses: getUserAddresses(req.userId!) });
  });

  app.patch('/api/addresses/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const existing = db
      .prepare('SELECT * FROM addresses WHERE id = ? AND user_id = ?')
      .get(req.params.id, req.userId!) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Address not found.' });
      return;
    }

    if (req.body?.isDefault) {
      db.prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?').run(req.userId!);
    }

    const country = getCountryByCode(String(req.body?.countryCode || existing.country_code || 'US'));
    const city = req.body?.city !== undefined ? String(req.body.city).trim() : String(existing.city || '');
    const state = req.body?.state !== undefined ? String(req.body.state).trim() : String(existing.state || '');
    const postalCode =
      req.body?.postalCode !== undefined ? String(req.body.postalCode).trim() : String(existing.postal_code || '');
    const cityStateZip =
      String(req.body?.cityStateZip || '').trim() ||
      [city, [state, postalCode].filter(Boolean).join(' '), country.name].filter(Boolean).join(', ') ||
      String(existing.city_state_zip);

    db.prepare(
      `UPDATE addresses SET
        label = ?, full_name = ?, street = ?, city = ?, state = ?, postal_code = ?,
        country_code = ?, country_name = ?, city_state_zip = ?, phone = ?, is_default = ?
       WHERE id = ? AND user_id = ?`
    ).run(
      String(req.body?.label ?? existing.label ?? 'Home').trim() || 'Home',
      String(req.body?.fullName ?? existing.full_name).trim(),
      String(req.body?.street ?? existing.street).trim(),
      city,
      state,
      postalCode,
      country.code,
      country.name,
      cityStateZip,
      String(req.body?.phone ?? existing.phone).trim(),
      req.body?.isDefault !== undefined ? (req.body.isDefault ? 1 : 0) : Number(existing.is_default),
      req.params.id,
      req.userId!
    );

    res.json({ addresses: getUserAddresses(req.userId!) });
  });

  app.delete('/api/addresses/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    db.prepare('DELETE FROM addresses WHERE id = ? AND user_id = ?').run(req.params.id, req.userId!);
    res.json({ addresses: getUserAddresses(req.userId!) });
  });

  // Payment methods
  app.get('/api/payment-methods', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ paymentMethods: getUserPaymentMethods(req.userId!) });
  });

  app.post('/api/payment-methods', requireAuth, (req: AuthenticatedRequest, res) => {
    const brandRaw = String(req.body?.brand || 'Visa').trim();
    const allowedBrands = ['Mastercard', 'Visa', 'Amex', 'PayPal'];
    const brand = allowedBrands.includes(brandRaw) ? brandRaw : 'Visa';
    const last4 = String(req.body?.last4 || '').replace(/[^0-9a-zA-Z]/g, '').slice(-4);
    const expiry = String(req.body?.expiry || '12/2028').trim();
    const isDefault = Boolean(req.body?.isDefault);

    if (last4.length < 4) {
      res.status(400).json({ error: 'Enter the last 4 digits of your card or account.' });
      return;
    }

    if (isDefault) {
      db.prepare('UPDATE payment_methods SET is_default = 0 WHERE user_id = ?').run(req.userId!);
    }

    const id = `pm_${crypto.randomUUID().slice(0, 8)}`;
    db.prepare(
      'INSERT INTO payment_methods (id, user_id, brand, last4, expiry, is_default) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(id, req.userId!, brand, last4, expiry, isDefault ? 1 : 0);

    res.status(201).json({ paymentMethods: getUserPaymentMethods(req.userId!) });
  });

  app.delete('/api/payment-methods/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    db.prepare('DELETE FROM payment_methods WHERE id = ? AND user_id = ?').run(req.params.id, req.userId!);
    res.json({ paymentMethods: getUserPaymentMethods(req.userId!) });
  });

  // Wishlist
  app.get('/api/wishlist', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ wishlist: getUserWishlist(req.userId!) });
  });

  app.post('/api/wishlist', requireAuth, (req: AuthenticatedRequest, res) => {
    const productId = String(req.body?.productId || '').trim();
    const product = getCatalogProductById(productId);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const color = String(req.body?.selectedColor || product.colors[0].name);
    db.prepare(
      `INSERT INTO wishlist_items (id, user_id, product_id, selected_color, created_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(user_id, product_id) DO UPDATE SET selected_color = excluded.selected_color`
    ).run(`wl_${crypto.randomUUID().slice(0, 8)}`, req.userId!, product.id, color, new Date().toISOString());

    res.json({ wishlist: getUserWishlist(req.userId!) });
  });

  app.delete('/api/wishlist/:productId', requireAuth, (req: AuthenticatedRequest, res) => {
    db.prepare('DELETE FROM wishlist_items WHERE user_id = ? AND product_id = ?').run(
      req.userId!,
      req.params.productId
    );
    res.json({ wishlist: getUserWishlist(req.userId!) });
  });

  app.post('/api/wishlist/move-to-bag', requireAuth, (req: AuthenticatedRequest, res) => {
    const productId = String(req.body?.productId || '').trim();
    const product = getCatalogProductById(productId);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const color = String(req.body?.color || product.colors[0].name);
    const size = product.sizes.includes('M') ? 'M' : product.sizes[0];

    db.prepare(
      `INSERT INTO cart_items (id, user_id, product_id, size, color, quantity)
       VALUES (?, ?, ?, ?, ?, 1)
       ON CONFLICT(user_id, product_id, size, color) DO UPDATE SET quantity = cart_items.quantity + 1`
    ).run(`ci_${crypto.randomUUID().slice(0, 8)}`, req.userId!, product.id, size, color);

    db.prepare('DELETE FROM wishlist_items WHERE user_id = ? AND product_id = ?').run(req.userId!, product.id);
    res.json({ wishlist: getUserWishlist(req.userId!), cart: getUserCart(req.userId!) });
  });

  app.post('/api/wishlist/move-all-to-bag', requireAuth, (req: AuthenticatedRequest, res) => {
    const items = getUserWishlist(req.userId!);
    for (const item of items) {
      const product = getCatalogProductById(item.productId);
      if (!product) continue;
      const size = product.sizes.includes('M') ? 'M' : product.sizes[0];
      db.prepare(
        `INSERT INTO cart_items (id, user_id, product_id, size, color, quantity)
         VALUES (?, ?, ?, ?, ?, 1)
         ON CONFLICT(user_id, product_id, size, color) DO UPDATE SET quantity = cart_items.quantity + 1`
      ).run(`ci_${crypto.randomUUID().slice(0, 8)}`, req.userId!, product.id, size, item.selectedColor);
    }
    db.prepare('DELETE FROM wishlist_items WHERE user_id = ?').run(req.userId!);
    res.json({ wishlist: [], cart: getUserCart(req.userId!) });
  });

  // Cart
  app.get('/api/cart', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ cart: getUserCart(req.userId!) });
  });

  app.post('/api/cart', requireAuth, (req: AuthenticatedRequest, res) => {
    const productId = String(req.body?.productId || '').trim();
    const product = getCatalogProductById(productId);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const size = product.sizes.includes(String(req.body?.size || ''))
      ? String(req.body.size)
      : product.sizes[0];
    const color = product.colors.some((c) => c.name === req.body?.color)
      ? String(req.body.color)
      : product.colors[0].name;
    const quantity = Math.max(1, Math.min(20, Math.floor(Number(req.body?.quantity || 1))));

    db.prepare(
      `INSERT INTO cart_items (id, user_id, product_id, size, color, quantity)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id, product_id, size, color) DO UPDATE SET quantity = MIN(20, cart_items.quantity + excluded.quantity)`
    ).run(`ci_${crypto.randomUUID().slice(0, 8)}`, req.userId!, product.id, size, color, quantity);

    res.json({ cart: getUserCart(req.userId!) });
  });

  app.patch('/api/cart/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const existing = db
      .prepare('SELECT id, product_id, size, color, quantity FROM cart_items WHERE id = ? AND user_id = ?')
      .get(req.params.id, req.userId!) as
      | { id: string; product_id: string; size: string; color: string; quantity: number }
      | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Cart item not found.' });
      return;
    }

    const quantity = req.body?.quantity !== undefined ? Math.floor(Number(req.body.quantity)) : existing.quantity;
    if (quantity <= 0) {
      db.prepare('DELETE FROM cart_items WHERE id = ? AND user_id = ?').run(existing.id, req.userId!);
      res.json({ cart: getUserCart(req.userId!) });
      return;
    }

    const product = getCatalogProductById(existing.product_id);
    const nextSize =
      req.body?.size && product?.sizes.includes(String(req.body.size)) ? String(req.body.size) : existing.size;

    db.prepare('UPDATE cart_items SET quantity = ?, size = ? WHERE id = ? AND user_id = ?').run(
      Math.min(20, quantity),
      nextSize,
      existing.id,
      req.userId!
    );
    res.json({ cart: getUserCart(req.userId!) });
  });

  app.delete('/api/cart/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    db.prepare('DELETE FROM cart_items WHERE id = ? AND user_id = ?').run(req.params.id, req.userId!);
    res.json({ cart: getUserCart(req.userId!) });
  });

  // Orders & Payment Processing
  app.get('/api/orders', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ orders: getUserOrders(req.userId!) });
  });

  app.post('/api/orders', requireAuth, async (req: AuthenticatedRequest, res) => {
    const shippingMethod = req.body?.shippingMethod === 'express' ? 'express' : 'standard';
    const shippingAddress = req.body?.shippingAddress;
    const country = getCountryByCode(
      String(req.body?.countryCode || shippingAddress?.countryCode || req.currentUser?.countryCode || 'US')
    );
    const currency = getCurrencyInfo(String(req.body?.currencyCode || country.currency));

    if (
      !shippingAddress ||
      !String(shippingAddress.fullName || '').trim() ||
      !String(shippingAddress.street || '').trim() ||
      !String(shippingAddress.cityStateZip || '').trim()
    ) {
      res.status(400).json({ error: 'Complete shipping address is required.' });
      return;
    }

    // Payment method processing & safe tokenization (never stores raw card number or CVV)
    const pd = req.body?.paymentDetails || {};
    const methodTypeRaw = String(pd.method || 'saved');
    const methodType = (
      ['card', 'saved', 'paypal', 'apple_pay', 'cod'].includes(methodTypeRaw) ? methodTypeRaw : 'saved'
    ) as 'card' | 'saved' | 'paypal' | 'apple_pay' | 'cod';

    let paymentBrand = 'Mastercard';
    let paymentLast4 = '4242';
    let paymentSummary = String(req.body?.paymentSummary || 'Mastercard •••• 4242').trim();

    if (methodType === 'card') {
      const rawDigits = String(pd.cardNumber || '').replace(/\D/g, '');
      const expiry = String(pd.cardExpiry || '').trim();
      const cvv = String(pd.cardCvv || '').replace(/\D/g, '');
      const holder = String(pd.cardHolder || '').trim();

      if (rawDigits.length < 13 || rawDigits.length > 19) {
        res.status(400).json({ error: 'Please enter a valid 13–19 digit card number.' });
        return;
      }
      if (!/^\d{2}\s*\/\s*\d{2,4}$/.test(expiry)) {
        res.status(400).json({ error: 'Please enter card expiry in MM/YY format.' });
        return;
      }
      if (cvv.length < 3 || cvv.length > 4) {
        res.status(400).json({ error: 'Please enter a valid 3 or 4 digit CVV security code.' });
        return;
      }
      if (holder.length < 2) {
        res.status(400).json({ error: 'Please enter the cardholder name.' });
        return;
      }

      paymentBrand = rawDigits.startsWith('4') ? 'Visa' : rawDigits.startsWith('3') ? 'Amex' : 'Mastercard';
      paymentLast4 = rawDigits.slice(-4);
      paymentSummary = `${paymentBrand} •••• ${paymentLast4}`;

      if (pd.saveCard) {
        const pmId = `pm_${crypto.randomUUID().slice(0, 8)}`;
        db.prepare(
          'INSERT INTO payment_methods (id, user_id, brand, last4, expiry, is_default) VALUES (?, ?, ?, ?, ?, 0)'
        ).run(pmId, req.userId!, paymentBrand, paymentLast4, expiry.replace(/\s+/g, ''));
      }
    } else if (methodType === 'paypal') {
      paymentBrand = 'PayPal';
      paymentLast4 = 'PayPal';
      paymentSummary = 'PayPal Express';
    } else if (methodType === 'apple_pay') {
      paymentBrand = 'ApplePay';
      paymentLast4 = 'Wallet';
      paymentSummary = 'Apple Pay';
    } else if (methodType === 'cod') {
      paymentBrand = 'COD';
      paymentLast4 = 'CASH';
      paymentSummary = 'Cash on Delivery (COD)';
    } else {
      const savedList = getUserPaymentMethods(req.userId!);
      const chosen = savedList.find((p) => p.id === pd.savedPaymentId) || savedList[0];
      if (chosen) {
        paymentBrand = chosen.brand;
        paymentLast4 = chosen.last4;
        paymentSummary = chosen.brand === 'PayPal' ? 'PayPal Express' : `${chosen.brand} •••• ${chosen.last4}`;
      }
    }

    const shippingNotes = normalizeOrderNote(req.body?.shippingNotes);

    try {
      const order = createOrderFromServerCart({
        userId: req.userId!,
        shippingMethod,
        shippingNotes,
        countryCode: country.code,
        currencyCode: currency.code,
        shippingAddress: {
          fullName: String(shippingAddress.fullName).trim(),
          street: String(shippingAddress.street).trim(),
          cityStateZip: String(shippingAddress.cityStateZip).trim(),
          countryCode: country.code,
          countryName: country.name,
          postalCode: String(shippingAddress.postalCode || '').trim(),
          phone: String(shippingAddress.phone || '+1 (917) 555-0134').trim(),
        },
        paymentMethodType: methodType,
        paymentBrand,
        paymentLast4,
        paymentSummary,
        promoCode: req.body?.promoCode ? String(req.body.promoCode) : null,
        itemsOverride: Array.isArray(req.body?.items) ? req.body.items : undefined,
      });

      const user = req.currentUser!;
      await dispatchEmail({
        to: user.email,
        kind: 'order_confirmation',
        subject: `Order #${order.orderNumber} Confirmed — Sundas Collection .com`,
        bodyPreview: `Total ${formatMoney(order.total, currency.code)} via ${paymentSummary}. Est. delivery: ${order.estimatedDelivery}.${shippingNotes ? ' Includes delivery/gift note.' : ''}`,
        actionUrl: `/?screen=tracking`,
        html: `<p>Thank you for your order <strong>#${order.orderNumber}</strong> (${formatMoney(order.total, currency.code)}).</p>`,
      });

      broadcastAdminUpdate(
        'order.created',
        `Order #${order.orderNumber} placed by ${user.name} (${formatMoney(order.total, currency.code)}) via ${paymentSummary}${shippingNotes ? ' · Note attached' : ''}`,
        user.email
      );

      res.status(201).json({
        order,
        orders: getUserOrders(req.userId!),
        cart: getUserCart(req.userId!),
        paymentMethods: getUserPaymentMethods(req.userId!),
        user: getUserById(req.userId!),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to place order.';
      res.status(400).json({ error: msg });
    }
  });

  app.patch('/api/orders/:orderNumber/advance', requireAuth, (req: AuthenticatedRequest, res) => {
    const row = db
      .prepare('SELECT id, status_step FROM orders WHERE order_number = ? AND user_id = ?')
      .get(req.params.orderNumber, req.userId!) as { id: string; status_step: number } | undefined;

    if (!row) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const nextStep = Math.min(4, row.status_step + 1);
    const nextStatus = getOrderStatusLabel(nextStep);
    db.prepare('UPDATE orders SET status_step = ?, status = ? WHERE id = ?').run(nextStep, nextStatus, row.id);
    broadcastAdminUpdate(
      'order.updated',
      `Order #${req.params.orderNumber} updated to ${nextStatus}`,
      req.currentUser?.email || 'member'
    );
    res.json({ orders: getUserOrders(req.userId!) });
  });

  // Notifications preferences
  app.get('/api/notifications', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ notifications: getUserNotificationPrefs(req.userId!) });
  });

  app.patch('/api/notifications', requireAuth, (req: AuthenticatedRequest, res) => {
    const orderUpdates = req.body?.orderUpdates !== undefined ? (req.body.orderUpdates ? 1 : 0) : 1;
    const newArrivals = req.body?.newArrivals !== undefined ? (req.body.newArrivals ? 1 : 0) : 1;
    const memberExclusives = req.body?.memberExclusives !== undefined ? (req.body.memberExclusives ? 1 : 0) : 1;

    db.prepare(
      `INSERT INTO notification_prefs (user_id, order_updates, new_arrivals, member_exclusives)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         order_updates = excluded.order_updates,
         new_arrivals = excluded.new_arrivals,
         member_exclusives = excluded.member_exclusives`
    ).run(req.userId!, orderUpdates, newArrivals, memberExclusives);

    res.json({ notifications: getUserNotificationPrefs(req.userId!) });
  });

  // =========================================================================
  // LIVE ADMIN DASHBOARD & USER CONTROL ROUTES (RBAC enforced)
  // =========================================================================
  app.post('/api/admin/claim', requireAuth, (req: AuthenticatedRequest, res) => {
    const configuredPasscode = process.env.ADMIN_PASSCODE?.trim();
    const submittedPasscode = String(req.body?.passcode || '').trim();
    if (!configuredPasscode) {
      res.status(400).json({ error: 'ADMIN_PASSCODE is not configured in environment secrets.' });
      return;
    }
    if (!submittedPasscode || submittedPasscode !== configuredPasscode) {
      res.status(403).json({ error: 'Invalid admin passcode.' });
      return;
    }
    db.prepare('UPDATE users SET role = ? WHERE id = ?').run('admin', req.userId!);
    const updated = getUserById(req.userId!)!;
    broadcastAdminUpdate('admin.claimed', `${updated.email} claimed admin privileges`, updated.email);
    res.json({ user: updated });
  });

  app.get('/api/admin/overview', requireAdmin, (_req: AuthenticatedRequest, res) => {
    res.json(getAdminDashboardSnapshot(getSystemStatusSnapshot()));
  });

  app.get('/api/admin/stream', requireAdmin, (req: AuthenticatedRequest, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    adminStreamClients.add(res);
    res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, time: new Date().toISOString() })}\n\n`);

    const keepAlive = setInterval(() => {
      try {
        res.write(': heartbeat\n\n');
      } catch {
        clearInterval(keepAlive);
      }
    }, 20000);

    req.on('close', () => {
      clearInterval(keepAlive);
      adminStreamClients.delete(res);
    });
  });

  app.patch('/api/admin/infrastructure', requireAdmin, (req: AuthenticatedRequest, res) => {
    const rawSlides = Array.isArray(req.body?.heroSlides) ? req.body.heroSlides : undefined;
    if (rawSlides) {
      for (const slide of rawSlides) {
        if (slide && typeof slide.image === 'string' && !isSafeImageReference(slide.image)) {
          res.status(400).json({ error: 'Invalid hero slide image URL detected.' });
          return;
        }
      }
    }

    const nextSettings = updateStorefrontSettings(
      {
        announcementBanner: req.body?.announcementBanner,
        globalDiscountPct: req.body?.globalDiscountPct,
        freeShippingThresholdUsd: req.body?.freeShippingThresholdUsd,
        enableCod: req.body?.enableCod,
        enableExpressShipping: req.body?.enableExpressShipping,
        orderGreetingTitle: req.body?.orderGreetingTitle,
        orderGreetingMessage: req.body?.orderGreetingMessage,
        maintenanceMode: req.body?.maintenanceMode,
        heroSlides: rawSlides,
        homeSections: Array.isArray(req.body?.homeSections) ? req.body.homeSections : undefined,
        aiConfig: req.body?.aiConfig && typeof req.body.aiConfig === 'object' ? req.body.aiConfig : undefined,
      },
      req.currentUser!.email
    );
    broadcastAdminUpdate(
      'infrastructure.updated',
      `Storefront & builder updated (Sale: ${nextSettings.globalDiscountPct}%, ${nextSettings.heroSlides.length} hero slides, AI: ${nextSettings.aiConfig.activeTextModel})`,
      req.currentUser!.email
    );
    res.json({
      settings: nextSettings,
      snapshot: getAdminDashboardSnapshot(getSystemStatusSnapshot()),
    });
  });

  // Server-Side Gemini AI Integration Route (Admin Workbench & Copy Assist)
  app.post('/api/admin/ai/generate', requireAdmin, async (req: AuthenticatedRequest, res) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(400).json({
        error:
          'GEMINI_API_KEY is not configured. Open AI Studio Settings > Secrets (or server .env) to add your Gemini API key.',
      });
      return;
    }

    const prompt = String(req.body?.prompt || '').trim();
    if (!prompt || prompt.length < 3) {
      res.status(400).json({ error: 'Please enter a prompt (at least 3 characters).' });
      return;
    }

    const settings = getStorefrontSettings();
    const requestedModel = String(req.body?.model || settings.aiConfig.activeTextModel || 'gemini-4-hydrogen').trim();
    const systemInstruction = String(req.body?.systemInstruction || settings.aiConfig.systemPrompt || '').trim();

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      if (requestedModel === 'gemini-embedding-2') {
        const embedRes = await ai.models.embedContent({
          model: 'gemini-embedding-2',
          contents: prompt,
        });
        const values = embedRes.embeddings?.[0]?.values || [];
        res.json({
          model: requestedModel,
          kind: 'embedding',
          dimensions: values.length,
          text: `Generated ${values.length}-dimensional semantic vector. Sample: [${values
            .slice(0, 6)
            .map((v) => v.toFixed(4))
            .join(', ')}, …]`,
        });
        return;
      }

      const response = await ai.models.generateContent({
        model: requestedModel,
        contents: prompt,
        config: systemInstruction ? { systemInstruction } : undefined,
      });

      const parts = response.candidates?.[0]?.content?.parts || [];
      const imagePart = parts.find(
        (p) => p.inlineData && typeof p.inlineData.data === 'string' && p.inlineData.mimeType?.startsWith('image/')
      );

      if (imagePart?.inlineData?.data) {
        res.json({
          model: requestedModel,
          kind: 'image',
          imageDataUrl: `data:${imagePart.inlineData.mimeType || 'image/png'};base64,${imagePart.inlineData.data}`,
          text: response.text || 'Generated image asset via server Gemini API.',
        });
        return;
      }

      const outputText = response.text?.trim();
      if (!outputText) {
        res.status(502).json({ error: `Model ${requestedModel} returned an empty response.` });
        return;
      }

      broadcastAdminUpdate(
        'ai.generated',
        `Admin ran server AI generation with ${requestedModel}`,
        req.currentUser!.email
      );

      res.json({
        model: requestedModel,
        kind: 'text',
        text: outputText,
      });
    } catch (err) {
      let msg = err instanceof Error ? err.message : 'Gemini API request failed.';
      let statusCode = 502;
      try {
        const parsed = JSON.parse(msg) as { error?: { code?: number; message?: string } };
        if (parsed?.error?.message) {
          msg = parsed.error.message;
        }
        if (parsed?.error?.code === 429 || parsed?.error?.code === 503 || parsed?.error?.code === 400) {
          statusCode = parsed.error.code;
        }
      } catch {
        // Keep plain-text error message as-is
      }
      res.status(statusCode).json({ error: msg });
    }
  });

  // Admin Store Categories Management
  app.post('/api/admin/categories', requireAdmin, (req: AuthenticatedRequest, res) => {
    const name = String(req.body?.name || '').trim().slice(0, 48);
    if (name.length < 2) {
      res.status(400).json({ error: 'Category name must be at least 2 characters.' });
      return;
    }
    const image = String(req.body?.image || HERO_EDITORIAL_IMAGE).trim() || HERO_EDITORIAL_IMAGE;
    if (!isSafeImageReference(image)) {
      res.status(400).json({ error: 'Invalid category image reference.' });
      return;
    }
    const filterKey = String(req.body?.filterKey || name).trim().slice(0, 48) || name;
    const slug = slugifyText(String(req.body?.slug || name)) || `cat-${crypto.randomUUID().slice(0, 6)}`;
    const newCategory: StoreCategory = {
      id: `cat_${crypto.randomUUID().slice(0, 8)}`,
      name,
      slug,
      filterKey,
      description: String(req.body?.description || 'Curated collection curated for seasonal wardrobes.').trim().slice(0, 220),
      ctaLabel: String(req.body?.ctaLabel || `Shop ${name}`).trim().slice(0, 32) || 'Shop Now',
      image,
      showOnHome: req.body?.showOnHome !== undefined ? Boolean(req.body.showOnHome) : true,
      sortOrder: Number.isFinite(Number(req.body?.sortOrder)) ? Math.max(1, Math.min(999, Math.round(Number(req.body.sortOrder)))) : 20,
    };
    const saved = upsertStoreCategory(newCategory);
    broadcastAdminUpdate('category.created', `Created category "${saved.name}"`, req.currentUser!.email);
    res.status(201).json({
      category: saved,
      categories: getAllCategories(),
      snapshot: getAdminDashboardSnapshot(getSystemStatusSnapshot()),
    });
  });

  app.patch('/api/admin/categories/reorder', requireAdmin, (req: AuthenticatedRequest, res) => {
    const orderedIds = Array.isArray(req.body?.orderedIds)
      ? req.body.orderedIds.map((id: unknown) => String(id).trim()).filter(Boolean)
      : [];
    if (orderedIds.length === 0) {
      res.status(400).json({ error: 'orderedIds array is required.' });
      return;
    }
    const categories = reorderStoreCategories(orderedIds);
    broadcastAdminUpdate('category.reordered', 'Reordered Home & Discover categories', req.currentUser!.email);
    res.json({
      categories,
      snapshot: getAdminDashboardSnapshot(getSystemStatusSnapshot()),
    });
  });

  app.patch('/api/admin/categories/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const existing = getStoreCategoryById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    const name = req.body?.name !== undefined ? String(req.body.name).trim().slice(0, 48) : existing.name;
    if (name.length < 2) {
      res.status(400).json({ error: 'Category name must be at least 2 characters.' });
      return;
    }
    const image = req.body?.image !== undefined ? String(req.body.image).trim() || existing.image : existing.image;
    if (!isSafeImageReference(image)) {
      res.status(400).json({ error: 'Invalid category image reference.' });
      return;
    }
    const updated: StoreCategory = {
      ...existing,
      name,
      slug: req.body?.slug ? slugifyText(String(req.body.slug)) || existing.slug : existing.slug,
      filterKey: req.body?.filterKey !== undefined ? String(req.body.filterKey).trim().slice(0, 48) || name : existing.filterKey,
      description: req.body?.description !== undefined ? String(req.body.description).trim().slice(0, 220) : existing.description,
      ctaLabel: req.body?.ctaLabel !== undefined ? String(req.body.ctaLabel).trim().slice(0, 32) || 'Explore' : existing.ctaLabel,
      image,
      showOnHome: req.body?.showOnHome !== undefined ? Boolean(req.body.showOnHome) : existing.showOnHome,
      sortOrder:
        req.body?.sortOrder !== undefined && Number.isFinite(Number(req.body.sortOrder))
          ? Math.max(1, Math.min(999, Math.round(Number(req.body.sortOrder))))
          : existing.sortOrder,
    };
    const saved = upsertStoreCategory(updated);
    broadcastAdminUpdate('category.updated', `Updated category "${saved.name}"`, req.currentUser!.email);
    res.json({
      category: saved,
      categories: getAllCategories(),
      snapshot: getAdminDashboardSnapshot(getSystemStatusSnapshot()),
    });
  });

  app.delete('/api/admin/categories/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const existing = getStoreCategoryById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    deleteStoreCategory(existing.id);
    broadcastAdminUpdate('category.deleted', `Removed category "${existing.name}"`, req.currentUser!.email);
    res.json({
      categories: getAllCategories(),
      snapshot: getAdminDashboardSnapshot(getSystemStatusSnapshot()),
    });
  });

  // Admin Custom Pages Builder
  app.post('/api/admin/pages', requireAdmin, (req: AuthenticatedRequest, res) => {
    const title = String(req.body?.title || '').trim().slice(0, 90);
    if (title.length < 2) {
      res.status(400).json({ error: 'Page title must be at least 2 characters.' });
      return;
    }
    const heroImageRaw = req.body?.heroImage ? String(req.body.heroImage).trim() : '';
    if (heroImageRaw && !isSafeImageReference(heroImageRaw)) {
      res.status(400).json({ error: 'Invalid page hero image reference.' });
      return;
    }
    const slug = slugifyText(String(req.body?.slug || title)) || `page-${crypto.randomUUID().slice(0, 6)}`;
    const newPage: CustomPage = {
      id: `page_${crypto.randomUUID().slice(0, 8)}`,
      title,
      slug,
      subtitle: String(req.body?.subtitle || '').trim().slice(0, 220),
      heroImage: heroImageRaw || HERO_EDITORIAL_IMAGE,
      body: String(req.body?.body || 'Curated editorial content from Sundas Collection .com.').trim().slice(0, 5000),
      ctaLabel: req.body?.ctaLabel ? String(req.body.ctaLabel).trim().slice(0, 48) : null,
      ctaCategory: req.body?.ctaCategory ? String(req.body.ctaCategory).trim().slice(0, 48) : null,
      showInNav: req.body?.showInNav !== undefined ? Boolean(req.body.showInNav) : true,
      published: req.body?.published !== undefined ? Boolean(req.body.published) : true,
      updatedAt: new Date().toISOString(),
    };
    const saved = upsertCustomPage(newPage);
    broadcastAdminUpdate('page.created', `Published custom page "${saved.title}" (/${saved.slug})`, req.currentUser!.email);
    res.status(201).json({
      page: saved,
      pages: getAllCustomPages(true),
      snapshot: getAdminDashboardSnapshot(getSystemStatusSnapshot()),
    });
  });

  app.patch('/api/admin/pages/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const existing = getCustomPageById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Custom page not found.' });
      return;
    }
    const title = req.body?.title !== undefined ? String(req.body.title).trim().slice(0, 90) : existing.title;
    if (title.length < 2) {
      res.status(400).json({ error: 'Page title must be at least 2 characters.' });
      return;
    }
    const heroImage =
      req.body?.heroImage !== undefined ? String(req.body.heroImage || '').trim() || null : existing.heroImage;
    if (heroImage && !isSafeImageReference(heroImage)) {
      res.status(400).json({ error: 'Invalid page hero image reference.' });
      return;
    }
    const updated: CustomPage = {
      ...existing,
      title,
      slug: req.body?.slug !== undefined ? slugifyText(String(req.body.slug)) || existing.slug : existing.slug,
      subtitle: req.body?.subtitle !== undefined ? String(req.body.subtitle).trim().slice(0, 220) : existing.subtitle,
      heroImage,
      body: req.body?.body !== undefined ? String(req.body.body).trim().slice(0, 5000) : existing.body,
      ctaLabel: req.body?.ctaLabel !== undefined ? String(req.body.ctaLabel || '').trim().slice(0, 48) || null : existing.ctaLabel,
      ctaCategory: req.body?.ctaCategory !== undefined ? String(req.body.ctaCategory || '').trim().slice(0, 48) || null : existing.ctaCategory,
      showInNav: req.body?.showInNav !== undefined ? Boolean(req.body.showInNav) : existing.showInNav,
      published: req.body?.published !== undefined ? Boolean(req.body.published) : existing.published,
      updatedAt: new Date().toISOString(),
    };
    const saved = upsertCustomPage(updated);
    broadcastAdminUpdate('page.updated', `Updated custom page "${saved.title}"`, req.currentUser!.email);
    res.json({
      page: saved,
      pages: getAllCustomPages(true),
      snapshot: getAdminDashboardSnapshot(getSystemStatusSnapshot()),
    });
  });

  app.delete('/api/admin/pages/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const existing = getCustomPageById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Custom page not found.' });
      return;
    }
    deleteCustomPage(existing.id);
    broadcastAdminUpdate('page.deleted', `Deleted custom page "${existing.title}"`, req.currentUser!.email);
    res.json({
      pages: getAllCustomPages(true),
      snapshot: getAdminDashboardSnapshot(getSystemStatusSnapshot()),
    });
  });

  app.post('/api/admin/users/bulk', requireAdmin, async (req: AuthenticatedRequest, res) => {
    const rawIds: unknown[] = Array.isArray(req.body?.userIds) ? req.body.userIds : [];
    const userIds: string[] = Array.from(
      new Set(rawIds.map((id) => String(id).trim()).filter(Boolean))
    );
    const action = String(req.body?.action || '').trim();

    if (userIds.length === 0) {
      res.status(400).json({ error: 'Select at least one user for bulk action.' });
      return;
    }

    let updatedCount = 0;
    for (const id of userIds) {
      const target = getUserById(id);
      if (!target) continue;
      if (action === 'verify') {
        db.prepare('UPDATE users SET email_verified = 1 WHERE id = ?').run(id);
        updatedCount++;
      } else if (action === 'suspend') {
        if (id === req.userId) continue;
        db.prepare('UPDATE users SET status = ? WHERE id = ?').run('suspended', id);
        updatedCount++;
      } else if (action === 'reactivate') {
        db.prepare('UPDATE users SET status = ? WHERE id = ?').run('active', id);
        updatedCount++;
      } else if (action === 'add_points') {
        const delta = Number.isFinite(Number(req.body?.points)) ? Math.max(10, Math.min(10000, Math.floor(Number(req.body.points)))) : 500;
        const nextPts = target.points + delta;
        const nextTier = nextPts >= 2000 ? 'GOLD MEMBER' : target.tier;
        db.prepare('UPDATE users SET points = ?, tier = ? WHERE id = ?').run(nextPts, nextTier, id);
        updatedCount++;
      } else if (action === 'set_tier') {
        const tier = String(req.body?.tier || 'GOLD MEMBER').trim().slice(0, 32) || 'GOLD MEMBER';
        db.prepare('UPDATE users SET tier = ? WHERE id = ?').run(tier, id);
        updatedCount++;
      } else if (action === 'set_vip_discount') {
        const pct = Number.isFinite(Number(req.body?.vipDiscountPct))
          ? Math.max(0, Math.min(50, Math.round(Number(req.body.vipDiscountPct))))
          : 10;
        db.prepare('UPDATE users SET vip_discount_pct = ? WHERE id = ?').run(pct, id);
        updatedCount++;
      } else if (action === 'send_reset') {
        await createAndSendPasswordReset(target);
        updatedCount++;
      }
    }

    broadcastAdminUpdate(
      'users.bulk_updated',
      `Multi-user batch "${action}" applied to ${updatedCount} account(s)`,
      req.currentUser!.email
    );

    res.json({
      updatedCount,
      snapshot: getAdminDashboardSnapshot(getSystemStatusSnapshot()),
    });
  });

  app.patch('/api/admin/users/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const target = getUserById(req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    const nextRole =
      req.body?.role === 'admin' || req.body?.role === 'customer' ? req.body.role : target.role;
    const nextStatus =
      req.body?.status === 'active' || req.body?.status === 'suspended' ? req.body.status : target.status;
    const nextVerified =
      req.body?.emailVerified !== undefined ? Boolean(req.body.emailVerified) : target.emailVerified;
    const nextTier = req.body?.tier ? String(req.body.tier).trim().slice(0, 32) : target.tier;
    const nextPoints =
      req.body?.points !== undefined && Number.isFinite(Number(req.body.points))
        ? Math.max(0, Math.floor(Number(req.body.points)))
        : target.points;
    const nextVipDiscountPct =
      req.body?.vipDiscountPct !== undefined && Number.isFinite(Number(req.body.vipDiscountPct))
        ? Math.max(0, Math.min(50, Math.round(Number(req.body.vipDiscountPct))))
        : target.vipDiscountPct ?? 0;
    const nextCustomGreeting =
      req.body?.customGreeting !== undefined
        ? String(req.body.customGreeting || '').trim().slice(0, 240) || null
        : target.customGreeting ?? null;
    const nextConciergeNotes =
      req.body?.conciergeNotes !== undefined
        ? String(req.body.conciergeNotes || '').trim().slice(0, 500) || null
        : target.conciergeNotes ?? null;

    if (target.id === req.userId && (nextRole !== 'admin' || nextStatus !== 'active')) {
      res.status(400).json({ error: 'You cannot demote or suspend your own active admin account.' });
      return;
    }

    db.prepare(
      `UPDATE users
       SET role = ?, status = ?, email_verified = ?, tier = ?, points = ?,
           vip_discount_pct = ?, custom_greeting = ?, concierge_notes = ?
       WHERE id = ?`
    ).run(
      nextRole,
      nextStatus,
      nextVerified ? 1 : 0,
      nextTier,
      nextPoints,
      nextVipDiscountPct,
      nextCustomGreeting,
      nextConciergeNotes,
      target.id
    );

    broadcastAdminUpdate(
      'user.updated',
      `Admin updated ${target.email} (${nextRole}, ${nextStatus}, VIP ${nextVipDiscountPct}%)`,
      req.currentUser!.email
    );

    res.json({
      user: getUserById(target.id),
      snapshot: getAdminDashboardSnapshot(getSystemStatusSnapshot()),
    });
  });

  app.post('/api/admin/users/:id/send-reset', requireAdmin, async (req: AuthenticatedRequest, res) => {
    const target = getUserById(req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    await createAndSendPasswordReset(target);
    broadcastAdminUpdate('auth.reset_requested', `Admin triggered reset link for ${target.email}`, req.currentUser!.email);
    res.json({ snapshot: getAdminDashboardSnapshot(getSystemStatusSnapshot()) });
  });

  app.post('/api/admin/users/:id/send-verification', requireAdmin, async (req: AuthenticatedRequest, res) => {
    const target = getUserById(req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    await createAndSendEmailVerification(target);
    broadcastAdminUpdate(
      'user.verification_sent',
      `Admin sent verification link to ${target.email}`,
      req.currentUser!.email
    );
    res.json({ snapshot: getAdminDashboardSnapshot(getSystemStatusSnapshot()) });
  });

  app.delete('/api/admin/users/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const target = getUserById(req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (target.id === req.userId) {
      res.status(400).json({ error: 'You cannot delete your own active admin session.' });
      return;
    }
    db.prepare('DELETE FROM users WHERE id = ?').run(target.id);
    broadcastAdminUpdate('user.deleted', `Removed account ${target.email}`, req.currentUser!.email);
    res.json({ snapshot: getAdminDashboardSnapshot(getSystemStatusSnapshot()) });
  });

  app.patch('/api/admin/orders/:orderNumber', requireAdmin, (req: AuthenticatedRequest, res) => {
    const row = db
      .prepare('SELECT id, status_step, payment_status, payment_tx_id FROM orders WHERE order_number = ?')
      .get(req.params.orderNumber) as
      | { id: string; status_step: number; payment_status: string; payment_tx_id: string }
      | undefined;

    if (!row) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const nextStep =
      req.body?.statusStep !== undefined
        ? Math.max(0, Math.min(4, Math.floor(Number(req.body.statusStep))))
        : row.status_step;
    const nextStatus = getOrderStatusLabel(nextStep);
    const allowedPayStatus = ['Captured', 'Pending COD', 'Refunded'];
    const nextPayStatus =
      req.body?.paymentStatus && allowedPayStatus.includes(String(req.body.paymentStatus))
        ? String(req.body.paymentStatus)
        : row.payment_status;

    db.prepare('UPDATE orders SET status_step = ?, status = ?, payment_status = ? WHERE id = ?').run(
      nextStep,
      nextStatus,
      nextPayStatus,
      row.id
    );
    if (row.payment_tx_id) {
      db.prepare('UPDATE payment_transactions SET status = ? WHERE id = ?').run(nextPayStatus, row.payment_tx_id);
    }

    broadcastAdminUpdate(
      'order.admin_updated',
      `Order #${req.params.orderNumber} -> ${nextStatus} · Payment: ${nextPayStatus}`,
      req.currentUser!.email
    );
    res.json({ snapshot: getAdminDashboardSnapshot(getSystemStatusSnapshot()) });
  });

  const PORT = 3000;
  const httpServer = http.createServer(app);

  // Vite middleware in dev, static dist in production
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(process.cwd(), 'dist'));
  if (isProd) {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        port: PORT,
        hmr: false,
        ws: { server: httpServer },
        allowedHosts: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Sundas Collection .com server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
