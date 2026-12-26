import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { BrandLoader } from './components/BrandLoader.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { FloatingWhatsApp } from './components/FloatingWhatsApp.tsx';
import { Footer } from './components/Footer.tsx';
import { Header } from './components/Header.tsx';
import { PageTransitionCurtain, type CurtainState } from './components/PageTransitionCurtain.tsx';
import { SearchModal } from './components/SearchModal.tsx';
import { StoreProvider, useStore } from './context/StoreContext.tsx';
import { AccountPage } from './pages/AccountPage.tsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';
import { AuthPages } from './pages/AuthPages.tsx';
import { CartPage } from './pages/CartPage.tsx';
import { CatalogPage } from './pages/CatalogPage.tsx';
import { CheckoutPage } from './pages/CheckoutPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import {
  AboutPage,
  ContactPage,
  FaqPage,
  PolicyPage,
  SizeGuidePage,
} from './pages/InfoPages.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';
import { TrackOrderPage } from './pages/TrackOrderPage.tsx';
import { WishlistPage } from './pages/WishlistPage.tsx';

function RouteView() {
  const {
    pathname,
    navigate,
    siteSettings,
    toastMessage,
    previewDraftSettings,
    setPreviewDraftSettings,
    adminToken,
    refreshSiteSettings,
    showToast,
  } = useStore();
  const shouldReduceMotion = useReducedMotion();
  const cleanPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  const getTransitionKey = (p: string) => (p === '/admin' || p.startsWith('/admin/') ? '/admin' : p);

  const [displayPath, setDisplayPath] = useState(cleanPath);
  const [curtainState, setCurtainState] = useState<CurtainState>('idle');
  const [pagePhase, setPagePhase] = useState<'visible' | 'exiting'>('visible');

  // Refs prevent duplicate/queued transitions during rapid clicks and keep browser back/forward in sync
  const pendingPathRef = useRef(cleanPath);
  const displayedKeyRef = useRef(getTransitionKey(cleanPath));
  const coverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const revealTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const phaseRef = useRef<CurtainState>('idle');
  const isPopNavRef = useRef(false);

  useEffect(() => {
    const onPopState = () => {
      isPopNavRef.current = true;
    };
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      if (coverTimerRef.current) clearTimeout(coverTimerRef.current);
      if (revealTimerRef.current) clearTimeout(revealTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const nextKey = getTransitionKey(cleanPath);
    pendingPathRef.current = cleanPath;

    // Stay inside the mounted AdminDashboardPage when switching /admin/* sub-tabs
    if (nextKey === displayedKeyRef.current && phaseRef.current === 'idle') {
      setDisplayPath(cleanPath);
      isPopNavRef.current = false;
      return;
    }

    // Respect prefers-reduced-motion with an instant clean swap
    if (shouldReduceMotion) {
      if (coverTimerRef.current) clearTimeout(coverTimerRef.current);
      if (revealTimerRef.current) clearTimeout(revealTimerRef.current);
      phaseRef.current = 'idle';
      displayedKeyRef.current = nextKey;
      setDisplayPath(cleanPath);
      setCurtainState('idle');
      setPagePhase('visible');
      if (!isPopNavRef.current) {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }
      isPopNavRef.current = false;
      return;
    }

    // If a cover transition is already running, let it finish and swap straight to the latest click
    if (phaseRef.current === 'covering') {
      return;
    }

    // If a reveal is in flight and the user clicks again, cancel and re-cover cleanly
    if (revealTimerRef.current) {
      clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }

    phaseRef.current = 'covering';
    setPagePhase('exiting');
    setCurtainState('covering');

    coverTimerRef.current = setTimeout(() => {
      const targetPath = pendingPathRef.current;
      const targetKey = getTransitionKey(targetPath);

      displayedKeyRef.current = targetKey;
      setDisplayPath(targetPath);
      setPagePhase('visible');

      if (!isPopNavRef.current) {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }
      isPopNavRef.current = false;

      // Brief beat while covered before gliding the curtain upward to reveal the new page
      phaseRef.current = 'revealing';
      setCurtainState('revealing');

      revealTimerRef.current = setTimeout(() => {
        phaseRef.current = 'idle';
        setCurtainState('idle');
        revealTimerRef.current = null;
      }, 460);
    }, 310);
  }, [cleanPath, shouldReduceMotion]);

  // Update SEO document title & canonical link per route
  useEffect(() => {
    const titleMap: Record<string, string> = {
      '/': 'ZEVRN — Luxury Streetwear | Not Made To Follow.',
      '/shop': 'Shop All — ZEVRN Luxury Streetwear',
      '/new-arrivals': 'New Arrivals — ZEVRN',
      '/best-sellers': 'Best Sellers — ZEVRN',
      '/men': 'Men — ZEVRN',
      '/women': 'Women — ZEVRN',
      '/unisex': 'Unisex — ZEVRN',
      '/collections': 'Collections — ZEVRN',
      '/cart': 'Shopping Bag — ZEVRN',
      '/checkout': 'Cash on Delivery Checkout — ZEVRN',
      '/login': 'Client Sign In — ZEVRN',
      '/register': 'Create Account — ZEVRN',
      '/account': 'My Account — ZEVRN',
      '/orders': 'My Orders — ZEVRN',
      '/wishlist': 'Wishlist — ZEVRN',
      '/track-order': 'Track Order — ZEVRN',
      '/about': 'About ZEVRN — House & Atelier',
      '/contact': 'Contact Us — ZEVRN',
      '/faq': 'FAQs — ZEVRN',
      '/size-guide': 'Size Guide — ZEVRN',
      '/shipping-policy': 'Shipping Policy — ZEVRN',
      '/return-policy': 'Return & Refund Policy — ZEVRN',
      '/privacy-policy': 'Privacy Policy — ZEVRN',
      '/terms': 'Terms & Conditions — ZEVRN',
      '/admin': 'Admin Studio — ZEVRN',
    };
    document.title = titleMap[cleanPath] || 'ZEVRN — Wear Your Identity. Define Your Era.';

    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = window.location.origin + cleanPath;
  }, [cleanPath]);

  const renderPage = () => {
    const activePath = displayPath;
    if (activePath === '/') return <HomePage />;
    if (activePath === '/shop') return <CatalogPage mode="all" />;
    if (activePath === '/new-arrivals') return <CatalogPage mode="new-arrivals" />;
    if (activePath === '/best-sellers') return <CatalogPage mode="best-sellers" />;
    if (activePath === '/men') return <CatalogPage mode="men" />;
    if (activePath === '/women') return <CatalogPage mode="women" />;
    if (activePath === '/unisex') return <CatalogPage mode="unisex" />;
    if (activePath === '/collections') return <CatalogPage mode="collections" />;
    if (activePath.startsWith('/collections/')) {
      return <CatalogPage mode="collections" slug={activePath.slice('/collections/'.length)} />;
    }
    if (activePath.startsWith('/category/')) {
      return <CatalogPage mode="category" slug={activePath.slice('/category/'.length)} />;
    }
    if (activePath.startsWith('/product/')) {
      return <ProductDetailPage slug={decodeURIComponent(activePath.slice('/product/'.length))} />;
    }
    if (activePath === '/cart') return <CartPage />;
    if (activePath === '/checkout') return <CheckoutPage />;
    if (activePath === '/login') return <AuthPages initialMode="login" />;
    if (activePath === '/register') return <AuthPages initialMode="register" />;
    if (activePath === '/account') return <AccountPage defaultTab="orders" />;
    if (activePath === '/orders') return <AccountPage defaultTab="orders" />;
    if (activePath === '/wishlist') return <WishlistPage />;
    if (activePath === '/track-order') return <TrackOrderPage />;
    if (activePath === '/about') return <AboutPage />;
    if (activePath === '/contact') return <ContactPage />;
    if (activePath === '/faq') return <FaqPage />;
    if (activePath === '/size-guide') return <SizeGuidePage />;
    if (activePath === '/shipping-policy') return <PolicyPage type="shipping" />;
    if (activePath === '/return-policy') return <PolicyPage type="return" />;
    if (activePath === '/privacy-policy') return <PolicyPage type="privacy" />;
    if (activePath === '/terms') return <PolicyPage type="terms" />;
    if (activePath === '/admin' || activePath.startsWith('/admin/')) return <AdminDashboardPage />;

    // Graceful fallback view with direct return to storefront
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-5">
        <p className="text-xs tracking-[0.2em] uppercase text-[#B49A68]">ZEVRN Archive</p>
        <h1 className="font-display text-4xl text-[#101010]">Page Not Found</h1>
        <p className="text-sm text-[#292929]/75">
          The page you requested could not be found. Return to the main ZEVRN collection.
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="px-7 py-3.5 bg-[#101010] text-[#F5F1E8] text-xs font-semibold tracking-[0.16em] uppercase cursor-pointer"
        >
          Return Home
        </button>
      </div>
    );
  };

  const isAdminRoute = cleanPath === '/admin' || cleanPath.startsWith('/admin/');
  const pageKey = getTransitionKey(displayPath);

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F1E8] text-[#101010]">
      <BrandLoader
        logoText={siteSettings.navigation.logoText || 'ZEVRN'}
        logoImageUrl={siteSettings.navigation.logoImageUrl}
      />
      <PageTransitionCurtain
        state={curtainState}
        logoText={siteSettings.navigation.logoText || 'ZEVRN'}
      />
      <Header />
      <main className="flex-1 bg-[#F5F1E8]">
        <AnimatePresence initial={false} mode="wait">
          <motion.div
            key={pageKey}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
            animate={
              pagePhase === 'exiting' && !shouldReduceMotion
                ? { opacity: 0.12, y: -8 }
                : { opacity: 1, y: 0 }
            }
            exit={
              shouldReduceMotion
                ? undefined
                : { opacity: 0, transition: { duration: 0.01 } }
            }
            transition={{
              duration: pagePhase === 'exiting' ? 0.24 : 0.46,
              delay: pagePhase === 'exiting' ? 0 : 0.08,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            {renderPage()}
          </motion.div>
        </AnimatePresence>
      </main>
      <Footer />
      <CartDrawer />
      <SearchModal />
      <FloatingWhatsApp />

      {previewDraftSettings && !isAdminRoute && (
        <div className="zevrn-toast-in fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 z-50 bg-[#101010] text-[#F5F1E8] border border-[#B49A68] px-5 py-3.5 shadow-2xl flex flex-wrap items-center gap-3 text-xs">
          <span className="uppercase tracking-[0.16em] text-[#B49A68] font-semibold">Draft Preview Active</span>
          <button
            type="button"
            onClick={() => navigate('/admin')}
            className="px-3 py-1.5 border border-[#F5F1E8]/30 hover:border-[#B49A68] transition-colors cursor-pointer"
          >
            Back to Editor
          </button>
          {adminToken && (
            <button
              type="button"
              onClick={async () => {
                const res = await fetch('/api/admin/site-settings?mode=publish', {
                  method: 'PUT',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${adminToken}`,
                  },
                  body: JSON.stringify(previewDraftSettings),
                });
                if (res.ok) {
                  await refreshSiteSettings();
                  setPreviewDraftSettings(null);
                  showToast('Draft published live');
                }
              }}
              className="px-3.5 py-1.5 bg-[#B49A68] text-[#101010] font-semibold uppercase tracking-wider transition-colors cursor-pointer"
            >
              Publish Live
            </button>
          )}
          <button
            type="button"
            onClick={() => setPreviewDraftSettings(null)}
            className="underline opacity-75 hover:opacity-100 transition-opacity cursor-pointer"
          >
            Exit Preview
          </button>
        </div>
      )}

      {toastMessage && (
        <div
          role="status"
          className="zevrn-toast-in fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-[#101010] text-[#F5F1E8] border border-[#B49A68]/50 px-5 py-3 text-xs tracking-wider uppercase shadow-xl"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <StoreProvider>
        <RouteView />
      </StoreProvider>
    </MotionConfig>
  );
}
