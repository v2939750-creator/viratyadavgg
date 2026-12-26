import { Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext.tsx';
import { EditorialImage } from './EditorialImage.tsx';

export function SearchModal() {
  const { isSearchOpen, setIsSearchOpen, allProductsCache, navigate } = useStore();
  const [query, setQuery] = useState('');
  const [rendered, setRendered] = useState(isSearchOpen);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (isSearchOpen) {
      setRendered(true);
      if (prefersReduced) {
        setVisible(true);
        return;
      }
      let raf2 = 0;
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => setVisible(true));
      });
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
      };
    }

    setVisible(false);
    if (prefersReduced) {
      setRendered(false);
      return;
    }
    const timer = window.setTimeout(() => setRendered(false), 220);
    return () => window.clearTimeout(timer);
  }, [isSearchOpen]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allProductsCache.slice(0, 4);
    return allProductsCache
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [query, allProductsCache]);

  if (!rendered) return null;

  const go = (href: string) => {
    setIsSearchOpen(false);
    setQuery('');
    navigate(href);
  };

  return (
    <div
      className={`fixed inset-0 z-50 bg-[#101010]/70 backdrop-blur-xs flex items-start justify-center pt-16 sm:pt-24 px-4 transition-opacity duration-200 ease-out ${
        visible ? 'opacity-100' : 'opacity-0 pointer-events-none'
      }`}
    >
      <div className="fixed inset-0" onClick={() => setIsSearchOpen(false)} aria-hidden="true" />
      <div
        className={`relative z-10 w-full max-w-2xl bg-[#F5F1E8] text-[#101010] border border-[#101010]/15 p-6 sm:p-8 transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          visible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-3'
        }`}
      >
        <div className="flex items-center gap-3 border-b border-[#101010]/20 pb-4">
          <Search className="w-5 h-5 text-[#B49A68] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search oversized tees, hoodies, trousers, SKU..."
            className="w-full bg-transparent text-base sm:text-lg focus:outline-none placeholder:text-[#292929]/50"
          />
          <button
            type="button"
            onClick={() => setIsSearchOpen(false)}
            aria-label="Close search"
            className="p-1.5 hover:text-[#B49A68] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 flex flex-wrap gap-2 text-xs">
          {['Oversized T-Shirts', 'Hoodies', 'Sweatshirts', 'Trousers', 'Accessories'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => go(`/category/${cat.toLowerCase().replace(/\s+/g, '-')}`)}
              className="px-3 py-1.5 border border-[#101010]/15 bg-[#FFFFFF] hover:border-[#101010] transition-colors cursor-pointer"
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-80 overflow-y-auto">
          {matches.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => go(`/product/${p.slug}`)}
              className="flex items-center gap-3 p-2 bg-[#FFFFFF] border border-[#101010]/10 hover:border-[#B49A68] text-left transition-colors cursor-pointer"
            >
              <div className="w-14 h-18 shrink-0 bg-[#EBE5D8] overflow-hidden">
                <EditorialImage src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-wider text-[#292929]/65">{p.category}</p>
                <p className="text-sm font-semibold text-[#101010] truncate">{p.name}</p>
                <p className="text-xs font-mono mt-1">
                  ₹{(p.discountPrice ?? p.price).toLocaleString('en-IN')}
                </p>
              </div>
            </button>
          ))}
          {matches.length === 0 && (
            <p className="text-sm text-[#292929]/70 col-span-2 py-4">No pieces match "{query}".</p>
          )}
        </div>
      </div>
    </div>
  );
}
