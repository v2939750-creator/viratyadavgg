import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { db } from '../db/database.ts';
import {
  mapContactRow,
  mapCouponRow,
  mapOrderRow,
  mapProductRow,
  mergeSiteSettings,
} from './mappers.ts';

let cachedClient: SupabaseClient | null = null;
let cachedSignature = '';
let storageBucketReady = false;

export const SUPABASE_STORAGE_BUCKET = 'zevrn-assets';

function resolveSupabaseUrl(): string {
  const explicitUrl = (process.env.SUPABASE_URL || '').trim();
  if (explicitUrl) return explicitUrl;

  const projectId = (process.env.SUPABASE_PROJECT_ID || process.env.SUPABASE_PROJECT_REF || '').trim();
  if (/^[a-z0-9-]{10,40}$/i.test(projectId)) {
    return `https://${projectId}.supabase.co`;
  }
  return '';
}

export function extractSupabaseProjectRef(url: string): string | null {
  try {
    const parsed = new URL(url);
    const hostParts = parsed.hostname.split('.');
    if (hostParts.length >= 3 && hostParts[1] === 'supabase') {
      return hostParts[0];
    }
    return null;
  } catch {
    return null;
  }
}

export function getSupabaseConfig() {
  const url = resolveSupabaseUrl();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const publishableKey = (
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    ''
  ).trim();
  const projectRef = extractSupabaseProjectRef(url);

  return {
    url,
    projectRef,
    sqlEditorUrl: projectRef ? `https://supabase.com/dashboard/project/${projectRef}/sql/new` : null,
    key: serviceKey || publishableKey,
    hasServiceRole: serviceKey.length > 0,
    configured: url.length > 0 && (serviceKey.length > 0 || publishableKey.length > 0),
  };
}

/**
 * Returns true when Supabase is configured with a server-side Service Role key.
 * In this mode, Supabase PostgreSQL acts as the authoritative source of truth
 * so data persists across Vercel cold starts and redeployments.
 */
export function isSupabasePrimary(): boolean {
  const cfg = getSupabaseConfig();
  return cfg.configured && cfg.hasServiceRole;
}

export function getSupabaseClient(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg.configured) return null;
  const sig = `${cfg.url}:${cfg.key.slice(0, 12)}`;
  if (!cachedClient || cachedSignature !== sig) {
    cachedSignature = sig;
    storageBucketReady = false;
    cachedClient = createClient(cfg.url, cfg.key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cachedClient;
}

export async function checkSupabaseHealth(): Promise<{
  connected: boolean;
  hasServiceRole: boolean;
  schemaReady: boolean;
  storageReady: boolean;
  message: string;
}> {
  const cfg = getSupabaseConfig();
  const client = getSupabaseClient();
  if (!client || !cfg.configured) {
    return {
      connected: false,
      hasServiceRole: false,
      schemaReady: false,
      storageReady: false,
      message: 'Supabase not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.',
    };
  }
  if (!cfg.hasServiceRole) {
    return {
      connected: true,
      hasServiceRole: false,
      schemaReady: false,
      storageReady: false,
      message:
        'Publishable key detected, but SUPABASE_SERVICE_ROLE_KEY is required for full server-side admin persistence.',
    };
  }

  try {
    const { error } = await client.from('products').select('id', { head: true, count: 'exact' });
    if (error) {
      return {
        connected: true,
        hasServiceRole: true,
        schemaReady: false,
        storageReady: storageBucketReady,
        message: `Supabase reachable, but schema error: ${error.message}. Run supabase/schema.sql in Supabase SQL Editor.`,
      };
    }
    return {
      connected: true,
      hasServiceRole: true,
      schemaReady: true,
      storageReady: storageBucketReady,
      message: 'Supabase PostgreSQL connected and ready.',
    };
  } catch (err) {
    return {
      connected: false,
      hasServiceRole: true,
      schemaReady: false,
      storageReady: false,
      message: err instanceof Error ? err.message : 'Unable to reach Supabase.',
    };
  }
}

export async function uploadAssetToSupabaseStorage(
  filename: string,
  buffer: Buffer,
  contentType: string
): Promise<string | null> {
  if (!isSupabasePrimary()) return null;
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    if (!storageBucketReady) {
      const { data: buckets } = await client.storage.listBuckets();
      const exists = Array.isArray(buckets) && buckets.some((b) => b.name === SUPABASE_STORAGE_BUCKET);
      if (!exists) {
        const { error: createErr } = await client.storage.createBucket(SUPABASE_STORAGE_BUCKET, {
          public: true,
          fileSizeLimit: 4 * 1024 * 1024,
          allowedMimeTypes: ['image/png', 'image/jpeg', 'image/webp'],
        });
        if (createErr && !/exists/i.test(createErr.message)) {
          console.error('Supabase bucket creation failed:', createErr.message);
          return null;
        }
      }
      storageBucketReady = true;
    }

    const storagePath = `admin/${filename}`;
    const { error: uploadErr } = await client.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .upload(storagePath, buffer, {
        contentType,
        upsert: true,
      });

    if (uploadErr) {
      console.error('Supabase storage upload error:', uploadErr.message);
      return null;
    }

    const { data } = client.storage.from(SUPABASE_STORAGE_BUCKET).getPublicUrl(storagePath);
    return data?.publicUrl || null;
  } catch (err) {
    console.error('Supabase storage exception:', err);
    return null;
  }
}

