import { motion, useReducedMotion } from 'motion/react';
import {
  Banknote,
  Check,
  Heart,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ProductCard } from '../components/ProductCard.tsx';
import { ProductDetailsAccordion } from '../components/ProductDetailsAccordion.tsx';
import { ProductGallery } from '../components/ProductGallery.tsx';
import { ProductSizeGuideModal } from '../components/ProductSizeGuideModal.tsx';
import { ScrollReveal } from '../components/ScrollReveal.tsx';
import { useStore } from '../context/StoreContext.tsx';
import type { Product, ProductCategory, ProductReview } from '../types/index.ts';

const RECENTLY_VIEWED_KEY = 'zevrn_recently_viewed_v1';

function getDefaultFitRecommendation(category: ProductCategory): string {
  switch (category) {
    case 'Oversized T-Shirts':
      return 'Relaxed drop-shoulder boxy silhouette. Take your usual size for an oversized look, or size down one for a closer fit.';
    case 'Hoodies':
    case 'Sweatshirts':
      return 'Structured boxy fleece fit with extended shoulder seam. True to size for relaxed layering.';
    case 'Trousers':
      return 'Tailored mid-to-high rise waist with generous straight-to-wide leg drape. True to waist size.';
    case 'Shirts':
      return 'Relaxed architectural cut designed to wear solo or layered open over heavyweight tees.';
    case 'Accessories':
      return 'One size engineered with balanced daily-carry proportions.';
    default:
      return 'True to size with a modern, structured streetwear silhouette.';
  }
}

