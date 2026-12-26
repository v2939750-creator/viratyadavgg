import { MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';

export function FloatingWhatsApp() {
  const { siteSettings, pathname } = useStore();
  if (pathname.startsWith('/admin')) return null;

  const { whatsappNumber, whatsappPrefill } = siteSettings.contact;
  const href = `https://wa.me/${whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
    whatsappPrefill
  )}`;

  const isProductPage = pathname.startsWith('/product/');
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with ZEVRN on WhatsApp"
      className={`fixed right-5 z-30 inline-flex items-center gap-2 bg-[#101010] text-[#F5F1E8] border border-[#B49A68]/50 hover:bg-[#292929] px-4 py-3 shadow-lg transition-transform duration-200 hover:-translate-y-0.5 ${
        isProductPage ? 'bottom-20 lg:bottom-5' : 'bottom-5'
      }`}
    >
      <MessageCircle className="w-4 h-4 text-[#B49A68]" />
      <span className="text-xs font-medium tracking-[0.12em] uppercase hidden sm:inline">
        WhatsApp Concierge
      </span>
    </a>
  );
}
