import { ArrowRight, Banknote, Minus, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { EditorialImage } from '../components/EditorialImage.tsx';
import { useStore } from '../context/StoreContext.tsx';

export function CartPage() {
  const { cart, cartSubtotal, updateCartQty, removeFromCart, navigate, siteSettings, showToast } =
    useStore();
  const [couponCode, setCouponCode] = useState('');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [appliedCode, setAppliedCode] = useState<string | null>(null);

  const { freeShippingThreshold, standardShippingFee } = siteSettings.checkoutConfig;
  const netSubtotal = Math.max(0, cartSubtotal - discountAmount);
  const shippingFee = cartSubtotal === 0 || netSubtotal >= freeShippingThreshold ? 0 : standardShippingFee;
  const total = netSubtotal + shippingFee;

  const applyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponCode, subtotal: cartSubtotal }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Invalid coupon');
      setDiscountAmount(data.discountAmount);
      setAppliedCode(data.coupon.code);
      showToast(`Coupon ${data.coupon.code} applied`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to apply coupon');
    }
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-5">
        <p className="text-xs tracking-[0.2em] uppercase text-[#B49A68]">Shopping Bag</p>
        <h1 className="font-display text-4xl text-[#101010]">Your Bag is Empty</h1>
        <p className="text-sm text-[#292929]/75">
          Explore our latest heavyweight capsules and pay conveniently via Cash on Delivery.
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-7 py-3.5 bg-[#101010] text-[#F5F1E8] text-xs font-semibold tracking-[0.16em] uppercase hover:bg-[#292929] cursor-pointer"
        >
          Shop Collection
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 lg:py-16">
      <div className="border-b border-[#101010]/10 pb-6">
        <p className="text-xs tracking-[0.2em] uppercase text-[#B49A68]">Shopping Bag</p>
        <h1 className="font-display text-4xl sm:text-5xl text-[#101010] mt-1">Review Your Selection</h1>
      </div>

      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-8 space-y-6">
          {cart.map((item) => (
            <div
              key={`${item.productId}-${item.size}-${item.color}`}
              className="flex gap-5 bg-[#FFFFFF] border border-[#101010]/10 p-4 sm:p-6"
            >
              <div className="w-24 sm:w-28 aspect-[3/4] bg-[#EBE5D8] shrink-0 overflow-hidden">
                <EditorialImage src={item.image} alt={item.name} className="w-full h-full object-cover" />
              </div>

              <div className="flex-1 flex flex-col justify-between">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-mono text-[#292929]/60">{item.sku}</p>
                    <button
                      type="button"
                      onClick={() => navigate(`/product/${item.slug}`)}
                      className="font-display text-xl sm:text-2xl text-[#101010] hover:text-[#B49A68] text-left cursor-pointer"
                    >
                      {item.name}
                    </button>
                    <p className="text-xs text-[#292929]/75 mt-1">
                      Size: <span className="font-semibold">{item.size}</span> · Colour:{' '}
                      <span className="font-semibold">{item.color}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.productId, item.size, item.color)}
                    aria-label="Remove item"
                    className="p-2 text-[#292929]/60 hover:text-[#101010] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center justify-between pt-4 mt-4 border-t border-[#101010]/10">
                  <div className="inline-flex items-center border border-[#101010]/20">
                    <button
                      type="button"
                      onClick={() =>
                        updateCartQty(item.productId, item.size, item.color, item.quantity - 1)
                      }
                      className="p-2 hover:bg-[#F5F1E8] cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-4 text-xs font-mono tabular-nums">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateCartQty(item.productId, item.size, item.color, item.quantity + 1)
                      }
                      className="p-2 hover:bg-[#F5F1E8] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <p className="text-sm font-semibold text-[#101010]">
                      ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                    </p>
                    <p className="text-[11px] text-[#292929]/60">₹{item.price.toLocaleString('en-IN')} each</p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <aside className="lg:col-span-4 bg-[#FFFFFF] border border-[#101010]/10 p-6 sm:p-8 space-y-6">
          <h2 className="font-display text-2xl text-[#101010]">Order Summary</h2>

          <form onSubmit={applyCoupon} className="flex gap-2">
            <input
              type="text"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              placeholder="Coupon code (e.g. ZEVRN10)"
              className="flex-1 border border-[#101010]/20 px-3 py-2.5 text-xs uppercase font-mono focus:outline-none focus:border-[#101010]"
            />
            <button
              type="submit"
              className="px-4 py-2.5 bg-[#101010] text-[#F5F1E8] text-xs font-medium uppercase tracking-wider cursor-pointer"
            >
              Apply
            </button>
          </form>

          <div className="space-y-2.5 text-sm pt-2 border-t border-[#101010]/10">
            <div className="flex justify-between text-[#292929]">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">₹{cartSubtotal.toLocaleString('en-IN')}</span>
            </div>
            {appliedCode && discountAmount > 0 && (
              <div className="flex justify-between text-[#B49A68]">
                <span>Discount ({appliedCode})</span>
                <span className="font-mono tabular-nums">-₹{discountAmount.toLocaleString('en-IN')}</span>
              </div>
            )}
            <div className="flex justify-between text-[#292929]">
              <span>Shipping</span>
              <span className="font-mono tabular-nums">
                {shippingFee === 0 ? 'Complimentary' : `₹${shippingFee}`}
              </span>
            </div>
            <div className="flex justify-between font-semibold text-base text-[#101010] pt-3 border-t border-[#101010]/10">
              <span>COD Payable Total</span>
              <span className="font-mono tabular-nums">₹{total.toLocaleString('en-IN')}</span>
            </div>
          </div>

          <div className="bg-[#F5F1E8] p-3.5 text-xs text-[#292929] flex items-start gap-2.5">
            <Banknote className="w-4 h-4 text-[#B49A68] shrink-0 mt-0.5" />
            <span>100% Cash on Delivery Only. Pay in cash when your parcel arrives.</span>
          </div>

          <button
            type="button"
            onClick={() => navigate('/checkout')}
            className="w-full py-3.5 bg-[#101010] text-[#F5F1E8] hover:bg-[#292929] text-xs font-semibold tracking-[0.16em] uppercase flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Proceed to COD Checkout</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </aside>
      </div>
    </div>
  );
}
