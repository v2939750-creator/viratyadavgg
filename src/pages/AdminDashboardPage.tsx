import {
  AlertTriangle,
  Bell,
  Check,
  Copy,
  Database,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  Package,
  Play,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShoppingBag,
  Tag,
  Trash2,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { EditorialImage } from '../components/EditorialImage.tsx';
import { AdminCmsEditor } from '../components/admin/AdminCmsEditor.tsx';
import { AdminConfirmModal } from '../components/admin/AdminConfirmModal.tsx';
import { AdminCustomerModal, type CustomerDetailPayload } from '../components/admin/AdminCustomerModal.tsx';
import { AdminOrderModal } from '../components/admin/AdminOrderModal.tsx';
import { AdminProductEditor } from '../components/admin/AdminProductEditor.tsx';
import { useStore } from '../context/StoreContext.tsx';
import type {
  AdminNotification,
  CodPaymentStatus,
  ContactMessage,
  Coupon,
  EmailLog,
  Order,
  OrderStatus,
  Product,
  ProductCategory,
  SiteSettings,
} from '../types/index.ts';

type AdminTab = 'overview' | 'orders' | 'products' | 'coupons' | 'customers' | 'notifications' | 'cms' | 'database';

const ADMIN_CATEGORIES: ProductCategory[] = [
  'Oversized T-Shirts',
  'T-Shirts',
  'Hoodies',
  'Sweatshirts',
  'Shirts',
  'Trousers',
  'Accessories',
];

const VALID_ADMIN_TABS = new Set<AdminTab>([
  'overview',
  'orders',
  'products',
  'coupons',
  'customers',
  'notifications',
  'cms',
  'database',
]);

const ORDER_STATUSES: OrderStatus[] = [
  'New Order',
  'Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'Returned',
];

const COD_STATUSES: CodPaymentStatus[] = [
  'Payment Pending',
  'Payment Collected',
  'Payment Failed / Not Collected',
];

export function AdminDashboardPage() {
  const {
    adminToken,
    adminEmail,
    setAdminSession,
    siteSettings,
    setPreviewDraftSettings,
    pathname,
    navigate,
    refreshSiteSettings,
    refreshProductsCache,
    showToast,
  } = useStore();

  const [authStatus, setAuthStatus] = useState<{
    envPasscodeConfigured: boolean;
    setupRequired: boolean;
    claimedEmail: string | null;
  } | null>(null);
  const [loginEmail, setLoginEmail] = useState('zevrn74@gmail.com');
  const [loginPassword, setLoginPassword] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [tab, setTab] = useState<AdminTab>(() => {
    const seg = pathname.replace(/^\/admin\/?/, '').split('/')[0] as AdminTab;
    return VALID_ADMIN_TABS.has(seg) ? seg : 'overview';
  });

  // Loading & error state for authenticated dashboard fetches
  const [loadingData, setLoadingData] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Admin data states
  const [overview, setOverview] = useState<{
    metrics: Record<string, number>;
    databaseMode?: 'supabase' | 'sqlite';
    supabaseMessage?: string;
    statusBreakdown: Record<string, number>;
    recentOrders: Order[];
    lowStockProducts?: Product[];
  } | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [productStockFilter, setProductStockFilter] = useState<'all' | 'low' | 'out'>('all');
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState<string>('All');
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [customers, setCustomers] = useState<
    {
      id: number;
      name: string;
      email: string;
      phone: string;
      email_verified?: boolean;
      created_at?: string;
      order_count: number;
      total_spent: number;
    }[]
  >([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomerDetail, setSelectedCustomerDetail] = useState<CustomerDetailPayload | null>(null);
  const [loadingCustomerDetail, setLoadingCustomerDetail] = useState(false);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [subscribers, setSubscribers] = useState<{ id: number; email: string; created_at: string }[]>([]);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [emailLogs, setEmailLogs] = useState<EmailLog[]>([]);
  const [providerStatus, setProviderStatus] = useState<{
    provider: string;
    configured: boolean;
    fromAddress?: string;
  } | null>(null);
  const [testEmailTarget, setTestEmailTarget] = useState('zevrn74@gmail.com');
  const [sendingTestEmail, setSendingTestEmail] = useState(false);
  const [testEmailStatus, setTestEmailStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [dbInfo, setDbInfo] = useState<{
    engine: string;
    supabaseConfigured: boolean;
    supabaseHasServiceRole: boolean;
    supabaseSchemaReady?: boolean;
    supabaseMessage?: string;
    supabaseUrl: string | null;
    sqlEditorUrl: string | null;
    counts: { table: string; rows: number }[];
    schemaSql: string;
  } | null>(null);
  const [sqlInput, setSqlInput] = useState(
    'SELECT id, sku, name, category, price, discount_price, stock, is_visible FROM products ORDER BY id DESC;'
  );
  const [sqlRunning, setSqlRunning] = useState(false);
  const [sqlError, setSqlError] = useState<string | null>(null);
  const [sqlResult, setSqlResult] = useState<{
    mode: 'read' | 'write';
    columns?: string[];
    rows?: Record<string, unknown>[];
    rowCount?: number;
    truncated?: boolean;
    changes?: number;
    lastInsertRowid?: number | null;
    durationMs: number;
  } | null>(null);
  const [syncingSupabase, setSyncingSupabase] = useState(false);
  const [syncResults, setSyncResults] = useState<{
    ok: boolean;
    message: string;
    results: { table: string; synced: number; error?: string }[];
  } | null>(null);

  // Order filter & modal
  const [orderFilter, setOrderFilter] = useState<string>('All');
  const [orderSearch, setOrderSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Destructive confirmation dialog
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    action: () => Promise<void>;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  // Product editor state
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [prodSizesText, setProdSizesText] = useState('S, M, L, XL');
  const [prodColorsText, setProdColorsText] = useState('Deep Black:#101010, Warm Ivory:#F5F1E8');
  const [prodImages, setProdImages] = useState<string[]>([]);

  // Coupon form
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponType, setNewCouponType] = useState<'percentage' | 'flat'>('percentage');
  const [newCouponVal, setNewCouponVal] = useState(10);
  const [newCouponMin, setNewCouponMin] = useState(1999);

  // CMS Draft (guard against clobbering unsaved edits on background refresh)
  const [cmsDraft, setCmsDraft] = useState<SiteSettings>(siteSettings);
  const [hasDraftChanges, setHasDraftChanges] = useState(false);
  const [savingCms, setSavingCms] = useState(false);
  const cmsInitializedRef = useRef(false);

  useEffect(() => {
    if (!cmsInitializedRef.current) {
      setCmsDraft(siteSettings);
    }
  }, [siteSettings]);

  // Keep active tab synced if user navigates to /admin/<tab>
  useEffect(() => {
    const seg = pathname.replace(/^\/admin\/?/, '').split('/')[0] as AdminTab;
    if (VALID_ADMIN_TABS.has(seg)) {
      setTab(seg);
    }
  }, [pathname]);

  useEffect(() => {
    fetch('/api/admin/auth/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        setAuthStatus(data);
        if (data.claimedEmail) setLoginEmail(data.claimedEmail);
      })
      .catch(() => {});
  }, []);

  const loadAllAdminData = useCallback(async () => {
    if (!adminToken) return;
    setLoadingData(true);
    setLoadError(null);
    const headers = { Authorization: `Bearer ${adminToken}` };

    const fetchJson = async (url: string) => {
      const res = await fetch(url, { headers });
      if (res.status === 401 || res.status === 403) {
        const errBody = await res.json().catch(() => ({}));
        throw Object.assign(new Error(errBody.error || 'Your admin session expired. Please sign in again.'), {
          authExpired: true,
        });
      }
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || `Failed to load ${url}`);
      }
      return res.json();
    };

    try {
      const [ov, ord, prod, coup, cust, msg, sub, notif, dbi, cmsData] = await Promise.all([
        fetchJson('/api/admin/overview'),
        fetchJson('/api/admin/orders'),
        fetchJson('/api/admin/products'),
        fetchJson('/api/admin/coupons'),
        fetchJson('/api/admin/customers'),
        fetchJson('/api/admin/messages'),
        fetchJson('/api/admin/subscribers'),
        fetchJson('/api/admin/notifications'),
        fetchJson('/api/admin/database/info'),
        fetchJson('/api/admin/site-settings'),
      ]);
      setOverview(ov);
      setOrders(Array.isArray(ord) ? ord : []);
      setProducts(Array.isArray(prod) ? prod : []);
      setCoupons(Array.isArray(coup) ? coup : []);
      setCustomers(Array.isArray(cust) ? cust : []);
      setMessages(Array.isArray(msg) ? msg : []);
      setSubscribers(Array.isArray(sub) ? sub : []);
      setNotifications(notif?.notifications || []);
      setEmailLogs(notif?.emailLogs || []);
      if (notif?.providerStatus) setProviderStatus(notif.providerStatus);
      if (dbi && dbi.engine) setDbInfo(dbi);
      if (cmsData && cmsData.draft && !cmsInitializedRef.current) {
        setCmsDraft(cmsData.draft);
        cmsInitializedRef.current = true;
      }
      if (cmsData) {
        setHasDraftChanges(Boolean(cmsData.hasDraft));
        if (cmsData.draft?.emailNotifications?.adminEmail) {
          setTestEmailTarget(cmsData.draft.emailNotifications.adminEmail);
        }
      }
    } catch (err) {
      const authExpired = Boolean((err as { authExpired?: boolean })?.authExpired);
      const message = err instanceof Error ? err.message : 'Unable to load dashboard data.';
      if (authExpired) {
        setAdminSession(null, null);
        setAuthError(message);
        cmsInitializedRef.current = false;
      } else {
        setLoadError(message);
      }
    } finally {
      setLoadingData(false);
    }
  }, [adminToken, setAdminSession]);

  useEffect(() => {
    void loadAllAdminData();
  }, [loadAllAdminData]);

  const handleAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setLoggingIn(true);
    try {
      const endpoint = authStatus?.setupRequired ? '/api/admin/auth/claim' : '/api/admin/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed');
        return;
      }
      cmsInitializedRef.current = false;
      setAdminSession(data.token, data.email);
      setLoginPassword('');
      showToast('Administrator session active');
    } catch {
      setAuthError('Network error while contacting authentication server.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    if (adminToken) {
      await fetch('/api/admin/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => {});
    }
    cmsInitializedRef.current = false;
    setSelectedOrder(null);
    setSelectedCustomerDetail(null);
    setAdminSession(null, null);
    showToast('Administrator signed out');
  };

  const handleUpdateOrder = async (
    orderId: number,
    patch: {
      orderStatus?: OrderStatus;
      codStatus?: CodPaymentStatus;
      trackingNumber?: string;
      courierName?: string;
    }
  ) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify(patch),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data.error || 'Failed to update order');
      return;
    }
    const updated = data as Order;
    setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
    if (selectedOrder?.id === orderId) setSelectedOrder(updated);
    showToast(`Order ${updated.orderNumber} updated`);
    void loadAllAdminData();
  };

  const handleDeleteOrder = async (order: Order) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/orders/${order.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data.error || 'Failed to delete order');
      return;
    }
    if (selectedOrder?.id === order.id) setSelectedOrder(null);
    showToast(`Order ${order.orderNumber} deleted`);
    await loadAllAdminData();
  };

  const handleViewCustomer = async (customerId: number) => {
    if (!adminToken) return;
    setLoadingCustomerDetail(true);
    setSelectedCustomerDetail(null);
    try {
      const res = await fetch(`/api/admin/customers/${customerId}`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data.error || 'Unable to load customer details');
        return;
      }
      setSelectedCustomerDetail(data as CustomerDetailPayload);
    } finally {
      setLoadingCustomerDetail(false);
    }
  };

  const handleDeleteCustomer = async (customerId: number, email: string) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/customers/${customerId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data.error || 'Unable to delete customer');
      return;
    }
    if (selectedCustomerDetail?.customer.id === customerId) setSelectedCustomerDetail(null);
    showToast(`Customer ${email} removed`);
    await loadAllAdminData();
  };

  const executeConfirm = async () => {
    if (!confirmState) return;
    setConfirmBusy(true);
    try {
      await confirmState.action();
      setConfirmState(null);
    } finally {
      setConfirmBusy(false);
    }
  };

  const openProductEditor = (p?: Product) => {
    if (p) {
      setEditingProduct(p);
      setProdSizesText(p.sizes.join(', '));
      setProdColorsText(p.colors.map((c) => `${c.name}:${c.hex}`).join(', '));
      setProdImages(p.images);
    } else {
      setEditingProduct({
        name: '',
        sku: `ZEV-${Date.now().toString().slice(-4)}`,
        description: '',
        category: 'Oversized T-Shirts',
        gender: 'Unisex',
        collectionSlug: 'signature-monolith',
        price: 2499,
        discountPrice: null,
        stock: 25,
        isNewArrival: true,
        isBestSeller: false,
        isFeatured: false,
        isVisible: true,
        fabricDetails: '100% Heavyweight Organic Cotton',
      });
      setProdSizesText('S, M, L, XL');
      setProdColorsText('Deep Black:#101010, Warm Ivory:#F5F1E8');
      setProdImages(['/src/assets/images/product_oversized_tee_1796292886127.jpg']);
    }
  };

  const uploadSingleImage = async (file: File): Promise<string | null> => {
    if (!adminToken) return null;
    const dataUrl = await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
    if (!dataUrl) {
      showToast('Could not read selected file');
      return null;
    }
    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ filename: file.name, dataUrl }),
    });
    const data = await res.json();
    if (res.ok && data.url) {
      showToast(`Uploaded ${file.name}`);
      return data.url as string;
    }
    showToast(data.error || 'Upload failed');
    return null;
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct || !adminToken) return;

    const sizes = prodSizesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const colors = prodColorsText
      .split(',')
      .map((part) => {
        const [name, hex] = part.split(':').map((x) => x.trim());
        return name ? { name, hex: hex || '#101010' } : null;
      })
      .filter(Boolean);
    const images = prodImages.map((u) => u.trim()).filter(Boolean);

    const payload = { ...editingProduct, sizes, colors, images };
    const isEdit = Boolean(editingProduct.id);
    const url = isEdit ? `/api/admin/products/${editingProduct.id}` : '/api/admin/products';

    const res = await fetch(url, {
      method: isEdit ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Unable to save product');
      return;
    }
    setEditingProduct(null);
    showToast(isEdit ? 'Product updated' : 'Product published');
    await loadAllAdminData();
    await refreshProductsCache();
  };

  const handleQuickStockChange = async (product: Product, delta: number) => {
    if (!adminToken) return;
    const nextStock = Math.max(0, product.stock + delta);
    const res = await fetch(`/api/admin/products/${product.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ stock: nextStock }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, stock: nextStock } : p)));
      await refreshProductsCache();
      showToast(`${product.sku} stock updated to ${nextStock}`);
    } else {
      showToast(data.error || 'Could not update stock');
    }
  };

  const handleToggleProductVisibility = async (product: Product) => {
    if (!adminToken) return;
    const nextVisible = !product.isVisible;
    const res = await fetch(`/api/admin/products/${product.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ isVisible: nextVisible }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, isVisible: nextVisible } : p)));
      await refreshProductsCache();
      showToast(nextVisible ? `${product.name} published live` : `${product.name} unpublished (hidden)`);
    } else {
      showToast(data.error || 'Could not update visibility');
    }
  };

  const handleDeleteProduct = async (id: number) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/products/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data.error || 'Unable to delete product');
      return;
    }
    showToast('Product deleted');
    await loadAllAdminData();
    await refreshProductsCache();
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    const res = await fetch('/api/admin/coupons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        code: newCouponCode,
        discountType: newCouponType,
        discountValue: newCouponVal,
        minOrderAmount: newCouponMin,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data.error || 'Failed to add coupon');
      return;
    }
    setNewCouponCode('');
    showToast('Coupon created');
    void loadAllAdminData();
  };

  const handleDeleteCoupon = async (coupon: Coupon) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/coupons/${coupon.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data.error || 'Failed to delete coupon');
      return;
    }
    showToast(`Coupon ${coupon.code} deleted`);
    void loadAllAdminData();
  };

  const handleSaveCms = async (mode: 'draft' | 'publish') => {
    if (!adminToken) return;
    setSavingCms(true);
    try {
      const res = await fetch(`/api/admin/site-settings?mode=${mode}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify(cmsDraft),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data.error || 'Failed to save website content');
        return;
      }
      if (mode === 'publish') {
        setPreviewDraftSettings(null);
        setHasDraftChanges(false);
        await refreshSiteSettings();
        showToast('Live website content published');
      } else {
        setHasDraftChanges(true);
        showToast('Homepage draft saved');
      }
    } finally {
      setSavingCms(false);
    }
  };

  const handleLivePreview = () => {
    setPreviewDraftSettings(cmsDraft);
    showToast('Previewing draft homepage');
    navigate('/');
  };

  const handleSendTestEmail = async () => {
    if (!adminToken) return;
    setSendingTestEmail(true);
    setTestEmailStatus(null);
    try {
      const res = await fetch('/api/admin/notifications/test-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ to: testEmailTarget }),
      });
      const data = await res.json();
      if (data.providerStatus) setProviderStatus(data.providerStatus);
      setTestEmailStatus({
        ok: Boolean(data.ok),
        message: data.ok
          ? `Test email dispatched via ${data.provider} to ${testEmailTarget}.`
          : data.error || `Recorded in logs (${data.statusLabel}). Configure RESEND_API_KEY or SMTP_* for live inbox delivery.`,
      });
      void loadAllAdminData();
    } finally {
      setSendingTestEmail(false);
    }
  };

  const handleRunSql = async (queryOverride?: string) => {
    if (!adminToken) return;
    const queryToRun = (queryOverride ?? sqlInput).trim();
    if (!queryToRun) return;
    setSqlRunning(true);
    setSqlError(null);
    try {
      const res = await fetch('/api/admin/database/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ sql: queryToRun }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSqlError(data.error || 'SQL execution failed');
        setSqlResult(null);
        return;
      }
      setSqlResult(data);
      if (data.mode === 'write') {
        void loadAllAdminData();
        void refreshProductsCache();
      }
    } catch {
      setSqlError('Network error while executing SQL query.');
    } finally {
      setSqlRunning(false);
    }
  };

  const handleSyncSupabase = async () => {
    if (!adminToken) return;
    setSyncingSupabase(true);
    setSyncResults(null);
    try {
      const res = await fetch('/api/admin/database/sync-supabase', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = await res.json();
      setSyncResults(data);
      showToast(data.ok ? 'Synced to Supabase' : 'Supabase sync needs attention');
    } finally {
      setSyncingSupabase(false);
    }
  };

  if (!adminToken) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 lg:py-24">
        <div className="bg-[#FFFFFF] border border-[#101010]/15 p-8 sm:p-10 space-y-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#B49A68]">
              <Lock className="w-4 h-4" />
              <span>ZEVRN Command Center</span>
            </div>
            <h1 className="font-display text-3xl text-[#101010]">
              {authStatus?.setupRequired ? 'Claim Administrator Access' : 'Administrator Sign In'}
            </h1>
            <p className="text-xs text-[#292929]/75 leading-relaxed">
              {authStatus?.setupRequired
                ? 'First-run security setup: Set your administrator password (min 8 chars) to lock and protect the ZEVRN dashboard.'
                : 'Enter your administrator credentials to manage products, COD orders, notifications, and live website content.'}
            </p>
          </div>

          {authError && <div className="bg-[#101010] text-[#F5F1E8] p-3 text-xs">{authError}</div>}

          <form onSubmit={handleAdminAuth} className="space-y-4">
            <div>
              <label className="block text-xs uppercase tracking-wider mb-1">Admin Email</label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full border border-[#101010]/20 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider mb-1">
                {authStatus?.setupRequired ? 'Create Admin Password (min 8 chars)' : 'Admin Password / Passcode'}
              </label>
              <div className="relative">
                <input
                  type={showAdminPassword ? 'text' : 'password'}
                  required
                  minLength={authStatus?.setupRequired ? 8 : 1}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full border border-[#101010]/20 pl-3.5 pr-11 py-2.5 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowAdminPassword((v) => !v)}
                  aria-label={showAdminPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#292929]/65 hover:text-[#101010] cursor-pointer"
                >
                  {showAdminPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3.5 bg-[#101010] text-[#F5F1E8] hover:bg-[#292929] text-xs font-semibold tracking-[0.16em] uppercase cursor-pointer disabled:opacity-60"
            >
              {loggingIn
                ? 'Verifying...'
                : authStatus?.setupRequired
                ? 'Claim Admin Account'
                : 'Enter Dashboard'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const normalizedOrderSearch = orderSearch.trim().toLowerCase();
  const filteredOrders = orders.filter((o) => {
    if (orderFilter !== 'All' && o.orderStatus !== orderFilter) return false;
    if (!normalizedOrderSearch) return true;
    return [o.orderNumber, o.customerName, o.customerEmail, o.customerPhone, o.city, o.pinCode]
      .join(' ')
      .toLowerCase()
      .includes(normalizedOrderSearch);
  });

  const normalizedProdSearch = productSearch.trim().toLowerCase();
  const filteredProducts = products.filter((p) => {
    if (productStockFilter === 'low' && !(p.stock > 0 && p.stock <= 5)) return false;
    if (productStockFilter === 'out' && p.stock > 0) return false;
    if (productCategoryFilter !== 'All' && p.category !== productCategoryFilter) return false;
    if (!normalizedProdSearch) return true;
    return [p.name, p.sku, p.category, p.collectionSlug, p.description]
      .join(' ')
      .toLowerCase()
      .includes(normalizedProdSearch);
  });

  const normalizedCustomerSearch = customerSearch.trim().toLowerCase();
  const filteredCustomers = customers.filter((c) => {
    if (!normalizedCustomerSearch) return true;
    return [c.name, c.email, c.phone].join(' ').toLowerCase().includes(normalizedCustomerSearch);
  });

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const lowStockList =
    overview?.lowStockProducts || products.filter((p) => p.stock <= 5).sort((a, b) => a.stock - b.stock).slice(0, 8);

  return (
    <div className="min-h-[85vh] bg-[#F5F1E8] text-[#101010]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar */}
        <aside className="lg:col-span-3 bg-[#FFFFFF] border border-[#101010]/10 p-5 space-y-5 lg:sticky lg:top-24">
          <div className="border-b border-[#101010]/10 pb-4 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#B49A68]">Admin Studio</p>
              <p className="font-display text-2xl mt-0.5">ZEVRN Operations</p>
              <p className="text-xs text-[#292929]/70 truncate mt-1">{adminEmail}</p>
            </div>
            <button
              type="button"
              onClick={() => void loadAllAdminData()}
              disabled={loadingData}
              title="Refresh Dashboard"
              className="p-2 border border-[#101010]/15 hover:bg-[#F5F1E8] cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
            {[
              { id: 'overview', label: 'Overview & Analytics', icon: LayoutDashboard },
              { id: 'orders', label: `Orders & COD (${orders.length})`, icon: ShoppingBag },
              { id: 'products', label: `Products (${products.length})`, icon: Package },
              { id: 'coupons', label: `Coupons (${coupons.length})`, icon: Tag },
              { id: 'customers', label: `Customers (${customers.length})`, icon: Users },
              {
                id: 'notifications',
                label: `Alerts & Emails${unreadCount > 0 ? ` (${unreadCount})` : ''}`,
                icon: Bell,
              },
              { id: 'cms', label: 'Website CMS Editor', icon: Edit3 },
              { id: 'database', label: 'Database & SQL Editor', icon: Database },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id as AdminTab)}
                  className={`shrink-0 lg:w-full flex items-center gap-3 px-3.5 py-2.5 text-xs font-medium tracking-wide text-left transition-colors cursor-pointer ${
                    tab === item.id
                      ? 'bg-[#101010] text-[#F5F1E8]'
                      : 'text-[#292929] hover:bg-[#F5F1E8]'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${tab === item.id ? 'text-[#B49A68]' : ''}`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => void handleLogout()}
            className="w-full flex items-center justify-center gap-2 py-2.5 border border-[#101010]/20 text-xs uppercase tracking-wider hover:bg-[#101010] hover:text-[#F5F1E8] transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </aside>

        {/* Main Viewport */}
        <main className="lg:col-span-9 space-y-8">
          {loadError && (
            <div className="bg-red-50 border border-red-300 text-red-900 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <span>{loadError}</span>
              <button
                type="button"
                onClick={() => void loadAllAdminData()}
                className="px-3 py-1.5 bg-red-800 text-white uppercase tracking-wider font-semibold cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {loadingData && !overview && (
            <div className="bg-[#FFFFFF] border border-[#101010]/10 p-12 text-center text-sm text-[#292929]/75 flex items-center justify-center gap-3">
              <RefreshCw className="w-4 h-4 animate-spin text-[#B49A68]" />
              <span>Loading ZEVRN command center data...</span>
            </div>
          )}

          {/* TAB: OVERVIEW */}
          {tab === 'overview' && overview && (
            <div className="space-y-8">
              <div className="bg-[#FFFFFF] border border-[#101010]/10 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <Database className="w-4 h-4 text-[#B49A68]" />
                  <span>
                    Active Store:{' '}
                    <strong className="font-mono uppercase">
                      {overview.databaseMode === 'supabase' ? 'Supabase PostgreSQL' : 'Local SQLite'}
                    </strong>
                  </span>
                </div>
                {overview.supabaseMessage && (
                  <span className="text-[#292929]/70 text-[11px]">{overview.supabaseMessage}</span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
                {[
                  { label: 'Total Revenue', val: `₹${(overview.metrics.totalRevenue || 0).toLocaleString('en-IN')}` },
                  { label: 'Total Orders', val: overview.metrics.totalOrders || 0 },
                  { label: 'Total Products', val: overview.metrics.totalProducts ?? products.length },
                  { label: 'Total Customers', val: overview.metrics.totalCustomers || 0 },
                  { label: 'New Orders', val: overview.metrics.newOrders || 0 },
                  { label: 'Pending Orders', val: overview.metrics.pendingOrders || 0 },
                  { label: 'Completed Orders', val: overview.metrics.completedOrders ?? overview.metrics.deliveredOrders ?? 0 },
                  { label: 'COD Pending', val: `₹${(overview.metrics.codPendingAmount || 0).toLocaleString('en-IN')}` },
                  { label: 'COD Collected', val: `₹${(overview.metrics.codCollectedAmount || 0).toLocaleString('en-IN')}` },
                  { label: 'Low Stock (≤5)', val: overview.metrics.lowStockCount || 0 },
                ].map((m) => (
                  <div key={m.label} className="bg-[#FFFFFF] border border-[#101010]/10 p-4">
                    <p className="text-[10px] uppercase tracking-[0.14em] text-[#292929]/70">{m.label}</p>
                    <p className="font-mono text-xl font-semibold text-[#101010] tabular-nums mt-2">
                      {m.val}
                    </p>
                  </div>
                ))}
              </div>

              {/* Low-Stock Alerts */}
              {lowStockList.length > 0 && (
                <div className="bg-[#FFFFFF] border border-amber-300/70 p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-display text-2xl flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-amber-700" />
                      Low-Stock Products ({overview.metrics.lowStockCount || lowStockList.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setProductStockFilter('low');
                        setTab('products');
                      }}
                      className="text-xs underline cursor-pointer"
                    >
                      View Inventory
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {lowStockList.map((p) => (
                      <div key={p.id} className="border border-[#101010]/10 p-3 flex items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-12 bg-[#EBE5D8] shrink-0 overflow-hidden">
                            <EditorialImage src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold truncate">{p.name}</p>
                            <p className="font-mono text-[11px] text-amber-800">
                              {p.sku} · {p.stock <= 0 ? 'OUT OF STOCK' : `${p.stock} left`}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => void handleQuickStockChange(p, 5)}
                            className="px-2.5 py-1 border border-[#101010]/20 hover:bg-[#101010] hover:text-[#F5F1E8] font-mono cursor-pointer"
                          >
                            +5
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              openProductEditor(p);
                              setTab('products');
                            }}
                            className="underline cursor-pointer"
                          >
                            Edit
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Sales Analytics Status Breakdown */}
              <div className="bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-4">
                <h2 className="font-display text-2xl">Order Pipeline Breakdown</h2>
                {overview.metrics.totalOrders === 0 ? (
                  <p className="text-sm text-[#292929]/70">No orders placed yet. Orders will appear here live.</p>
                ) : (
                  <div className="space-y-2.5">
                    {Object.entries(overview.statusBreakdown).map(([status, count]) => (
                      <div key={status} className="flex items-center gap-4 text-xs">
                        <span className="w-36 shrink-0 font-medium">{status}</span>
                        <div className="flex-1 h-2 bg-[#F5F1E8]">
                          <div
                            className="h-full bg-[#101010]"
                            style={{
                              width: `${Math.min(100, (count / Math.max(1, overview.metrics.totalOrders)) * 100)}%`,
                            }}
                          />
                        </div>
                        <span className="font-mono tabular-nums w-8 text-right">{count}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Orders */}
              <div className="bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-4 overflow-x-auto">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl">Recent COD Orders</h2>
                  <button type="button" onClick={() => setTab('orders')} className="text-xs underline cursor-pointer">
                    Manage All Orders
                  </button>
                </div>
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-[#101010]/15 uppercase text-[#292929]/65">
                    <tr>
                      <th className="py-2.5 pr-4">Order ID</th>
                      <th className="py-2.5 px-4">Customer</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4">COD</th>
                      <th className="py-2.5 px-4 text-right">Amount</th>
                      <th className="py-2.5 pl-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#101010]/10">
                    {overview.recentOrders.map((o) => (
                      <tr key={o.id}>
                        <td className="py-3 pr-4 font-mono font-semibold">{o.orderNumber}</td>
                        <td className="py-3 px-4">{o.customerName}</td>
                        <td className="py-3 px-4">{o.orderStatus}</td>
                        <td className="py-3 px-4">{o.codStatus}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          ₹{o.totalAmount.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 pl-4 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(o)}
                            className="underline hover:text-[#B49A68] cursor-pointer"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                    {overview.recentOrders.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-[#292929]/60">
                          No orders recorded yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: ORDERS */}
          {tab === 'orders' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 bg-[#FFFFFF] border border-[#101010]/10 p-5">
                <h2 className="font-display text-2xl">Order & COD Fulfillment</h2>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#292929]/50" />
                    <input
                      type="text"
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder="Search order ID, name, phone, city..."
                      className="border border-[#101010]/20 pl-8 pr-3 py-2 text-xs w-64"
                    />
                  </div>
                  <select
                    value={orderFilter}
                    onChange={(e) => setOrderFilter(e.target.value)}
                    className="border border-[#101010]/20 px-3 py-2 text-xs"
                  >
                    <option value="All">All Statuses</option>
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="bg-[#FFFFFF] border border-[#101010]/10 p-10 text-center text-sm text-[#292929]/70">
                  No orders match your current search or status filter.
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredOrders.map((o) => (
                    <div key={o.id} className="bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#101010]/10 pb-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-3">
                            <p className="font-mono text-base font-semibold">{o.orderNumber}</p>
                            <button
                              type="button"
                              onClick={() => setSelectedOrder(o)}
                              className="text-[11px] uppercase tracking-wider underline text-[#B49A68] hover:text-[#101010] cursor-pointer"
                            >
                              View Details
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmState({
                                  title: `Delete Order ${o.orderNumber}?`,
                                  description: `This permanently removes order ${o.orderNumber} for ${o.customerName} (₹${o.totalAmount.toLocaleString('en-IN')}).`,
                                  confirmLabel: 'Delete Order',
                                  action: () => handleDeleteOrder(o),
                                })
                              }
                              className="text-[11px] uppercase tracking-wider underline text-red-700 cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                          <p className="text-xs text-[#292929]/75 mt-1">
                            {o.customerName} · {o.customerPhone} · {o.customerEmail}
                          </p>
                          <p className="text-xs text-[#292929]/75 mt-0.5">
                            {o.addressLine}, {o.city}, {o.state} — {o.pinCode}
                          </p>
                        </div>
                        <div className="text-right font-mono tabular-nums">
                          <p className="text-lg font-semibold">₹{o.totalAmount.toLocaleString('en-IN')}</p>
                          <p className="text-[11px] text-[#B49A68]">Cash on Delivery</p>
                        </div>
                      </div>

                      <div className="text-xs space-y-1">
                        {o.items.map((item, idx) => (
                          <div key={idx} className="flex justify-between">
                            <span>
                              {item.name} ({item.size} / {item.color}) × {item.quantity}
                            </span>
                            <span className="font-mono">₹{(item.price * item.quantity).toLocaleString('en-IN')}</span>
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-3 border-t border-[#101010]/10">
                        <div>
                          <label className="block text-[10px] uppercase tracking-wider mb-1">Order Status</label>
                          <select
                            value={o.orderStatus}
                            onChange={(e) =>
                              void handleUpdateOrder(o.id, { orderStatus: e.target.value as OrderStatus })
                            }
                            className="w-full border border-[#101010]/20 px-2.5 py-2 text-xs bg-[#F5F1E8]"
                          >
                            {ORDER_STATUSES.map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] uppercase tracking-wider mb-1">COD Payment</label>
                          <select
                            value={o.codStatus}
                            onChange={(e) =>
                              void handleUpdateOrder(o.id, { codStatus: e.target.value as CodPaymentStatus })
                            }
                            className="w-full border border-[#101010]/20 px-2.5 py-2 text-xs bg-[#F5F1E8]"
                          >
                            {COD_STATUSES.map((c) => (
                              <option key={c} value={c}>{c}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] uppercase tracking-wider mb-1">Courier Name</label>
                          <input
                            type="text"
                            defaultValue={o.courierName || ''}
                            onBlur={(e) => {
                              if (e.target.value !== (o.courierName || '')) {
                                void handleUpdateOrder(o.id, { courierName: e.target.value });
                              }
                            }}
                            placeholder="BlueDart / Delhivery"
                            className="w-full border border-[#101010]/20 px-2.5 py-2 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] uppercase tracking-wider mb-1">Tracking Number</label>
                          <input
                            type="text"
                            defaultValue={o.trackingNumber || ''}
                            onBlur={(e) => {
                              if (e.target.value !== (o.trackingNumber || '')) {
                                void handleUpdateOrder(o.id, { trackingNumber: e.target.value });
                              }
                            }}
                            placeholder="AWB Tracking ID"
                            className="w-full border border-[#101010]/20 px-2.5 py-2 text-xs font-mono"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: PRODUCTS */}
          {tab === 'products' && (
            <div className="space-y-6">
              <div className="bg-[#FFFFFF] border border-[#101010]/10 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl">Product Catalog & Inventory</h2>
                    <p className="text-xs text-[#292929]/70 mt-0.5">
                      Manage multi-angle product galleries, pricing, visibility, and quick stock adjustments.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openProductEditor()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#101010] text-[#F5F1E8] text-xs font-semibold uppercase tracking-wider cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#B49A68]" />
                    <span>Add Product</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#101010]/10">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#292929]/50" />
                    <input
                      type="text"
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="Search product name, SKU, or collection..."
                      className="w-full border border-[#101010]/20 pl-8 pr-3 py-2 text-xs"
                    />
                  </div>
                  <select
                    value={productCategoryFilter}
                    onChange={(e) => setProductCategoryFilter(e.target.value)}
                    className="border border-[#101010]/20 px-3 py-2 text-xs"
                  >
                    <option value="All">All Categories</option>
                    {ADMIN_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                  <div className="flex border border-[#101010]/15 text-xs">
                    {[
                      { id: 'all', label: `All (${products.length})` },
                      { id: 'low', label: `Low (${products.filter((p) => p.stock > 0 && p.stock <= 5).length})` },
                      { id: 'out', label: `Out (${products.filter((p) => p.stock <= 0).length})` },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setProductStockFilter(f.id as 'all' | 'low' | 'out')}
                        className={`px-3 py-2 cursor-pointer ${
                          productStockFilter === f.id ? 'bg-[#101010] text-[#F5F1E8]' : 'bg-[#FFFFFF]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {editingProduct && (
                <AdminProductEditor
                  editingProduct={editingProduct}
                  setEditingProduct={setEditingProduct}
                  prodSizesText={prodSizesText}
                  setProdSizesText={setProdSizesText}
                  prodColorsText={prodColorsText}
                  setProdColorsText={setProdColorsText}
                  prodImages={prodImages}
                  setProdImages={setProdImages}
                  onUploadSingle={uploadSingleImage}
                  onSave={handleSaveProduct}
                />
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredProducts.map((p) => (
                  <div
                    key={p.id}
                    className={`bg-[#FFFFFF] border p-4 flex gap-4 ${
                      p.isVisible ? 'border-[#101010]/10' : 'border-[#101010]/20 bg-[#F5F1E8]/60 opacity-85'
                    }`}
                  >
                    <div className="w-20 h-26 bg-[#EBE5D8] shrink-0 overflow-hidden relative">
                      <EditorialImage src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
                      <span className="absolute bottom-1 right-1 px-1.5 py-0.5 text-[9px] font-mono bg-[#101010]/85 text-[#F5F1E8]">
                        {p.images.length} img
                      </span>
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[11px] font-mono text-[#292929]/60 truncate">
                            {p.sku} · {p.category}
                          </p>
                          <span
                            className={`text-[9px] font-mono uppercase px-1.5 py-0.5 border shrink-0 ${
                              p.isVisible
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-[#101010] text-[#F5F1E8] border-[#101010]'
                            }`}
                          >
                            {p.isVisible ? 'Live' : 'Hidden'}
                          </span>
                        </div>
                        <p className="font-semibold text-sm text-[#101010] truncate mt-0.5">{p.name}</p>
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                          <span className="text-xs font-mono font-semibold">
                            ₹{(p.discountPrice ?? p.price).toLocaleString('en-IN')}
                          </span>
                          {p.discountPrice && (
                            <span className="text-[11px] font-mono line-through text-[#292929]/50">
                              ₹{p.price.toLocaleString('en-IN')}
                            </span>
                          )}
                          {p.stock <= 5 && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase px-1.5 py-0.5 bg-amber-50 text-amber-800 border border-amber-200">
                              <AlertTriangle className="w-2.5 h-2.5" />
                              {p.stock <= 0 ? 'Out of Stock' : 'Low Stock'}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] text-[#292929]/70">Stock:</span>
                          <button
                            type="button"
                            onClick={() => void handleQuickStockChange(p, -1)}
                            className="w-6 h-6 border border-[#101010]/20 hover:bg-[#F5F1E8] font-mono cursor-pointer"
                          >
                            -
                          </button>
                          <span className="font-mono w-7 text-center">{p.stock}</span>
                          <button
                            type="button"
                            onClick={() => void handleQuickStockChange(p, 1)}
                            className="w-6 h-6 border border-[#101010]/20 hover:bg-[#F5F1E8] font-mono cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => void handleToggleProductVisibility(p)}
                            className="underline cursor-pointer"
                          >
                            {p.isVisible ? 'Hide' : 'Publish'}
                          </button>
                          <button
                            type="button"
                            onClick={() => openProductEditor(p)}
                            className="underline cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                title: `Delete "${p.name}"?`,
                                description: `SKU ${p.sku} will be permanently removed from the live storefront catalog.`,
                                confirmLabel: 'Delete Product',
                                action: () => handleDeleteProduct(p.id),
                              })
                            }
                            className="text-red-700 underline cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                {filteredProducts.length === 0 && (
                  <div className="md:col-span-2 bg-[#FFFFFF] border border-[#101010]/10 p-10 text-center text-sm text-[#292929]/70">
                    No products match your search or filters.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB: COUPONS */}
          {tab === 'coupons' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <form
                onSubmit={handleCreateCoupon}
                className="lg:col-span-5 bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-4 self-start"
              >
                <h2 className="font-display text-2xl">Create Discount Coupon</h2>
                <input
                  type="text"
                  required
                  value={newCouponCode}
                  onChange={(e) => setNewCouponCode(e.target.value)}
                  placeholder="Code (e.g. ZEVRN20)"
                  className="w-full border border-[#101010]/20 px-3 py-2 text-sm font-mono uppercase"
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={newCouponType}
                    onChange={(e) => setNewCouponType(e.target.value as 'percentage' | 'flat')}
                    className="border border-[#101010]/20 px-3 py-2 text-sm"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="flat">Flat Amount (₹)</option>
                  </select>
                  <input
                    type="number"
                    required
                    value={newCouponVal}
                    onChange={(e) => setNewCouponVal(Number(e.target.value))}
                    placeholder="Value"
                    className="border border-[#101010]/20 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <input
                  type="number"
                  value={newCouponMin}
                  onChange={(e) => setNewCouponMin(Number(e.target.value))}
                  placeholder="Min Order Amount (₹)"
                  className="w-full border border-[#101010]/20 px-3 py-2 text-sm font-mono"
                />
                <button
                  type="submit"
                  className="w-full py-3 bg-[#101010] text-[#F5F1E8] text-xs font-semibold uppercase tracking-[0.14em] cursor-pointer"
                >
                  Create Coupon
                </button>
              </form>

              <div className="lg:col-span-7 space-y-3">
                {coupons.map((c) => (
                  <div
                    key={c.id}
                    className="bg-[#FFFFFF] border border-[#101010]/10 p-4 flex items-center justify-between"
                  >
                    <div>
                      <p className="font-mono font-semibold text-base">{c.code}</p>
                      <p className="text-xs text-[#292929]/75">
                        {c.discountType === 'percentage' ? `${c.discountValue}% off` : `₹${c.discountValue} off`} · Min ₹
                        {c.minOrderAmount.toLocaleString('en-IN')}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/admin/coupons/${c.id}`, {
                            method: 'PATCH',
                            headers: {
                              'Content-Type': 'application/json',
                              Authorization: `Bearer ${adminToken}`,
                            },
                            body: JSON.stringify({ isActive: !c.isActive }),
                          });
                          void loadAllAdminData();
                        }}
                        className={`px-3 py-1 border cursor-pointer ${
                          c.isActive ? 'bg-[#101010] text-[#F5F1E8]' : 'text-[#292929]'
                        }`}
                      >
                        {c.isActive ? 'Active' : 'Paused'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmState({
                            title: `Delete Coupon ${c.code}?`,
                            description: 'Customers will no longer be able to apply this discount code at checkout.',
                            confirmLabel: 'Delete Coupon',
                            action: () => handleDeleteCoupon(c),
                          })
                        }
                        className="text-red-700 p-1 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: CUSTOMERS & MESSAGES */}
          {tab === 'customers' && (
            <div className="space-y-8">
              <div className="bg-[#FFFFFF] border border-[#101010]/10 p-6 overflow-x-auto space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <h2 className="font-display text-2xl">Registered Clients ({customers.length})</h2>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#292929]/50" />
                    <input
                      type="text"
                      value={customerSearch}
                      onChange={(e) => setCustomerSearch(e.target.value)}
                      placeholder="Search name, email, phone..."
                      className="border border-[#101010]/20 pl-8 pr-3 py-2 text-xs w-60"
                    />
                  </div>
                </div>
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-[#101010]/15 uppercase text-[#292929]/70">
                    <tr>
                      <th className="py-2 pr-4">Name</th>
                      <th className="py-2 px-4">Email</th>
                      <th className="py-2 px-4">Phone</th>
                      <th className="py-2 px-4">Status</th>
                      <th className="py-2 px-4">Orders</th>
                      <th className="py-2 px-4 text-right">Total Value</th>
                      <th className="py-2 pl-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#101010]/10">
                    {filteredCustomers.map((c) => (
                      <tr key={c.id}>
                        <td className="py-2.5 pr-4 font-medium">{c.name}</td>
                        <td className="py-2.5 px-4">{c.email}</td>
                        <td className="py-2.5 px-4 font-mono">{c.phone || '—'}</td>
                        <td className="py-2.5 px-4">
                          <span
                            className={`text-[10px] font-mono uppercase px-1.5 py-0.5 border ${
                              c.email_verified
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-[#F5F1E8] text-[#292929]/70 border-[#101010]/15'
                            }`}
                          >
                            {c.email_verified ? 'Verified' : 'Unverified'}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 font-mono">{c.order_count}</td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                          ₹{Number(c.total_spent).toLocaleString('en-IN')}
                        </td>
                        <td className="py-2.5 pl-4 text-right whitespace-nowrap space-x-3">
                          <button
                            type="button"
                            onClick={() => void handleViewCustomer(c.id)}
                            className="underline hover:text-[#B49A68] cursor-pointer"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                title: `Delete Account?`,
                                description: `Permanently delete client account "${c.name}" (${c.email}). Existing order records remain preserved.`,
                                confirmLabel: 'Delete Account',
                                action: () => handleDeleteCustomer(c.id, c.email),
                              })
                            }
                            className="underline text-red-700 cursor-pointer"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                    {filteredCustomers.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-6 text-center text-[#292929]/60">
                          No matching customers found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-4">
                <h2 className="font-display text-2xl flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-[#B49A68]" /> Contact Form Inquiries ({messages.length})
                </h2>
                {messages.length === 0 ? (
                  <p className="text-sm text-[#292929]/70">No contact inquiries yet.</p>
                ) : (
                  messages.map((m) => (
                    <div key={m.id} className="border border-[#101010]/10 p-4 space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="font-semibold text-sm">{m.subject}</span>
                        <select
                          value={m.status}
                          onChange={async (e) => {
                            await fetch(`/api/admin/messages/${m.id}`, {
                              method: 'PATCH',
                              headers: {
                                'Content-Type': 'application/json',
                                Authorization: `Bearer ${adminToken}`,
                              },
                              body: JSON.stringify({ status: e.target.value }),
                            });
                            void loadAllAdminData();
                          }}
                          className="border border-[#101010]/20 px-2 py-1"
                        >
                          <option value="New">New</option>
                          <option value="In Review">In Review</option>
                          <option value="Resolved">Resolved</option>
                        </select>
                      </div>
                      <p className="text-[#292929]/75">
                        From: {m.name} ({m.email} {m.phone && `· ${m.phone}`})
                      </p>
                      <p className="text-sm text-[#101010]">{m.message}</p>
                    </div>
                  ))
                )}
              </div>

              <div className="bg-[#FFFFFF] border border-[#101010]/10 p-6">
                <h2 className="font-display text-2xl mb-3">Newsletter Subscribers ({subscribers.length})</h2>
                <div className="flex flex-wrap gap-2 text-xs font-mono">
                  {subscribers.map((s) => (
                    <span key={s.id} className="px-3 py-1 bg-[#F5F1E8] border border-[#101010]/10">
                      {s.email}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB: NOTIFICATIONS & EMAIL SETTINGS */}
          {tab === 'notifications' && (
            <div className="space-y-8">
              {/* Automated Order Email Service Configuration & Test */}
              <div className="bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#101010]/10 pb-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.16em] text-[#B49A68]">
                      Automated Transactional Dispatch
                    </p>
                    <h2 className="font-display text-2xl mt-0.5">Order Email Notification Settings</h2>
                    <p className="text-xs text-[#292929]/75 mt-1">
                      Automatically emails order confirmations to customers and itemized new-order alerts to admin.
                    </p>
                  </div>
                  <div
                    className={`text-xs font-mono px-3 py-2 border ${
                      providerStatus?.configured
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                        : 'border-[#101010]/15 bg-[#F5F1E8] text-[#101010]'
                    }`}
                  >
                    Provider:{' '}
                    <span className="font-semibold uppercase">
                      {providerStatus?.configured
                        ? `${providerStatus.provider} (Active)`
                        : providerStatus?.provider || 'Not Configured (Add RESEND_API_KEY or SMTP_*)'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block uppercase tracking-wider mb-1">Admin Notification Email</label>
                    <input
                      type="email"
                      value={cmsDraft.emailNotifications.adminEmail}
                      onChange={(e) =>
                        setCmsDraft({
                          ...cmsDraft,
                          emailNotifications: {
                            ...cmsDraft.emailNotifications,
                            adminEmail: e.target.value,
                          },
                        })
                      }
                      className="w-full border border-[#101010]/20 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="space-y-2 pt-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cmsDraft.emailNotifications.notifyAdminOnOrder}
                        onChange={(e) =>
                          setCmsDraft({
                            ...cmsDraft,
                            emailNotifications: {
                              ...cmsDraft.emailNotifications,
                              notifyAdminOnOrder: e.target.checked,
                            },
                          })
                        }
                      />
                      <span>Send admin order alert email when customer places order</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cmsDraft.emailNotifications.sendCustomerOrderConfirmation}
                        onChange={(e) =>
                          setCmsDraft({
                            ...cmsDraft,
                            emailNotifications: {
                              ...cmsDraft.emailNotifications,
                              sendCustomerOrderConfirmation: e.target.checked,
                            },
                          })
                        }
                      />
                      <span>Send itemized order confirmation email to customer</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cmsDraft.emailNotifications.sendStatusUpdates}
                        onChange={(e) =>
                          setCmsDraft({
                            ...cmsDraft,
                            emailNotifications: {
                              ...cmsDraft.emailNotifications,
                              sendStatusUpdates: e.target.checked,
                            },
                          })
                        }
                      />
                      <span>Email customer automatically when order status updates</span>
                    </label>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#101010]/10">
                  <button
                    type="button"
                    disabled={savingCms}
                    onClick={() => void handleSaveCms('publish')}
                    className="px-5 py-2.5 bg-[#101010] text-[#F5F1E8] text-xs font-semibold uppercase tracking-wider cursor-pointer"
                  >
                    Save Email Settings
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="email"
                      value={testEmailTarget}
                      onChange={(e) => setTestEmailTarget(e.target.value)}
                      placeholder="Recipient email"
                      className="border border-[#101010]/20 px-3 py-2 text-xs w-56"
                    />
                    <button
                      type="button"
                      disabled={sendingTestEmail}
                      onClick={() => void handleSendTestEmail()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#101010] hover:bg-[#101010] hover:text-[#F5F1E8] text-xs font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{sendingTestEmail ? 'Sending...' : 'Send Test Email'}</span>
                    </button>
                  </div>
                </div>

                {testEmailStatus && (
                  <div
                    className={`p-3 text-xs border ${
                      testEmailStatus.ok
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                        : 'bg-[#F5F1E8] border-[#B49A68] text-[#101010]'
                    }`}
                  >
                    {testEmailStatus.message}
                  </div>
                )}
              </div>

              <div className="bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl">Admin Order & Inquiry Alerts</h2>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch('/api/admin/notifications/read-all', {
                        method: 'POST',
                        headers: { Authorization: `Bearer ${adminToken}` },
                      });
                      void loadAllAdminData();
                    }}
                    className="inline-flex items-center gap-1.5 text-xs underline cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" /> Mark All Read
                  </button>
                </div>
                <div className="space-y-2.5">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-3.5 border text-xs flex justify-between gap-4 ${
                        n.isRead ? 'border-[#101010]/10 opacity-75' : 'border-[#B49A68] bg-[#F5F1E8]'
                      }`}
                    >
                      <div>
                        <p className="font-semibold text-sm">{n.title}</p>
                        <p className="text-[#292929] mt-0.5">{n.message}</p>
                      </div>
                      <span className="font-mono text-[11px] shrink-0">{n.createdAt.slice(0, 16)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-4">
                <h2 className="font-display text-2xl flex items-center gap-2">
                  <Mail className="w-5 h-5 text-[#B49A68]" /> Customer & Admin Email Dispatch Log
                </h2>
                <div className="space-y-2.5">
                  {emailLogs.map((log) => (
                    <div key={log.id} className="border border-[#101010]/10 p-3.5 text-xs space-y-1">
                      <div className="flex justify-between gap-3">
                        <span className="font-semibold">{log.subject}</span>
                        <span className="font-mono text-[#B49A68] shrink-0">{log.status}</span>
                      </div>
                      <p className="text-[#292929]/75">
                        To: {log.recipient} · Event: {log.eventType}
                      </p>
                      <p className="text-[#101010]">{log.bodyPreview}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB: WEBSITE CMS EDITOR */}
          {tab === 'cms' && (
            <AdminCmsEditor
              cmsDraft={cmsDraft}
              setCmsDraft={setCmsDraft}
              hasDraftChanges={hasDraftChanges}
              products={products}
              savingCms={savingCms}
              onSaveDraft={() => handleSaveCms('draft')}
              onPublish={() => handleSaveCms('publish')}
              onLivePreview={handleLivePreview}
              onUploadSingle={uploadSingleImage}
            />
          )}

          {/* TAB: DATABASE & SUPABASE SQL EDITOR */}
          {tab === 'database' && dbInfo && (
            <div className="space-y-6">
              <div className="bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.16em] text-[#B49A68]">Database Status</p>
                    <h2 className="font-display text-2xl mt-0.5">{dbInfo.engine}</h2>
                    {dbInfo.supabaseUrl && (
                      <p className="text-xs font-mono text-[#292929]/70 mt-1">{dbInfo.supabaseUrl}</p>
                    )}
                    {dbInfo.supabaseMessage && (
                      <p className="text-xs text-[#292929]/75 mt-1">{dbInfo.supabaseMessage}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className={`text-xs font-mono px-3 py-1.5 border ${
                        dbInfo.supabaseSchemaReady
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                          : 'border-[#101010]/20 bg-[#F5F1E8]'
                      }`}
                    >
                      Supabase:{' '}
                      {dbInfo.supabaseConfigured
                        ? dbInfo.supabaseSchemaReady
                          ? 'Connected & Schema Ready'
                          : dbInfo.supabaseHasServiceRole
                          ? 'Service Role Set (Run Schema SQL)'
                          : 'Publishable Key Only (Add Service Role Key)'
                        : 'Not Configured'}
                    </span>
                    {dbInfo.supabaseConfigured && (
                      <button
                        type="button"
                        disabled={syncingSupabase}
                        onClick={() => void handleSyncSupabase()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#101010] text-[#F5F1E8] hover:bg-[#292929] text-xs font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-60"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 text-[#B49A68] ${syncingSupabase ? 'animate-spin' : ''}`} />
                        <span>{syncingSupabase ? 'Syncing...' : 'Sync to Supabase'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {syncResults && (
                  <div
                    className={`p-4 border text-xs space-y-2 ${
                      syncResults.ok
                        ? 'border-emerald-700/30 bg-emerald-50 text-emerald-950'
                        : 'border-[#B49A68] bg-[#F5F1E8] text-[#101010]'
                    }`}
                  >
                    <p className="font-semibold">{syncResults.message}</p>
                    {syncResults.results.length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono">
                        {syncResults.results.map((r) => (
                          <div key={r.table} className="bg-[#FFFFFF] border border-[#101010]/10 p-2">
                            <span className="font-semibold">{r.table}:</span>{' '}
                            {r.error ? <span className="text-red-700">{r.error}</span> : `${r.synced} synced`}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                  {dbInfo.counts.map((item) => (
                    <button
                      key={item.table}
                      type="button"
                      onClick={() => {
                        const q = `SELECT * FROM ${item.table} LIMIT 50;`;
                        setSqlInput(q);
                        void handleRunSql(q);
                      }}
                      className="text-left border border-[#101010]/10 p-3 bg-[#F5F1E8]/50 hover:border-[#101010] transition-colors cursor-pointer"
                    >
                      <p className="text-[11px] font-mono text-[#292929]/75 truncate">{item.table}</p>
                      <p className="font-mono text-lg font-semibold tabular-nums mt-1">{item.rows} rows</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Interactive Live SQL Editor */}
              <div className="bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-[#B49A68]">Live Query Console</p>
                    <h3 className="font-display text-2xl">Interactive SQL Editor</h3>
                    <p className="text-xs text-[#292929]/75 mt-0.5">
                      Inspect tables, run SQL queries, or modify storefront records directly. Press Ctrl/Cmd + Enter to execute.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={sqlRunning}
                    onClick={() => void handleRunSql()}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#101010] text-[#F5F1E8] hover:bg-[#292929] text-xs font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-60"
                  >
                    <Play className="w-3.5 h-3.5 text-[#B49A68]" />
                    <span>{sqlRunning ? 'Running...' : 'Run SQL'}</span>
                  </button>
                </div>

                {/* Preset Snippets */}
                <div className="flex flex-wrap gap-2">
                  {[
                    {
                      label: 'Products',
                      sql: 'SELECT id, sku, name, category, price, discount_price, stock, is_visible FROM products ORDER BY id DESC;',
                    },
                    {
                      label: 'COD Orders',
                      sql: 'SELECT order_number, customer_name, customer_phone, total_amount, cod_status, order_status, created_at FROM orders ORDER BY id DESC;',
                    },
                    {
                      label: 'Customers',
                      sql: 'SELECT id, name, email, phone, created_at FROM users ORDER BY id DESC;',
                    },
                    {
                      label: 'Coupons',
                      sql: 'SELECT id, code, discount_type, discount_value, min_order_amount, is_active FROM coupons;',
                    },
                    {
                      label: 'Inquiries',
                      sql: 'SELECT id, name, email, subject, status, created_at FROM contact_messages ORDER BY id DESC;',
                    },
                    {
                      label: 'Tables List',
                      sql: "SELECT name, type FROM sqlite_master WHERE type IN ('table', 'index') ORDER BY type, name;",
                    },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setSqlInput(preset.sql);
                        void handleRunSql(preset.sql);
                      }}
                      className="px-3 py-1.5 border border-[#101010]/20 bg-[#F5F1E8] hover:bg-[#101010] hover:text-[#F5F1E8] text-[11px] font-mono transition-colors cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={5}
                  value={sqlInput}
                  onChange={(e) => setSqlInput(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                      e.preventDefault();
                      void handleRunSql();
                    }
                  }}
                  spellCheck={false}
                  className="w-full bg-[#101010] text-[#F5F1E8] p-4 text-xs font-mono leading-relaxed border border-[#101010] focus:outline-none focus:border-[#B49A68]"
                />

                {sqlError && (
                  <div className="bg-red-50 border border-red-300 text-red-900 p-3 text-xs font-mono">
                    {sqlError}
                  </div>
                )}

                {sqlResult && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between text-xs font-mono text-[#292929]/75">
                      <span>
                        {sqlResult.mode === 'read'
                          ? `${sqlResult.rowCount ?? 0} row(s) returned${sqlResult.truncated ? ' (showing first 250)' : ''}`
                          : `Query OK · ${sqlResult.changes ?? 0} row(s) affected`}
                      </span>
                      <span>{sqlResult.durationMs} ms</span>
                    </div>

                    {sqlResult.mode === 'read' && sqlResult.rows && sqlResult.columns && sqlResult.columns.length > 0 && (
                      <div className="overflow-x-auto border border-[#101010]/15 max-h-96">
                        <table className="w-full text-xs text-left font-mono">
                          <thead className="bg-[#101010] text-[#F5F1E8] sticky top-0">
                            <tr>
                              {sqlResult.columns.map((col) => (
                                <th key={col} className="px-3 py-2 font-medium whitespace-nowrap">
                                  {col}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#101010]/10 bg-[#FFFFFF]">
                            {sqlResult.rows.map((row, idx) => (
                              <tr key={idx} className="hover:bg-[#F5F1E8]/60">
                                {sqlResult.columns!.map((col) => {
                                  const val = row[col];
                                  const text =
                                    val === null || val === undefined
                                      ? 'NULL'
                                      : typeof val === 'object'
                                      ? JSON.stringify(val)
                                      : String(val);
                                  return (
                                    <td
                                      key={col}
                                      className="px-3 py-2 whitespace-nowrap max-w-[260px] truncate"
                                      title={text}
                                    >
                                      {text}
                                    </td>
                                  );
                                })}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Supabase PostgreSQL Schema Script */}
              <div className="bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="font-display text-2xl">Supabase PostgreSQL Schema Script</h3>
                    <p className="text-xs text-[#292929]/75 mt-1">
                      Paste this complete PostgreSQL schema into your Supabase SQL Editor and click Run to provision cloud tables.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {dbInfo.sqlEditorUrl && (
                      <a
                        href={dbInfo.sqlEditorUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#101010] text-[#101010] hover:bg-[#F5F1E8] text-xs font-semibold uppercase tracking-wider"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open Supabase SQL Editor</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard.writeText(dbInfo.schemaSql);
                        showToast('SQL schema copied to clipboard');
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#101010] text-[#F5F1E8] text-xs font-semibold uppercase tracking-wider cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5 text-[#B49A68]" />
                      <span>Copy SQL Schema</span>
                    </button>
                  </div>
                </div>

                <pre className="bg-[#101010] text-[#F5F1E8] p-4 text-xs font-mono overflow-x-auto max-h-96 leading-relaxed">
                  {dbInfo.schemaSql}
                </pre>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Order Details Modal */}
      <AdminOrderModal
        order={selectedOrder}
        orderStatuses={ORDER_STATUSES}
        codStatuses={COD_STATUSES}
        onClose={() => setSelectedOrder(null)}
        onUpdate={handleUpdateOrder}
        onRequestDelete={(order) =>
          setConfirmState({
            title: `Delete Order ${order.orderNumber}?`,
            description: `This permanently removes order ${order.orderNumber} for ${order.customerName} (₹${order.totalAmount.toLocaleString('en-IN')}).`,
            confirmLabel: 'Delete Order',
            action: () => handleDeleteOrder(order),
          })
        }
      />

      {/* Customer Profile & History Modal */}
      <AdminCustomerModal
        detail={selectedCustomerDetail}
        loading={loadingCustomerDetail}
        onClose={() => {
          setSelectedCustomerDetail(null);
          setLoadingCustomerDetail(false);
        }}
        onSelectOrder={(order) => {
          setSelectedCustomerDetail(null);
          setSelectedOrder(order);
        }}
        onRequestDelete={(customer) =>
          setConfirmState({
            title: `Delete Account?`,
            description: `Permanently delete client account "${customer.name}" (${customer.email}). Existing order records remain preserved.`,
            confirmLabel: 'Delete Account',
            action: () => handleDeleteCustomer(customer.id, customer.email),
          })
        }
      />

      {/* Destructive Action Confirmation Modal */}
      <AdminConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmLabel={confirmState?.confirmLabel || 'Delete'}
        busy={confirmBusy}
        onConfirm={() => void executeConfirm()}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
