import { CheckCircle2, PackageCheck, Search, Truck } from 'lucide-react';
import { useState } from 'react';
import type { Order } from '../types/index.ts';

const TIMELINE_STEPS = [
  'New Order',
  'Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
];

export function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState('');
  const [contact, setContact] = useState('');
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const params = new URLSearchParams({
        orderNumber: orderNumber.trim(),
        contact: contact.trim(),
      });
      const res = await fetch(`/api/orders/track?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Order not found');
      setOrder(data as Order);
    } catch (err) {
      setOrder(null);
      setError(err instanceof Error ? err.message : 'Unable to locate order');
    } finally {
      setLoading(false);
    }
  };

  const currentIdx = order ? TIMELINE_STEPS.indexOf(order.orderStatus) : -1;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-12 lg:py-20 space-y-10">
      <div className="text-center space-y-2">
        <p className="text-xs tracking-[0.2em] uppercase text-[#B49A68]">Real-Time Dispatch</p>
        <h1 className="font-display text-4xl sm:text-5xl text-[#101010]">Track Your Order</h1>
        <p className="text-sm text-[#292929]/75">
          Enter your ZEVRN Order ID and registered email or mobile number.
        </p>
      </div>

      <form
        onSubmit={handleTrack}
        className="bg-[#FFFFFF] border border-[#101010]/15 p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-3 gap-4"
      >
        <input
          type="text"
          required
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          placeholder="Order ID (e.g. ZEV-2026-...)"
          className="border border-[#101010]/20 px-3.5 py-2.5 text-sm font-mono uppercase focus:outline-none focus:border-[#101010]"
        />
        <input
          type="text"
          required
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          placeholder="Email or Mobile Number"
          className="border border-[#101010]/20 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#101010]"
        />
        <button
          type="submit"
          disabled={loading}
          className="bg-[#101010] text-[#F5F1E8] hover:bg-[#292929] px-6 py-2.5 text-xs font-semibold tracking-[0.14em] uppercase flex items-center justify-center gap-2 cursor-pointer"
        >
          <Search className="w-4 h-4 text-[#B49A68]" />
          <span>{loading ? 'Locating...' : 'Track Order'}</span>
        </button>
      </form>

      {error && (
        <div className="bg-[#101010] text-[#F5F1E8] p-4 text-sm text-center">{error}</div>
      )}

      {order && (
        <div className="bg-[#FFFFFF] border border-[#101010]/15 p-6 sm:p-10 space-y-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#101010]/10 pb-6">
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-[#B49A68]">Order Reference</p>
              <h2 className="font-mono text-2xl font-semibold text-[#101010] mt-1">
                {order.orderNumber}
              </h2>
              <p className="text-xs text-[#292929]/70 mt-1">
                Payment: Cash on Delivery ({order.codStatus}) · Total: ₹
                {order.totalAmount.toLocaleString('en-IN')}
              </p>
            </div>
            <div className="text-right">
              <span className="text-xs uppercase tracking-[0.16em] text-[#292929]/70">Current Status</span>
              <p className="font-display text-2xl text-[#101010] mt-0.5">{order.orderStatus}</p>
              {order.trackingNumber && (
                <p className="text-xs font-mono text-[#B49A68] mt-1">
                  {order.courierName || 'Courier'}: {order.trackingNumber}
                </p>
              )}
            </div>
          </div>

          {order.orderStatus === 'Cancelled' || order.orderStatus === 'Returned' ? (
            <div className="bg-[#F5F1E8] p-5 text-sm text-[#101010]">
              This order is currently marked as <strong>{order.orderStatus}</strong>. Contact ZEVRN Concierge on{' '}
              <span className="font-mono">+91 7838990698</span> for assistance.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-7 gap-3">
              {TIMELINE_STEPS.map((step, idx) => {
                const reached = currentIdx >= idx;
                return (
                  <div
                    key={step}
                    className={`p-3 border text-center space-y-1.5 ${
                      reached ? 'border-[#101010] bg-[#F5F1E8]' : 'border-[#101010]/10 opacity-50'
                    }`}
                  >
                    {idx === TIMELINE_STEPS.length - 1 ? (
                      <PackageCheck className={`w-4 h-4 mx-auto ${reached ? 'text-[#B49A68]' : ''}`} />
                    ) : idx >= 4 ? (
                      <Truck className={`w-4 h-4 mx-auto ${reached ? 'text-[#B49A68]' : ''}`} />
                    ) : (
                      <CheckCircle2 className={`w-4 h-4 mx-auto ${reached ? 'text-[#B49A68]' : ''}`} />
                    )}
                    <p className="text-[11px] font-medium leading-tight">{step}</p>
                  </div>
                );
              })}
            </div>
          )}

          <div className="pt-4 border-t border-[#101010]/10 text-sm space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#292929]/70">
              Recipient & Address
            </p>
            <p>
              {order.customerName} · {order.addressLine}, {order.city}, {order.state} — {order.pinCode}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
