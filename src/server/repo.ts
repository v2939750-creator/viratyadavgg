import { db } from '../db/database.ts';
import { DEFAULT_SITE_SETTINGS } from '../db/seed.ts';
import type {
  AdminNotification,
  ContactMessage,
  Coupon,
  CustomerAddress,
  EmailLog,
  Order,
  Product,
  ProductReview,
  SiteSettings,
} from '../types/index.ts';
import {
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
import { getSupabaseClient, isSupabasePrimary } from './supabase.ts';

// Helper to test Supabase query safely and fall back to SQLite only if Supabase tables are unavailable
async function withSupa<T>(
  fn: (client: NonNullable<ReturnType<typeof getSupabaseClient>>) => Promise<{ data: T | null; error: { message: string } | null }>
): Promise<{ usedSupabase: true; data: T } | { usedSupabase: false; error?: string }> {
  if (!isSupabasePrimary()) return { usedSupabase: false };
  const client = getSupabaseClient();
  if (!client) return { usedSupabase: false };
  try {
    const res = await fn(client);
    if (res.error) {
      return { usedSupabase: false, error: res.error.message };
    }
    return { usedSupabase: true, data: res.data as T };
  } catch (err) {
    return { usedSupabase: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function repoGetSiteSettings(key: 'main' | 'draft' = 'main'): Promise<SiteSettings> {
  const supa = await withSupa<{ value_json: unknown } | null>(async (c) =>
    c.from('site_settings').select('value_json').eq('key', key).maybeSingle()
  );
  if (supa.usedSupabase && supa.data?.value_json) {
    return mergeSiteSettings(supa.data.value_json);
  }

  const row = db.prepare('SELECT value_json FROM site_settings WHERE key = ?').get(key) as
    | { value_json: string }
    | undefined;
  if (!row) {
    return key === 'draft' ? repoGetSiteSettings('main') : DEFAULT_SITE_SETTINGS;
  }
  try {
    return mergeSiteSettings(JSON.parse(row.value_json));
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function repoHasDraftSettings(): Promise<{ hasDraft: boolean; updatedAt: string | null }> {
  const supa = await withSupa<{ updated_at: string } | null>(async (c) =>
    c.from('site_settings').select('updated_at').eq('key', 'draft').maybeSingle()
  );
  if (supa.usedSupabase) {
    return { hasDraft: Boolean(supa.data), updatedAt: supa.data?.updated_at || null };
  }
  const row = db.prepare('SELECT updated_at FROM site_settings WHERE key = ?').get('draft') as
    | { updated_at: string }
    | undefined;
  return { hasDraft: Boolean(row), updatedAt: row?.updated_at || null };
}

export async function repoSaveSiteSettings(key: 'main' | 'draft', settings: SiteSettings): Promise<void> {
  db.prepare(
    `INSERT INTO site_settings (key, value_json, updated_at) VALUES (?, ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = datetime('now')`
  ).run(key, JSON.stringify(settings));

  if (isSupabasePrimary()) {
    const client = getSupabaseClient();
    if (client) {
      const { error } = await client
        .from('site_settings')
        .upsert({ key, value_json: settings, updated_at: new Date().toISOString() }, { onConflict: 'key' });
      if (error) throw new Error(`Supabase site_settings save failed: ${error.message}`);
    }
  }
}

export async function repoListProducts(includeHidden = false): Promise<Product[]> {
  const supa = await withSupa<Record<string, unknown>[]>(async (c) => {
    let q = c.from('products').select('*').order('id', { ascending: false });
    if (!includeHidden) q = q.eq('is_visible', true);
    return q;
  });
  if (supa.usedSupabase && Array.isArray(supa.data)) {
    return supa.data.map(mapProductRow);
  }

  const sql = includeHidden
    ? 'SELECT * FROM products ORDER BY id DESC'
    : 'SELECT * FROM products WHERE is_visible = 1 ORDER BY id DESC';
  return (db.prepare(sql).all() as Record<string, unknown>[]).map(mapProductRow);
}

export async function repoGetProductById(id: number): Promise<Product | null> {
  const supa = await withSupa<Record<string, unknown> | null>(async (c) =>
    c.from('products').select('*').eq('id', id).maybeSingle()
  );
  if (supa.usedSupabase) {
    return supa.data ? mapProductRow(supa.data) : null;
  }
  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  return row ? mapProductRow(row) : null;
}

export async function repoGetProductBySlug(slug: string, includeHidden = false): Promise<Product | null> {
  const supa = await withSupa<Record<string, unknown> | null>(async (c) => {
    let q = c.from('products').select('*').eq('slug', slug);
    if (!includeHidden) q = q.eq('is_visible', true);
    return q.maybeSingle();
  });
  if (supa.usedSupabase) {
    return supa.data ? mapProductRow(supa.data) : null;
  }
  const sql = includeHidden
    ? 'SELECT * FROM products WHERE slug = ?'
    : 'SELECT * FROM products WHERE slug = ? AND is_visible = 1';
  const row = db.prepare(sql).get(slug) as Record<string, unknown> | undefined;
  return row ? mapProductRow(row) : null;
}

export async function repoListReviewsByProductId(productId: number): Promise<ProductReview[]> {
  const supa = await withSupa<Record<string, unknown>[]>(async (c) =>
    c.from('reviews').select('*').eq('product_id', productId).order('id', { ascending: false })
  );
  if (supa.usedSupabase && Array.isArray(supa.data)) {
    return supa.data.map(mapReviewRow);
  }
  const rows = db
    .prepare('SELECT * FROM reviews WHERE product_id = ? ORDER BY id DESC')
    .all(productId) as Record<string, unknown>[];
  return rows.map(mapReviewRow);
}

export async function repoCreateReview(input: {
  productId: number;
  customerName: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
}): Promise<ProductReview> {
  if (isSupabasePrimary()) {
    const client = getSupabaseClient();
    if (client) {
      const { data, error } = await client
        .from('reviews')
        .insert({
          product_id: input.productId,
          customer_name: input.customerName,
          rating: input.rating,
          title: input.title,
          comment: input.comment,
          verified_purchase: input.verifiedPurchase,
        })
        .select('*')
        .single();
      if (!error && data) {
        try {
          db.prepare(
            `INSERT INTO reviews (product_id, customer_name, rating, title, comment, verified_purchase) VALUES (?, ?, ?, ?, ?, ?)`
          ).run(
            input.productId,
            input.customerName,
            input.rating,
            input.title,
            input.comment,
            input.verifiedPurchase ? 1 : 0
          );
        } catch {
          // ignore local mirror failure on ephemeral serverless container
        }
        return mapReviewRow(data as Record<string, unknown>);
      }
    }
  }

  const result = db
    .prepare(
      `INSERT INTO reviews (product_id, customer_name, rating, title, comment, verified_purchase) VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(
      input.productId,
      input.customerName,
      input.rating,
      input.title,
      input.comment,
      input.verifiedPurchase ? 1 : 0
    );
  const created = db.prepare('SELECT * FROM reviews WHERE id = ?').get(result.lastInsertRowid) as Record<
    string,
    unknown
  >;
  return mapReviewRow(created);
}

export async function repoListOrders(): Promise<Order[]> {
  const supa = await withSupa<Record<string, unknown>[]>(async (c) =>
    c.from('orders').select('*').order('id', { ascending: false })
  );
  if (supa.usedSupabase && Array.isArray(supa.data)) {
    return supa.data.map(mapOrderRow);
  }
  return (db.prepare('SELECT * FROM orders ORDER BY id DESC').all() as Record<string, unknown>[]).map(mapOrderRow);
}

export async function repoGetOrderById(id: number): Promise<Order | null> {
  const supa = await withSupa<Record<string, unknown> | null>(async (c) =>
    c.from('orders').select('*').eq('id', id).maybeSingle()
  );
  if (supa.usedSupabase) {
    return supa.data ? mapOrderRow(supa.data) : null;
  }
  const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  return row ? mapOrderRow(row) : null;
}

export async function repoGetOrderByNumber(orderNumber: string): Promise<Order | null> {
  const supa = await withSupa<Record<string, unknown> | null>(async (c) =>
    c.from('orders').select('*').eq('order_number', orderNumber).maybeSingle()
  );
  if (supa.usedSupabase) {
    return supa.data ? mapOrderRow(supa.data) : null;
  }
  const row = db.prepare('SELECT * FROM orders WHERE order_number = ?').get(orderNumber) as
    | Record<string, unknown>
    | undefined;
  return row ? mapOrderRow(row) : null;
}

export async function repoGetActiveCouponByCode(code: string): Promise<Coupon | null> {
  const supa = await withSupa<Record<string, unknown> | null>(async (c) =>
    c.from('coupons').select('*').eq('code', code).eq('is_active', true).maybeSingle()
  );
  if (supa.usedSupabase) {
    return supa.data ? mapCouponRow(supa.data) : null;
  }
  const row = db
    .prepare('SELECT * FROM coupons WHERE code = ? AND is_active = 1')
    .get(code) as Record<string, unknown> | undefined;
  return row ? mapCouponRow(row) : null;
}

export async function repoListCoupons(): Promise<Coupon[]> {
  const supa = await withSupa<Record<string, unknown>[]>(async (c) =>
    c.from('coupons').select('*').order('id', { ascending: false })
  );
  if (supa.usedSupabase && Array.isArray(supa.data)) {
    return supa.data.map(mapCouponRow);
  }
  return (db.prepare('SELECT * FROM coupons ORDER BY id DESC').all() as Record<string, unknown>[]).map(mapCouponRow);
}

export async function repoListMessages(): Promise<ContactMessage[]> {
  const supa = await withSupa<Record<string, unknown>[]>(async (c) =>
    c.from('contact_messages').select('*').order('id', { ascending: false })
  );
  if (supa.usedSupabase && Array.isArray(supa.data)) {
    return supa.data.map(mapContactRow);
  }
  return (db.prepare('SELECT * FROM contact_messages ORDER BY id DESC').all() as Record<string, unknown>[]).map(
    mapContactRow
  );
}

export async function repoListSubscribers(): Promise<{ id: number; email: string; created_at: string }[]> {
  const supa = await withSupa<{ id: number; email: string; created_at: string }[]>(async (c) =>
    c.from('newsletter_subscribers').select('id, email, created_at').order('id', { ascending: false })
  );
  if (supa.usedSupabase && Array.isArray(supa.data)) {
    return supa.data;
  }
  return db
    .prepare('SELECT id, email, created_at FROM newsletter_subscribers ORDER BY id DESC')
    .all() as { id: number; email: string; created_at: string }[];
}

export async function repoListNotificationsAndLogs(): Promise<{
  notifications: AdminNotification[];
  emailLogs: EmailLog[];
}> {
  const [nSupa, eSupa] = await Promise.all([
    withSupa<Record<string, unknown>[]>(async (c) =>
      c.from('notifications').select('*').order('id', { ascending: false }).limit(60)
    ),
    withSupa<Record<string, unknown>[]>(async (c) =>
      c.from('email_logs').select('*').order('id', { ascending: false }).limit(60)
    ),
  ]);

  const notifications = nSupa.usedSupabase
    ? nSupa.data.map(mapNotificationRow)
    : (db.prepare('SELECT * FROM notifications ORDER BY id DESC LIMIT 60').all() as Record<string, unknown>[]).map(
        mapNotificationRow
      );

  const emailLogs = eSupa.usedSupabase
    ? eSupa.data.map(mapEmailLogRow)
    : (db.prepare('SELECT * FROM email_logs ORDER BY id DESC LIMIT 60').all() as Record<string, unknown>[]).map(
        mapEmailLogRow
      );

  return { notifications, emailLogs };
}

export interface AdminCustomerRow {
  id: number;
  name: string;
  email: string;
  phone: string;
  email_verified: boolean;
  created_at: string;
  order_count: number;
  total_spent: number;
}

export async function repoListCustomers(): Promise<AdminCustomerRow[]> {
  if (isSupabasePrimary()) {
    const client = getSupabaseClient();
    if (client) {
      const [{ data: users, error: uErr }, { data: orders, error: oErr }] = await Promise.all([
        client
          .from('users')
          .select('id, name, email, phone, email_verified, created_at')
          .order('id', { ascending: false }),
        client.from('orders').select('user_id, customer_email, total_amount, order_status'),
      ]);
      if (!uErr && !oErr && Array.isArray(users)) {
        const orderList = Array.isArray(orders) ? orders : [];
        return users.map((u) => {
          const emailLower = String(u.email || '').toLowerCase();
          const matched = orderList.filter(
            (o) => Number(o.user_id) === Number(u.id) || String(o.customer_email || '').toLowerCase() === emailLower
          );
          const totalSpent = matched
            .filter((o) => o.order_status !== 'Cancelled' && o.order_status !== 'Returned')
            .reduce((acc, o) => acc + Number(o.total_amount || 0), 0);
          return {
            id: Number(u.id),
            name: String(u.name),
            email: String(u.email),
            phone: String(u.phone || ''),
            email_verified: Boolean(u.email_verified),
            created_at: String(u.created_at),
            order_count: matched.length,
            total_spent: totalSpent,
          };
        });
      }
    }
  }

  const rows = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.phone, u.email_verified, u.created_at,
        COUNT(o.id) as order_count,
        COALESCE(SUM(CASE WHEN o.order_status NOT IN ('Cancelled', 'Returned') THEN o.total_amount ELSE 0 END), 0) as total_spent
       FROM users u
       LEFT JOIN orders o ON o.user_id = u.id OR LOWER(o.customer_email) = LOWER(u.email)
       GROUP BY u.id
       ORDER BY u.id DESC`
    )
    .all() as Record<string, unknown>[];

  return rows.map((r) => ({
    id: Number(r.id),
    name: String(r.name),
    email: String(r.email),
    phone: String(r.phone || ''),
    email_verified: Boolean(r.email_verified),
    created_at: String(r.created_at),
    order_count: Number(r.order_count || 0),
    total_spent: Number(r.total_spent || 0),
  }));
}

export async function repoGetCustomerDetail(id: number): Promise<{
  customer: {
    id: number;
    name: string;
    email: string;
    phone: string;
    role: string;
    emailVerified: boolean;
    createdAt: string;
  };
  addresses: CustomerAddress[];
  orders: Order[];
} | null> {
  if (isSupabasePrimary()) {
    const client = getSupabaseClient();
    if (client) {
      const { data: user, error } = await client
        .from('users')
        .select('id, name, email, phone, role, email_verified, created_at')
        .eq('id', id)
        .maybeSingle();
      if (!error && user) {
        const [{ data: addrs }, { data: byUser }, { data: byEmail }] = await Promise.all([
          client.from('addresses').select('*').eq('user_id', id).order('is_default', { ascending: false }),
          client.from('orders').select('*').eq('user_id', id).order('id', { ascending: false }),
          client.from('orders').select('*').eq('customer_email', String(user.email)).order('id', { ascending: false }),
        ]);
        const mergedMap = new Map<number, Record<string, unknown>>();
        for (const row of [...(Array.isArray(byUser) ? byUser : []), ...(Array.isArray(byEmail) ? byEmail : [])]) {
          mergedMap.set(Number(row.id), row);
        }
        const ords = Array.from(mergedMap.values()).sort((a, b) => Number(b.id) - Number(a.id));
        return {
          customer: {
            id: Number(user.id),
            name: String(user.name),
            email: String(user.email),
            phone: String(user.phone || ''),
            role: String(user.role || 'customer'),
            emailVerified: Boolean(user.email_verified),
            createdAt: String(user.created_at),
          },
          addresses: Array.isArray(addrs) ? addrs.map(mapAddressRow) : [],
          orders: ords.map(mapOrderRow),
        };
      }
    }
  }

  const user = db
    .prepare('SELECT id, name, email, phone, role, email_verified, created_at FROM users WHERE id = ?')
    .get(id) as Record<string, unknown> | undefined;
  if (!user) return null;

  const addresses = (
    db.prepare('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC').all(id) as Record<
      string,
      unknown
    >[]
  ).map(mapAddressRow);

  const orders = (
    db
      .prepare('SELECT * FROM orders WHERE user_id = ? OR LOWER(customer_email) = LOWER(?) ORDER BY id DESC')
      .all(id, String(user.email)) as Record<string, unknown>[]
  ).map(mapOrderRow);

  return {
    customer: {
      id: Number(user.id),
      name: String(user.name),
      email: String(user.email),
      phone: String(user.phone || ''),
      role: String(user.role || 'customer'),
      emailVerified: Boolean(user.email_verified),
      createdAt: String(user.created_at),
    },
    addresses,
    orders,
  };
}
