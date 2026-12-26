import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_SITE_SETTINGS } from '../constants/defaultSettings.ts';
import type { CartItem, CustomerUser, Product, SiteSettings } from '../types/index.ts';

interface StoreContextValue {
  pathname: string;
  navigate: (to: string) => void;
  siteSettings: SiteSettings;
  previewDraftSettings: SiteSettings | null;
  setPreviewDraftSettings: (draft: SiteSettings | null) => void;
  refreshSiteSettings: () => Promise<void>;
  cart: CartItem[];
  addToCart: (item: CartItem, openDrawer?: boolean) => void;
  updateCartQty: (productId: number, size: string, color: string, quantity: number) => void;
  removeFromCart: (productId: number, size: string, color: string) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  wishlistIds: number[];
  toggleWishlist: (productId: number) => Promise<void>;
  customerToken: string | null;
  customerUser: CustomerUser | null;
  setCustomerSession: (token: string | null, user: CustomerUser | null) => void;
  logoutCustomer: () => void;
  adminToken: string | null;
  adminEmail: string | null;
  setAdminSession: (token: string | null, email: string | null) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  allProductsCache: Product[];
  refreshProductsCache: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = 'zevrn_bag_v1';
const WISHLIST_STORAGE_KEY = 'zevrn_wishlist_v1';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname || '/');
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [previewDraftSettings, setPreviewDraftSettings] = useState<SiteSettings | null>(null);
  const [allProductsCache, setAllProductsCache] = useState<Product[]>([]);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [wishlistIds, setWishlistIds] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as number[]) : [];
    } catch {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Auth tokens are held strictly in React memory (never localStorage/sessionStorage)
  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [customerUser, setCustomerUser] = useState<CustomerUser | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(t);
  }, [toastMessage]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore storage quota
    }
  }, [wishlistIds]);

  const navigate = useCallback((to: string) => {
    if (to === window.location.pathname + window.location.search) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.history.pushState({}, '', to);
    setPathname(window.location.pathname || '/');
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setPathname(window.location.pathname || '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const refreshSiteSettings = useCallback(async () => {
    try {
      const res = await fetch('/api/site-settings');
      if (res.ok) {
        const data = (await res.json()) as SiteSettings;
        setSiteSettings(data);
      }
    } catch {
      // keep default fallback
    }
  }, []);

  const refreshProductsCache = useCallback(async () => {
    try {
      const res = await fetch('/api/products');
      if (res.ok) {
        const data = (await res.json()) as Product[];
        setAllProductsCache(data);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void refreshSiteSettings();
    void refreshProductsCache();
  }, [refreshSiteSettings, refreshProductsCache]);

  // Inject Google Analytics & Meta Pixel dynamically when configured by Admin
  useEffect(() => {
    const gaId = siteSettings.marketing?.googleAnalyticsId?.trim() || import.meta.env.VITE_GA_ID?.trim();
    if (gaId && /^G-[A-Z0-9]+$/i.test(gaId) && !document.getElementById('zevrn-ga-script')) {
      const s = document.createElement('script');
      s.id = 'zevrn-ga-script';
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
      document.head.appendChild(s);
    }
  }, [siteSettings.marketing?.googleAnalyticsId]);

  const addToCart = useCallback(
    (item: CartItem, openDrawer = true) => {
      setCart((prev) => {
        const idx = prev.findIndex(
          (i) => i.productId === item.productId && i.size === item.size && i.color === item.color
        );
        if (idx >= 0) {
          const updated = [...prev];
          const nextQty = Math.min(item.maxStock, updated[idx].quantity + item.quantity);
          updated[idx] = { ...updated[idx], quantity: nextQty };
          return updated;
        }
        return [...prev, item];
      });
      if (openDrawer) {
        setIsCartOpen(true);
      } else {
        showToast(`${item.name} added to bag`);
      }
    },
    [showToast]
  );

  const updateCartQty = useCallback((productId: number, size: string, color: string, quantity: number) => {
    setCart((prev) =>
      prev
        .map((i) =>
          i.productId === productId && i.size === size && i.color === color
            ? { ...i, quantity: Math.max(0, Math.min(i.maxStock, quantity)) }
            : i
        )
        .filter((i) => i.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((productId: number, size: string, color: string) => {
    setCart((prev) =>
      prev.filter((i) => !(i.productId === productId && i.size === size && i.color === color))
    );
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const toggleWishlist = useCallback(
    async (productId: number) => {
      const exists = wishlistIds.includes(productId);
      setWishlistIds((prev) => (exists ? prev.filter((id) => id !== productId) : [...prev, productId]));
      showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist');

      if (customerToken) {
        try {
          await fetch(`/api/account/wishlist/${productId}`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${customerToken}` },
          });
        } catch {
          // ignore sync failure
        }
      }
    },
    [wishlistIds, customerToken, showToast]
  );

  const setCustomerSession = useCallback((token: string | null, user: CustomerUser | null) => {
    setCustomerToken(token);
    setCustomerUser(user);
  }, []);

  const logoutCustomer = useCallback(() => {
    const tokenToRevoke = customerToken;
    setCustomerToken(null);
    setCustomerUser(null);
    if (tokenToRevoke) {
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenToRevoke}` },
      }).catch(() => {});
    }
    showToast('Signed out');
  }, [customerToken, showToast]);

  const setAdminSession = useCallback((token: string | null, email: string | null) => {
    setAdminToken(token);
    setAdminEmail(email);
  }, []);

  const cartCount = useMemo(() => cart.reduce((sum, i) => sum + i.quantity, 0), [cart]);
  const cartSubtotal = useMemo(() => cart.reduce((sum, i) => sum + i.price * i.quantity, 0), [cart]);

  const activeSiteSettings = previewDraftSettings ?? siteSettings;

  return (
    <StoreContext.Provider
      value={{
        pathname,
        navigate,
        siteSettings: activeSiteSettings,
        previewDraftSettings,
        setPreviewDraftSettings,
        refreshSiteSettings,
        cart,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        cartCount,
        cartSubtotal,
        isCartOpen,
        setIsCartOpen,
        isSearchOpen,
        setIsSearchOpen,
        wishlistIds,
        toggleWishlist,
        customerToken,
        customerUser,
        setCustomerSession,
        logoutCustomer,
        adminToken,
        adminEmail,
        setAdminSession,
        toastMessage,
        showToast,
        allProductsCache,
        refreshProductsCache,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
