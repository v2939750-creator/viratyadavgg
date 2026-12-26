import { Heart } from 'lucide-react';
import { useMemo } from 'react';
import { ProductCard } from '../components/ProductCard.tsx';
import { useStore } from '../context/StoreContext.tsx';

export function WishlistPage() {
  const { wishlistIds, allProductsCache, navigate } = useStore();

  const savedProducts = useMemo(
    () => allProductsCache.filter((p) => wishlistIds.includes(p.id)),
    [allProductsCache, wishlistIds]
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 lg:py-16">
      <div className="border-b border-[#101010]/10 pb-6">
        <p className="text-xs tracking-[0.2em] uppercase text-[#B49A68]">Saved Archive</p>
        <h1 className="font-display text-4xl sm:text-5xl text-[#101010] mt-1">
          Wishlist ({savedProducts.length})
        </h1>
      </div>

      {savedProducts.length === 0 ? (
        <div className="py-20 text-center space-y-4">
          <Heart className="w-8 h-8 text-[#B49A68] mx-auto" />
          <h2 className="font-display text-2xl">No saved pieces yet</h2>
          <p className="text-sm text-[#292929]/75">
            Tap the heart icon on any ZEVRN garment to curate your personal wishlist.
          </p>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="px-6 py-3 bg-[#101010] text-[#F5F1E8] text-xs uppercase tracking-[0.14em] cursor-pointer"
          >
            Explore Shop
          </button>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {savedProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
