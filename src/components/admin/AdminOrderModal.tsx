import { MapPin, Package, Phone, Trash2, Truck, X } from 'lucide-react';
import { useState } from 'react';
import type { CodPaymentStatus, Order, OrderStatus } from '../../types/index.ts';

interface AdminOrderModalProps {
  order: Order | null;
  orderStatuses: OrderStatus[];
  codStatuses: CodPaymentStatus[];
  onClose: () => void;
  onUpdate: (
    orderId: number,
    patch: {
      orderStatus?: OrderStatus;
      codStatus?: CodPaymentStatus;
      trackingNumber?: string;
      courierName?: string;
    }
  ) => Promise<void>;
  onRequestDelete: (order: Order) => void;
}

export function AdminOrderModal({
  order,
  orderStatuses,
  codStatuses,
  onClose,
  onUpdate,
  onRequestDelete,
}: AdminOrderModalProps) {
  const [courierDraft, setCourierDraft] = useState<string>('');
  const [trackingDraft, setTrackingDraft] = useState<string>('');
  const [loadedOrderId, setLoadedOrderId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  if (!order) return null;

  if (loadedOrderId !== order.id) {
    setLoadedOrderId(order.id);
    setCourierDraft(order.courierName || '');
    setTrackingDraft(order.trackingNumber || '');
  }

  const handleSaveLogistics = async () => {
    setSaving(true);
    try {
      await onUpdate(order.id, {
        courierName: courierDraft.trim(),
        trackingNumber: trackingDraft.trim(),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#101010]/70 backdrop-blur-[2px] flex items-center justify-center p-4 zevrn-modal-backdrop"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-[#FFFFFF] border border-[#101010]/20 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl zevrn-modal-panel">
        {/* Header */}
        <div className="sticky top-0 bg-[#101010] text-[#F5F1E8] px-6 py-4 flex items-center justify-between gap-4 border-b border-[#B49A68]/40">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#B49A68]">Order Dossier · COD</p>
            <h3 className="font-mono text-lg font-semibold mt-0.5">{order.orderNumber}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order details"
            className="text-[#F5F1E8]/80 hover:text-[#F5F1E8] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 text-xs">
          {/* Meta row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#101010]/10">
            <div className="space-y-0.5">
              <p className="text-[#292929]/70">
                Placed: <span className="font-mono text-[#101010]">{order.createdAt.slice(0, 19).replace('T', ' ')}</span>
              </p>
              <p className="text-[#292929]/70">
                Payment: <span className="font-semibold text-[#B49A68]">{order.paymentMethod}</span>
              </p>
            </div>
            <div className="text-right font-mono">
              <p className="text-2xl font-semibold text-[#101010]">
                ₹{order.totalAmount.toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] text-[#292929]/70">{order.codStatus}</p>
            </div>
          </div>

          {/* Customer & Shipping */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-[#F5F1E8]/60 border border-[#101010]/10 p-4 space-y-1.5">
              <p className="text-[10px] uppercase tracking-[0.16em] text-[#B49A68] font-semibold flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5" /> Customer Contact
              </p>
              <p className="text-sm font-semibold text-[#101010]">{order.customerName}</p>
              <p className="font-mono text-[#292929]">{order.customerPhone}</p>
              <p className="text-[#292929] break-all">{order.customerEmail}</p>
            </div>
            <div className="bg-[#F5F1E8]/60 border border-[#101010]/10 p-4 space-y-1.5">
              <p className="text-[10px] uppercase tracking-[0.16em] text-[#B49A68] font-semibold flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" /> Delivery Address
              </p>
              <p className="text-[#101010] leading-relaxed">
                {order.addressLine}
                <br />
                {order.city}, {order.state} — <span className="font-mono">{order.pinCode}</span>
              </p>
              {order.notes && (
                <p className="text-[11px] text-[#292929]/80 pt-1 border-t border-[#101010]/10">
                  Note: {order.notes}
                </p>
              )}
            </div>
          </div>

          {/* Ordered Items */}
          <div className="space-y-3">
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#B49A68] font-semibold flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5" /> Items ({order.items.reduce((sum, i) => sum + i.quantity, 0)})
            </p>
            <div className="border border-[#101010]/10 divide-y divide-[#101010]/10">
              {order.items.map((item, idx) => (
                <div key={idx} className="p-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    {item.image && (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-11 h-14 object-cover bg-[#EBE5D8] shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold text-[#101010] truncate">{item.name}</p>
                      <p className="text-[11px] text-[#292929]/75 font-mono">
                        SKU: {item.sku} · {item.size} / {item.color} · Qty {item.quantity}
                      </p>
                    </div>
                  </div>
                  <p className="font-mono font-semibold shrink-0">
                    ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                  </p>
                </div>
              ))}
            </div>

            {/* Pricing Breakdown */}
            <div className="bg-[#F5F1E8]/40 border border-[#101010]/10 p-4 space-y-1.5 font-mono">
              <div className="flex justify-between text-[#292929]/80">
                <span>Subtotal</span>
                <span>₹{order.subtotal.toLocaleString('en-IN')}</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-800">
                  <span>Discount {order.couponCode ? `(${order.couponCode})` : ''}</span>
                  <span>−₹{order.discountAmount.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="flex justify-between text-[#292929]/80">
                <span>Shipping</span>
                <span>{order.shippingCharge === 0 ? 'Complimentary' : `₹${order.shippingCharge.toLocaleString('en-IN')}`}</span>
              </div>
              <div className="flex justify-between text-sm font-semibold text-[#101010] pt-2 border-t border-[#101010]/15">
                <span>Total Collectible (COD)</span>
                <span>₹{order.totalAmount.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>

          {/* Fulfillment & Tracking Controls */}
          <div className="space-y-3 pt-2 border-t border-[#101010]/10">
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#B49A68] font-semibold flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5" /> Fulfillment & Tracking
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] uppercase tracking-wider mb-1">Order Status</label>
                <select
                  value={order.orderStatus}
                  onChange={(e) => void onUpdate(order.id, { orderStatus: e.target.value as OrderStatus })}
                  className="w-full border border-[#101010]/20 px-3 py-2 text-xs bg-[#F5F1E8]"
                >
                  {orderStatuses.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider mb-1">COD Payment Status</label>
                <select
                  value={order.codStatus}
                  onChange={(e) => void onUpdate(order.id, { codStatus: e.target.value as CodPaymentStatus })}
                  className="w-full border border-[#101010]/20 px-3 py-2 text-xs bg-[#F5F1E8]"
                >
                  {codStatuses.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider mb-1">Courier Partner</label>
                <input
                  type="text"
                  value={courierDraft}
                  onChange={(e) => setCourierDraft(e.target.value)}
                  placeholder="BlueDart / Delhivery"
                  className="w-full border border-[#101010]/20 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider mb-1">Tracking Number / AWB</label>
                <input
                  type="text"
                  value={trackingDraft}
                  onChange={(e) => setTrackingDraft(e.target.value)}
                  placeholder="AWB Tracking ID"
                  className="w-full border border-[#101010]/20 px-3 py-2 text-xs font-mono"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => onRequestDelete(order)}
                className="inline-flex items-center gap-1.5 text-red-700 hover:underline text-xs cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Order</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveLogistics()}
                className="px-5 py-2.5 bg-[#101010] text-[#F5F1E8] hover:bg-[#292929] text-xs font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Courier & Tracking'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