export async function mirrorToSupabase(
  table: string,
  row: Record<string, unknown>,
  onConflict?: string
): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client) return { ok: false, error: 'Supabase client not configured' };
  try {
    const query = onConflict
      ? client.from(table).upsert(row, { onConflict })
      : client.from(table).insert(row);
    const { error } = await query;
    if (error) {
      if (
        table === 'products' &&
        /fit_details|unavailable_sizes_json/i.test(error.message)
      ) {
        const legacyRow = { ...row };
        delete legacyRow.fit_details;
        delete legacyRow.unavailable_sizes_json;
        const retryQuery = onConflict
          ? client.from(table).upsert(legacyRow, { onConflict })
          : client.from(table).insert(legacyRow);
        const retry = await retryQuery;
        if (!retry.error) return { ok: true };
        console.error(`Supabase mirror (${table}) retry error:`, retry.error.message);
        return { ok: false, error: retry.error.message };
      }
      console.error(`Supabase mirror (${table}) error:`, error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`Supabase mirror (${table}) skipped:`, msg);
    return { ok: false, error: msg };
  }
}

export async function deleteFromSupabase(
  table: string,
  matchColumn: string,
  matchValue: string | number
): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client) return { ok: false, error: 'Supabase client not configured' };
  try {
    const { error } = await client.from(table).delete().eq(matchColumn, matchValue);
    if (error) {
      console.error(`Supabase delete (${table}) error:`, error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`Supabase delete (${table}) skipped:`, msg);
    return { ok: false, error: msg };
  }
}

