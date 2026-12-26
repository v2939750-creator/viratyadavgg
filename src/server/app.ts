import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { db, UPLOADS_DIR } from '../db/database.ts';
import { DEFAULT_SITE_SETTINGS, seedDatabase } from '../db/seed.ts';
import type { OrderItem, SiteSettings } from '../types/index.ts';
import {
  type AuthenticatedRequest,
  extractBearerToken,
  getAdminAuthStatus,
  getClaimedAdminCredentials,
  getConfiguredAdminEmail,
  hashPassword,
  optionalCustomerAuth,
  requireAdminAuth,
  requireCustomerAuth,
  revokeToken,
  signToken,
  verifyPassword,
} from './auth.ts';
import {
  CURRENT_TERMS_VERSION,
  createRateLimiter,
  detectImageMagicBytes,
  escapeHtml,
  escapeXml,
  getClientIp,
  isProductionRuntime,
  logSecurityEvent,
  maskEmail,
  sanitizeSiteSettingsUrls,
  securityHeadersMiddleware,
  timingSafeHexEqual,
} from './security.ts';
import {
  isSafeAssetUrl,
  mapAddressRow,
  mapContactRow,
  mapCouponRow,
  mapEmailLogRow,
  mapNotificationRow,
  mapOrderRow,
  mapProductRow,
  mapReviewRow,
  mergeSiteSettings,
} from './mappers.ts';
import {
  dispatchNewOrderNotifications,
  dispatchOrderStatusEmail,
  getEmailProviderStatus,
  recordNotificationAndEmail,
  sendTransactionalEmail,
} from './notifications.ts';
import {
  repoCreateReview,
  repoGetActiveCouponByCode,
  repoGetCustomerDetail,
  repoGetOrderByNumber,
  repoGetProductById,
  repoGetProductBySlug,
  repoGetSiteSettings,
  repoHasDraftSettings,
  repoListCoupons,
  repoListCustomers,
  repoListMessages,
  repoListNotificationsAndLogs,
  repoListOrders,
  repoListProducts,
  repoListReviewsByProductId,
  repoListSubscribers,
  repoSaveSiteSettings,
} from './repo.ts';
import {
  checkSupabaseHealth,
  deleteFromSupabase,
  getSupabaseConfig,
  isSupabasePrimary,
  mirrorToSupabase,
  syncAllToSupabase,
  uploadAssetToSupabaseStorage,
} from './supabase.ts';

const ALLOWED_ORDER_STATUSES = new Set([
  'New Order',
  'Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'Returned',
]);

const ALLOWED_COD_STATUSES = new Set([
  'Payment Pending',
  'Payment Collected',
  'Payment Failed / Not Collected',
]);

const ALLOWED_CATEGORIES = new Set([
  'T-Shirts',
  'Oversized T-Shirts',
  'Hoodies',
  'Sweatshirts',
  'Shirts',
  'Trousers',
  'Accessories',
]);

const ALLOWED_GENDERS = new Set(['Men', 'Women', 'Unisex']);