function updateMetaTag(selector: string, attribute: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attribute, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function ProductDetailPage({ slug }: { slug: string }) {
  const {
    addToCart,
    navigate,
    wishlistIds,
    toggleWishlist,
    customerUser,
    customerToken,
    showToast,
    siteSettings,
    allProductsCache,
  } = useStore();
  const shouldReduceMotion = useReducedMotion();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [related, setRelated] = useState<Product[]>([]);
  const [youMayAlsoLike, setYouMayAlsoLike] = useState<Product[]>([]);
  const [recentSlugs, setRecentSlugs] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [sizeError, setSizeError] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [showMobileStickyBar, setShowMobileStickyBar] = useState(false);

  const sizeSectionRef = useRef<HTMLDivElement | null>(null);
  const ctaSentinelRef = useRef<HTMLDivElement | null>(null);
  const reviewsRef = useRef<HTMLElement | null>(null);

  // Review form
  const [revName, setRevName] = useState(customerUser?.name || '');
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [submittingRev, setSubmittingRev] = useState(false);

  useEffect(() => {
    if (customerUser?.name && !revName) {
      setRevName(customerUser.name);
    }
  }, [customerUser?.name, revName]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setSizeError(false);
      setAddedFeedback(false);
      try {
        const res = await fetch(`/api/products/${encodeURIComponent(slug)}`);
        if (!res.ok) {
          if (active) setProduct(null);
          return;
        }
        const data = await res.json();
        if (active) {
          const loaded: Product = data.product;
          setProduct(loaded);
          setReviews(data.reviews || []);
          setRelated(data.related || []);
          setYouMayAlsoLike(data.youMayAlsoLike || []);
          setSelectedImage(0);
          setSelectedColor(loaded.colors?.[0]?.name || 'Deep Black');
          setQuantity(1);

          // Auto-select only if a single available size exists (e.g. One Size)
          const unavailable = new Set(loaded.unavailableSizes || []);
          const availableSizes = (loaded.sizes || []).filter((s) => !unavailable.has(s));
          setSelectedSize(availableSizes.length === 1 && loaded.sizes.length === 1 ? availableSizes[0] : '');

          // Update recently viewed browsing history in localStorage
          try {
            const raw = localStorage.getItem(RECENTLY_VIEWED_KEY);
            const existing = raw ? (JSON.parse(raw) as string[]) : [];
            const filtered = Array.isArray(existing)
              ? existing.filter((s) => typeof s === 'string' && s !== loaded.slug)
              : [];
            setRecentSlugs(filtered.slice(0, 4));
            localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify([loaded.slug, ...filtered].slice(0, 8)));
          } catch {
            setRecentSlugs([]);
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [slug]);

  // Dynamic SEO metadata sync per product page
  useEffect(() => {
    if (!product) return;
    const prevTitle = document.title;
    const effective = product.discountPrice ?? product.price;
    const desc = `${product.description.slice(0, 145)} — ₹${effective.toLocaleString('en-IN')} with Cash on Delivery across India.`;
    document.title = `${product.name} — ZEVRN`;
    updateMetaTag('meta[name="description"]', 'name', 'description', desc);
    updateMetaTag('meta[property="og:title"]', 'property', 'og:title', `${product.name} — ZEVRN`);
    updateMetaTag('meta[property="og:description"]', 'property', 'og:description', desc);
    if (product.images?.[0]) {
      const absoluteImg = product.images[0].startsWith('http')
        ? product.images[0]
        : `${window.location.origin}${product.images[0]}`;
      updateMetaTag('meta[property="og:image"]', 'property', 'og:image', absoluteImg);
    }
    return () => {
      document.title = prevTitle;
    };
  }, [product]);

  // Show compact sticky mobile buy bar only after scrolling past the primary inline CTA
  useEffect(() => {
    const el = ctaSentinelRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const scrolledPast = !entry.isIntersecting && entry.boundingClientRect.top < 0;
        setShowMobileStickyBar(scrolledPast);
      },
      { threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [product?.id]);

  // Reset temporary "Added" checkmark feedback
  useEffect(() => {
    if (!addedFeedback) return;
    const t = window.setTimeout(() => setAddedFeedback(false), 1600);
    return () => window.clearTimeout(t);
  }, [addedFeedback]);

  const recentlyViewedProducts = useMemo(() => {
    if (!recentSlugs.length || !allProductsCache.length) return [];
    const bySlug = new Map(allProductsCache.map((p) => [p.slug, p]));
    return recentSlugs
      .map((s) => bySlug.get(s))
      .filter((p): p is Product => Boolean(p && p.slug !== product?.slug))
      .slice(0, 4);
  }, [recentSlugs, allProductsCache, product?.slug]);

  const ratingBreakdown = useMemo(() => {
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const r of reviews) {
      const clamped = Math.min(5, Math.max(1, Math.round(r.rating)));
      counts[clamped] += 1;
    }
    return counts;
  }, [reviews]);

  if (loading) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 animate-pulse">
        <div className="lg:col-span-7 flex flex-col-reverse lg:flex-row gap-4">
          <div className="flex lg:flex-col gap-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="w-[72px] lg:w-[88px] aspect-[3/4] bg-[#EBE5D8]" />
            ))}
          </div>
          <div className="flex-1 aspect-[3/4] bg-[#EBE5D8]" />
        </div>
        <div className="lg:col-span-5 space-y-5 pt-2">
          <div className="h-3.5 w-36 bg-[#EBE5D8]" />
          <div className="h-11 w-4/5 bg-[#EBE5D8]" />
          <div className="h-6 w-44 bg-[#EBE5D8]" />
          <div className="h-20 w-full bg-[#EBE5D8]" />
          <div className="grid grid-cols-5 gap-2">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="h-11 bg-[#EBE5D8]" />
            ))}
          </div>
          <div className="h-12 w-full bg-[#EBE5D8]" />
          <div className="h-12 w-full bg-[#EBE5D8]" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
        <h1 className="font-display text-4xl text-[#101010]">Piece Not Found</h1>
        <p className="text-sm text-[#292929]/75">This garment may have been archived or moved.</p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-6 py-3 bg-[#101010] text-[#F5F1E8] text-xs uppercase tracking-[0.14em] hover:bg-[#292929] transition-colors cursor-pointer"
        >
          Return to Shop
        </button>
      </div>
    );
  }

  const effectivePrice = product.discountPrice ?? product.price;
  const hasDiscount = Boolean(product.discountPrice && product.discountPrice < product.price);
  const discountPercent = hasDiscount
    ? Math.round(((product.price - effectivePrice) / product.price) * 100)
    : 0;
  const isWishlisted = wishlistIds.includes(product.id);
  const unavailableSet = new Set(product.unavailableSizes || []);
  const allSizesUnavailable =
    product.sizes.length > 0 && product.sizes.every((s) => unavailableSet.has(s));
  const outOfStock = product.stock <= 0 || allSizesUnavailable;
  const isLowStock = !outOfStock && product.stock <= 8;
  const galleryImages = product.images?.length ? product.images : [];
  const fitRecommendation =
    product.fitDetails?.trim() || getDefaultFitRecommendation(product.category);
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
      : null;
  const freeThreshold = siteSettings.checkoutConfig?.freeShippingThreshold ?? 2999;

  const badgeLabel = product.isNewArrival
    ? 'New Arrival'
    : product.isBestSeller
    ? 'Best Seller'
    : null;

  const handleAdd = (goCheckout: boolean) => {
    if (outOfStock) {
      showToast('This piece is currently sold out.');
      return;
    }
    if (!selectedSize || unavailableSet.has(selectedSize)) {
      setSizeError(true);
      showToast('Please select an available size first.');
      sizeSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setSizeError(false);
    addToCart(
      {
        productId: product.id,
        slug: product.slug,
        sku: product.sku,
        name: product.name,
        image: product.images[0] || '',
        price: effectivePrice,
        size: selectedSize,
        color: selectedColor,
        quantity,
        maxStock: product.stock,
      },
      !goCheckout
    );
    if (goCheckout) {
      navigate('/checkout');
    } else {
      setAddedFeedback(true);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingRev(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (customerToken) {
        headers.Authorization = `Bearer ${customerToken}`;
      }
      const res = await fetch(`/api/products/${encodeURIComponent(product.slug)}/reviews`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          customerName: revName,
          rating: revRating,
          title: revTitle,
          comment: revComment,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to submit review');
      setReviews((prev) => [data, ...prev]);
      setRevTitle('');
      setRevComment('');
      showToast('Thank you for reviewing this piece.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Review failed');
    } finally {
      setSubmittingRev(false);
    }
  };

  const jsonLdPayload: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    sku: product.sku,
    description: product.description,
    image: galleryImages.map((img) =>
      img.startsWith('http') ? img : `${window.location.origin}${img}`
    ),
    brand: { '@type': 'Brand', name: 'ZEVRN' },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'INR',
      price: effectivePrice,
      availability: outOfStock ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
      url: window.location.href,
    },
  };
  if (avgRating && reviews.length > 0) {
    jsonLdPayload.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: avgRating,
      reviewCount: reviews.length,
    };
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 pt-6 pb-24 lg:py-12">
      {/* Escaped Structured Product Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLdPayload)
            .replace(/</g, '\\u003c')
            .replace(/>/g, '\\u003e')
            .replace(/&/g, '\\u0026'),
        }}
      />

      {/* Minimal Editorial Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#292929]/65 mb-6 lg:mb-8">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="hover:text-[#101010] transition-colors cursor-pointer whitespace-nowrap"
        >
          Home
        </button>
        <span aria-hidden="true">/</span>
        <button
          type="button"
          onClick={() => navigate(`/category/${product.category.toLowerCase().replace(/\s+/g, '-')}`)}
          className="hover:text-[#101010] transition-colors cursor-pointer whitespace-nowrap"
        >
          {product.category}
        </button>
        <span aria-hidden="true">/</span>
        <span className="text-[#101010] truncate">{product.name}</span>
      </nav>

      {/* Main Split: Sticky Editorial Gallery (Left) + Contiguous Purchase Module (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 xl:gap-16 items-start">
        <div className="lg:col-span-7">
          <ProductGallery
            images={galleryImages}
            productName={product.name}
            selectedImage={selectedImage}
            setSelectedImage={setSelectedImage}
          />
        </div>

        <motion.div
          initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-5 lg:sticky lg:top-24 space-y-6"
        >
          {/* Header Block: Zero-Pill Unboxed Metadata + Display Title + Tabular Pricing */}
          <div className="space-y-2.5 pb-5 border-b border-[#101010]/12">
            <div className="flex items-center justify-between gap-4 text-[11px] tracking-[0.14em] uppercase text-[#292929]/70">
              <div className="flex items-center gap-2 min-w-0 truncate">
                <span>{product.category}</span>
                <span aria-hidden="true">·</span>
                <span>{product.gender}</span>
                {badgeLabel && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#8E7342] font-semibold">{badgeLabel}</span>
                  </>
                )}
              </div>
              <span className="font-mono text-[#292929]/60 shrink-0">{product.sku}</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] leading-[1.08] tracking-[-0.01em] text-[#101010] text-balance">
              {product.name}
            </h1>

            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 pt-1">
              <span className="font-mono tabular-nums text-2xl font-semibold text-[#101010]">
                ₹{effectivePrice.toLocaleString('en-IN')}
              </span>
              {hasDiscount && (
                <>
                  <span className="font-mono tabular-nums text-sm text-[#292929]/50 line-through">
                    ₹{product.price.toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs font-medium text-[#8E7342] tracking-wide">
                    Save {discountPercent}%
                  </span>
                </>
              )}
              <span className="text-xs text-[#292929]/60 ml-auto">Inclusive of all taxes</span>
            </div>

            {/* Real review summary jump link */}
            {avgRating && (
              <button
                type="button"
                onClick={() => reviewsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                className="inline-flex items-center gap-2 pt-0.5 text-xs text-[#292929] hover:text-[#101010] transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-3.5 h-3.5 ${
                        star <= Math.round(Number(avgRating))
                          ? 'fill-[#B49A68] text-[#B49A68]'
                          : 'text-[#292929]/25'
                      }`}
                    />
                  ))}
                </span>
                <span className="font-mono tabular-nums font-medium">{avgRating}</span>
                <span aria-hidden="true" className="text-[#292929]/40">·</span>
                <span className="underline underline-offset-4">
                  {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
                </span>
              </button>
            )}
          </div>

          {/* Short Editorial Summary */}
          <p className="text-sm text-[#292929]/90 leading-relaxed">{product.description}</p>

          {/* Color Selector */}
          {product.colors.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="uppercase tracking-[0.14em] font-semibold text-[#101010]">
                  Colour
                </span>
                <span className="text-[#292929]/80">{selectedColor}</span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {product.colors.map((c) => {
                  const isActive = selectedColor === c.name;
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setSelectedColor(c.name)}
                      aria-pressed={isActive}
                      className={`flex items-center gap-2.5 px-3.5 py-2.5 border text-xs transition-all duration-200 cursor-pointer ${
                        isActive
                          ? 'border-[#101010] bg-[#FFFFFF] font-semibold text-[#101010]'
                          : 'border-[#101010]/15 bg-transparent text-[#292929] hover:border-[#101010]/60'
                      }`}
                    >
                      <span
                        className={`w-3.5 h-3.5 shrink-0 border ${
                          isActive ? 'border-[#101010]' : 'border-[#101010]/25'
                        }`}
                        style={{ backgroundColor: c.hex }}
                        aria-hidden="true"
                      />
                      <span>{c.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Modern Size Selector with Disabled States + Fit Recommendation + Popup Guide */}
          <div
            ref={sizeSectionRef}
            className="space-y-2.5"
          >
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="uppercase tracking-[0.14em] font-semibold text-[#101010]">
                  Size
                </span>
                {selectedSize ? (
                  <span className="text-[#292929]/80 font-mono">{selectedSize}</span>
                ) : (
                  <span className={sizeError ? 'text-red-700 font-medium' : 'text-[#292929]/60'}>
                    {sizeError ? 'Please select a size' : 'Select one'}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowSizeGuide(true)}
                className="inline-flex items-center gap-1.5 text-[#101010] hover:text-[#8E7342] underline underline-offset-4 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Ruler className="w-3.5 h-3.5" />
                <span>Size Guide</span>
              </button>
            </div>

            <motion.div
              animate={
                sizeError && !shouldReduceMotion
                  ? { x: [0, -6, 6, -4, 4, 0] }
                  : { x: 0 }
              }
              transition={{ duration: 0.32 }}
              className="grid grid-cols-5 gap-2"
            >
              {product.sizes.map((s) => {
                const isUnavailable = outOfStock || unavailableSet.has(s);
                const isSelected = selectedSize === s && !isUnavailable;
                return (
                  <button
                    key={s}
                    type="button"
                    disabled={isUnavailable}
                    aria-disabled={isUnavailable}
                    aria-pressed={isSelected}
                    aria-label={isUnavailable ? `Size ${s} unavailable` : `Select size ${s}`}
                    onClick={() => {
                      if (isUnavailable) return;
                      setSelectedSize(s);
                      setSizeError(false);
                    }}
                    className={`relative min-h-[44px] py-2.5 text-xs font-mono font-medium border transition-colors duration-200 ${
                      isUnavailable
                        ? 'border-[#101010]/10 bg-[#EBE5D8]/60 text-[#292929]/35 line-through cursor-not-allowed'
                        : isSelected
                        ? 'border-[#101010] text-[#F5F1E8] cursor-pointer'
                        : sizeError
                        ? 'border-red-700/50 bg-[#FFFFFF] text-[#101010] hover:border-[#101010] cursor-pointer'
                        : 'border-[#101010]/20 bg-[#FFFFFF] text-[#101010] hover:border-[#101010] cursor-pointer'
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId={`zevrn-active-size-${product.id}`}
                        transition={{ duration: shouldReduceMotion ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="absolute inset-0 bg-[#101010]"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{s}</span>
                  </button>
                );
              })}
            </motion.div>

            {/* Fit Recommendation */}
            <p className="text-xs text-[#292929]/75 leading-relaxed pt-0.5">
              {fitRecommendation}
            </p>
          </div>

          {/* Quantity & Clean Stock Availability Readout */}
          <div className="flex items-center justify-between gap-4 pt-1">
            <div className="inline-flex items-center border border-[#101010]/20 bg-[#FFFFFF]">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={outOfStock || quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-10 h-10 flex items-center justify-center text-sm hover:bg-[#F5F1E8] disabled:opacity-35 transition-colors cursor-pointer"
              >
                −
              </button>
              <span className="w-10 text-center text-xs font-mono tabular-nums font-medium">
                {quantity}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={outOfStock || quantity >= (product.stock || 1)}
                onClick={() => setQuantity((q) => Math.min(product.stock || 1, q + 1))}
                className="w-10 h-10 flex items-center justify-center text-sm hover:bg-[#F5F1E8] disabled:opacity-35 transition-colors cursor-pointer"
              >
                +
              </button>
            </div>

            <div className="text-xs text-right">
              {outOfStock ? (
                <span className="font-medium text-[#292929]/70">Currently Sold Out</span>
              ) : isLowStock ? (
                <span className="font-medium text-[#8E7342]">
                  Low Stock · Only {product.stock} left
                </span>
              ) : (
                <span className="text-[#292929]/75">
                  In Stock · <span className="font-mono tabular-nums">{product.stock}</span> ready to ship
                </span>
              )}
            </div>
          </div>

          {/* Primary Conversion Actions (Add to Bag + Wishlist + Buy Now COD) */}
          <div ref={ctaSentinelRef} className="space-y-3 pt-1">
            <div className="flex gap-3">
              <motion.button
                type="button"
                whileTap={shouldReduceMotion || outOfStock ? undefined : { scale: 0.985 }}
                disabled={outOfStock}
                onClick={() => handleAdd(false)}
                className={`flex-1 min-h-[50px] py-3.5 px-5 text-xs font-semibold tracking-[0.16em] uppercase flex items-center justify-center gap-2.5 transition-colors duration-200 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ${
                  addedFeedback
                    ? 'bg-[#292929] text-[#F5F1E8]'
                    : 'bg-[#101010] text-[#F5F1E8] hover:bg-[#292929]'
                }`}
              >
                {addedFeedback ? (
                  <>
                    <Check className="w-4 h-4 text-[#B49A68]" />
                    <span>Added to Bag</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4 text-[#B49A68]" />
                    <span>{outOfStock ? 'Sold Out' : 'Add to Bag'}</span>
                  </>
                )}
              </motion.button>

              <motion.button
                type="button"
                whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
                onClick={() => void toggleWishlist(product.id)}
                aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                aria-pressed={isWishlisted}
                className={`w-[50px] min-h-[50px] border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                  isWishlisted
                    ? 'border-[#B49A68] bg-[#FFFFFF] text-[#B49A68]'
                    : 'border-[#101010]/20 bg-[#FFFFFF] text-[#101010] hover:border-[#101010]'
                }`}
              >
                <Heart className={`w-4 h-4 transition-transform ${isWishlisted ? 'fill-[#B49A68] scale-110' : ''}`} />
              </motion.button>
            </div>

            <motion.button
              type="button"
              whileTap={shouldReduceMotion || outOfStock ? undefined : { scale: 0.985 }}
              disabled={outOfStock}
              onClick={() => handleAdd(true)}
              className="w-full min-h-[50px] py-3.5 px-5 bg-[#B49A68] text-[#101010] hover:bg-[#101010] hover:text-[#F5F1E8] disabled:opacity-45 disabled:cursor-not-allowed text-xs font-semibold tracking-[0.16em] uppercase transition-colors duration-200 cursor-pointer"
            >
              Buy Now · Cash on Delivery
            </motion.button>
          </div>

          {/* Concise Unboxed Trust Highlights */}
          <div className="pt-2 grid grid-cols-3 gap-3 text-center text-[11px] text-[#292929]/85">
            <div className="py-3 border border-[#101010]/10 bg-[#FFFFFF]/60 flex flex-col items-center gap-1.5 px-2">
              <Banknote className="w-4 h-4 text-[#B49A68]" />
              <span className="leading-tight">100% Cash on Delivery</span>
            </div>
            <div className="py-3 border border-[#101010]/10 bg-[#FFFFFF]/60 flex flex-col items-center gap-1.5 px-2">
              <Truck className="w-4 h-4 text-[#B49A68]" />
              <span className="leading-tight">Free over ₹{freeThreshold.toLocaleString('en-IN')}</span>
            </div>
            <div className="py-3 border border-[#101010]/10 bg-[#FFFFFF]/60 flex flex-col items-center gap-1.5 px-2">
              <ShieldCheck className="w-4 h-4 text-[#B49A68]" />
              <span className="leading-tight">7-Day Easy Exchange</span>
            </div>
          </div>

          {/* Smooth Animated Product Details Accordion */}
          <ProductDetailsAccordion
            product={product}
            fitRecommendation={fitRecommendation}
            siteSettings={siteSettings}
            onOpenSizeGuide={() => setShowSizeGuide(true)}
          />
        </motion.div>
      </div>

      {/* Real Customer Reviews Section */}
      <ScrollReveal>
        <section
          ref={reviewsRef}
          id="reviews"
          className="mt-20 pt-14 border-t border-[#101010]/12 grid grid-cols-1 lg:grid-cols-12 gap-12"
        >
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-2">
              <p className="text-[11px] tracking-[0.2em] uppercase text-[#8E7342] font-semibold">
                Client Reviews
              </p>
              <h2 className="font-display text-3xl sm:text-4xl text-[#101010]">
                Verified Impressions
              </h2>
            </div>

            {reviews.length > 0 && avgRating && (
              <div className="bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-4">
                <div className="flex items-baseline gap-3">
                  <span className="font-display text-5xl text-[#101010] tabular-nums">
                    {avgRating}
                  </span>
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`w-4 h-4 ${
                            n <= Math.round(Number(avgRating))
                              ? 'fill-[#B49A68] text-[#B49A68]'
                              : 'text-[#292929]/20'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-[#292929]/70">
                      Based on {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-[#101010]/8">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = ratingBreakdown[star] || 0;
                    const pct = reviews.length ? (count / reviews.length) * 100 : 0;
                    return (
                      <div key={star} className="flex items-center gap-2.5 text-xs font-mono tabular-nums">
                        <span className="w-6 text-[#292929]/80">{star}★</span>
                        <div className="flex-1 h-1.5 bg-[#F5F1E8] overflow-hidden">
                          <div
                            className="h-full bg-[#B49A68] transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-6 text-right text-[#292929]/60">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <form
              onSubmit={handleSubmitReview}
              className="bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-4"
            >
              <h3 className="text-xs uppercase tracking-[0.16em] font-semibold text-[#101010]">
                Write a Review
              </h3>
              <input
                type="text"
                required
                value={revName}
                onChange={(e) => setRevName(e.target.value)}
                placeholder="Your Name"
                className="w-full border border-[#101010]/20 bg-[#F5F1E8]/35 px-3.5 py-2.5 text-sm transition-colors focus:outline-none focus:border-[#101010]"
              />
              <div className="flex items-center gap-3 text-xs">
                <span className="uppercase tracking-wider text-[#292929]/80">Rating</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      aria-label={`Rate ${n} out of 5`}
                      onClick={() => setRevRating(n)}
                      className="p-0.5 cursor-pointer transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          n <= revRating ? 'fill-[#B49A68] text-[#B49A68]' : 'text-[#292929]/25'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="text"
                required
                value={revTitle}
                onChange={(e) => setRevTitle(e.target.value)}
                placeholder="Review Headline"
                className="w-full border border-[#101010]/20 bg-[#F5F1E8]/35 px-3.5 py-2.5 text-sm transition-colors focus:outline-none focus:border-[#101010]"
              />
              <textarea
                required
                rows={3}
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                placeholder="Share details on fit, fabric weight, and COD delivery."
                className="w-full border border-[#101010]/20 bg-[#F5F1E8]/35 px-3.5 py-2.5 text-sm transition-colors focus:outline-none focus:border-[#101010]"
              />
              <button
                type="submit"
                disabled={submittingRev}
                className="px-6 py-3 bg-[#101010] text-[#F5F1E8] text-xs font-semibold tracking-[0.14em] uppercase hover:bg-[#292929] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {submittingRev ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {reviews.length === 0 ? (
              <div className="border border-[#101010]/10 bg-[#FFFFFF]/70 p-8 sm:p-12 text-center space-y-2">
                <p className="font-display text-2xl text-[#101010]">No reviews yet.</p>
                <p className="text-sm text-[#292929]/70">
                  Be the first client to share your thoughts on this piece.
                </p>
              </div>
            ) : (
              reviews.map((rev, idx) => (
                <ScrollReveal key={rev.id} stagger={idx % 3}>
                  <article className="bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-2.5">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-0.5" aria-label={`${rev.rating} out of 5 stars`}>
                        {Array.from({ length: 5 }).map((_, rIdx) => (
                          <Star
                            key={rIdx}
                            className={`w-3.5 h-3.5 ${
                              rIdx < rev.rating ? 'fill-[#B49A68] text-[#B49A68]' : 'text-[#292929]/20'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-xs text-[#292929]/55 font-mono tabular-nums">
                        {rev.createdAt.slice(0, 10)}
                      </span>
                    </div>
                    <h3 className="font-sans text-sm font-semibold text-[#101010]">{rev.title}</h3>
                    <p className="text-sm text-[#292929]/85 leading-relaxed">{rev.comment}</p>
                    <p className="text-xs text-[#292929]/65 pt-1">
                      <span>{rev.customerName}</span>
                      {rev.verifiedPurchase && (
                        <>
                          <span aria-hidden="true" className="mx-1.5">·</span>
                          <span className="text-[#8E7342] font-medium">Verified Purchase</span>
                        </>
                      )}
                    </p>
                  </article>
                </ScrollReveal>
              ))
            )}
          </div>
        </section>
      </ScrollReveal>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-20 pt-14 border-t border-[#101010]/12">
          <ScrollReveal>
            <div className="flex items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-[11px] tracking-[0.2em] uppercase text-[#8E7342] font-semibold">
                  Curated Pairing
                </p>
                <h2 className="font-display text-3xl sm:text-4xl text-[#101010] mt-1">
                  Related Pieces
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate(`/category/${product.category.toLowerCase().replace(/\s+/g, '-')}`)}
                className="text-xs uppercase tracking-[0.14em] text-[#101010] underline underline-offset-4 hover:text-[#8E7342] transition-colors cursor-pointer whitespace-nowrap"
              >
                View All
              </button>
            </div>
          </ScrollReveal>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            {related.map((item, idx) => (
              <ScrollReveal key={item.id} stagger={idx % 4}>
                <ProductCard product={item} />
              </ScrollReveal>
            ))}
          </div>
        </section>
      )}

      {/* You May Also Like */}
      {youMayAlsoLike.length > 0 && (
        <section className="mt-20 pt-14 border-t border-[#101010]/12">
          <ScrollReveal>
            <div className="flex items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-[11px] tracking-[0.2em] uppercase text-[#8E7342] font-semibold">
                  Complete the Look
                </p>
                <h2 className="font-display text-3xl sm:text-4xl text-[#101010] mt-1">
                  You May Also Like
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="text-xs uppercase tracking-[0.14em] text-[#101010] underline underline-offset-4 hover:text-[#8E7342] transition-colors cursor-pointer whitespace-nowrap"
              >
                Explore Shop
              </button>
            </div>
          </ScrollReveal>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            {youMayAlsoLike.map((item, idx) => (
              <ScrollReveal key={item.id} stagger={idx % 4}>
                <ProductCard product={item} />
              </ScrollReveal>
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed Products */}
      {recentlyViewedProducts.length > 0 && (
        <section className="mt-20 pt-14 border-t border-[#101010]/12">
          <ScrollReveal>
            <div className="mb-8">
              <p className="text-[11px] tracking-[0.2em] uppercase text-[#8E7342] font-semibold">
                Your History
              </p>
              <h2 className="font-display text-3xl sm:text-4xl text-[#101010] mt-1">
                Recently Viewed
              </h2>
            </div>
          </ScrollReveal>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            {recentlyViewedProducts.map((item, idx) => (
              <ScrollReveal key={item.id} stagger={idx % 4}>
                <ProductCard product={item} />
              </ScrollReveal>
            ))}
          </div>
        </section>
      )}

      {/* Accessible Size Guide Modal */}
      <ProductSizeGuideModal
        open={showSizeGuide}
        onClose={() => setShowSizeGuide(false)}
        category={product.category}
        fitRecommendation={fitRecommendation}
        onOpenFullGuide={() => navigate('/size-guide')}
      />

      {/* Compact Mobile Sticky Buy Bar (appears only after scrolling past primary CTA) */}
      <div
        className={`lg:hidden fixed inset-x-0 bottom-0 z-40 bg-[#F5F1E8]/96 backdrop-blur-sm border-t border-[#101010]/15 px-4 py-2.5 flex items-center justify-between gap-3 transition-transform duration-250 ease-out ${
          showMobileStickyBar ? 'translate-y-0' : 'translate-y-full pointer-events-none'
        }`}
      >
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#101010] truncate">{product.name}</p>
          <p className="text-xs font-mono tabular-nums text-[#292929]">
            ₹{effectivePrice.toLocaleString('en-IN')}
            {selectedSize ? ` · ${selectedSize}` : ''}
          </p>
        </div>
        <button
          type="button"
          disabled={outOfStock}
          onClick={() => handleAdd(false)}
          className="shrink-0 px-5 min-h-[44px] bg-[#101010] text-[#F5F1E8] hover:bg-[#292929] disabled:opacity-45 text-[11px] font-semibold tracking-[0.14em] uppercase transition-colors cursor-pointer whitespace-nowrap"
        >
          {outOfStock ? 'Sold Out' : selectedSize ? 'Add to Bag' : 'Select Size'}
        </button>
      </div>
    </div>
  );
}
