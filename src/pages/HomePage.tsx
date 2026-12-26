import { ArrowRight, Check, Instagram, Star } from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { EditorialImage } from '../components/EditorialImage.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { ScrollReveal } from '../components/ScrollReveal.tsx';
import { useStore } from '../context/StoreContext.tsx';
import type { HomepageSectionKey, Product } from '../types/index.ts';

export function HomePage() {
  const { siteSettings, allProductsCache, navigate, showToast } = useStore();
  const [activeShelf, setActiveShelf] = useState<'new' | 'best'>('new');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterDone, setNewsletterDone] = useState(false);
  const [submittingNews, setSubmittingNews] = useState(false);

  const newArrivals = useMemo(
    () => allProductsCache.filter((p) => p.isNewArrival).slice(0, 4),
    [allProductsCache]
  );
  const bestSellers = useMemo(
    () => allProductsCache.filter((p) => p.isBestSeller).slice(0, 4),
    [allProductsCache]
  );

  const {
    hero,
    featuredProductsSection,
    homepageCategories,
    collectionsSection,
    featuredCollections,
    promotionalBanners,
    exclusiveBanner,
    brandStory,
    testimonialsSection,
    testimonials,
    instagramGallery,
    newsletterSection,
    homepageSectionOrder,
  } = siteSettings;

  const featuredShowcase = useMemo(() => {
    const selectedIds = featuredProductsSection?.selectedProductIds || [];
    const maxCount = Math.max(1, featuredProductsSection?.maxCount || 3);
    if (selectedIds.length > 0) {
      const byId = new Map(allProductsCache.map((p) => [p.id, p]));
      const ordered = selectedIds.map((id) => byId.get(id)).filter((p): p is Product => Boolean(p));
      if (ordered.length > 0) return ordered.slice(0, maxCount);
    }
    return allProductsCache.filter((p) => p.isFeatured).slice(0, maxCount);
  }, [allProductsCache, featuredProductsSection]);

  const visibleCategories = (homepageCategories?.items || []).filter((c) => c.visible !== false);
  const visibleCollections = (featuredCollections || []).filter((c) => c.visible !== false);
  const visibleBanners =
    promotionalBanners && promotionalBanners.length > 0
      ? promotionalBanners.filter((b) => b.visible !== false)
      : [{ id: 'exclusive-default', ...exclusiveBanner, visible: true }];
  const visibleTestimonials = (testimonials || []).filter((t) => t.visible !== false);

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubmittingNews(true);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Subscription failed');
      setNewsletterDone(true);
      setNewsletterEmail('');
      showToast('Welcome to the ZEVRN private list.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to subscribe');
    } finally {
      setSubmittingNews(false);
    }
  };

  const renderSection = (key: HomepageSectionKey) => {
    switch (key) {
      case 'hero': {
        if (hero.visible === false) return null;
        if (hero.layout === 'split') {
          return (
            <section key="hero" className="bg-[#101010] text-[#F5F1E8]">
              <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[76vh]">
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5 }}
                  className="lg:col-span-6 px-4 sm:px-8 lg:px-12 py-16 flex flex-col justify-center"
                >
                  <p className="text-xs tracking-[0.24em] uppercase text-[#B49A68] mb-3">
                    {hero.eyebrow || 'Wear Your Identity · Define Your Era'}
                  </p>
                  <h1 className="font-display text-4xl sm:text-6xl font-medium tracking-tight text-[#FFFFFF] leading-[1.04]">
                    {hero.headline}
                  </h1>
                  <p className="mt-4 text-base sm:text-lg text-[#F5F1E8]/85 max-w-lg leading-relaxed">
                    {hero.description}
                  </p>
                  <div className="mt-8 flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={() => navigate(hero.primaryCtaHref || '/shop')}
                      className="px-7 py-3.5 bg-[#F5F1E8] text-[#101010] hover:bg-[#B49A68] text-xs font-semibold tracking-[0.16em] uppercase transition-colors inline-flex items-center gap-2.5 cursor-pointer"
                    >
                      <span>{hero.primaryCtaLabel}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    {hero.secondaryCtaLabel && (
                      <button
                        type="button"
                        onClick={() => navigate(hero.secondaryCtaHref || '/collections')}
                        className="px-7 py-3.5 border border-[#F5F1E8]/50 text-[#F5F1E8] hover:border-[#B49A68] hover:text-[#B49A68] text-xs font-semibold tracking-[0.16em] uppercase transition-colors cursor-pointer"
                      >
                        {hero.secondaryCtaLabel}
                      </button>
                    )}
                  </div>
                </motion.div>
                <div className="lg:col-span-6 min-h-[380px] relative overflow-hidden">
                  <EditorialImage
                    src={hero.imageUrl}
                    alt={hero.headline}
                    className="zevrn-hero-settle w-full h-full object-cover object-center"
                    priority
                  />
                </div>
              </div>
            </section>
          );
        }

        const isCentered = hero.layout === 'centered';
        return (
          <section
            key="hero"
            className={`relative min-h-[82vh] lg:min-h-[88vh] w-full bg-[#101010] text-[#F5F1E8] flex ${
              isCentered ? 'items-center text-center' : 'items-end'
            } overflow-hidden`}
          >
            <div className="absolute inset-0">
              <EditorialImage
                src={hero.imageUrl}
                alt="ZEVRN Luxury Streetwear Campaign"
                className="zevrn-hero-settle w-full h-full object-cover object-center"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#101010]/90 via-[#101010]/45 to-[#101010]/20" />
            </div>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className={`relative z-10 w-full max-w-[1440px] mx-auto px-4 sm:px-8 pb-14 sm:pb-20 pt-24 ${
                isCentered ? 'flex flex-col items-center' : ''
              }`}
            >
              <p className="text-xs tracking-[0.24em] uppercase text-[#B49A68] mb-3">
                {hero.eyebrow || 'Wear Your Identity · Define Your Era'}
              </p>
              <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl font-medium tracking-tight text-[#FFFFFF] max-w-3xl text-balance leading-[1.03]">
                {hero.headline}
              </h1>
              <p className="mt-4 text-base sm:text-lg text-[#F5F1E8]/85 max-w-xl leading-relaxed">
                {hero.description}
              </p>

              <div className={`mt-8 flex flex-wrap items-center gap-4 ${isCentered ? 'justify-center' : ''}`}>
                <button
                  type="button"
                  onClick={() => navigate(hero.primaryCtaHref || '/shop')}
                  className="px-7 py-3.5 bg-[#F5F1E8] text-[#101010] hover:bg-[#B49A68] hover:text-[#101010] text-xs font-semibold tracking-[0.16em] uppercase transition-colors inline-flex items-center gap-2.5 cursor-pointer"
                >
                  <span>{hero.primaryCtaLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                {hero.secondaryCtaLabel && (
                  <button
                    type="button"
                    onClick={() => navigate(hero.secondaryCtaHref || '/collections')}
                    className="px-7 py-3.5 border border-[#F5F1E8]/50 text-[#F5F1E8] hover:border-[#B49A68] hover:text-[#B49A68] text-xs font-semibold tracking-[0.16em] uppercase transition-colors cursor-pointer"
                  >
                    {hero.secondaryCtaLabel}
                  </button>
                )}
              </div>
            </motion.div>
          </section>
        );
      }

      case 'curatedShelf':
        return (
          <section key="curatedShelf" className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16 lg:py-24">
            <ScrollReveal>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 border-b border-[#101010]/10 pb-6">
                <div>
                  <p className="text-xs tracking-[0.2em] uppercase text-[#B49A68]">Curated Wardrobe</p>
                  <h2 className="font-display text-3xl sm:text-4xl text-[#101010] mt-1">
                    {activeShelf === 'new' ? 'New Arrivals' : 'Best Sellers'}
                  </h2>
                </div>

                <div className="flex items-center gap-6">
                  <div className="inline-flex border border-[#101010]/15 bg-[#FFFFFF] p-1">
                    <button
                      type="button"
                      onClick={() => setActiveShelf('new')}
                      className={`px-4 py-2 text-xs font-medium tracking-wider uppercase transition-colors cursor-pointer ${
                        activeShelf === 'new' ? 'bg-[#101010] text-[#F5F1E8]' : 'text-[#292929] hover:text-[#101010]'
                      }`}
                    >
                      New Arrivals
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveShelf('best')}
                      className={`px-4 py-2 text-xs font-medium tracking-wider uppercase transition-colors cursor-pointer ${
                        activeShelf === 'best' ? 'bg-[#101010] text-[#F5F1E8]' : 'text-[#292929] hover:text-[#101010]'
                      }`}
                    >
                      Best Sellers
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(activeShelf === 'new' ? '/new-arrivals' : '/best-sellers')}
                    className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.14em] uppercase text-[#101010] hover:text-[#B49A68] transition-colors cursor-pointer"
                  >
                    <span>View All</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </ScrollReveal>

            <div
              key={activeShelf}
              className="zevrn-page-enter mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8"
            >
              {(activeShelf === 'new' ? newArrivals : bestSellers).map((product, idx) => (
                <ScrollReveal key={product.id} stagger={idx % 4}>
                  <ProductCard product={product} />
                </ScrollReveal>
              ))}
            </div>
          </section>
        );

      case 'categories':
        if (homepageCategories?.visible === false || visibleCategories.length === 0) return null;
        return (
          <section key="categories" className="max-w-[1440px] mx-auto px-4 sm:px-8 pb-16 lg:pb-24">
            <ScrollReveal>
              <div className="flex items-end justify-between gap-4 mb-8">
                <div>
                  <p className="text-xs tracking-[0.2em] uppercase text-[#B49A68]">
                    {homepageCategories.eyebrow}
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl text-[#101010] mt-1">
                    {homepageCategories.heading}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/shop')}
                  className="text-xs font-semibold tracking-[0.14em] uppercase text-[#101010] hover:text-[#B49A68] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>All Categories</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </ScrollReveal>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {visibleCategories.map((cat, idx) => (
                <ScrollReveal key={cat.id} stagger={idx % 4} variant="image">
                  <article
                    onClick={() => navigate(`/category/${cat.slug}`)}
                    className="group cursor-pointer bg-[#FFFFFF] border border-[#101010]/10 overflow-hidden hover:border-[#101010] transition-colors h-full"
                  >
                    <div className="aspect-[4/5] bg-[#EBE5D8] overflow-hidden">
                      <EditorialImage
                        src={cat.imageUrl}
                        alt={cat.name}
                        className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      />
                    </div>
                    <div className="p-4">
                      <h3 className="font-display text-xl text-[#101010] group-hover:text-[#B49A68] transition-colors">
                        {cat.name}
                      </h3>
                      {cat.description && (
                        <p className="text-xs text-[#292929]/75 mt-1 line-clamp-2">{cat.description}</p>
                      )}
                    </div>
                  </article>
                </ScrollReveal>
              ))}
            </div>
          </section>
        );

      case 'collections':
        if (collectionsSection?.visible === false || visibleCollections.length === 0) return null;
        return (
          <section key="collections" className="bg-[#FFFFFF] border-y border-[#101010]/10 py-16 lg:py-24">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-8">
              <ScrollReveal>
                <div className="flex items-end justify-between gap-4 mb-10">
                  <div>
                    <p className="text-xs tracking-[0.2em] uppercase text-[#B49A68]">
                      {collectionsSection?.eyebrow || 'Capsules'}
                    </p>
                    <h2 className="font-display text-3xl sm:text-4xl text-[#101010] mt-1">
                      {collectionsSection?.heading || 'Featured Collections'}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/collections')}
                    className="text-xs font-semibold tracking-[0.14em] uppercase text-[#101010] hover:text-[#B49A68] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>All Capsules</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </ScrollReveal>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
                {visibleCollections.map((col, idx) => (
                  <ScrollReveal key={col.slug} stagger={idx % 3} variant="image">
                    <article
                      onClick={() => navigate(`/collections/${col.slug}`)}
                      className="group cursor-pointer relative overflow-hidden bg-[#101010] aspect-[3/4] flex items-end"
                    >
                      <EditorialImage
                        src={col.image}
                        alt={col.title}
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#101010]/90 via-[#101010]/30 to-transparent" />
                      <div className="relative z-10 p-6 sm:p-8 text-[#F5F1E8]">
                        <p className="text-[11px] tracking-[0.18em] uppercase text-[#B49A68]">{col.season}</p>
                        <h3 className="font-display text-2xl sm:text-3xl mt-1">{col.title}</h3>
                        <p className="mt-2 text-sm text-[#F5F1E8]/80 line-clamp-2">{col.description}</p>
                        <span className="mt-4 inline-flex items-center gap-1.5 text-xs tracking-[0.14em] uppercase text-[#F5F1E8] group-hover:text-[#B49A68] transition-colors">
                          Explore Capsule <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                        </span>
                      </div>
                    </article>
                  </ScrollReveal>
                ))}
              </div>
            </div>
          </section>
        );

      case 'featuredProducts':
        if (featuredProductsSection?.visible === false || featuredShowcase.length === 0) return null;
        return (
          <section key="featuredProducts" className="max-w-[1440px] mx-auto px-4 sm:px-8 pt-16 lg:pt-24">
            <ScrollReveal>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
                <div>
                  <p className="text-xs tracking-[0.2em] uppercase text-[#B49A68]">
                    {featuredProductsSection?.eyebrow || 'Signature Silhouettes'}
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl text-[#101010] mt-1">
                    {featuredProductsSection?.heading || 'Atelier Showcase'}
                  </h2>
                  {featuredProductsSection?.description && (
                    <p className="text-sm text-[#292929]/75 mt-1 max-w-xl">
                      {featuredProductsSection.description}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/shop')}
                  className="text-xs font-semibold tracking-[0.14em] uppercase text-[#101010] hover:text-[#B49A68] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Shop All Pieces</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </ScrollReveal>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
              {featuredShowcase.map((product, idx) => (
                <ScrollReveal key={product.id} stagger={idx % 3}>
                  <ProductCard product={product} />
                </ScrollReveal>
              ))}
            </div>
          </section>
        );

      case 'promotionalBanners':
        if (visibleBanners.length === 0) return null;
        return (
          <section key="promotionalBanners" className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16 lg:py-24 space-y-10">
            {visibleBanners.map((banner) => (
              <ScrollReveal key={banner.id} variant="image">
                <div className="relative bg-[#101010] text-[#F5F1E8] grid grid-cols-1 lg:grid-cols-12 items-stretch overflow-hidden group">
                  <div className="lg:col-span-6 p-8 sm:p-12 lg:p-16 flex flex-col justify-center">
                    <p className="text-xs tracking-[0.22em] uppercase text-[#B49A68]">{banner.eyebrow}</p>
                    <h2 className="font-display text-3xl sm:text-5xl text-[#FFFFFF] mt-3 text-balance">
                      {banner.headline}
                    </h2>
                    <p className="mt-4 text-sm sm:text-base text-[#F5F1E8]/80 leading-relaxed max-w-lg">
                      {banner.description}
                    </p>
                    <div className="mt-8">
                      <button
                        type="button"
                        onClick={() => navigate(banner.ctaHref || '/collections')}
                        className="px-7 py-3.5 bg-[#B49A68] text-[#101010] hover:bg-[#F5F1E8] text-xs font-semibold tracking-[0.16em] uppercase transition-colors inline-flex items-center gap-2 cursor-pointer"
                      >
                        <span>{banner.ctaLabel}</span>
                        <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5" />
                      </button>
                    </div>
                  </div>
                  <div className="lg:col-span-6 min-h-[320px] lg:min-h-[440px] overflow-hidden">
                    <EditorialImage
                      src={banner.imageUrl}
                      alt={banner.headline}
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    />
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </section>
        );

      case 'brandStory':
        if (brandStory.visible === false) return null;
        return (
          <section key="brandStory" className="bg-[#FFFFFF] border-y border-[#101010]/10 py-16 lg:py-24">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-stretch">
              <ScrollReveal variant="image" className="lg:col-span-6 min-h-[340px] overflow-hidden bg-[#101010]">
                <EditorialImage
                  src={brandStory.imageUrl}
                  alt="ZEVRN Atelier Craftsmanship"
                  className="w-full h-full object-cover transition-transform duration-700 ease-out hover:scale-[1.03]"
                />
              </ScrollReveal>
              <ScrollReveal stagger={1} className="lg:col-span-6 flex flex-col justify-center space-y-5">
                <p className="text-xs tracking-[0.22em] uppercase text-[#B49A68]">{brandStory.eyebrow}</p>
                <h2 className="font-display text-3xl sm:text-5xl text-[#101010] text-balance leading-tight">
                  {brandStory.headline}
                </h2>
                {brandStory.paragraphs.map((para, i) => (
                  <p key={i} className="text-sm sm:text-base text-[#292929]/85 leading-relaxed">
                    {para}
                  </p>
                ))}
                <div className="pt-4 flex flex-wrap gap-6 border-t border-[#101010]/10 text-xs uppercase tracking-[0.14em] text-[#292929]">
                  <span>320–460 GSM Custom Milled Cotton</span>
                  <span aria-hidden="true">·</span>
                  <span>100% Cash on Delivery</span>
                  <span aria-hidden="true">·</span>
                  <span>7-Day Easy Exchange</span>
                </div>
              </ScrollReveal>
            </div>
          </section>
        );

      case 'testimonials':
        if (testimonialsSection?.visible === false || visibleTestimonials.length === 0) return null;
        return (
          <section key="testimonials" className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16 lg:py-24">
            <ScrollReveal>
              <div className="max-w-xl mb-12">
                <p className="text-xs tracking-[0.2em] uppercase text-[#B49A68]">
                  {testimonialsSection?.eyebrow || 'Client Dispatches'}
                </p>
                <h2 className="font-display text-3xl sm:text-4xl text-[#101010] mt-1">
                  {testimonialsSection?.heading || 'Worn Across India'}
                </h2>
              </div>
            </ScrollReveal>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
              {visibleTestimonials.map((t, idx) => (
                <ScrollReveal key={t.id} stagger={idx % 3} className="h-full">
                  <div className="h-full bg-[#FFFFFF] border border-[#101010]/10 p-7 flex flex-col justify-between space-y-6 transition-colors duration-300 hover:border-[#101010]/25">
                    <div className="space-y-4">
                      <div className="flex items-center gap-1 text-[#B49A68]">
                        {Array.from({ length: t.rating }).map((_, rIdx) => (
                          <Star key={rIdx} className="w-3.5 h-3.5 fill-[#B49A68]" />
                        ))}
                      </div>
                      <p className="text-sm text-[#101010] leading-relaxed">"{t.quote}"</p>
                    </div>
                    <div className="pt-4 border-t border-[#101010]/10">
                      <p className="text-sm font-semibold text-[#101010]">{t.name}</p>
                      <p className="text-xs text-[#292929]/70 mt-0.5">
                        {t.city} · {t.garment}
                      </p>
                    </div>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </section>
        );

      case 'instagram':
        if (instagramGallery.visible === false) return null;
        return (
          <section key="instagram" className="bg-[#FFFFFF] border-t border-[#101010]/10 py-16 lg:py-20">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-8">
              <ScrollReveal>
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
                  <div>
                    <p className="text-xs tracking-[0.2em] uppercase text-[#B49A68]">Editorial Journal</p>
                    <h2 className="font-display text-3xl sm:text-4xl text-[#101010] mt-1">
                      {instagramGallery.handle}
                    </h2>
                  </div>
                  <a
                    href={instagramGallery.profileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.14em] uppercase text-[#101010] hover:text-[#B49A68] transition-colors"
                  >
                    <Instagram className="w-4 h-4" />
                    <span>Follow on Instagram</span>
                  </a>
                </div>
              </ScrollReveal>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
                {instagramGallery.posts.map((post, idx) => (
                  <ScrollReveal key={post.id} stagger={idx % 6} variant="image">
                    <a
                      href={instagramGallery.profileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block group relative aspect-[3/4] overflow-hidden bg-[#EBE5D8]"
                    >
                      <EditorialImage
                        src={post.imageUrl}
                        alt={post.caption}
                        className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-[#101010]/0 group-hover:bg-[#101010]/40 transition-colors duration-300 flex items-end p-3">
                        <p className="text-[11px] text-[#F5F1E8] opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300 line-clamp-2">
                          {post.caption}
                        </p>
                      </div>
                    </a>
                  </ScrollReveal>
                ))}
              </div>
            </div>
          </section>
        );

      case 'newsletter':
        if (newsletterSection?.visible === false) return null;
        return (
          <section key="newsletter" className="bg-[#F5F1E8] border-t border-[#101010]/10 py-16 lg:py-20">
            <ScrollReveal>
              <div className="max-w-2xl mx-auto px-4 text-center space-y-5">
                <p className="text-xs tracking-[0.22em] uppercase text-[#B49A68]">
                  {newsletterSection?.eyebrow || 'Private Access'}
                </p>
                <h2 className="font-display text-3xl sm:text-4xl text-[#101010]">
                  {newsletterSection?.heading || 'Receive Capsule Dispatches'}
                </h2>
                <p className="text-sm text-[#292929]/80">
                  {newsletterSection?.description ||
                    'First access to limited heavyweight drops, atelier releases, and private restock alerts.'}
                </p>

                {newsletterDone ? (
                  <div className="zevrn-modal-panel inline-flex items-center gap-2 px-5 py-3 bg-[#101010] text-[#F5F1E8] text-xs tracking-wider uppercase">
                    <Check className="w-4 h-4 text-[#B49A68]" />
                    <span>You are on the ZEVRN private list</span>
                  </div>
                ) : (
                  <form onSubmit={handleNewsletter} className="mt-6 flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
                    <input
                      type="email"
                      required
                      value={newsletterEmail}
                      onChange={(e) => setNewsletterEmail(e.target.value)}
                      placeholder="Enter your email address"
                      className="flex-1 bg-[#FFFFFF] border border-[#101010]/20 px-4 py-3 text-sm transition-colors focus:outline-none focus:border-[#101010]"
                    />
                    <button
                      type="submit"
                      disabled={submittingNews}
                      className="px-6 py-3 bg-[#101010] text-[#F5F1E8] hover:bg-[#292929] transition-colors disabled:opacity-50 text-xs font-semibold tracking-[0.16em] uppercase whitespace-nowrap cursor-pointer"
                    >
                      {submittingNews ? 'Joining...' : newsletterSection?.buttonLabel || 'Subscribe'}
                    </button>
                  </form>
                )}
              </div>
            </ScrollReveal>
          </section>
        );
    }
  };

  const sectionOrder: HomepageSectionKey[] =
    homepageSectionOrder && homepageSectionOrder.length > 0
      ? homepageSectionOrder
      : [
          'hero',
          'curatedShelf',
          'categories',
          'collections',
          'featuredProducts',
          'promotionalBanners',
          'brandStory',
          'testimonials',
          'instagram',
          'newsletter',
        ];

  return <div>{sectionOrder.map((secKey) => renderSection(secKey))}</div>;
}
