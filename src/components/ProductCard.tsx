import { Heart, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import type { Product } from '../types/index.ts';
import { EditorialImage } from './EditorialImage.tsx';

export function ProductCard({ product }: { product: Product }) {
  const { navigate, addToCart, wishlistIds, toggleWishlist } = useStore();
  const isWishlisted = wishlistIds.includes(product.id);
  const effectivePrice = product.discountPrice ?? product.price;
  const outOfStock = product.stock <= 0;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (outOfStock) return;
    addToCart({
      productId: product.id,
      slug: product.slug,
      sku: product.sku,
      name: product.name,
      image: product.images[0] || '',
      price: effectivePrice,
      size: product.sizes[0] || 'M',
      color: product.colors[0]?.name || 'Deep Black',
      quantity: 1,
      maxStock: product.stock,
    });
  };

  return (
    <article
      onClick={() => navigate(`/product/${product.slug}`)}
      className="group cursor-pointer flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#EBE5D8]">
        <EditorialImage
          src={product.images[0]}
          alt={product.name}
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.035]"
        />

        {/* Wishlist affordance */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            void toggleWishlist(product.id);
          }}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
          className="absolute top-3 right-3 p-2.5 bg-[#FFFFFF]/90 text-[#101010] hover:bg-[#101010] hover:text-[#F5F1E8] transition-all duration-200 cursor-pointer"
        >
          <Heart
            className={`w-4 h-4 transition-transform duration-200 active:scale-90 ${
              isWishlisted ? 'fill-[#B49A68] text-[#B49A68]' : ''
            }`}
          />
        </button>

        {/* Quick add bar on hover / desktop */}
        <div className="absolute inset-x-3 bottom-3 opacity-0 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300 ease-out hidden sm:block">
          <button
            type="button"
            disabled={outOfStock}
            onClick={handleQuickAdd}
            className="w-full py-2.5 px-4 bg-[#101010]/95 text-[#F5F1E8] hover:bg-[#292929] disabled:opacity-50 text-xs font-medium tracking-[0.14em] uppercase flex items-center justify-center gap-2 transition-colors duration-200 cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-[#B49A68]" />
            <span>{outOfStock ? 'Sold Out' : `Quick Add · ${product.sizes[0] || 'M'}`}</span>
          </button>
        </div>
      </div>

      <div className="pt-4 space-y-1.5">
        {/* Zero-pill unboxed metadata with typographic separator */}
        <div className="flex items-center gap-2 text-[11px] tracking-[0.12em] uppercase text-[#292929]/70">
          <span>{product.category}</span>
          <span aria-hidden="true">·</span>
          <span>{product.isNewArrival ? 'New Arrival' : product.isBestSeller ? 'Best Seller' : product.gender}</span>
        </div>

        <h3 className="font-sans text-[15px] font-semibold text-[#101010] leading-snug line-clamp-1 group-hover:text-[#B49A68] transition-colors">
          {product.name}
        </h3>

        <div className="flex items-baseline gap-2.5 pt-0.5 tabular-nums font-mono text-sm">
          <span className="font-medium text-[#101010]">₹{effectivePrice.toLocaleString('en-IN')}</span>
          {product.discountPrice && product.discountPrice < product.price && (
            <span className="text-xs text-[#292929]/50 line-through">
              ₹{product.price.toLocaleString('en-IN')}
            </span>
          )}
          <span className="ml-auto text-[11px] font-sans text-[#292929]/65">
            {outOfStock ? 'Out of stock' : 'COD Available'}
          </span>
        </div>
      </div>
    </article>
  );
}