export async function syncAllToSupabase(): Promise<{
  ok: boolean;
  results: { table: string; synced: number; error?: string }[];
  message: string;
}> {
  const cfg = getSupabaseConfig();
  const client = getSupabaseClient();
  if (!client || !cfg.configured) {
    return {
      ok: false,
      results: [],
      message:
        'Supabase is not configured. Add SUPABASE_URL (or SUPABASE_PROJECT_ID) and SUPABASE_SERVICE_ROLE_KEY in environment variables.',
    };
  }

  const results: { table: string; synced: number; error?: string }[] = [];

  // 1. Admin credentials
  const adminRow = db
    .prepare('SELECT id, email, password_hash FROM admin_credentials WHERE id = 1')
    .get() as { id: number; email: string; password_hash: string } | undefined;
  if (adminRow) {
    const { error } = await client.from('admin_credentials').upsert(adminRow, { onConflict: 'id' });
    results.push({ table: 'admin_credentials', synced: error ? 0 : 1, error: error?.message });
  }

  // 2. Products
  const productRows = (db.prepare('SELECT * FROM products').all() as Record<string, unknown>[]).map(mapProductRow);
  if (productRows.length > 0) {
    const payload = productRows.map((p) => ({
      sku: p.sku,
      slug: p.slug,
      name: p.name,
      description: p.description,
      category: p.category,
      gender: p.gender,
      collection_slug: p.collectionSlug,
      price: p.price,
      discount_price: p.discountPrice,
      sizes_json: p.sizes,
      colors_json: p.colors,
      images_json: p.images,
      stock: p.stock,
      is_new_arrival: p.isNewArrival,
      is_best_seller: p.isBestSeller,
      is_featured: p.isFeatured,
      is_visible: p.isVisible,
      fabric_details: p.fabricDetails,
      fit_details: p.fitDetails || '',
      unavailable_sizes_json: p.unavailableSizes || [],
    }));
    const { error } = await client.from('products').upsert(payload, { onConflict: 'sku' });
    if (error && /fit_details|unavailable_sizes_json/i.test(error.message)) {
      const legacyPayload = payload.map(({ fit_details: _f, unavailable_sizes_json: _u, ...rest }) => rest);
      const retry = await client.from('products').upsert(legacyPayload, { onConflict: 'sku' });
      results.push({ table: 'products', synced: retry.error ? 0 : payload.length, error: retry.error?.message });
    } else {
      results.push({ table: 'products', synced: error ? 0 : payload.length, error: error?.message });
    }
  }

  // 3. Coupons
  const couponRows = (db.prepare('SELECT * FROM coupons').all() as Record<string, unknown>[]).map(mapCouponRow);
  if (couponRows.length > 0) {
    const payload = couponRows.map((c) => ({
      code: c.code,
      discount_type: c.discountType,
      discount_value: c.discountValue,
      min_order_amount: c.minOrderAmount,
      is_active: c.isActive,
    }));
    const { error } = await client.from('coupons').upsert(payload, { onConflict: 'code' });
    results.push({ table: 'coupons', synced: error ? 0 : payload.length, error: error?.message });
  }

  // 4. Site Settings (main & draft)
  for (const key of ['main', 'draft']) {
    const settingsRow = db.prepare('SELECT value_json FROM site_settings WHERE key = ?').get(key) as
      | { value_json: string }
      | undefined;
    if (settingsRow) {
      const parsed = mergeSiteSettings(JSON.parse(settingsRow.value_json));
      const { error } = await client
        .from('site_settings')
        .upsert({ key, value_json: parsed }, { onConflict: 'key' });
      results.push({ table: `site_settings (${key})`, synced: error ? 0 : 1, error: error?.message });
    }
  }

  // 5. Users
  const userRows = db
    .prepare('SELECT name, email, phone, password_hash, role, email_verified FROM users')
    .all() as {
    name: string;
    email: string;
    phone: string;
    password_hash: string;
    role: string;
    email_verified: number;
  }[];
  if (userRows.length > 0) {
    const payload = userRows.map((u) => ({
      name: u.name,
      email: u.email,
      phone: u.phone,
      password_hash: u.password_hash,
      role: u.role,
      email_verified: Boolean(u.email_verified),
    }));
    const { error } = await client.from('users').upsert(payload, { onConflict: 'email' });
    results.push({ table: 'users', synced: error ? 0 : payload.length, error: error?.message });
  }

  // 6. Orders
  const orderRows = (db.prepare('SELECT * FROM orders').all() as Record<string, unknown>[]).map(mapOrderRow);
  if (orderRows.length > 0) {
    const payload = orderRows.map((o) => ({
      order_number: o.orderNumber,
      customer_name: o.customerName,
      customer_email: o.customerEmail,
      customer_phone: o.customerPhone,
      address_line: o.addressLine,
      city: o.city,
      state: o.state,
      pin_code: o.pinCode,
      items_json: o.items,
      subtotal: o.subtotal,
      discount_amount: o.discountAmount,
      coupon_code: o.couponCode,
      shipping_charge: o.shippingCharge,
      total_amount: o.totalAmount,
      payment_method: 'Cash on Delivery',
      cod_status: o.codStatus,
      order_status: o.orderStatus,
      tracking_number: o.trackingNumber,
      courier_name: o.courierName,
      notes: o.notes,
    }));
    const { error } = await client.from('orders').upsert(payload, { onConflict: 'order_number' });
    results.push({ table: 'orders', synced: error ? 0 : payload.length, error: error?.message });
  }

  // 7. Newsletter Subscribers
  const subRows = db.prepare('SELECT email FROM newsletter_subscribers').all() as { email: string }[];
  if (subRows.length > 0) {
    const { error } = await client.from('newsletter_subscribers').upsert(subRows, { onConflict: 'email' });
    results.push({ table: 'newsletter_subscribers', synced: error ? 0 : subRows.length, error: error?.message });
  }

  // 8. Contact Messages
  const msgRows = (db.prepare('SELECT * FROM contact_messages').all() as Record<string, unknown>[]).map(mapContactRow);
  if (msgRows.length > 0) {
    const payload = msgRows.map((m) => ({
      name: m.name,
      email: m.email,
      phone: m.phone,
      subject: m.subject,
      message: m.message,
      status: m.status,
    }));
    const { error } = await client.from('contact_messages').insert(payload);
    results.push({ table: 'contact_messages', synced: error ? 0 : payload.length, error: error?.message });
  }

  const anyErrors = results.some((r) => Boolean(r.error));
  return {
    ok: !anyErrors,
    results,
    message: anyErrors
      ? 'Sync completed with errors. Ensure supabase/schema.sql has been executed in Supabase SQL Editor and SUPABASE_SERVICE_ROLE_KEY is set.'
      : 'All storefront tables synced to Supabase successfully.',
  };
}
