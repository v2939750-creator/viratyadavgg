import { CheckCircle2, MapPin, ShoppingBag, Trash2, X } from 'lucide-react';
import type { CustomerAddress, Order } from '../../types/index.ts';

export interface CustomerDetailPayload {
  customer: {
    id: number;
    name: string;
    email: string;
    phone: string;
    role: string;
    emailVerified: boolean;
    createdAt: string;
  };
  addresses: CustomerAddress[];
  orders: Order[];
}

interface AdminCustomerModalProps {
  detail: CustomerDetailPayload | null;
  loading: boolean;
  onClose: () => void;
  onSelectOrder: (order: Order) => void;
  onRequestDelete: (customer: CustomerDetailPayload['customer']) => void;
}

export function AdminCustomerModal({
  detail,
  loading,
  onClose,
  onSelectOrder,
  onRequestDelete,
}: AdminCustomerModalProps) {
  if (!loading && !detail) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#101010]/70 backdrop-blur-[2px] flex items-center justify-center p-4 zevrn-modal-backdrop"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-[#FFFFFF] border border-[#101010]/20 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl zevrn-modal-panel">
        <div className="sticky top-0 bg-[#101010] text-[#F5F1E8] px-6 py-4 flex items-center justify-between gap-4 border-b border-[#B49A68]/40">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#B49A68]">Client Profile</p>
            <h3 className="font-display text-2xl mt-0.5">
              {loading ? 'Loading Client...' : detail?.customer.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close customer profile"
            className="text-[#F5F1E8]/80 hover:text-[#F5F1E8] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 text-xs">
          {loading || !detail ? (
            <div className="py-12 text-center text-[#292929]/70">Fetching customer record & order history...</div>
          ) : (
            <>
              <div className="bg-[#F5F1E8]/60 border border-[#101010]/10 p-4 flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-[#101010]">{detail.customer.name}</p>
                    {detail.customer.emailVerified ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] uppercase font-mono">
                        <CheckCircle2 className="w-3 h-3" /> Verified
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 bg-[#FFFFFF] text-[#292929]/70 border border-[#101010]/15 text-[10px] uppercase font-mono">
                        Unverified
                      </span>
                    )}
                  </div>
                  <p className="text-[#292929]">{detail.customer.email}</p>
                  <p className="font-mono text-[#292929]">{detail.customer.phone || 'No phone recorded'}</p>
                  <p className="text-[11px] text-[#292929]/65 font-mono">
                    Joined: {detail.customer.createdAt.slice(0, 10)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRequestDelete(detail.customer)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-red-300 text-red-700 hover:bg-red-50 text-[11px] uppercase tracking-wider cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Account</span>
                </button>
              </div>

              {/* Saved Addresses */}
              <div className="space-y-2.5">
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#B49A68] font-semibold flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" /> Saved Addresses ({detail.addresses.length})
                </p>
                {detail.addresses.length === 0 ? (
                  <p className="text-[#292929]/65">No saved delivery addresses.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {detail.addresses.map((addr) => (
                      <div key={addr.id} className="border border-[#101010]/10 p-3 space-y-1">
                        <p className="font-semibold text-[#101010]">
                          {addr.label} {addr.isDefault && <span className="text-[#B49A68] text-[10px] ml-1">DEFAULT</span>}
                        </p>
                        <p className="text-[#292929]/85">
                          {addr.fullName} · <span className="font-mono">{addr.phone}</span>
                        </p>
                        <p className="text-[#292929]/75">
                          {addr.addressLine}, {addr.city}, {addr.state} — {addr.pinCode}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Order History */}
              <div className="space-y-2.5">
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#B49A68] font-semibold flex items-center gap-1.5">
                  <ShoppingBag className="w-3.5 h-3.5" /> Order History ({detail.orders.length})
                </p>
                {detail.orders.length === 0 ? (
                  <p className="text-[#292929]/65">No orders placed by this client yet.</p>
                ) : (
                  <div className="border border-[#101010]/10 divide-y divide-[#101010]/10">
                    {detail.orders.map((o) => (
                      <div key={o.id} className="p-3 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-mono font-semibold text-[#101010]">{o.orderNumber}</p>
                          <p className="text-[11px] text-[#292929]/75">
                            {o.createdAt.slice(0, 10)} · {o.orderStatus} · {o.codStatus}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-semibold">₹{o.totalAmount.toLocaleString('en-IN')}</span>
                          <button
                            type="button"
                            onClick={() => onSelectOrder(o)}
                            className="underline text-[#101010] hover:text-[#B49A68] cursor-pointer"
                          >
                            View
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
