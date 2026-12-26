import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useStore } from '../context/StoreContext.tsx';
import { EditorialImage } from './EditorialImage.tsx';

export function CartDrawer() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    isCartOpen,
    setIsCartOpen,
    updateCartQty,
    removeFromCart,
    navigate,
    siteSettings,
  } = useStore();

  const [rendered, setRendered] = useState(isCartOpen);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (isCartOpen) {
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
    const timer = window.setTimeout(() => setRendered(false), 260);
    return () => window.clearTimeout(timer);
  }, [isCartOpen]);

  if (!rendered) return null;

  const { freeShippingThreshold, standardShippingFee } = siteSettings.checkoutConfig;
  const remainingForFree = Math.max(0, freeShippingThreshold - cartSubtotal);
  const shippingFee = cartSubtotal === 0 || remainingForFree === 0 ? 0 : standardShippingFee;

  return (
    <div
      className={`fixed inset-0 z-50 flex justify-end bg-[#101010]/60 backdrop-blur-xs transition-opacity duration-250 ease-out ${
        visible ? 'opacity-100' : 'opacity-0 pointer-events-none'
      }`}
    >
      <div
        className="fixed inset-0"
        onClick={() => setIsCartOpen(false)}
        aria-hidden="true"
      />
      <aside
        className={`relative z-10 w-full max-w-md bg-[#F5F1E8] text-[#101010] h-full flex flex-col border-l border-[#101010]/15 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          visible ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="px-6 py-5 border-b border-[#101010]/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-4 h-4 text-[#B49A68]" />
            <h2 className="font-display text-2xl tracking-wide">Your Bag ({cartCount})</h2>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label="Close bag"
            className="p-2 text-[#101010] hover:text-[#B49A68] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Progress */}
        {cart.length > 0 && (
          <div className="px-6 py-3 bg-[#FFFFFF] border-b border-[#101010]/10 text-xs">
            {remainingForFree === 0 ? (
              <p className="text-[#101010] font-medium">
                Complimentary Cash on Delivery Express Shipping unlocked.
              </p>
            ) : (
              <p className="text-[#292929]">
                Add <span className="font-mono font-medium">₹{remainingForFree.toLocaleString('en-IN')}</span> more for complimentary shipping.
              </p>
            )}
            <div className="mt-2 h-1 w-full bg-[#F5F1E8] overflow-hidden">
              <div
                className="h-full bg-[#B49A68] transition-all duration-300"
                style={{ width: `${Math.min(100, (cartSubtotal / freeShippingThreshold) * 100)}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
              <p className="font-display text-2xl text-[#101010]">Your bag is currently empty.</p>
              <p className="text-sm text-[#292929]/75 max-w-xs">
                Explore our heavyweight luxury essentials and order with 100% Cash on Delivery.
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  navigate('/shop');
                }}
                className="px-6 py-3 bg-[#101010] text-[#F5F1E8] text-xs font-medium tracking-[0.14em] uppercase hover:bg-[#292929] cursor-pointer"
              >
                Explore Collection
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={`${item.productId}-${item.size}-${item.color}`}
                className="flex gap-4 pb-5 border-b border-[#101010]/10"
              >
                <div className="w-20 h-26 shrink-0 bg-[#EBE5D8] overflow-hidden">
                  <EditorialImage src={item.image} alt={item.name} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setIsCartOpen(false);
                          navigate(`/product/${item.slug}`);
                        }}
                        className="text-sm font-semibold text-[#101010] hover:text-[#B49A68] text-left line-clamp-1 cursor-pointer"
                      >
                        {item.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId, item.size, item.color)}
                        aria-label="Remove item"
                        className="text-[#292929]/60 hover:text-[#101010] p-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-[#292929]/75 mt-1">
                      Size {item.size} · {item.color}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-[#101010]/20 bg-[#FFFFFF]">
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQty(item.productId, item.size, item.color, item.quantity - 1)
                        }
                        aria-label="Decrease quantity"
                        className="p-1.5 hover:bg-[#F5F1E8] cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-3 text-xs font-mono tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQty(item.productId, item.size, item.color, item.quantity + 1)
                        }
                        aria-label="Increase quantity"
                        className="p-1.5 hover:bg-[#F5F1E8] cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="text-sm font-mono font-medium tabular-nums">
                      ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-6 bg-[#FFFFFF] border-t border-[#101010]/15 space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#292929]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">₹{cartSubtotal.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-[#292929]">
                <span>Shipping</span>
                <span className="font-mono tabular-nums">
                  {shippingFee === 0 ? 'Complimentary' : `₹${shippingFee}`}
                </span>
              </div>
              <div className="flex justify-between font-semibold text-[#101010] pt-2 border-t border-[#101010]/10">
                <span>Cash on Delivery Total</span>
                <span className="font-mono tabular-nums">
                  ₹{(cartSubtotal + shippingFee).toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  navigate('/cart');
                }}
                className="py-3 px-4 border border-[#101010] text-[#101010] hover:bg-[#F5F1E8] text-xs font-medium tracking-[0.14em] uppercase cursor-pointer"
              >
                View Bag
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  navigate('/checkout');
                }}
                className="py-3 px-4 bg-[#101010] text-[#F5F1E8] hover:bg-[#292929] text-xs font-medium tracking-[0.14em] uppercase cursor-pointer"
              >
                COD Checkout
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
