import { Banknote, CheckCircle2, Lock, ShieldCheck, Truck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EditorialImage } from '../components/EditorialImage.tsx';
import { useStore } from '../context/StoreContext.tsx';
import type { CustomerAddress, Order } from '../types/index.ts';

export function CheckoutPage() {
  const {
    cart,
    cartSubtotal,
    clearCart,
    navigate,
    siteSettings,
    customerToken,
    customerUser,
    showToast,
  } = useStore();

  const [customerName, setCustomerName] = useState(customerUser?.name || '');
  const [customerEmail, setCustomerEmail] = useState(customerUser?.email || '');
  const [customerPhone, setCustomerPhone] = useState(customerUser?.phone || '');
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [notes, setNotes] = useState('');
  const [codConfirmed, setCodConfirmed] = useState(true);

  const [savedAddresses, setSavedAddresses] = useState<CustomerAddress[]>([]);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [discountAmount, setDiscountAmount] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const [emailDelivery, setEmailDelivery] = useState<{
    customerStatus: string;
    customerSent: boolean;
    adminStatus: string;
    adminSent: boolean;
  } | null>(null);

  useEffect(() => {
    if (!customerToken) return;
    fetch('/api/account/me', {
      headers: { Authorization: `Bearer ${customerToken}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        if (data.user) {
          setCustomerName((v) => v || data.user.name);
          setCustomerEmail((v) => v || data.user.email);
          setCustomerPhone((v) => v || data.user.phone);
        }
        if (Array.isArray(data.addresses) && data.addresses.length > 0) {
          setSavedAddresses(data.addresses);
          const def = data.addresses.find((a: CustomerAddress) => a.isDefault) || data.addresses[0];
          setAddressLine((v) => v || def.addressLine);
          setCity((v) => v || def.city);
          setStateName((v) => v || def.state);
          setPinCode((v) => v || def.pinCode);
        }
      })
      .catch(() => {});
  }, [customerToken]);

  const { guestCheckoutEnabled, codOnlyMessage, freeShippingThreshold, standardShippingFee } =
    siteSettings.checkoutConfig;

  const netSubtotal = Math.max(0, cartSubtotal - discountAmount);
  const shippingCharge =
    cartSubtotal === 0 || netSubtotal >= freeShippingThreshold ? 0 : standardShippingFee;
  const finalTotal = netSubtotal + shippingCharge;

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponCode, subtotal: cartSubtotal }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Invalid coupon');
      setAppliedCoupon(data.coupon.code);
      setDiscountAmount(data.discountAmount);
      showToast(`Coupon ${data.coupon.code} applied`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Coupon invalid');
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!codConfirmed) {
      setError('Please confirm Cash on Delivery terms to place your order.');
      return;
    }

    setSubmitting(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (customerToken) headers.Authorization = `Bearer ${customerToken}`;

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          addressLine,
          city,
          state: stateName,
          pinCode,
          notes,
          couponCode: appliedCoupon,
          items: cart.map((i) => ({
            productId: i.productId,
            size: i.size,
            color: i.color,
            quantity: i.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to place order');

      setPlacedOrder(data.order);
      setEmailDelivery(data.emailDelivery || null);
      clearCart();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order');
    } finally {
      setSubmitting(false);
    }
  };

  // Order Confirmation Screen
  if (placedOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-8 py-16 lg:py-24">
        <div className="bg-[#FFFFFF] border border-[#101010]/15 p-8 sm:p-12 space-y-8">
          <div className="flex items-start gap-4 border-b border-[#101010]/10 pb-6">
            <CheckCircle2 className="w-8 h-8 text-[#B49A68] shrink-0 mt-1" />
            <div>
              <p className="text-xs tracking-[0.2em] uppercase text-[#B49A68]">Order Confirmed</p>
              <h1 className="font-display text-3xl sm:text-4xl text-[#101010] mt-1">
                YOUR ORDER HAS BEEN PLACED SUCCESSFULLY!
              </h1>
              <p className="text-sm text-[#292929]/80 mt-2">
                Confirmation for <strong>{placedOrder.customerEmail}</strong>:{' '}
                <span className="font-mono text-xs">
                  {emailDelivery?.customerStatus || 'Dispatched'}
                </span>
                {' · '}Admin alert (zevrn74@gmail.com):{' '}
                <span className="font-mono text-xs">
                  {emailDelivery?.adminStatus || 'Recorded'}
                </span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 bg-[#F5F1E8] p-6 border border-[#101010]/10">
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#292929]/70">Unique Order ID</p>
              <p className="font-mono text-base font-semibold text-[#101010] mt-1">
                {placedOrder.orderNumber}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#292929]/70">Payment Method</p>
              <p className="text-sm font-semibold text-[#101010] mt-1">Cash on Delivery</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#292929]/70">COD Amount Due</p>
              <p className="font-mono text-lg font-semibold text-[#101010] tabular-nums mt-1">
                ₹{placedOrder.totalAmount.toLocaleString('en-IN')}
              </p>
            </div>
          </div>

          <div className="space-y-3 text-sm">
            <h2 className="font-semibold uppercase tracking-[0.12em] text-xs text-[#101010]">
              Delivery Details
            </h2>
            <p className="text-[#292929]">
              {placedOrder.customerName} · {placedOrder.customerPhone}
              <br />
              {placedOrder.addressLine}, {placedOrder.city}, {placedOrder.state} — {placedOrder.pinCode}
            </p>
          </div>

          <div className="space-y-3 pt-4 border-t border-[#101010]/10">
            <h2 className="font-semibold uppercase tracking-[0.12em] text-xs text-[#101010]">
              Ordered Pieces
            </h2>
            {placedOrder.items.map((item, idx) => (
              <div key={idx} className="flex justify-between text-sm py-1.5">
                <span>
                  {item.name} ({item.size} / {item.color}) × {item.quantity}
                </span>
                <span className="font-mono tabular-nums">
                  ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-4 pt-4">
            <button
              type="button"
              onClick={() => navigate('/track-order')}
              className="px-6 py-3.5 bg-[#101010] text-[#F5F1E8] text-xs font-semibold tracking-[0.16em] uppercase hover:bg-[#292929] cursor-pointer"
            >
              Track Order
            </button>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="px-6 py-3.5 border border-[#101010] text-[#101010] text-xs font-semibold tracking-[0.16em] uppercase hover:bg-[#F5F1E8] cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
        <h1 className="font-display text-4xl">Your Bag is Empty</h1>
        <p className="text-sm text-[#292929]/75">Add garments to proceed to Cash on Delivery checkout.</p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-7 py-3.5 bg-[#101010] text-[#F5F1E8] text-xs uppercase tracking-[0.16em] cursor-pointer"
        >
          Shop Collection
        </button>
      </div>
    );
  }

  if (!guestCheckoutEnabled && !customerUser) {
    return (
      <div className="max-w-lg mx-auto px-4 py-24 text-center space-y-5 bg-[#FFFFFF] border border-[#101010]/10 my-12 p-10">
        <Lock className="w-8 h-8 text-[#B49A68] mx-auto" />
        <h1 className="font-display text-3xl text-[#101010]">Client Sign-In Required</h1>
        <p className="text-sm text-[#292929]/80">
          Guest checkout is currently disabled by ZEVRN. Please sign in or create an account to place your Cash on Delivery order.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="px-6 py-3 bg-[#101010] text-[#F5F1E8] text-xs uppercase tracking-[0.14em] cursor-pointer"
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => navigate('/register')}
            className="px-6 py-3 border border-[#101010] text-[#101010] text-xs uppercase tracking-[0.14em] cursor-pointer"
          >
            Register
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 lg:py-16">
      <div className="border-b border-[#101010]/10 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-[#B49A68]">100% Cash on Delivery</p>
          <h1 className="font-display text-4xl sm:text-5xl text-[#101010] mt-1">Checkout</h1>
        </div>
        {!customerUser && (
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="text-xs underline underline-offset-4 text-[#292929] hover:text-[#101010] cursor-pointer"
          >
            Returning client? Sign in for saved addresses
          </button>
        )}
      </div>

      <form onSubmit={handlePlaceOrder} className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Left: Delivery & COD Only Payment Section */}
        <div className="lg:col-span-7 space-y-8">
          {savedAddresses.length > 0 && (
            <div className="bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#101010]">
                Saved Addresses
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => {
                      setCustomerName(addr.fullName);
                      setCustomerPhone(addr.phone);
                      setAddressLine(addr.addressLine);
                      setCity(addr.city);
                      setStateName(addr.state);
                      setPinCode(addr.pinCode);
                    }}
                    className="p-3 border border-[#101010]/15 hover:border-[#101010] text-left text-xs space-y-1 cursor-pointer"
                  >
                    <p className="font-semibold uppercase tracking-wider text-[#B49A68]">{addr.label}</p>
                    <p className="font-medium text-[#101010]">{addr.fullName}</p>
                    <p className="text-[#292929]/75 truncate">{addr.addressLine}</p>
                    <p className="text-[#292929]/75">
                      {addr.city}, {addr.state} — {addr.pinCode}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="bg-[#FFFFFF] border border-[#101010]/10 p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-2xl text-[#101010]">1. Recipient & Delivery Details</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#292929] mb-1.5">
                  Customer Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Full name"
                  className="w-full border border-[#101010]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#101010]"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#292929] mb-1.5">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+91 98XXXXXXXX"
                  className="w-full border border-[#101010]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#101010]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#292929] mb-1.5">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full border border-[#101010]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#101010]"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#292929] mb-1.5">
                Complete Delivery Address *
              </label>
              <textarea
                required
                rows={2}
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                placeholder="House/Flat No., Building, Street, Landmark"
                className="w-full border border-[#101010]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#101010]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#292929] mb-1.5">
                  City *
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City"
                  className="w-full border border-[#101010]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#101010]"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#292929] mb-1.5">
                  State *
                </label>
                <input
                  type="text"
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  placeholder="State"
                  className="w-full border border-[#101010]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#101010]"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#292929] mb-1.5">
                  PIN Code *
                </label>
                <input
                  type="text"
                  required
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value)}
                  placeholder="110001"
                  className="w-full border border-[#101010]/20 px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:border-[#101010]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#292929] mb-1.5">
                Delivery Instructions (Optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Call upon arrival, preferred delivery window, etc."
                className="w-full border border-[#101010]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#101010]"
              />
            </div>
          </div>

          {/* 2. EXCLUSIVE CASH ON DELIVERY PAYMENT SECTION */}
          <div className="bg-[#FFFFFF] border border-[#101010] p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl text-[#101010]">2. Payment Method</h2>
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B49A68]">
                COD Only
              </span>
            </div>

            <div className="bg-[#F5F1E8] border border-[#101010]/20 p-5 space-y-3">
              <div className="flex items-center gap-3">
                <span className="w-4 h-4 rounded-full border-4 border-[#101010] bg-[#B49A68] shrink-0" />
                <Banknote className="w-5 h-5 text-[#101010]" />
                <span className="font-semibold text-sm text-[#101010]">
                  Cash on Delivery (Pay Cash Upon Delivery)
                </span>
              </div>
              <p className="text-xs text-[#292929]/85 leading-relaxed pl-7">{codOnlyMessage}</p>
              <div className="pl-7 pt-1 flex items-center justify-between text-sm font-medium border-t border-[#101010]/10">
                <span>Cash Amount Payable on Delivery:</span>
                <span className="font-mono text-base font-semibold tabular-nums text-[#101010]">
                  ₹{finalTotal.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <label className="flex items-start gap-3 text-xs text-[#292929] cursor-pointer">
              <input
                type="checkbox"
                checked={codConfirmed}
                onChange={(e) => setCodConfirmed(e.target.checked)}
                className="mt-0.5 accent-[#101010]"
              />
              <span>
                I confirm my Cash on Delivery order of{' '}
                <strong className="font-mono">₹{finalTotal.toLocaleString('en-IN')}</strong> and agree to pay cash upon parcel delivery.
              </span>
            </label>
          </div>

          {error && (
            <div className="bg-[#101010] text-[#F5F1E8] border border-[#B49A68] p-4 text-sm">
              {error}
            </div>
          )}
        </div>

        {/* Right: Itemized Product Details & Place Order */}
        <aside className="lg:col-span-5 bg-[#FFFFFF] border border-[#101010]/10 p-6 sm:p-8 space-y-6 lg:sticky lg:top-24">
          <h2 className="font-display text-2xl text-[#101010]">Order Items ({cart.length})</h2>

          <div className="space-y-4 max-h-80 overflow-y-auto pr-1">
            {cart.map((item) => (
              <div
                key={`${item.productId}-${item.size}-${item.color}`}
                className="flex gap-3.5 pb-4 border-b border-[#101010]/10"
              >
                <div className="w-16 h-20 bg-[#EBE5D8] shrink-0 overflow-hidden">
                  <EditorialImage src={item.image} alt={item.name} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0 text-xs space-y-1">
                  <p className="font-semibold text-sm text-[#101010] truncate">{item.name}</p>
                  <p className="text-[#292929]/75">
                    Size: {item.size} · Colour: {item.color}
                  </p>
                  <p className="text-[#292929]/75 font-mono">Qty: {item.quantity}</p>
                </div>
                <div className="font-mono text-sm font-medium tabular-nums">
                  ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                </div>
              </div>
            ))}
          </div>

          {/* Coupon */}
          <div className="flex gap-2">
            <input
              type="text"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              placeholder="Discount coupon"
              className="flex-1 border border-[#101010]/20 px-3 py-2 text-xs uppercase font-mono focus:outline-none"
            />
            <button
              type="button"
              onClick={handleApplyCoupon}
              className="px-4 py-2 border border-[#101010] text-xs font-medium uppercase tracking-wider hover:bg-[#F5F1E8] cursor-pointer"
            >
              Apply
            </button>
          </div>

          <div className="space-y-2 text-sm pt-2 border-t border-[#101010]/10">
            <div className="flex justify-between text-[#292929]">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">₹{cartSubtotal.toLocaleString('en-IN')}</span>
            </div>
            {appliedCoupon && discountAmount > 0 && (
              <div className="flex justify-between text-[#B49A68]">
                <span>Coupon ({appliedCoupon})</span>
                <span className="font-mono tabular-nums">-₹{discountAmount.toLocaleString('en-IN')}</span>
              </div>
            )}
            <div className="flex justify-between text-[#292929]">
              <span>Shipping Charges</span>
              <span className="font-mono tabular-nums">
                {shippingCharge === 0 ? 'Complimentary' : `₹${shippingCharge}`}
              </span>
            </div>
            <div className="flex justify-between text-base font-semibold text-[#101010] pt-3 border-t border-[#101010]/10">
              <span>Final COD Total</span>
              <span className="font-mono tabular-nums">₹{finalTotal.toLocaleString('en-IN')}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 bg-[#101010] text-[#F5F1E8] hover:bg-[#292929] disabled:opacity-50 text-xs font-semibold tracking-[0.18em] uppercase transition-colors cursor-pointer"
          >
            {submitting
              ? 'Placing COD Order...'
              : `Place Order · Cash on Delivery (₹${finalTotal.toLocaleString('en-IN')})`}
          </button>

          <div className="text-[11px] text-[#292929]/70 flex items-center justify-between pt-2">
            <span className="inline-flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-[#B49A68]" /> Nationwide Express
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#B49A68]" /> Zero Prepayment Risk
            </span>
          </div>
        </aside>
      </form>
    </div>
  );
}