export function createApiApp() {
  try {
    seedDatabase();
  } catch (err) {
    console.error('SQLite seed warning:', err);
  }
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(securityHeadersMiddleware);
  // Larger body limit only for authenticated image upload endpoint
  app.use('/api/admin/upload', express.json({ limit: '6mb' }));
  app.use(express.json({ limit: '1mb' }));

  // Tuned per-endpoint rate limiters
  const adminLoginLimiter = createRateLimiter({
    keyPrefix: 'admin-login',
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: 'Too many admin login attempts. Please wait 15 minutes before trying again.',
    keyFn: (req) => String(req.body?.email || '').trim().toLowerCase().slice(0, 64),
  });
  const adminClaimLimiter = createRateLimiter({
    keyPrefix: 'admin-claim',
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: 'Too many setup attempts. Please wait and try again.',
  });
  const customerLoginLimiter = createRateLimiter({
    keyPrefix: 'cust-login',
    windowMs: 15 * 60 * 1000,
    max: 15,
    message: 'Too many sign-in attempts. Please wait a few minutes and try again.',
    keyFn: (req) => String(req.body?.email || '').trim().toLowerCase().slice(0, 64),
  });
  const customerRegisterLimiter = createRateLimiter({
    keyPrefix: 'cust-register',
    windowMs: 60 * 60 * 1000,
    max: 10,
    message: 'Too many account registrations from this network. Please try again later.',
  });
  const otpLimiter = createRateLimiter({
    keyPrefix: 'otp',
    windowMs: 15 * 60 * 1000,
    max: 12,
    message: 'Too many verification attempts. Please wait before trying again.',
  });
  const orderCreateLimiter = createRateLimiter({
    keyPrefix: 'order-create',
    windowMs: 10 * 60 * 1000,
    max: 15,
    message: 'Too many orders submitted recently. Please wait a moment and try again.',
  });
  const orderTrackLimiter = createRateLimiter({
    keyPrefix: 'order-track',
    windowMs: 10 * 60 * 1000,
    max: 25,
    message: 'Too many order lookup attempts. Please wait a few minutes.',
  });
  const publicFormLimiter = createRateLimiter({
    keyPrefix: 'public-form',
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: 'Too many submissions. Please wait a few minutes before sending again.',
  });
  const couponLimiter = createRateLimiter({
    keyPrefix: 'coupon-validate',
    windowMs: 5 * 60 * 1000,
    max: 25,
    message: 'Too many coupon checks. Please wait a moment.',
  });

  function getSiteSettings(key: 'main' | 'draft' = 'main'): SiteSettings {
    const row = db.prepare('SELECT value_json FROM site_settings WHERE key = ?').get(key) as
      | { value_json: string }
      | undefined;
    if (!row) {
      return key === 'draft' ? getSiteSettings('main') : DEFAULT_SITE_SETTINGS;
    }
    try {
      return mergeSiteSettings(JSON.parse(row.value_json));
    } catch {
      return DEFAULT_SITE_SETTINGS;
    }
  }

  // Serve uploaded admin images safely with strict path confinement, extension allowlist & nosniff headers
  app.get('/uploads/:filename', (req, res) => {
    const safeName = path.basename(req.params.filename || '');
    if (!/^[a-zA-Z0-9_-]+\.(png|jpg|jpeg|webp)$/i.test(safeName)) {
      return res.status(400).send('Invalid filename');
    }
    const resolved = path.resolve(UPLOADS_DIR, safeName);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      return res.status(404).send('Not found');
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
    return res.sendFile(resolved);
  });

  // SEO: robots.txt & dynamic sitemap.xml
  app.get('/robots.txt', (_req, res) => {
    const baseUrl = (process.env.APP_URL || 'https://zevrn.in').replace(/\/$/, '');
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ${baseUrl}/sitemap.xml\n`
    );
  });

  app.get('/sitemap.xml', async (_req, res) => {
    const baseUrl = (process.env.APP_URL || 'https://zevrn.in').replace(/\/$/, '');
    const staticPaths = [
      '/',
      '/shop',
      '/new-arrivals',
      '/best-sellers',
      '/men',
      '/women',
      '/unisex',
      '/collections',
      '/category/t-shirts',
      '/category/oversized-t-shirts',
      '/category/hoodies',
      '/category/sweatshirts',
      '/category/shirts',
      '/category/trousers',
      '/category/accessories',
      '/about',
      '/contact',
      '/faq',
      '/size-guide',
      '/shipping-policy',
      '/return-policy',
      '/privacy-policy',
      '/terms',
      '/track-order',
    ];
    const products = await repoListProducts(false);

    const urls = [
      ...staticPaths.map(
        (p) => `<url><loc>${escapeXml(`${baseUrl}${p}`)}</loc><changefreq>weekly</changefreq></url>`
      ),
      ...products.map(
        (prod) =>
          `<url><loc>${escapeXml(`${baseUrl}/product/${encodeURIComponent(prod.slug)}`)}</loc><lastmod>${escapeXml(
            (prod.updatedAt || new Date().toISOString()).slice(0, 10)
          )}</lastmod></url>`
      ),
    ].join('');

    res
      .type('application/xml')
      .send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`);
  });

  // ========================
  // PUBLIC STOREFRONT ROUTES
  // ========================

  app.get('/api/health', async (_req, res) => {
    const supa = getSupabaseConfig();
    const health = await checkSupabaseHealth();
    res.json({
      ok: true,
      brand: 'ZEVRN',
      databaseMode: isSupabasePrimary() && health.schemaReady ? 'supabase' : 'sqlite',
      supabaseConfigured: supa.configured,
      supabaseReady: health.schemaReady,
    });
  });

  app.get('/api/site-settings', async (_req, res) => {
    const settings = await repoGetSiteSettings('main');
    res.json(settings);
  });

  app.get('/api/products', async (req, res) => {
    const {
      category,
      gender,
      collection,
      search,
      size,
      color,
      inStock,
      newArrival,
      bestSeller,
      featured,
      minPrice,
      maxPrice,
      sort,
    } = req.query;

    let products = await repoListProducts(false);

    if (typeof category === 'string' && category && category !== 'All') {
      const normalized = category.toLowerCase().replace(/-/g, ' ');
      products = products.filter(
        (p) =>
          p.category.toLowerCase() === normalized ||
          p.category.toLowerCase().replace(/\s+/g, '-') === category.toLowerCase()
      );
    }
    if (typeof gender === 'string' && gender && gender !== 'All') {
      products = products.filter(
        (p) => p.gender.toLowerCase() === gender.toLowerCase() || (gender.toLowerCase() !== 'unisex' && p.gender === 'Unisex')
      );
    }
    if (typeof collection === 'string' && collection) {
      products = products.filter((p) => p.collectionSlug === collection);
    }
    if (typeof search === 'string' && search.trim()) {
      const q = search.trim().toLowerCase();
      products = products.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q)
      );
    }
    if (typeof size === 'string' && size && size !== 'All') {
      products = products.filter((p) => p.sizes.includes(size));
    }
    if (typeof color === 'string' && color && color !== 'All') {
      products = products.filter((p) =>
        p.colors.some((c) => c.name.toLowerCase().includes(color.toLowerCase()))
      );
    }
    if (inStock === 'true') {
      products = products.filter((p) => p.stock > 0);
    }
    if (newArrival === 'true') {
      products = products.filter((p) => p.isNewArrival);
    }
    if (bestSeller === 'true') {
      products = products.filter((p) => p.isBestSeller);
    }
    if (featured === 'true') {
      products = products.filter((p) => p.isFeatured);
    }
    if (typeof minPrice === 'string' && minPrice) {
      const min = Number(minPrice);
      if (!Number.isNaN(min)) {
        products = products.filter((p) => (p.discountPrice ?? p.price) >= min);
      }
    }
    if (typeof maxPrice === 'string' && maxPrice) {
      const max = Number(maxPrice);
      if (!Number.isNaN(max)) {
        products = products.filter((p) => (p.discountPrice ?? p.price) <= max);
      }
    }

    if (sort === 'price-asc') {
      products.sort((a, b) => (a.discountPrice ?? a.price) - (b.discountPrice ?? b.price));
    } else if (sort === 'price-desc') {
      products.sort((a, b) => (b.discountPrice ?? b.price) - (a.discountPrice ?? a.price));
    } else if (sort === 'best-sellers') {
      products.sort((a, b) => Number(b.isBestSeller) - Number(a.isBestSeller));
    }

    res.json(products);
  });

  app.get('/api/products/:slug', async (req, res) => {
    const product = await repoGetProductBySlug(req.params.slug, false);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    const [reviews, allVisible] = await Promise.all([
      repoListReviewsByProductId(product.id),
      repoListProducts(false),
    ]);

    const rankScore = (p: typeof product) =>
      (p.isBestSeller ? 4 : 0) + (p.isFeatured ? 2 : 0) + (p.isNewArrival ? 1 : 0);
    const others = allVisible.filter((p) => p.id !== product.id);
    const sameCat = others
      .filter((p) => p.category === product.category)
      .sort((a, b) => rankScore(b) - rankScore(a) || b.id - a.id)
      .slice(0, 4);
    const usedIds = new Set<number>([product.id, ...sameCat.map((p) => p.id)]);
    const otherCat = others
      .filter((p) => p.category !== product.category)
      .sort((a, b) => rankScore(b) - rankScore(a) || b.id - a.id);

    const related = [...sameCat];
    for (const p of otherCat) {
      if (related.length >= 4) break;
      if (!usedIds.has(p.id)) {
        related.push(p);
        usedIds.add(p.id);
      }
    }

    const remainingOther = otherCat.filter((p) => !usedIds.has(p.id)).slice(0, 4);
    const youMayAlsoLike = remainingOther.length > 0 ? remainingOther : otherCat.slice(0, 4);

    res.json({
      product,
      reviews,
      related,
      youMayAlsoLike,
    });
  });

  app.post('/api/products/:slug/reviews', publicFormLimiter, optionalCustomerAuth, async (req: AuthenticatedRequest, res) => {
    const product = await repoGetProductBySlug(req.params.slug, false);
    if (!product) return res.status(404).json({ error: 'Product not found' });

    const { customerName, rating, title, comment } = req.body || {};
    const cleanName = String(customerName || '').trim().slice(0, 80);
    const cleanTitle = String(title || '').trim().slice(0, 120);
    const cleanComment = String(comment || '').trim().slice(0, 800);
    const numRating = Number(rating);

    if (!cleanName || !cleanTitle || !cleanComment || Number.isNaN(numRating) || numRating < 1 || numRating > 5) {
      return res.status(400).json({ error: 'Please provide your name, rating (1-5), title, and review.' });
    }

    // Only mark as verified purchase when a signed-in buyer actually ordered this product
    let verifiedPurchase = false;
    if (req.auth && typeof req.auth.sub === 'number') {
      const userOrders = db
        .prepare('SELECT items_json FROM orders WHERE (user_id = ? OR LOWER(customer_email) = LOWER(?)) AND order_status != ?')
        .all(req.auth.sub, req.auth.email, 'Cancelled') as { items_json: string }[];
      verifiedPurchase = userOrders.some((o) => {
        try {
          const arr = JSON.parse(o.items_json) as { productId?: number }[];
          return Array.isArray(arr) && arr.some((item) => Number(item.productId) === product.id);
        } catch {
          return false;
        }
      });
    }

    const created = await repoCreateReview({
      productId: product.id,
      customerName: cleanName,
      rating: Math.round(numRating),
      title: cleanTitle,
      comment: cleanComment,
      verifiedPurchase,
    });
    res.status(201).json(created);
  });

  app.post('/api/coupons/validate', couponLimiter, async (req, res) => {
    const code = String(req.body?.code || '').trim().toUpperCase().slice(0, 32);
    const subtotal = Math.max(0, Number(req.body?.subtotal || 0));
    if (!code || !/^[A-Z0-9_-]+$/.test(code)) return res.status(400).json({ error: 'Enter a valid coupon code.' });

    const coupon = await repoGetActiveCouponByCode(code);
    if (!coupon) {
      return res.status(404).json({ error: 'Invalid or expired coupon code.' });
    }
    if (subtotal < coupon.minOrderAmount) {
      return res.status(400).json({
        error: `Minimum order value of ₹${coupon.minOrderAmount.toLocaleString('en-IN')} required for ${coupon.code}.`,
      });
    }

    const discountAmount =
      coupon.discountType === 'percentage'
        ? Math.round((subtotal * Math.min(90, Math.max(0, coupon.discountValue))) / 100)
        : Math.min(subtotal, Math.max(0, coupon.discountValue));

    res.json({ coupon, discountAmount });
  });

  app.post('/api/newsletter', publicFormLimiter, async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 140);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    db.prepare('INSERT OR IGNORE INTO newsletter_subscribers (email) VALUES (?)').run(email);
    await mirrorToSupabase('newsletter_subscribers', { email }, 'email');
    await recordNotificationAndEmail({
      notificationType: 'newsletter',
      notificationTitle: 'New Newsletter Subscriber',
      notificationMessage: `${maskEmail(email)} joined the ZEVRN private list.`,
      recipientEmail: email,
      emailSubject: 'Welcome to the House of ZEVRN',
      emailPreview: 'You are now subscribed to ZEVRN capsule alerts & archival drops.',
      emailHtml: `<p>Welcome to ZEVRN. Wear Your Identity. Define Your Era.</p>`,
      eventType: 'NEWSLETTER_WELCOME',
    });
    res.json({ ok: true, message: 'Subscribed to ZEVRN private dispatches.' });
  });

  app.post('/api/contact', publicFormLimiter, async (req, res) => {
    const { name, email, phone, subject, message } = req.body || {};
    const cleanName = String(name || '').trim().slice(0, 100);
    const cleanEmail = String(email || '').trim().toLowerCase().slice(0, 140);
    const cleanPhone = String(phone || '').trim().slice(0, 30);
    const cleanSubject = String(subject || '').trim().slice(0, 160);
    const cleanMessage = String(message || '').trim().slice(0, 2000);

    if (!cleanName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || !cleanSubject || !cleanMessage) {
      return res.status(400).json({ error: 'Name, valid email, subject, and message are required.' });
    }

    const info = db
      .prepare(
        `INSERT INTO contact_messages (name, email, phone, subject, message) VALUES (?, ?, ?, ?, ?)`
      )
      .run(cleanName, cleanEmail, cleanPhone, cleanSubject, cleanMessage);

    await mirrorToSupabase('contact_messages', {
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      subject: cleanSubject,
      message: cleanMessage,
      status: 'New',
    });

    await recordNotificationAndEmail({
      notificationType: 'contact',
      notificationTitle: `Contact Inquiry: ${cleanSubject}`,
      notificationMessage: `${cleanName} (${maskEmail(cleanEmail)}) sent a message.`,
      recipientEmail: 'zevrn74@gmail.com',
      emailSubject: `[ZEVRN Contact] ${cleanSubject}`,
      emailPreview: `${cleanName}: ${cleanMessage.slice(0, 100)}`,
      emailHtml: `<p><strong>From:</strong> ${escapeHtml(cleanName)} (${escapeHtml(cleanEmail)} / ${escapeHtml(cleanPhone)})</p><p>${escapeHtml(cleanMessage).replace(/\n/g, '<br/>')}</p>`,
      eventType: 'CONTACT_INQUIRY',
    });

    res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
  });

  // ========================
  // CASH ON DELIVERY CHECKOUT & TRACKING
  // ========================

  app.post('/api/orders', orderCreateLimiter, optionalCustomerAuth, async (req: AuthenticatedRequest, res) => {
    const settings = await repoGetSiteSettings('main');
    if (!settings.checkoutConfig.guestCheckoutEnabled && !req.auth) {
      return res.status(401).json({
        error: 'Please sign in or register an account to place your Cash on Delivery order.',
      });
    }

    const {
      customerName,
      customerEmail,
      customerPhone,
      addressLine,
      city,
      state,
      pinCode,
      items,
      couponCode,
      notes,
    } = req.body || {};

    const cleanName = String(customerName || '').trim().slice(0, 100);
    const cleanEmail = String(customerEmail || '').trim().toLowerCase().slice(0, 140);
    const cleanPhone = String(customerPhone || '').trim().slice(0, 20);
    const cleanAddress = String(addressLine || '').trim().slice(0, 300);
    const cleanCity = String(city || '').trim().slice(0, 80);
    const cleanState = String(state || '').trim().slice(0, 80);
    const cleanPin = String(pinCode || '').trim().slice(0, 12);

    if (
      !cleanName ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) ||
      !/^[0-9+\-\s]{8,16}$/.test(cleanPhone) ||
      !cleanAddress ||
      !cleanCity ||
      !cleanState ||
      !/^[A-Za-z0-9\-\s]{4,10}$/.test(cleanPin)
    ) {
      return res.status(400).json({ error: 'Please complete all required delivery details accurately.' });
    }

    if (!Array.isArray(items) || items.length === 0 || items.length > 25) {
      return res.status(400).json({ error: 'Your cart must contain between 1 and 25 items.' });
    }

    const verifiedOrderItems: OrderItem[] = [];
    const stockUpdatesToMirror: { sku: string; nextStock: number; product: Awaited<ReturnType<typeof repoGetProductById>> }[] = [];
    let subtotal = 0;

    // Pre-fetch authoritative catalog products and coupon (Supabase-aware for Vercel persistence)
    const preloadedProducts = new Map<number, NonNullable<Awaited<ReturnType<typeof repoGetProductById>>>>();
    for (const rawItem of items) {
      const pid = Number(rawItem?.productId);
      if (Number.isInteger(pid) && pid > 0 && !preloadedProducts.has(pid)) {
        const fetched = await repoGetProductById(pid);
        if (fetched && fetched.isVisible) {
          preloadedProducts.set(pid, fetched);
        }
      }
    }
    const activeCoupon =
      typeof couponCode === 'string' && couponCode.trim()
        ? await repoGetActiveCouponByCode(couponCode.trim().toUpperCase().slice(0, 32))
        : null;

    try {
      db.exec('BEGIN IMMEDIATE');

      for (const rawItem of items) {
        if (!rawItem || typeof rawItem !== 'object') {
          throw new Error('Invalid cart item format.');
        }
        const productId = Number(rawItem.productId);
        if (!Number.isInteger(productId) || productId <= 0) {
          throw new Error('Invalid product selection in bag.');
        }
        const rawQty = Number(rawItem.quantity);
        if (!Number.isFinite(rawQty) || rawQty < 1) {
          throw new Error('Item quantity must be at least 1.');
        }
        const qty = Math.min(20, Math.floor(rawQty));
        const size = String(rawItem.size || 'M').trim().slice(0, 24);
        const color = String(rawItem.color || 'Default').trim().slice(0, 40);

        const product = preloadedProducts.get(productId);
        if (!product) {
          throw new Error('One of the items in your bag is no longer available.');
        }
        if (product.stock < qty) {
          throw new Error(`Insufficient stock for ${product.name} (only ${product.stock} left).`);
        }

        const safeSize = product.sizes.length > 0 && !product.sizes.includes(size) ? product.sizes[0] : size;
        if ((product.unavailableSizes || []).includes(safeSize)) {
          throw new Error(`Size ${safeSize} is currently sold out for ${product.name}.`);
        }

        const unitPrice = product.discountPrice ?? product.price;
        subtotal += unitPrice * qty;
        const nextStock = Math.max(0, product.stock - qty);
        preloadedProducts.set(productId, { ...product, stock: nextStock });
        stockUpdatesToMirror.push({ sku: product.sku, nextStock, product });

        db.prepare(`UPDATE products SET stock = MAX(0, stock - ?), updated_at = datetime('now') WHERE id = ?`).run(
          qty,
          product.id
        );

        verifiedOrderItems.push({
          productId: product.id,
          sku: product.sku,
          name: product.name,
          image: product.images[0] || '',
          price: unitPrice,
          size: safeSize,
          color,
          quantity: qty,
        });
      }

      let discountAmount = 0;
      let appliedCouponCode: string | null = null;
      if (activeCoupon && subtotal >= activeCoupon.minOrderAmount) {
        appliedCouponCode = activeCoupon.code;
        discountAmount =
          activeCoupon.discountType === 'percentage'
            ? Math.round((subtotal * Math.min(90, Math.max(0, activeCoupon.discountValue))) / 100)
            : Math.min(subtotal, Math.max(0, activeCoupon.discountValue));
      }

      const netAfterDiscount = Math.max(0, subtotal - discountAmount);
      const shippingCharge =
        netAfterDiscount >= settings.checkoutConfig.freeShippingThreshold
          ? 0
          : settings.checkoutConfig.standardShippingFee;
      const totalAmount = netAfterDiscount + shippingCharge;

      const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
      const orderNumber = `ZEV-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}${suffix}`;

      const userId = req.auth && typeof req.auth.sub === 'number' ? req.auth.sub : null;
      // Record authoritative server-side Terms & COD acceptance timestamp (never trust client timestamp)
      const termsAcceptedAt = new Date().toISOString();

      const insertResult = db
        .prepare(
          `INSERT INTO orders (
            order_number, user_id, customer_name, customer_email, customer_phone,
            address_line, city, state, pin_code, items_json, subtotal, discount_amount,
            coupon_code, shipping_charge, total_amount, payment_method, cod_status, order_status, notes,
            terms_version, terms_accepted_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Cash on Delivery', 'Payment Pending', 'New Order', ?, ?, ?)`
        )
        .run(
          orderNumber,
          userId,
          cleanName,
          cleanEmail,
          cleanPhone,
          cleanAddress,
          cleanCity,
          cleanState,
          cleanPin,
          JSON.stringify(verifiedOrderItems),
          subtotal,
          discountAmount,
          appliedCouponCode,
          shippingCharge,
          totalAmount,
          notes ? String(notes).slice(0, 400) : null,
          CURRENT_TERMS_VERSION,
          termsAcceptedAt
        );

      db.exec('COMMIT');

      const orderRow = db
        .prepare('SELECT * FROM orders WHERE id = ?')
        .get(insertResult.lastInsertRowid) as Record<string, unknown>;
      const createdOrder = mapOrderRow(orderRow);

      await mirrorToSupabase(
        'orders',
        {
          order_number: createdOrder.orderNumber,
          customer_name: createdOrder.customerName,
          customer_email: createdOrder.customerEmail,
          customer_phone: createdOrder.customerPhone,
          address_line: createdOrder.addressLine,
          city: createdOrder.city,
          state: createdOrder.state,
          pin_code: createdOrder.pinCode,
          items_json: createdOrder.items,
          subtotal: createdOrder.subtotal,
          discount_amount: createdOrder.discountAmount,
          coupon_code: createdOrder.couponCode,
          shipping_charge: createdOrder.shippingCharge,
          total_amount: createdOrder.totalAmount,
          payment_method: 'Cash on Delivery',
          cod_status: createdOrder.codStatus,
          order_status: createdOrder.orderStatus,
          notes: createdOrder.notes,
        },
        'order_number'
      );

      // Keep Supabase product stock synchronized after committing order
      for (const s of stockUpdatesToMirror) {
        if (s.product) {
          await mirrorToSupabase(
            'products',
            {
              sku: s.product.sku,
              slug: s.product.slug,
              name: s.product.name,
              description: s.product.description,
              category: s.product.category,
              gender: s.product.gender,
              collection_slug: s.product.collectionSlug,
              price: s.product.price,
              discount_price: s.product.discountPrice,
              sizes_json: s.product.sizes,
              colors_json: s.product.colors,
              images_json: s.product.images,
              stock: s.nextStock,
              is_new_arrival: s.product.isNewArrival,
              is_best_seller: s.product.isBestSeller,
              is_featured: s.product.isFeatured,
              is_visible: s.product.isVisible,
              fabric_details: s.product.fabricDetails || '',
              fit_details: s.product.fitDetails || '',
              unavailable_sizes_json: s.product.unavailableSizes || [],
              updated_at: new Date().toISOString(),
            },
            'sku'
          );
        }
      }

      const emailDelivery = await dispatchNewOrderNotifications(createdOrder, settings.emailNotifications);

      res.status(201).json({
        message: 'YOUR ORDER HAS BEEN PLACED SUCCESSFULLY!',
        order: createdOrder,
        emailDelivery: {
          customerStatus: emailDelivery.customerDelivery.statusLabel,
          customerSent: emailDelivery.customerDelivery.ok,
          adminStatus: emailDelivery.adminDelivery.statusLabel,
          adminSent: emailDelivery.adminDelivery.ok,
        },
      });
    } catch (err) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // ignore rollback error
      }
      const msg = err instanceof Error ? err.message : 'Unable to place order.';
      res.status(400).json({ error: msg });
    }
  });

  app.get('/api/orders/track', orderTrackLimiter, async (req, res) => {
    const orderNumber = String(req.query.orderNumber || '').trim().toUpperCase();
    const contact = String(req.query.contact || '').trim().toLowerCase();

    if (!orderNumber || !contact) {
      return res.status(400).json({ error: 'Order ID and email or phone number are required.' });
    }

    const order = await repoGetOrderByNumber(orderNumber);

    if (!order) {
      return res.status(404).json({ error: 'No order found matching that Order ID.' });
    }

    const phoneDigits = order.customerPhone.replace(/\D/g, '');
    const contactDigits = contact.replace(/\D/g, '');

    const matchesEmail = order.customerEmail.toLowerCase() === contact;
    const matchesPhone = contactDigits.length >= 6 && phoneDigits.endsWith(contactDigits.slice(-8));

    if (!matchesEmail && !matchesPhone) {
      return res.status(403).json({ error: 'Verification failed. Email or phone does not match this order.' });
    }

    res.json(order);
  });

  // ========================
  // CUSTOMER AUTH & ACCOUNT
  // ========================

  app.post('/api/auth/register', customerRegisterLimiter, async (req, res) => {
    const { name, email, phone, password } = req.body || {};
    const cleanName = String(name || '').trim().slice(0, 100);
    const cleanEmail = String(email || '').trim().toLowerCase().slice(0, 140);
    const cleanPhone = String(phone || '').trim().slice(0, 20);
    const rawPass = String(password || '');

    if (!cleanName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || rawPass.length < 6 || rawPass.length > 128) {
      return res.status(400).json({ error: 'Valid name, email, and password (6–128 chars) are required.' });
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = hashPassword(rawPass);
    const verifyCode = crypto.randomInt(100000, 999999).toString();
    const verifyHash = crypto.createHash('sha256').update(verifyCode).digest('hex');
    const verifyExpires = new Date(Date.now() + 20 * 60 * 1000).toISOString();
    const termsAcceptedAt = new Date().toISOString();

    const result = db
      .prepare(
        `INSERT INTO users (name, email, phone, password_hash, role, email_verified, verification_code_hash, verification_expires_at, verification_attempts, token_version, terms_version, terms_accepted_at)
         VALUES (?, ?, ?, ?, 'customer', 0, ?, ?, 0, 0, ?, ?)`
      )
      .run(cleanName, cleanEmail, cleanPhone, passwordHash, verifyHash, verifyExpires, CURRENT_TERMS_VERSION, termsAcceptedAt);

    await mirrorToSupabase(
      'users',
      {
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        password_hash: passwordHash,
        role: 'customer',
        email_verified: false,
      },
      'email'
    );

    const delivery = await recordNotificationAndEmail({
      notificationType: 'system',
      notificationTitle: 'New Client Registered',
      notificationMessage: `${cleanName} (${maskEmail(cleanEmail)}) registered an account.`,
      recipientEmail: cleanEmail,
      emailSubject: 'Verify Your ZEVRN Client Account',
      emailPreview: 'Your 6-digit email verification code has been dispatched (valid 20 minutes).',
      emailHtml: `<div style="font-family:sans-serif;padding:24px;background:#F5F1E8;"><div style="background:#FFFFFF;padding:24px;border:1px solid #101010;"><h2>Welcome to ZEVRN, ${escapeHtml(cleanName)}</h2><p>Your 6-digit email verification code is:</p><p style="font-size:24px;font-family:monospace;letter-spacing:0.2em;font-weight:bold;">${escapeHtml(verifyCode)}</p><p>This code expires in 20 minutes.</p></div></div>`,
      eventType: 'ACCOUNT_EMAIL_VERIFICATION',
    });

    const userId = Number(result.lastInsertRowid);
    const token = signToken({ sub: userId, email: cleanEmail, role: 'customer', ver: 0 });
    const allowDevHint = !isProductionRuntime() && !getEmailProviderStatus().configured && !delivery.ok;

    res.status(201).json({
      token,
      user: {
        id: userId,
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        role: 'customer',
        emailVerified: false,
      },
      devVerifyHint: allowDevHint ? `Preview verification code: ${verifyCode}` : undefined,
    });
  });

  app.post('/api/auth/verify-email', otpLimiter, async (req, res) => {
    const cleanEmail = String(req.body?.email || '').trim().toLowerCase().slice(0, 140);
    const code = String(req.body?.code || '').trim();
    if (!cleanEmail || !/^\d{6}$/.test(code)) {
      return res.status(400).json({ error: 'Email and 6-digit verification code are required.' });
    }

    const user = db
      .prepare(
        'SELECT id, email, verification_code_hash, verification_expires_at, verification_attempts FROM users WHERE email = ?'
      )
      .get(cleanEmail) as
      | {
          id: number;
          email: string;
          verification_code_hash: string | null;
          verification_expires_at: string | null;
          verification_attempts?: number;
        }
      | undefined;

    if (!user || !user.verification_code_hash || !user.verification_expires_at) {
      return res.status(400).json({ error: 'No pending verification code found for this email.' });
    }
    if (new Date(user.verification_expires_at).getTime() < Date.now()) {
      return res.status(400).json({ error: 'Verification code expired. Please request a new code.' });
    }
    const incomingHash = crypto.createHash('sha256').update(code).digest('hex');
    if (!timingSafeHexEqual(incomingHash, user.verification_code_hash)) {
      const nextAttempts = Number(user.verification_attempts || 0) + 1;
      if (nextAttempts >= 5) {
        db.prepare(
          'UPDATE users SET verification_code_hash = NULL, verification_expires_at = NULL, verification_attempts = 0 WHERE id = ?'
        ).run(user.id);
        logSecurityEvent({
          eventType: 'OTP_LOCKOUT',
          severity: 'warning',
          ip: getClientIp(req),
          identifier: maskEmail(cleanEmail),
          route: req.path,
          detail: 'Email verification code invalidated after 5 failed attempts',
        });
        return res.status(429).json({ error: 'Too many invalid attempts. Please request a new code.' });
      }
      db.prepare('UPDATE users SET verification_attempts = ? WHERE id = ?').run(nextAttempts, user.id);
      return res.status(400).json({ error: 'Incorrect verification code.' });
    }

    db.prepare(
      'UPDATE users SET email_verified = 1, verification_code_hash = NULL, verification_expires_at = NULL, verification_attempts = 0 WHERE id = ?'
    ).run(user.id);
    await mirrorToSupabase('users', { email: user.email, email_verified: true }, 'email');

    res.json({ ok: true, emailVerified: true, message: 'Email verified successfully.' });
  });

  app.post('/api/auth/resend-verification', otpLimiter, async (req, res) => {
    const cleanEmail = String(req.body?.email || '').trim().toLowerCase().slice(0, 140);
    const user = db.prepare('SELECT id, name, email, email_verified FROM users WHERE email = ?').get(cleanEmail) as
      | { id: number; name: string; email: string; email_verified: number }
      | undefined;

    if (!user) {
      return res.json({ ok: true, message: 'If an account exists, a verification code has been sent.' });
    }
    if (user.email_verified) {
      return res.json({ ok: true, message: 'Your email is already verified.' });
    }

    const verifyCode = crypto.randomInt(100000, 999999).toString();
    const verifyHash = crypto.createHash('sha256').update(verifyCode).digest('hex');
    const verifyExpires = new Date(Date.now() + 20 * 60 * 1000).toISOString();

    db.prepare(
      'UPDATE users SET verification_code_hash = ?, verification_expires_at = ?, verification_attempts = 0 WHERE id = ?'
    ).run(verifyHash, verifyExpires, user.id);

    const delivery = await recordNotificationAndEmail({
      notificationType: 'system',
      notificationTitle: 'Email Verification Requested',
      notificationMessage: `${maskEmail(user.email)} requested a fresh verification code.`,
      recipientEmail: user.email,
      emailSubject: 'Your ZEVRN Verification Code',
      emailPreview: 'A fresh verification code was requested for your account.',
      emailHtml: `<p>Hello ${escapeHtml(user.name)}, your ZEVRN email verification code is <strong>${escapeHtml(verifyCode)}</strong>.</p>`,
      eventType: 'ACCOUNT_EMAIL_VERIFICATION',
    });

    const allowDevHint = !isProductionRuntime() && !getEmailProviderStatus().configured && !delivery.ok;
    res.json({
      ok: true,
      message: 'Verification code sent.',
      devVerifyHint: allowDevHint ? `Preview verification code: ${verifyCode}` : undefined,
    });
  });

  app.post('/api/auth/login', customerLoginLimiter, (req, res) => {
    const cleanEmail = String(req.body?.email || '').trim().toLowerCase().slice(0, 140);
    const rawPass = String(req.body?.password || '');

    const row = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail) as
      | {
          id: number;
          name: string;
          email: string;
          phone: string;
          password_hash: string;
          role: 'customer' | 'admin';
          email_verified: number;
          token_version?: number;
          created_at: string;
        }
      | undefined;

    if (!row || !verifyPassword(rawPass, row.password_hash)) {
      logSecurityEvent({
        eventType: 'CUSTOMER_LOGIN_FAILED',
        severity: 'info',
        ip: getClientIp(req),
        identifier: maskEmail(cleanEmail),
        route: req.path,
        detail: 'Invalid customer credentials supplied',
      });
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signToken({
      sub: row.id,
      email: row.email,
      role: 'customer',
      ver: Number(row.token_version || 0),
    });
    res.json({
      token,
      user: {
        id: row.id,
        name: row.name,
        email: row.email,
        phone: row.phone,
        role: 'customer',
        emailVerified: Boolean(row.email_verified),
        createdAt: row.created_at,
      },
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    revokeToken(extractBearerToken(req));
    res.json({ ok: true, message: 'Signed out successfully.' });
  });

  app.post('/api/auth/forgot-password', otpLimiter, async (req, res) => {
    const cleanEmail = String(req.body?.email || '').trim().toLowerCase().slice(0, 140);
    const user = db.prepare('SELECT id, email, name FROM users WHERE email = ?').get(cleanEmail) as
      | { id: number; email: string; name: string }
      | undefined;

    if (!user) {
      return res.json({ ok: true, message: 'If an account exists for that email, a reset code has been dispatched.' });
    }

    const resetCode = crypto.randomInt(100000, 999999).toString();
    const codeHash = crypto.createHash('sha256').update(resetCode).digest('hex');
    const expiresAt = new Date(Date.now() + 20 * 60 * 1000).toISOString();

    db.prepare(
      'UPDATE users SET reset_token_hash = ?, reset_expires_at = ?, reset_attempts = 0 WHERE id = ?'
    ).run(codeHash, expiresAt, user.id);

    const delivery = await recordNotificationAndEmail({
      notificationType: 'system',
      notificationTitle: 'Password Reset Requested',
      notificationMessage: `Customer ${maskEmail(user.email)} requested a password reset.`,
      recipientEmail: user.email,
      emailSubject: 'ZEVRN Password Reset Verification Code',
      emailPreview: 'A password reset code was dispatched (valid 20 minutes).',
      emailHtml: `<p>Hello ${escapeHtml(user.name)},</p><p>Your password reset code is <strong>${escapeHtml(resetCode)}</strong>. It expires in 20 minutes.</p>`,
      eventType: 'PASSWORD_RESET',
    });

    // NEVER return OTP reset codes in production or when any email provider (Resend or SMTP) is configured
    const allowDevHint = !isProductionRuntime() && !getEmailProviderStatus().configured && !delivery.ok;
    res.json({
      ok: true,
      message: 'If an account exists for that email, a reset code has been dispatched.',
      devResetHint: allowDevHint ? `Preview verification code: ${resetCode}` : undefined,
    });
  });

  app.post('/api/auth/reset-password', otpLimiter, (req, res) => {
    const cleanEmail = String(req.body?.email || '').trim().toLowerCase().slice(0, 140);
    const code = String(req.body?.code || '').trim();
    const newPassword = String(req.body?.newPassword || '');

    if (!cleanEmail || !/^\d{6}$/.test(code) || newPassword.length < 6 || newPassword.length > 128) {
      return res.status(400).json({ error: 'Email, 6-digit code, and new password (6–128 chars) required.' });
    }

    const user = db
      .prepare('SELECT id, reset_token_hash, reset_expires_at, reset_attempts FROM users WHERE email = ?')
      .get(cleanEmail) as
      | { id: number; reset_token_hash: string | null; reset_expires_at: string | null; reset_attempts?: number }
      | undefined;

    if (!user || !user.reset_token_hash || !user.reset_expires_at) {
      return res.status(400).json({ error: 'Invalid or expired reset request.' });
    }
    if (new Date(user.reset_expires_at).getTime() < Date.now()) {
      return res.status(400).json({ error: 'Reset code has expired. Please request a new one.' });
    }

    const codeHash = crypto.createHash('sha256').update(code).digest('hex');
    if (!timingSafeHexEqual(codeHash, user.reset_token_hash)) {
      const nextAttempts = Number(user.reset_attempts || 0) + 1;
      if (nextAttempts >= 5) {
        db.prepare(
          'UPDATE users SET reset_token_hash = NULL, reset_expires_at = NULL, reset_attempts = 0 WHERE id = ?'
        ).run(user.id);
        logSecurityEvent({
          eventType: 'PASSWORD_RESET_LOCKOUT',
          severity: 'high',
          ip: getClientIp(req),
          identifier: maskEmail(cleanEmail),
          route: req.path,
          detail: 'Password reset code invalidated after 5 failed attempts',
        });
        return res.status(429).json({ error: 'Too many invalid attempts. Please request a new reset code.' });
      }
      db.prepare('UPDATE users SET reset_attempts = ? WHERE id = ?').run(nextAttempts, user.id);
      return res.status(400).json({ error: 'Incorrect verification code.' });
    }

    const newHash = hashPassword(newPassword);
    // Increment token_version to immediately invalidate all previously issued sessions
    db.prepare(
      'UPDATE users SET password_hash = ?, reset_token_hash = NULL, reset_expires_at = NULL, reset_attempts = 0, token_version = COALESCE(token_version, 0) + 1 WHERE id = ?'
    ).run(newHash, user.id);

    logSecurityEvent({
      eventType: 'PASSWORD_RESET_SUCCESS',
      severity: 'info',
      ip: getClientIp(req),
      identifier: maskEmail(cleanEmail),
      route: req.path,
      detail: 'Password reset completed and prior sessions invalidated',
    });

    res.json({ ok: true, message: 'Password updated successfully. You may now sign in.' });
  });

  app.get('/api/account/me', requireCustomerAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.auth!.sub as number;
    const user = db
      .prepare('SELECT id, name, email, phone, role, email_verified, created_at FROM users WHERE id = ?')
      .get(userId) as Record<string, unknown> | undefined;
    if (!user) return res.status(404).json({ error: 'Account not found' });

    const addresses = (
      db.prepare('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC').all(userId) as Record<
        string,
        unknown
      >[]
    ).map(mapAddressRow);

    const orders = (
      db
        .prepare('SELECT * FROM orders WHERE user_id = ? OR LOWER(customer_email) = LOWER(?) ORDER BY id DESC')
        .all(userId, String(user.email)) as Record<string, unknown>[]
    ).map(mapOrderRow);

    const wishlistRows = db
      .prepare(
        `SELECT p.* FROM wishlists w INNER JOIN products p ON w.product_id = p.id WHERE w.user_id = ? AND p.is_visible = 1 ORDER BY w.id DESC`
      )
      .all(userId) as Record<string, unknown>[];

    res.json({
      user: {
        id: Number(user.id),
        name: String(user.name),
        email: String(user.email),
        phone: String(user.phone),
        role: String(user.role),
        emailVerified: Boolean(user.email_verified),
        createdAt: String(user.created_at),
      },
      addresses,
      orders,
      wishlist: wishlistRows.map(mapProductRow),
    });
  });

  app.put('/api/account/profile', requireCustomerAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.auth!.sub as number;
    const cleanName = String(req.body?.name || '').trim().slice(0, 100);
    const cleanPhone = String(req.body?.phone || '').trim().slice(0, 20);
    if (!cleanName) return res.status(400).json({ error: 'Name is required.' });

    db.prepare('UPDATE users SET name = ?, phone = ? WHERE id = ?').run(cleanName, cleanPhone, userId);
    res.json({ ok: true, name: cleanName, phone: cleanPhone });
  });

  app.post('/api/account/addresses', requireCustomerAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.auth!.sub as number;
    const { label, fullName, phone, addressLine, city, state, pinCode, isDefault } = req.body || {};
    if (!fullName || !phone || !addressLine || !city || !state || !pinCode) {
      return res.status(400).json({ error: 'All address fields are required.' });
    }
    if (isDefault) {
      db.prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?').run(userId);
    }
    const result = db
      .prepare(
        `INSERT INTO addresses (user_id, label, full_name, phone, address_line, city, state, pin_code, is_default) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        userId,
        String(label || 'Home').slice(0, 40),
        String(fullName).slice(0, 100),
        String(phone).slice(0, 20),
        String(addressLine).slice(0, 300),
        String(city).slice(0, 80),
        String(state).slice(0, 80),
        String(pinCode).slice(0, 12),
        isDefault ? 1 : 0
      );
    const row = db.prepare('SELECT * FROM addresses WHERE id = ?').get(result.lastInsertRowid) as Record<string, unknown>;
    res.status(201).json(mapAddressRow(row));
  });

  app.delete('/api/account/addresses/:id', requireCustomerAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.auth!.sub as number;
    db.prepare('DELETE FROM addresses WHERE id = ? AND user_id = ?').run(Number(req.params.id), userId);
    res.json({ ok: true });
  });

  app.post('/api/account/wishlist/:productId', requireCustomerAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.auth!.sub as number;
    const productId = Number(req.params.productId);
    const existing = db
      .prepare('SELECT id FROM wishlists WHERE user_id = ? AND product_id = ?')
      .get(userId, productId);
    if (existing) {
      db.prepare('DELETE FROM wishlists WHERE user_id = ? AND product_id = ?').run(userId, productId);
      return res.json({ saved: false });
    }
    db.prepare('INSERT OR IGNORE INTO wishlists (user_id, product_id) VALUES (?, ?)').run(userId, productId);
    res.json({ saved: true });
  });

  app.post('/api/account/orders/:orderNumber/cancel', requireCustomerAuth, async (req: AuthenticatedRequest, res) => {
    const userId = req.auth!.sub as number;
    const user = db.prepare('SELECT email FROM users WHERE id = ?').get(userId) as { email: string } | undefined;
    const row = db.prepare('SELECT * FROM orders WHERE order_number = ?').get(req.params.orderNumber) as
      | Record<string, unknown>
      | undefined;

    if (!row) return res.status(404).json({ error: 'Order not found.' });
    const order = mapOrderRow(row);
    if (order.userId !== userId && order.customerEmail.toLowerCase() !== user?.email.toLowerCase()) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const cancellable = ['New Order', 'Confirmed', 'Processing'];
    if (!cancellable.includes(order.orderStatus)) {
      return res.status(400).json({ error: `Orders in "${order.orderStatus}" status cannot be cancelled.` });
    }

    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare(`UPDATE orders SET order_status = 'Cancelled', updated_at = datetime('now') WHERE id = ?`).run(
        order.id
      );
      for (const item of order.items) {
        db.prepare(`UPDATE products SET stock = stock + ? WHERE id = ?`).run(item.quantity, item.productId);
      }
      db.exec('COMMIT');
    } catch {
      db.exec('ROLLBACK');
      return res.status(500).json({ error: 'Unable to cancel order.' });
    }

    const updated = mapOrderRow(
      db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id) as Record<string, unknown>
    );
    await mirrorToSupabase(
      'orders',
      {
        order_number: updated.orderNumber,
        customer_name: updated.customerName,
        customer_email: updated.customerEmail,
        customer_phone: updated.customerPhone,
        address_line: updated.addressLine,
        city: updated.city,
        state: updated.state,
        pin_code: updated.pinCode,
        items_json: updated.items,
        subtotal: updated.subtotal,
        discount_amount: updated.discountAmount,
        coupon_code: updated.couponCode,
        shipping_charge: updated.shippingCharge,
        total_amount: updated.totalAmount,
        payment_method: 'Cash on Delivery',
        cod_status: updated.codStatus,
        order_status: updated.orderStatus,
        notes: updated.notes,
        updated_at: new Date().toISOString(),
      },
      'order_number'
    );
    await dispatchOrderStatusEmail(updated);
    res.json(updated);
  });

  // Customer data privacy rights (DPDP Act 2023 India): export & self-deletion
  app.get('/api/account/export', requireCustomerAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.auth!.sub as number;
    const user = db
      .prepare('SELECT id, name, email, phone, email_verified, terms_version, terms_accepted_at, created_at FROM users WHERE id = ?')
      .get(userId) as Record<string, unknown> | undefined;
    if (!user) return res.status(404).json({ error: 'Account not found.' });
    const addresses = (
      db.prepare('SELECT * FROM addresses WHERE user_id = ?').all(userId) as Record<string, unknown>[]
    ).map(mapAddressRow);
    const orders = (
      db
        .prepare('SELECT * FROM orders WHERE user_id = ? OR LOWER(customer_email) = LOWER(?)')
        .all(userId, String(user.email)) as Record<string, unknown>[]
    ).map(mapOrderRow);
    res.json({ exportedAt: new Date().toISOString(), profile: user, addresses, orders });
  });

  app.post('/api/account/delete', requireCustomerAuth, async (req: AuthenticatedRequest, res) => {
    const userId = req.auth!.sub as number;
    const password = String(req.body?.password || '');
    const row = db
      .prepare('SELECT id, email, password_hash FROM users WHERE id = ?')
      .get(userId) as { id: number; email: string; password_hash: string } | undefined;
    if (!row) return res.status(404).json({ error: 'Account not found.' });
    if (!verifyPassword(password, row.password_hash)) {
      return res.status(401).json({ error: 'Please confirm your current password to delete your account.' });
    }
    db.prepare('DELETE FROM users WHERE id = ?').run(row.id);
    if (isSupabasePrimary()) {
      await deleteFromSupabase('users', 'email', row.email);
    }
    revokeToken(extractBearerToken(req));
    logSecurityEvent({
      eventType: 'CUSTOMER_ACCOUNT_DELETED',
      severity: 'info',
      ip: getClientIp(req),
      identifier: maskEmail(row.email),
      route: req.path,
      detail: 'Customer initiated self-service account deletion',
    });
    res.json({ ok: true, message: 'Your account has been permanently deleted.' });
  });

  // ========================
  // ADMIN AUTH & FULL CMS / OPS ROUTES
  // ========================

  app.get('/api/admin/auth/status', async (_req, res) => {
    try {
      res.json(await getAdminAuthStatus());
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Unable to check admin status.' });
    }
  });

  app.get('/api/admin/auth/me', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    res.json({ ok: true, email: req.auth!.email, role: req.auth!.role });
  });

  app.post('/api/admin/auth/logout', (req, res) => {
    const revoked = revokeToken(extractBearerToken(req));
    logSecurityEvent({
      eventType: 'ADMIN_LOGOUT',
      severity: 'info',
      ip: getClientIp(req),
      route: req.path,
      detail: revoked ? 'Admin token revoked server-side' : 'Logout requested with no active token',
    });
    res.json({ ok: true, message: 'Administrator session ended.' });
  });

  app.post('/api/admin/auth/claim', adminClaimLimiter, async (req, res) => {
    const status = await getAdminAuthStatus();
    if (status.envPasscodeConfigured) {
      return res.status(403).json({ error: 'Admin passcode is managed via server environment variables.' });
    }
    if (!status.setupRequired) {
      logSecurityEvent({
        eventType: 'ADMIN_CLAIM_BLOCKED',
        severity: 'high',
        ip: getClientIp(req),
        route: req.path,
        detail: 'Blocked attempt to re-claim existing admin credentials',
      });
      return res.status(409).json({ error: 'Administrator credentials have already been claimed.' });
    }

    const email = String(req.body?.email || getConfiguredAdminEmail()).trim().toLowerCase().slice(0, 140);
    const password = String(req.body?.password || '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8 || password.length > 128) {
      return res.status(400).json({ error: 'Valid admin email and password (8–128 characters) are required.' });
    }

    const passwordHash = hashPassword(password);
    try {
      db.prepare(`INSERT INTO admin_credentials (id, email, password_hash) VALUES (1, ?, ?)`).run(
        email,
        passwordHash
      );
      if (isSupabasePrimary()) {
        const mir = await mirrorToSupabase('admin_credentials', { id: 1, email, password_hash: passwordHash }, 'id');
        if (!mir.ok) {
          console.error('Supabase admin_credentials claim mirror warning:', mir.error);
        }
      }
    } catch {
      return res.status(409).json({ error: 'Administrator credentials already claimed.' });
    }

    logSecurityEvent({
      eventType: 'ADMIN_CLAIMED',
      severity: 'info',
      ip: getClientIp(req),
      identifier: maskEmail(email),
      route: req.path,
      detail: 'Initial administrator account claimed',
    });

    const token = signToken({ sub: 'admin', email, role: 'admin' }, 24);
    res.status(201).json({ token, email, role: 'admin' });
  });

  app.post('/api/admin/auth/login', adminLoginLimiter, async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 140);
    const password = String(req.body?.password || '');
    if (!email || !password) {
      return res.status(400).json({ error: 'Admin email and password are required.' });
    }

    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const envAdminEmail = getConfiguredAdminEmail();

    if (envPasscode.length > 0) {
      const emailMatches = email === envAdminEmail;
      const a = Buffer.from(password);
      const b = Buffer.from(envPasscode);
      const passMatches = a.length === b.length && crypto.timingSafeEqual(a, b);
      if (!emailMatches || !passMatches) {
        logSecurityEvent({
          eventType: 'ADMIN_LOGIN_FAILED',
          severity: 'high',
          ip: getClientIp(req),
          identifier: maskEmail(email),
          route: req.path,
          detail: 'Failed admin login attempt (env passcode mode)',
        });
        return res.status(401).json({ error: 'Invalid administrator credentials.' });
      }
      const token = signToken({ sub: 'admin', email: envAdminEmail, role: 'admin' }, 24);
      logSecurityEvent({
        eventType: 'ADMIN_LOGIN_SUCCESS',
        severity: 'info',
        ip: getClientIp(req),
        identifier: maskEmail(envAdminEmail),
        route: req.path,
        detail: 'Admin signed in successfully',
      });
      return res.json({ token, email: envAdminEmail, role: 'admin' });
    }

    const claimed = await getClaimedAdminCredentials();
    if (!claimed) {
      return res.status(400).json({ error: 'Administrator setup required first.' });
    }
    if (email !== claimed.email.toLowerCase() || !verifyPassword(password, claimed.password_hash)) {
      logSecurityEvent({
        eventType: 'ADMIN_LOGIN_FAILED',
        severity: 'high',
        ip: getClientIp(req),
        identifier: maskEmail(email),
        route: req.path,
        detail: 'Failed admin login attempt',
      });
      return res.status(401).json({ error: 'Invalid administrator credentials.' });
    }

    logSecurityEvent({
      eventType: 'ADMIN_LOGIN_SUCCESS',
      severity: 'info',
      ip: getClientIp(req),
      identifier: maskEmail(claimed.email),
      route: req.path,
      detail: 'Admin signed in successfully',
    });

    const token = signToken({ sub: 'admin', email: claimed.email, role: 'admin' }, 24);
    res.json({ token, email: claimed.email, role: 'admin' });
  });

  app.get('/api/admin/security/events', requireAdminAuth, (_req, res) => {
    try {
      const events = db
        .prepare('SELECT id, event_type, severity, ip_address, identifier, route, detail, created_at FROM security_events ORDER BY id DESC LIMIT 100')
        .all();
      res.json({ events });
    } catch {
      res.status(500).json({ error: 'Unable to load security events.' });
    }
  });

  app.get('/api/admin/database/info', requireAdminAuth, async (_req, res) => {
    const supa = getSupabaseConfig();
    const supaHealth = await checkSupabaseHealth();
    const tableNames = [
      'users',
      'addresses',
      'admin_credentials',
      'products',
      'wishlists',
      'orders',
      'reviews',
      'coupons',
      'contact_messages',
      'newsletter_subscribers',
      'notifications',
      'email_logs',
      'site_settings',
    ];
    const counts = tableNames.map((t) => {
      try {
        const r = db.prepare(`SELECT COUNT(*) as c FROM ${t}`).get() as { c: number };
        return { table: t, rows: r.c };
      } catch {
        return { table: t, rows: 0 };
      }
    });

    const schemaPath = path.resolve(process.cwd(), 'supabase', 'schema.sql');
    const schemaSql = fs.existsSync(schemaPath) ? fs.readFileSync(schemaPath, 'utf8') : '';

    res.json({
      engine:
        isSupabasePrimary() && supaHealth.schemaReady
          ? 'Supabase PostgreSQL (Primary) + SQLite Mirror'
          : supa.configured
          ? 'SQLite Active (Supabase Needs Schema/Service Role Key)'
          : 'SQLite Persistent Local Database',
      supabaseConfigured: supa.configured,
      supabaseHasServiceRole: supa.hasServiceRole,
      supabaseSchemaReady: supaHealth.schemaReady,
      supabaseMessage: supaHealth.message,
      supabaseUrl: supa.url || null,
      sqlEditorUrl: supa.sqlEditorUrl,
      counts,
      schemaSql,
    });
  });

  app.post('/api/admin/database/query', requireAdminAuth, (req, res) => {
    const rawSql = String(req.body?.sql || '').trim();
    if (!rawSql) {
      return res.status(400).json({ error: 'SQL query cannot be empty.' });
    }
    if (rawSql.length > 10000) {
      return res.status(400).json({ error: 'Query exceeds maximum allowed length.' });
    }

    const sql = rawSql.replace(/;+\s*$/, '');
    const upper = sql.toUpperCase();

    // Block stacked multi-statements to prevent chained SQL commands
    if (sql.includes(';')) {
      return res.status(400).json({ error: 'Only single SQL statements are permitted.' });
    }
    if (/^(DROP\s+(DATABASE|TABLE)|TRUNCATE|ALTER|ATTACH|DETACH|VACUUM)\b/i.test(upper)) {
      return res.status(400).json({ error: 'Destructive DDL and administrative database statements are restricted here.' });
    }
    if (/\b(INSERT|UPDATE|DELETE|REPLACE|DROP|ALTER)\b[\s\S]*\b(admin_credentials|revoked_tokens|security_events)\b/i.test(sql)) {
      return res.status(403).json({ error: 'Security-sensitive tables cannot be modified from the SQL Console.' });
    }

    const started = Date.now();
    try {
      const stmt = db.prepare(sql);
      const isRead =
        /^(SELECT|PRAGMA|WITH|EXPLAIN)\b/i.test(upper) ||
        (typeof stmt.columns === 'function' && stmt.columns().length > 0);

      if (isRead) {
        const rawRows = stmt.all() as Record<string, unknown>[];
        const rows = rawRows.slice(0, 250).map((row) => {
          const safeRow: Record<string, unknown> = {};
          for (const [k, v] of Object.entries(row)) {
            if (k === 'password_hash' || k === 'reset_token_hash' || k === 'verification_code_hash') {
              safeRow[k] = '[REDACTED]';
            } else {
              safeRow[k] = v;
            }
          }
          return safeRow;
        });
        const columns = rows.length > 0 ? Object.keys(rows[0]) : [];
        return res.json({
          mode: 'read',
          columns,
          rows,
          rowCount: rawRows.length,
          truncated: rawRows.length > 250,
          durationMs: Date.now() - started,
        });
      }

      const result = stmt.run();
      return res.json({
        mode: 'write',
        changes: Number(result.changes ?? 0),
        lastInsertRowid: result.lastInsertRowid !== undefined ? Number(result.lastInsertRowid) : null,
        durationMs: Date.now() - started,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'SQL execution failed.';
      return res.status(400).json({ error: msg });
    }
  });

  app.post('/api/admin/database/sync-supabase', requireAdminAuth, async (_req, res) => {
    const syncResult = await syncAllToSupabase();
    res.status(syncResult.ok ? 200 : 400).json(syncResult);
  });

  app.get('/api/admin/overview', requireAdminAuth, async (_req, res) => {
    try {
      const [allOrders, allProducts, allCustomers, notifBundle, supaHealth] = await Promise.all([
        repoListOrders(),
        repoListProducts(true),
        repoListCustomers(),
        repoListNotificationsAndLogs(),
        checkSupabaseHealth(),
      ]);

      const activeOrders = allOrders.filter((o) => o.orderStatus !== 'Cancelled' && o.orderStatus !== 'Returned');
      const totalRevenue = activeOrders.reduce((acc, o) => acc + o.totalAmount, 0);
      const newOrders = allOrders.filter((o) => o.orderStatus === 'New Order').length;
      const pendingOrders = allOrders.filter((o) =>
        ['New Order', 'Confirmed', 'Processing', 'Packed', 'Shipped', 'Out for Delivery'].includes(o.orderStatus)
      ).length;
      const deliveredOrders = allOrders.filter((o) => o.orderStatus === 'Delivered').length;
      const cancelledOrders = allOrders.filter((o) => o.orderStatus === 'Cancelled').length;
      const codPendingAmount = allOrders
        .filter((o) => o.codStatus === 'Payment Pending' && o.orderStatus !== 'Cancelled')
        .reduce((acc, o) => acc + o.totalAmount, 0);
      const codCollectedAmount = allOrders
        .filter((o) => o.codStatus === 'Payment Collected')
        .reduce((acc, o) => acc + o.totalAmount, 0);

      const statusBreakdown = allOrders.reduce<Record<string, number>>((acc, o) => {
        acc[o.orderStatus] = (acc[o.orderStatus] || 0) + 1;
        return acc;
      }, {});

      const lowStockProducts = allProducts
        .filter((p) => p.stock <= 5)
        .sort((a, b) => a.stock - b.stock)
        .slice(0, 8);

      const unreadNotifications = notifBundle.notifications.filter((n) => !n.isRead).length;

      res.json({
        metrics: {
          totalRevenue,
          totalOrders: allOrders.length,
          newOrders,
          totalCustomers: allCustomers.length,
          totalProducts: allProducts.length,
          lowStockCount: allProducts.filter((p) => p.stock <= 5).length,
          pendingOrders,
          completedOrders: deliveredOrders,
          deliveredOrders,
          cancelledOrders,
          codPendingAmount,
          codCollectedAmount,
          unreadNotifications,
        },
        databaseMode: isSupabasePrimary() && supaHealth.schemaReady ? 'supabase' : 'sqlite',
        supabaseMessage: supaHealth.message,
        statusBreakdown,
        recentOrders: allOrders.slice(0, 8),
        lowStockProducts,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Unable to load dashboard overview.' });
    }
  });

  app.get('/api/admin/products', requireAdminAuth, async (_req, res) => {
    try {
      res.json(await repoListProducts(true));
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Unable to load products.' });
    }
  });

  app.post('/api/admin/products', requireAdminAuth, async (req, res) => {
    const b = req.body || {};
    const name = String(b.name || '').trim().slice(0, 160);
    const sku = String(b.sku || `ZEV-${Date.now().toString().slice(-5)}`)
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '')
      .slice(0, 32);
    const category = String(b.category || '').trim();
    const gender = String(b.gender || 'Unisex').trim();
    const price = Number(b.price);
    const discountPrice =
      b.discountPrice !== undefined && b.discountPrice !== null && b.discountPrice !== ''
        ? Number(b.discountPrice)
        : null;
    const stock = Math.max(0, Math.floor(Number(b.stock || 0)));

    if (!name || !sku) {
      return res.status(400).json({ error: 'Product name and valid SKU are required.' });
    }
    if (!ALLOWED_CATEGORIES.has(category)) {
      return res.status(400).json({ error: 'Please select a valid product category.' });
    }
    if (!ALLOWED_GENDERS.has(gender)) {
      return res.status(400).json({ error: 'Please select a valid gender line.' });
    }
    if (!Number.isFinite(price) || price <= 0) {
      return res.status(400).json({ error: 'Price must be a positive number.' });
    }
    if (discountPrice !== null && (!Number.isFinite(discountPrice) || discountPrice <= 0 || discountPrice >= price)) {
      return res.status(400).json({ error: 'Discount price must be positive and lower than the regular price.' });
    }

    const slug =
      String(b.slug || name)
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') +
      '-' +
      crypto.randomBytes(2).toString('hex');

    const cleanImages = Array.isArray(b.images)
      ? b.images.filter((u: unknown) => typeof u === 'string' && isSafeAssetUrl(u))
      : [];
    const sizes =
      Array.isArray(b.sizes) && b.sizes.length
        ? b.sizes.map((s: unknown) => String(s).trim()).filter(Boolean)
        : ['S', 'M', 'L', 'XL'];
    const colors =
      Array.isArray(b.colors) && b.colors.length
        ? b.colors
            .filter((c: unknown) => c && typeof c === 'object' && 'name' in c)
            .map((c: { name: string; hex?: string }) => ({
              name: String(c.name).trim(),
              hex: /^#[0-9a-fA-F]{3,8}$/.test(String(c.hex || '')) ? String(c.hex) : '#101010',
            }))
        : [{ name: 'Deep Black', hex: '#101010' }];

    const cleanUnavailableSizes = Array.isArray(b.unavailableSizes)
      ? b.unavailableSizes
          .map((s: unknown) => String(s).trim())
          .filter((s: string) => Boolean(s) && sizes.includes(s))
      : [];
    const fitDetails = String(b.fitDetails || '').trim().slice(0, 500);

    try {
      const result = db
        .prepare(
          `INSERT INTO products (
            sku, slug, name, description, category, gender, collection_slug,
            price, discount_price, sizes_json, colors_json, images_json,
            stock, is_new_arrival, is_best_seller, is_featured, is_visible, fabric_details,
            fit_details, unavailable_sizes_json
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          sku,
          slug,
          name,
          String(b.description || '').slice(0, 3000),
          category,
          gender,
          String(b.collectionSlug || 'signature-monolith').slice(0, 80),
          Math.round(price),
          discountPrice !== null ? Math.round(discountPrice) : null,
          JSON.stringify(sizes),
          JSON.stringify(colors),
          JSON.stringify(cleanImages),
          stock,
          b.isNewArrival ? 1 : 0,
          b.isBestSeller ? 1 : 0,
          b.isFeatured ? 1 : 0,
          b.isVisible === false ? 0 : 1,
          String(b.fabricDetails || '').slice(0, 500),
          fitDetails,
          JSON.stringify(cleanUnavailableSizes)
        );

      const supaRes = await mirrorToSupabase(
        'products',
        {
          sku,
          slug,
          name,
          description: String(b.description || '').slice(0, 3000),
          category,
          gender,
          collection_slug: String(b.collectionSlug || 'signature-monolith').slice(0, 80),
          price: Math.round(price),
          discount_price: discountPrice !== null ? Math.round(discountPrice) : null,
          sizes_json: sizes,
          colors_json: colors,
          images_json: cleanImages,
          stock,
          is_new_arrival: Boolean(b.isNewArrival),
          is_best_seller: Boolean(b.isBestSeller),
          is_featured: Boolean(b.isFeatured),
          is_visible: b.isVisible !== false,
          fabric_details: String(b.fabricDetails || '').slice(0, 500),
          fit_details: fitDetails,
          unavailable_sizes_json: cleanUnavailableSizes,
        },
        'sku'
      );
      if (isSupabasePrimary() && !supaRes.ok) {
        return res.status(500).json({ error: `Saved locally, but Supabase sync failed: ${supaRes.error}` });
      }

      const created = db.prepare('SELECT * FROM products WHERE id = ?').get(result.lastInsertRowid) as Record<
        string,
        unknown
      >;
      res.status(201).json(mapProductRow(created));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to create product.';
      if (/UNIQUE/i.test(msg)) {
        return res.status(409).json({ error: `A product with SKU "${sku}" already exists.` });
      }
      res.status(400).json({ error: msg });
    }
  });

  // Safe partial-aware update handler shared by PUT and PATCH
  const handleUpdateProduct = async (req: AuthenticatedRequest, res: express.Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid product ID.' });
    }
    const existing = await repoGetProductById(id);
    if (!existing) return res.status(404).json({ error: 'Product not found' });

    const b = req.body || {};

    const nextSku =
      b.sku !== undefined
        ? String(b.sku).trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32)
        : existing.sku;
    const nextName = b.name !== undefined ? String(b.name).trim().slice(0, 160) : existing.name;
    const nextDesc = b.description !== undefined ? String(b.description).slice(0, 3000) : existing.description;
    const nextCategory = b.category !== undefined ? String(b.category).trim() : existing.category;
    const nextGender = b.gender !== undefined ? String(b.gender).trim() : existing.gender;
    const nextCollection =
      b.collectionSlug !== undefined ? String(b.collectionSlug).trim().slice(0, 80) : existing.collectionSlug;
    const nextPrice = b.price !== undefined ? Number(b.price) : existing.price;

    // Crucial fix: preserve existing discountPrice when omitted!
    let nextDiscountPrice: number | null = existing.discountPrice;
    if (Object.prototype.hasOwnProperty.call(b, 'discountPrice')) {
      if (b.discountPrice === null || b.discountPrice === '' || b.discountPrice === undefined) {
        nextDiscountPrice = null;
      } else {
        nextDiscountPrice = Number(b.discountPrice);
      }
    }

    if (!nextName || !nextSku) {
      return res.status(400).json({ error: 'Product name and SKU are required.' });
    }
    if (!ALLOWED_CATEGORIES.has(nextCategory)) {
      return res.status(400).json({ error: 'Invalid product category.' });
    }
    if (!ALLOWED_GENDERS.has(nextGender)) {
      return res.status(400).json({ error: 'Invalid gender line.' });
    }
    if (!Number.isFinite(nextPrice) || nextPrice <= 0) {
      return res.status(400).json({ error: 'Price must be a positive number.' });
    }
    if (
      nextDiscountPrice !== null &&
      (!Number.isFinite(nextDiscountPrice) || nextDiscountPrice <= 0 || nextDiscountPrice >= nextPrice)
    ) {
      return res.status(400).json({ error: 'Discount price must be positive and lower than the regular price.' });
    }

    const nextSizes = Array.isArray(b.sizes)
      ? b.sizes.map((s: unknown) => String(s).trim()).filter(Boolean)
      : existing.sizes;
    const nextColors = Array.isArray(b.colors)
      ? b.colors
          .filter((c: unknown) => c && typeof c === 'object' && 'name' in c)
          .map((c: { name: string; hex?: string }) => ({
            name: String(c.name).trim(),
            hex: /^#[0-9a-fA-F]{3,8}$/.test(String(c.hex || '')) ? String(c.hex) : '#101010',
          }))
      : existing.colors;
    const nextImages = Array.isArray(b.images)
      ? b.images.filter((u: unknown) => typeof u === 'string' && isSafeAssetUrl(u))
      : existing.images;

    const nextStock = b.stock !== undefined ? Math.max(0, Math.floor(Number(b.stock))) : existing.stock;
    // Crucial fix: preserve existing boolean flags when omitted in partial updates!
    const nextNewArrival = b.isNewArrival !== undefined ? Boolean(b.isNewArrival) : existing.isNewArrival;
    const nextBestSeller = b.isBestSeller !== undefined ? Boolean(b.isBestSeller) : existing.isBestSeller;
    const nextFeatured = b.isFeatured !== undefined ? Boolean(b.isFeatured) : existing.isFeatured;
    const nextVisible = b.isVisible !== undefined ? Boolean(b.isVisible) : existing.isVisible;
    const nextFabric =
      b.fabricDetails !== undefined ? String(b.fabricDetails).slice(0, 500) : existing.fabricDetails || '';
    const nextFit =
      b.fitDetails !== undefined ? String(b.fitDetails).trim().slice(0, 500) : existing.fitDetails || '';
    const nextUnavailableSizes = Array.isArray(b.unavailableSizes)
      ? b.unavailableSizes
          .map((s: unknown) => String(s).trim())
          .filter((s: string) => Boolean(s) && nextSizes.includes(s))
      : (existing.unavailableSizes || []).filter((s) => nextSizes.includes(s));

    try {
      db.prepare(
        `UPDATE products SET
          sku = ?, name = ?, description = ?, category = ?, gender = ?, collection_slug = ?,
          price = ?, discount_price = ?, sizes_json = ?, colors_json = ?, images_json = ?,
          stock = ?, is_new_arrival = ?, is_best_seller = ?, is_featured = ?, is_visible = ?,
          fabric_details = ?, fit_details = ?, unavailable_sizes_json = ?, updated_at = datetime('now')
         WHERE sku = ?`
      ).run(
        nextSku,
        nextName,
        nextDesc,
        nextCategory,
        nextGender,
        nextCollection,
        Math.round(nextPrice),
        nextDiscountPrice !== null ? Math.round(nextDiscountPrice) : null,
        JSON.stringify(nextSizes),
        JSON.stringify(nextColors),
        JSON.stringify(nextImages),
        nextStock,
        nextNewArrival ? 1 : 0,
        nextBestSeller ? 1 : 0,
        nextFeatured ? 1 : 0,
        nextVisible ? 1 : 0,
        nextFabric,
        nextFit,
        JSON.stringify(nextUnavailableSizes),
        existing.sku
      );

      const supaRes = await mirrorToSupabase(
        'products',
        {
          sku: nextSku,
          slug: existing.slug,
          name: nextName,
          description: nextDesc,
          category: nextCategory,
          gender: nextGender,
          collection_slug: nextCollection,
          price: Math.round(nextPrice),
          discount_price: nextDiscountPrice !== null ? Math.round(nextDiscountPrice) : null,
          sizes_json: nextSizes,
          colors_json: nextColors,
          images_json: nextImages,
          stock: nextStock,
          is_new_arrival: nextNewArrival,
          is_best_seller: nextBestSeller,
          is_featured: nextFeatured,
          is_visible: nextVisible,
          fabric_details: nextFabric,
          fit_details: nextFit,
          unavailable_sizes_json: nextUnavailableSizes,
          updated_at: new Date().toISOString(),
        },
        'sku'
      );
      if (isSupabasePrimary() && !supaRes.ok) {
        return res.status(500).json({ error: `Supabase update failed: ${supaRes.error}` });
      }

      const updated = (await repoGetProductById(id)) || {
        ...existing,
        sku: nextSku,
        name: nextName,
        description: nextDesc,
        category: nextCategory as typeof existing.category,
        gender: nextGender as typeof existing.gender,
        collectionSlug: nextCollection,
        price: Math.round(nextPrice),
        discountPrice: nextDiscountPrice !== null ? Math.round(nextDiscountPrice) : null,
        sizes: nextSizes,
        colors: nextColors,
        images: nextImages,
        stock: nextStock,
        isNewArrival: nextNewArrival,
        isBestSeller: nextBestSeller,
        isFeatured: nextFeatured,
        isVisible: nextVisible,
        fabricDetails: nextFabric,
        fitDetails: nextFit,
        unavailableSizes: nextUnavailableSizes,
      };
      res.json(updated);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to update product.' });
    }
  };

  app.put('/api/admin/products/:id', requireAdminAuth, handleUpdateProduct);
  app.patch('/api/admin/products/:id', requireAdminAuth, handleUpdateProduct);

  app.delete('/api/admin/products/:id', requireAdminAuth, async (req, res) => {
    const id = Number(req.params.id);
    const existing = await repoGetProductById(id);
    if (!existing) return res.status(404).json({ error: 'Product not found.' });

    db.prepare('DELETE FROM products WHERE sku = ?').run(existing.sku);
    if (isSupabasePrimary()) {
      const del = await deleteFromSupabase('products', 'sku', existing.sku);
      if (!del.ok) {
        return res.status(500).json({ error: `Supabase delete failed: ${del.error}` });
      }
    }
    res.json({ ok: true, deletedId: id });
  });

  app.post('/api/admin/upload', requireAdminAuth, async (req, res) => {
    const { filename, dataUrl } = req.body || {};
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
      return res.status(400).json({ error: 'Valid image file required.' });
    }
    const match = dataUrl.match(/^data:(image\/(png|jpeg|jpg|webp));base64,(.+)$/);
    if (!match) {
      return res.status(400).json({ error: 'Only PNG, JPG, or WEBP images are supported.' });
    }

    const buffer = Buffer.from(match[3], 'base64');
    if (buffer.length > 4 * 1024 * 1024) {
      return res.status(400).json({ error: 'Image must be under 4MB.' });
    }

    // Verify true binary file magic bytes to prevent disguised executable/HTML uploads
    const detected = detectImageMagicBytes(buffer);
    if (!detected.ok) {
      logSecurityEvent({
        eventType: 'MALICIOUS_UPLOAD_BLOCKED',
        severity: 'high',
        ip: getClientIp(req),
        route: req.path,
        detail: 'Rejected upload whose binary signature did not match PNG, JPEG, or WEBP',
      });
      return res.status(400).json({ error: 'File contents do not match a valid PNG, JPG, or WEBP image.' });
    }

    const base = path
      .basename(String(filename || 'asset').replace(/\.[^.]+$/, ''))
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 40) || 'asset';
    const outName = `${base}_${Date.now()}_${crypto.randomBytes(3).toString('hex')}.${detected.ext}`;

    // Prefer permanent Supabase Storage when configured (essential for Vercel serverless persistence!)
    if (isSupabasePrimary()) {
      const publicUrl = await uploadAssetToSupabaseStorage(outName, buffer, detected.mime);
      if (publicUrl) {
        return res.json({ url: publicUrl, storage: 'supabase' });
      }
    }

    const outPath = path.resolve(UPLOADS_DIR, outName);
    if (!outPath.startsWith(UPLOADS_DIR + path.sep)) {
      return res.status(400).json({ error: 'Invalid upload destination.' });
    }
    fs.writeFileSync(outPath, buffer);
    res.json({ url: `/uploads/${outName}`, storage: 'local' });
  });

  app.get('/api/admin/orders', requireAdminAuth, async (_req, res) => {
    try {
      res.json(await repoListOrders());
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Unable to load orders.' });
    }
  });

  app.patch('/api/admin/orders/:id', requireAdminAuth, async (req, res) => {
    const id = Number(req.params.id);
    const orders = await repoListOrders();
    const previous = orders.find((o) => o.id === id);
    if (!previous) return res.status(404).json({ error: 'Order not found' });

    const { orderStatus, codStatus, trackingNumber, courierName } = req.body || {};
    if (orderStatus !== undefined && !ALLOWED_ORDER_STATUSES.has(String(orderStatus))) {
      return res.status(400).json({ error: 'Invalid order status value.' });
    }
    if (codStatus !== undefined && !ALLOWED_COD_STATUSES.has(String(codStatus))) {
      return res.status(400).json({ error: 'Invalid COD payment status value.' });
    }

    const nextStatus = orderStatus || previous.orderStatus;
    const nextCod = codStatus || previous.codStatus;
    const nextTracking =
      trackingNumber !== undefined ? String(trackingNumber || '').trim().slice(0, 80) || null : previous.trackingNumber;
    const nextCourier =
      courierName !== undefined ? String(courierName || '').trim().slice(0, 80) || null : previous.courierName;

    db.prepare(
      `UPDATE orders SET order_status = ?, cod_status = ?, tracking_number = ?, courier_name = ?, updated_at = datetime('now') WHERE order_number = ?`
    ).run(nextStatus, nextCod, nextTracking, nextCourier, previous.orderNumber);

    const updated = {
      ...previous,
      orderStatus: nextStatus,
      codStatus: nextCod,
      trackingNumber: nextTracking,
      courierName: nextCourier,
      updatedAt: new Date().toISOString(),
    };

    const supaRes = await mirrorToSupabase(
      'orders',
      {
        order_number: updated.orderNumber,
        customer_name: updated.customerName,
        customer_email: updated.customerEmail,
        customer_phone: updated.customerPhone,
        address_line: updated.addressLine,
        city: updated.city,
        state: updated.state,
        pin_code: updated.pinCode,
        items_json: updated.items,
        subtotal: updated.subtotal,
        discount_amount: updated.discountAmount,
        coupon_code: updated.couponCode,
        shipping_charge: updated.shippingCharge,
        total_amount: updated.totalAmount,
        payment_method: 'Cash on Delivery',
        cod_status: updated.codStatus,
        order_status: updated.orderStatus,
        tracking_number: updated.trackingNumber,
        courier_name: updated.courierName,
        notes: updated.notes,
        updated_at: updated.updatedAt,
      },
      'order_number'
    );
    if (isSupabasePrimary() && !supaRes.ok) {
      return res.status(500).json({ error: `Supabase order update failed: ${supaRes.error}` });
    }

    if (nextStatus !== previous.orderStatus) {
      await dispatchOrderStatusEmail(updated, (await repoGetSiteSettings('main')).emailNotifications);
    }
    res.json(updated);
  });

  app.delete('/api/admin/orders/:id', requireAdminAuth, async (req, res) => {
    const id = Number(req.params.id);
    const orders = await repoListOrders();
    const existing = orders.find((o) => o.id === id);
    if (!existing) return res.status(404).json({ error: 'Order not found.' });

    db.prepare('DELETE FROM orders WHERE order_number = ?').run(existing.orderNumber);
    if (isSupabasePrimary()) {
      const del = await deleteFromSupabase('orders', 'order_number', existing.orderNumber);
      if (!del.ok) {
        return res.status(500).json({ error: `Supabase delete failed: ${del.error}` });
      }
    }
    res.json({ ok: true, deletedId: id });
  });

  app.get('/api/admin/customers', requireAdminAuth, async (_req, res) => {
    try {
      res.json(await repoListCustomers());
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Unable to load customers.' });
    }
  });

  app.get('/api/admin/customers/:id', requireAdminAuth, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid customer ID.' });
    }
    const detail = await repoGetCustomerDetail(id);
    if (!detail) return res.status(404).json({ error: 'Customer not found.' });
    res.json(detail);
  });

  app.delete('/api/admin/customers/:id', requireAdminAuth, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid customer ID.' });
    }
    const detail = await repoGetCustomerDetail(id);
    if (!detail) return res.status(404).json({ error: 'Customer not found.' });

    db.prepare('DELETE FROM users WHERE email = ?').run(detail.customer.email);
    if (isSupabasePrimary()) {
      const del = await deleteFromSupabase('users', 'email', detail.customer.email);
      if (!del.ok) {
        return res.status(500).json({ error: `Supabase delete failed: ${del.error}` });
      }
    }
    res.json({ ok: true, deletedId: id });
  });

  app.get('/api/admin/coupons', requireAdminAuth, async (_req, res) => {
    res.json(await repoListCoupons());
  });

  app.post('/api/admin/coupons', requireAdminAuth, async (req, res) => {
    const code = String(req.body?.code || '').trim().toUpperCase();
    const discountType = req.body?.discountType === 'flat' ? 'flat' : 'percentage';
    const rawVal = Math.round(Number(req.body?.discountValue || 0));
    const discountValue =
      discountType === 'percentage' ? Math.max(1, Math.min(90, rawVal)) : Math.max(1, Math.min(100000, rawVal));
    const minOrderAmount = Math.max(0, Math.round(Number(req.body?.minOrderAmount || 0)));

    if (!/^[A-Z0-9_-]{3,24}$/.test(code)) {
      return res.status(400).json({ error: 'Coupon code must be 3–24 alphanumeric characters.' });
    }
    try {
      const info = db
        .prepare(
          `INSERT INTO coupons (code, discount_type, discount_value, min_order_amount, is_active) VALUES (?, ?, ?, ?, 1)`
        )
        .run(code, discountType, discountValue, minOrderAmount);
      await mirrorToSupabase(
        'coupons',
        { code, discount_type: discountType, discount_value: discountValue, min_order_amount: minOrderAmount, is_active: true },
        'code'
      );
      const row = db.prepare('SELECT * FROM coupons WHERE id = ?').get(info.lastInsertRowid) as Record<string, unknown>;
      res.status(201).json(mapCouponRow(row));
    } catch {
      res.status(409).json({ error: 'Coupon code already exists.' });
    }
  });

  app.patch('/api/admin/coupons/:id', requireAdminAuth, async (req, res) => {
    const id = Number(req.params.id);
    const all = await repoListCoupons();
    const existing = all.find((c) => c.id === id);
    if (!existing) return res.status(404).json({ error: 'Coupon not found.' });

    const isActive = Boolean(req.body?.isActive);
    db.prepare('UPDATE coupons SET is_active = ? WHERE code = ?').run(isActive ? 1 : 0, existing.code);
    await mirrorToSupabase(
      'coupons',
      {
        code: existing.code,
        discount_type: existing.discountType,
        discount_value: existing.discountValue,
        min_order_amount: existing.minOrderAmount,
        is_active: isActive,
      },
      'code'
    );
    res.json({ ok: true });
  });

  app.delete('/api/admin/coupons/:id', requireAdminAuth, async (req, res) => {
    const id = Number(req.params.id);
    const all = await repoListCoupons();
    const existing = all.find((c) => c.id === id);
    if (!existing) return res.status(404).json({ error: 'Coupon not found.' });

    db.prepare('DELETE FROM coupons WHERE code = ?').run(existing.code);
    await deleteFromSupabase('coupons', 'code', existing.code);
    res.json({ ok: true });
  });

  app.get('/api/admin/messages', requireAdminAuth, async (_req, res) => {
    res.json(await repoListMessages());
  });

  app.patch('/api/admin/messages/:id', requireAdminAuth, (req, res) => {
    const allowed = new Set(['New', 'In Review', 'Resolved']);
    const status = String(req.body?.status || 'Resolved');
    if (!allowed.has(status)) return res.status(400).json({ error: 'Invalid status.' });
    db.prepare('UPDATE contact_messages SET status = ? WHERE id = ?').run(status, Number(req.params.id));
    res.json({ ok: true });
  });

  app.get('/api/admin/subscribers', requireAdminAuth, async (_req, res) => {
    res.json(await repoListSubscribers());
  });

  app.get('/api/admin/notifications', requireAdminAuth, async (_req, res) => {
    const bundle = await repoListNotificationsAndLogs();
    res.json({
      notifications: bundle.notifications,
      emailLogs: bundle.emailLogs,
      providerStatus: getEmailProviderStatus(),
    });
  });

  app.post('/api/admin/notifications/test-email', requireAdminAuth, async (req, res) => {
    const settings = await repoGetSiteSettings('main');
    const target = String(req.body?.to || settings.emailNotifications?.adminEmail || 'zevrn74@gmail.com').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
      return res.status(400).json({ error: 'Valid recipient email address is required.' });
    }
    const result = await sendTransactionalEmail(
      target,
      '[ZEVRN] Test Order Notification Email',
      `<div style="font-family:sans-serif;padding:24px;background:#F5F1E8;"><div style="background:#FFFFFF;padding:24px;border:1px solid #101010;"><h2>ZEVRN Email Service Connected</h2><p>This is a live test dispatch confirming transactional order emails can reach <strong>${escapeHtml(target)}</strong>.</p></div></div>`
    );
    db.prepare(
      `INSERT INTO email_logs (recipient, subject, body_preview, event_type, status) VALUES (?, ?, ?, 'TEST_DISPATCH', ?)`
    ).run(target, '[ZEVRN] Test Order Notification Email', `Test dispatch to ${target}`, result.statusLabel);

    res.json({ ...result, providerStatus: getEmailProviderStatus() });
  });

  app.post('/api/admin/notifications/read-all', requireAdminAuth, async (_req, res) => {
    db.prepare('UPDATE notifications SET is_read = 1').run();
    res.json({ ok: true });
  });

  app.get('/api/admin/site-settings', requireAdminAuth, async (_req, res) => {
    const [published, draft, draftMeta] = await Promise.all([
      repoGetSiteSettings('main'),
      repoGetSiteSettings('draft'),
      repoHasDraftSettings(),
    ]);
    res.json({
      published,
      draft,
      hasDraft: draftMeta.hasDraft,
      draftUpdatedAt: draftMeta.updatedAt,
    });
  });

  app.put('/api/admin/site-settings', requireAdminAuth, async (req, res) => {
    const mode = req.query.mode === 'draft' ? 'draft' : 'publish';
    const merged = sanitizeSiteSettingsUrls(mergeSiteSettings(req.body));

    try {
      if (mode === 'draft') {
        await repoSaveSiteSettings('draft', merged);
        return res.json({ mode: 'draft', settings: merged });
      }

      await repoSaveSiteSettings('main', merged);
      await repoSaveSiteSettings('draft', merged);
      res.json({ mode: 'publish', settings: merged });
    } catch {
      res.status(500).json({ error: 'Failed to save website settings.' });
    }
  });

  return app;
}
