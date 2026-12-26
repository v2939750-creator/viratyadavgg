import { SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { EditorialImage } from '../components/EditorialImage.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { ScrollReveal } from '../components/ScrollReveal.tsx';
import { useStore } from '../context/StoreContext.tsx';
import type { Product } from '../types/index.ts';

interface CatalogPageProps {
  mode:
    | 'all'
    | 'new-arrivals'
    | 'best-sellers'
    | 'men'
    | 'women'
    | 'unisex'
    | 'category'
    | 'collections';
  slug?: string;
}

const CATEGORIES = [
  'All',
  'Oversized T-Shirts',
  'T-Shirts',
  'Hoodies',
  'Sweatshirts',
  'Shirts',
  'Trousers',
  'Accessories',
];

const SIZES = ['All', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '28', '30', '32', '34', '36', 'One Size'];

export function CatalogPage({ mode, slug }: CatalogPageProps) {
  const { siteSettings, navigate } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [category, setCategory] = useState<string>('All');
  const [size, setSize] = useState<string>('All');
  const [color, setColor] = useState<string>('All');
  const [maxPrice, setMaxPrice] = useState<number>(10000);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [onlyNew, setOnlyNew] = useState<boolean>(mode === 'new-arrivals');
  const [onlyBest, setOnlyBest] = useState<boolean>(mode === 'best-sellers');
  const [sort, setSort] = useState<string>('newest');

  useEffect(() => {
    setOnlyNew(mode === 'new-arrivals');
    setOnlyBest(mode === 'best-sellers');
    if (mode === 'category' && slug) {
      const matched = CATEGORIES.find((c) => c.toLowerCase().replace(/\s+/g, '-') === slug.toLowerCase());
      setCategory(matched || 'All');
    } else if (mode === 'all') {
      setCategory('All');
    }
  }, [mode, slug]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (category !== 'All') params.set('category', category);
        if (mode === 'men') params.set('gender', 'Men');
        if (mode === 'women') params.set('gender', 'Women');
        if (mode === 'unisex') params.set('gender', 'Unisex');
        if (mode === 'collections' && slug) params.set('collection', slug);
        if (size !== 'All') params.set('size', size);
        if (color !== 'All') params.set('color', color);
        if (maxPrice < 10000) params.set('maxPrice', String(maxPrice));
        if (inStockOnly) params.set('inStock', 'true');
        if (onlyNew) params.set('newArrival', 'true');
        if (onlyBest) params.set('bestSeller', 'true');
        if (sort !== 'newest') params.set('sort', sort);

        const res = await fetch(`/api/products?${params.toString()}`);
        if (res.ok && active) {
          setProducts((await res.json()) as Product[]);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [mode, slug, category, size, color, maxPrice, inStockOnly, onlyNew, onlyBest, sort]);

  const pageHeader = useMemo(() => {
    if (mode === 'new-arrivals') return { title: 'New Arrivals', eyebrow: 'Latest Atelier Releases' };
    if (mode === 'best-sellers') return { title: 'Best Sellers', eyebrow: 'Most Requested Silhouettes' };
    if (mode === 'men') return { title: 'Men', eyebrow: 'Structured Menswear & Unisex' };
    if (mode === 'women') return { title: 'Women', eyebrow: 'Sculpted Womenswear & Unisex' };
    if (mode === 'unisex') return { title: 'Unisex', eyebrow: 'Genderless Architectural Cuts' };
    if (mode === 'category' && slug) {
      const catLabel = CATEGORIES.find((c) => c.toLowerCase().replace(/\s+/g, '-') === slug.toLowerCase()) || slug;
      return { title: catLabel, eyebrow: 'ZEVRN Category' };
    }
    if (mode === 'collections' && slug) {
      const found = siteSettings.featuredCollections.find((c) => c.slug === slug);
      return {
        title: found?.title || 'Collection',
        eyebrow: found?.season || 'Curated Capsule',
      };
    }
    if (mode === 'collections') return { title: 'Collections', eyebrow: 'Seasonal Capsules' };
    return { title: 'Shop All', eyebrow: 'Complete ZEVRN Wardrobe' };
  }, [mode, slug, siteSettings.featuredCollections]);

  const resetFilters = () => {
    setCategory('All');
    setSize('All');
    setColor('All');
    setMaxPrice(10000);
    setInStockOnly(false);
    setOnlyNew(mode === 'new-arrivals');
    setOnlyBest(mode === 'best-sellers');
    setSort('newest');
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 lg:py-16">
      {/* Collections overview cards when visiting /collections without slug */}
      {mode === 'collections' && !slug && (
        <div className="mb-14">
          <p className="text-xs tracking-[0.22em] uppercase text-[#B49A68]">Capsules</p>
          <h1 className="font-display text-4xl sm:text-5xl text-[#101010] mt-1">ZEVRN Collections</h1>
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            {siteSettings.featuredCollections.map((col, idx) => (
              <ScrollReveal key={col.slug} stagger={idx % 3} variant="image">
                <div
                  onClick={() => navigate(`/collections/${col.slug}`)}
                  className="group cursor-pointer bg-[#FFFFFF] border border-[#101010]/10 overflow-hidden h-full transition-colors hover:border-[#101010]/40"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#EBE5D8]">
                    <EditorialImage
                      src={col.image}
                      alt={col.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                    />
                  </div>
                  <div className="p-6">
                    <p className="text-[11px] uppercase tracking-[0.16em] text-[#B49A68]">{col.season}</p>
                    <h2 className="font-display text-2xl text-[#101010] mt-1 group-hover:text-[#B49A68] transition-colors">{col.title}</h2>
                    <p className="text-sm text-[#292929]/80 mt-2">{col.description}</p>
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      )}

      {/* Header & Sort Bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#101010]/10 pb-6">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-[#B49A68]">{pageHeader.eyebrow}</p>
          <h1 className="font-display text-4xl sm:text-5xl text-[#101010] mt-1">{pageHeader.title}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(!mobileFiltersOpen)}
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2 border border-[#101010]/20 bg-[#FFFFFF] text-xs font-medium uppercase tracking-wider cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters</span>
          </button>

          <span className="text-xs text-[#292929]/70 font-mono tabular-nums">
            {products.length} {products.length === 1 ? 'piece' : 'pieces'}
          </span>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort products"
            className="bg-[#FFFFFF] border border-[#101010]/20 px-3 py-2 text-xs font-medium focus:outline-none"
          >
            <option value="newest">Sort: Featured & Newest</option>
            <option value="best-sellers">Sort: Best Sellers</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Sidebar Filters */}
        <aside
          className={`lg:col-span-3 space-y-7 ${
            mobileFiltersOpen ? 'block bg-[#FFFFFF] p-6 border border-[#101010]/10' : 'hidden lg:block'
          }`}
        >
          <div className="flex items-center justify-between lg:hidden">
            <h2 className="font-display text-xl">Refine Selection</h2>
            <button type="button" onClick={() => setMobileFiltersOpen(false)}>
              <X className="w-4 h-4" />
            </button>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#101010] mb-3">
              Category
            </h3>
            <div className="space-y-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`block w-full text-left text-sm py-1 transition-colors cursor-pointer ${
                    category === cat ? 'font-semibold text-[#101010] underline underline-offset-4 decoration-[#B49A68]' : 'text-[#292929]/75 hover:text-[#101010]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-5 border-t border-[#101010]/10">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#101010] mb-3">
              Size
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {SIZES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSize(s)}
                  className={`px-2.5 py-1.5 text-xs border transition-colors cursor-pointer ${
                    size === s
                      ? 'bg-[#101010] text-[#F5F1E8] border-[#101010]'
                      : 'bg-[#FFFFFF] text-[#292929] border-[#101010]/15 hover:border-[#101010]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-5 border-t border-[#101010]/10">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#101010] mb-3">
              Colour Palette
            </h3>
            <div className="space-y-1.5">
              {['All', 'Black', 'Charcoal', 'Ivory', 'White'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`block w-full text-left text-sm py-1 cursor-pointer ${
                    color === c ? 'font-semibold text-[#101010]' : 'text-[#292929]/75 hover:text-[#101010]'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-5 border-t border-[#101010]/10">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold uppercase tracking-[0.14em]">Max Price</span>
              <span className="font-mono tabular-nums">₹{maxPrice.toLocaleString('en-IN')}</span>
            </div>
            <input
              type="range"
              min={1500}
              max={10000}
              step={500}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-[#101010]"
            />
          </div>

          <div className="pt-5 border-t border-[#101010]/10 space-y-2.5 text-sm">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="accent-[#101010]"
              />
              <span>In Stock Only</span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyNew}
                onChange={(e) => setOnlyNew(e.target.checked)}
                className="accent-[#101010]"
              />
              <span>New Arrivals</span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyBest}
                onChange={(e) => setOnlyBest(e.target.checked)}
                className="accent-[#101010]"
              />
              <span>Best Sellers</span>
            </label>
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="w-full py-2.5 border border-[#101010]/20 text-xs font-medium uppercase tracking-wider hover:border-[#101010] cursor-pointer"
          >
            Reset Filters
          </button>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="space-y-3 animate-pulse">
                  <div className="aspect-[3/4] bg-[#EBE5D8]" />
                  <div className="h-3 w-24 bg-[#EBE5D8]" />
                  <div className="h-4 w-48 bg-[#EBE5D8]" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-[#FFFFFF] border border-[#101010]/10 p-12 text-center space-y-4">
              <h2 className="font-display text-2xl text-[#101010]">No matching pieces found.</h2>
              <p className="text-sm text-[#292929]/75">
                Adjust your active filters or explore the complete ZEVRN catalog.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-6 py-3 bg-[#101010] text-[#F5F1E8] text-xs font-medium tracking-[0.14em] uppercase cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
              {products.map((product, idx) => (
                <ScrollReveal key={product.id} stagger={idx % 3}>
                  <ProductCard product={product} />
                </ScrollReveal>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
