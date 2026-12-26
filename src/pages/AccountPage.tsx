import { LogOut, MapPin, Package, Plus, ShieldCheck, Trash2, User } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ProductCard } from '../components/ProductCard.tsx';
import { useStore } from '../context/StoreContext.tsx';
import type { CustomerAddress, Order, Product } from '../types/index.ts';

export function AccountPage({ defaultTab = 'orders' }: { defaultTab?: 'orders' | 'profile' | 'addresses' | 'wishlist' }) {
  const { customerToken, customerUser, logoutCustomer, navigate, showToast, setCustomerSession } =
    useStore();
  const [tab, setTab] = useState<'orders' | 'profile' | 'addresses' | 'wishlist'>(defaultTab);
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const [profileName, setProfileName] = useState(customerUser?.name || '');
  const [profilePhone, setProfilePhone] = useState(customerUser?.phone || '');

  // New address form
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrLine, setAddrLine] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrPin, setAddrPin] = useState('');
  const [verifyCodeInput, setVerifyCodeInput] = useState('');
  const [verifyHint, setVerifyHint] = useState<string | null>(null);

  const loadAccount = useCallback(async () => {
    if (!customerToken) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/account/me', {
        headers: { Authorization: `Bearer ${customerToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders || []);
        setAddresses(data.addresses || []);
        setWishlist(data.wishlist || []);
        if (data.user) {
          setProfileName(data.user.name);
          setProfilePhone(data.user.phone);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [customerToken]);

  useEffect(() => {
    void loadAccount();
  }, [loadAccount]);

  if (!customerToken || !customerUser) {
    return (
      <div className="max-w-lg mx-auto px-4 py-24 text-center space-y-5">
        <User className="w-8 h-8 text-[#B49A68] mx-auto" />
        <h1 className="font-display text-3xl text-[#101010]">Sign In to Your Account</h1>
        <p className="text-sm text-[#292929]/75">
          View order history, manage delivery addresses, track Cash on Delivery parcels, and access your saved wishlist.
        </p>
        <div className="flex justify-center gap-3">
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

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/account/profile', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({ name: profileName, phone: profilePhone }),
    });
    if (res.ok) {
      setCustomerSession(customerToken, { ...customerUser, name: profileName, phone: profilePhone });
      showToast('Profile updated');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/account/addresses', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        label: addrLabel,
        fullName: profileName,
        phone: profilePhone,
        addressLine: addrLine,
        city: addrCity,
        state: addrState,
        pinCode: addrPin,
        isDefault: addresses.length === 0,
      }),
    });
    if (res.ok) {
      setAddrLine('');
      setAddrCity('');
      setAddrState('');
      setAddrPin('');
      showToast('Address saved');
      void loadAccount();
    }
  };

  const handleDeleteAddress = async (id: number) => {
    await fetch(`/api/account/addresses/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    void loadAccount();
  };

  const handleCancelOrder = async (orderNumber: string) => {
    const res = await fetch(`/api/account/orders/${encodeURIComponent(orderNumber)}/cancel`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Unable to cancel order');
      return;
    }
    showToast(`Order ${orderNumber} cancelled`);
    void loadAccount();
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 lg:py-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#101010]/10 pb-6">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-[#B49A68]">Client Account</p>
          <div className="flex flex-wrap items-center gap-3 mt-1">
            <h1 className="font-display text-4xl text-[#101010]">Welcome, {customerUser.name}</h1>
            {customerUser.emailVerified && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#FFFFFF] border border-[#101010]/15 text-[11px] font-mono text-[#101010]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#B49A68]" /> Verified
              </span>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            logoutCustomer();
            navigate('/');
          }}
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-[#292929] hover:text-[#101010] cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>

      {customerUser.emailVerified === false && (
        <div className="mt-6 bg-[#FFFFFF] border border-[#B49A68] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
          <div className="space-y-1">
            <p className="font-semibold text-[#101010]">Verify your email address ({customerUser.email})</p>
            <p className="text-[#292929]/75">
              Enter your 6-digit verification code or request a fresh code to secure your account.
            </p>
            {verifyHint && <p className="font-mono text-[#B49A68]">{verifyHint}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={verifyCodeInput}
              onChange={(e) => setVerifyCodeInput(e.target.value)}
              placeholder="6-digit code"
              className="border border-[#101010]/20 px-3 py-1.5 text-xs font-mono w-28"
            />
            <button
              type="button"
              onClick={async () => {
                const res = await fetch('/api/auth/verify-email', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ email: customerUser.email, code: verifyCodeInput }),
                });
                const data = await res.json();
                if (!res.ok) {
                  showToast(data.error || 'Invalid code');
                  return;
                }
                setCustomerSession(customerToken, { ...customerUser, emailVerified: true });
                showToast('Email verified');
              }}
              className="px-3.5 py-1.5 bg-[#101010] text-[#F5F1E8] uppercase tracking-wider cursor-pointer"
            >
              Verify
            </button>
            <button
              type="button"
              onClick={async () => {
                const res = await fetch('/api/auth/resend-verification', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ email: customerUser.email }),
                });
                const data = await res.json();
                setVerifyHint(data.devVerifyHint || 'Verification code dispatched.');
              }}
              className="px-3 py-1.5 border border-[#101010]/20 hover:border-[#101010] cursor-pointer"
            >
              Send Code
            </button>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-[#101010]/10 pb-4">
        {[
          { id: 'orders', label: `My Orders (${orders.length})` },
          { id: 'addresses', label: `Addresses (${addresses.length})` },
          { id: 'profile', label: 'Profile Settings' },
          { id: 'wishlist', label: `Wishlist (${wishlist.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-4 py-2 text-xs font-medium uppercase tracking-wider cursor-pointer ${
              tab === t.id ? 'bg-[#101010] text-[#F5F1E8]' : 'bg-[#FFFFFF] text-[#292929] border border-[#101010]/15'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {loading ? (
          <p className="text-sm text-[#292929]/70">Loading your account...</p>
        ) : tab === 'orders' ? (
          orders.length === 0 ? (
            <div className="bg-[#FFFFFF] border border-[#101010]/10 p-10 text-center space-y-4">
              <Package className="w-8 h-8 text-[#B49A68] mx-auto" />
              <p className="font-display text-2xl">No orders placed yet</p>
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="px-6 py-3 bg-[#101010] text-[#F5F1E8] text-xs uppercase tracking-[0.14em] cursor-pointer"
              >
                Explore Collection
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => {
                const eligibleCancel = ['New Order', 'Confirmed', 'Processing'].includes(order.orderStatus);
                return (
                  <div key={order.id} className="bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#101010]/10 pb-4">
                      <div>
                        <p className="font-mono text-sm font-semibold text-[#101010]">{order.orderNumber}</p>
                        <p className="text-xs text-[#292929]/70">
                          Placed {order.createdAt.slice(0, 10)} · Cash on Delivery · {order.codStatus}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-xs font-semibold uppercase tracking-wider text-[#B49A68]">
                          {order.orderStatus}
                        </span>
                        <span className="font-mono text-sm font-semibold tabular-nums">
                          ₹{order.totalAmount.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-sm">
                      {order.items.map((item, i) => (
                        <div key={i} className="flex justify-between text-[#292929]">
                          <span>
                            {item.name} ({item.size} / {item.color}) × {item.quantity}
                          </span>
                          <span className="font-mono">₹{(item.price * item.quantity).toLocaleString('en-IN')}</span>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#101010]/10 text-xs">
                      <span className="text-[#292929]/75">
                        Delivering to: {order.addressLine}, {order.city}, {order.state} - {order.pinCode}
                        {order.trackingNumber ? ` · Tracking: ${order.trackingNumber}` : ''}
                      </span>
                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={() => navigate('/track-order')}
                          className="underline cursor-pointer"
                        >
                          Track Parcel
                        </button>
                        {eligibleCancel && (
                          <button
                            type="button"
                            onClick={() => handleCancelOrder(order.orderNumber)}
                            className="text-red-700 underline cursor-pointer"
                          >
                            Cancel Order
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : tab === 'addresses' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {addresses.map((addr) => (
                <div key={addr.id} className="bg-[#FFFFFF] border border-[#101010]/10 p-5 space-y-2 relative">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#B49A68]">
                      <MapPin className="w-3.5 h-3.5" /> {addr.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      className="text-[#292929]/60 hover:text-[#101010] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-sm font-semibold">{addr.fullName}</p>
                  <p className="text-xs text-[#292929]">{addr.addressLine}</p>
                  <p className="text-xs text-[#292929]">
                    {addr.city}, {addr.state} — {addr.pinCode}
                  </p>
                  <p className="text-xs font-mono text-[#292929]/75">{addr.phone}</p>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddAddress} className="lg:col-span-5 bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-4">
              <h2 className="font-display text-2xl flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#B49A68]" /> Add Delivery Address
              </h2>
              <input
                type="text"
                required
                value={addrLabel}
                onChange={(e) => setAddrLabel(e.target.value)}
                placeholder="Label (Home, Office)"
                className="w-full border border-[#101010]/20 px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                value={addrLine}
                onChange={(e) => setAddrLine(e.target.value)}
                placeholder="Complete Street Address"
                className="w-full border border-[#101010]/20 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  value={addrCity}
                  onChange={(e) => setAddrCity(e.target.value)}
                  placeholder="City"
                  className="border border-[#101010]/20 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  value={addrState}
                  onChange={(e) => setAddrState(e.target.value)}
                  placeholder="State"
                  className="border border-[#101010]/20 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  value={addrPin}
                  onChange={(e) => setAddrPin(e.target.value)}
                  placeholder="PIN"
                  className="border border-[#101010]/20 px-3 py-2 text-sm font-mono"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 bg-[#101010] text-[#F5F1E8] text-xs font-semibold uppercase tracking-[0.14em] cursor-pointer"
              >
                Save Address
              </button>
            </form>
          </div>
        ) : tab === 'profile' ? (
          <form onSubmit={handleSaveProfile} className="max-w-md bg-[#FFFFFF] border border-[#101010]/10 p-6 space-y-4">
            <h2 className="font-display text-2xl">Edit Profile</h2>
            <div>
              <label className="block text-xs uppercase tracking-wider mb-1">Full Name</label>
              <input
                type="text"
                required
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="w-full border border-[#101010]/20 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider mb-1">Email</label>
              <input
                type="email"
                disabled
                value={customerUser.email}
                className="w-full border border-[#101010]/10 bg-[#F5F1E8] px-3.5 py-2.5 text-sm text-[#292929]/70"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider mb-1">Phone</label>
              <input
                type="tel"
                value={profilePhone}
                onChange={(e) => setProfilePhone(e.target.value)}
                className="w-full border border-[#101010]/20 px-3.5 py-2.5 text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-3 bg-[#101010] text-[#F5F1E8] text-xs font-semibold uppercase tracking-[0.14em] cursor-pointer"
            >
              Save Changes
            </button>
          </form>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {wishlist.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
