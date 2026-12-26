import { ExternalLink, Instagram, Mail, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';

export function Footer() {
  const { navigate, siteSettings } = useStore();
  const { contact, footer, navigation } = siteSettings;

  const linkClass =
    'text-sm text-[#F5F1E8]/75 hover:text-[#B49A68] transition-colors text-left cursor-pointer';

  const visibleSocials = (footer.socialLinks || []).filter((s) => s.visible !== false);

  return (
    <footer className="bg-[#101010] text-[#F5F1E8] border-t border-[#292929]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-5">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="font-display text-3xl tracking-[0.26em] text-[#F5F1E8] cursor-pointer"
            >
              {navigation.logoText || 'ZEVRN'}
            </button>
            <p className="text-xs tracking-[0.2em] uppercase text-[#B49A68]">{footer.tagline}</p>
            <p className="text-sm text-[#F5F1E8]/70 leading-relaxed max-w-sm">
              {footer.description ||
                'Architectural streetwear and luxury wardrobe essentials engineered in limited capsules. Delivered across India with 100% Cash on Delivery.'}
            </p>
            <div className="pt-2 space-y-2.5 text-sm text-[#F5F1E8]/85">
              <a
                href={`tel:${contact.phone.replace(/\s+/g, '')}`}
                className="flex items-center gap-2.5 hover:text-[#B49A68] transition-colors"
              >
                <Phone className="w-4 h-4 text-[#B49A68]" />
                <span>{contact.phone}</span>
              </a>
              <a
                href={`mailto:${contact.email}`}
                className="flex items-center gap-2.5 hover:text-[#B49A68] transition-colors"
              >
                <Mail className="w-4 h-4 text-[#B49A68]" />
                <span>{contact.email}</span>
              </a>
              {visibleSocials.map((soc) => (
                <a
                  key={soc.id}
                  href={soc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 hover:text-[#B49A68] transition-colors"
                >
                  {soc.url.includes('instagram') ? (
                    <Instagram className="w-4 h-4 text-[#B49A68]" />
                  ) : (
                    <ExternalLink className="w-4 h-4 text-[#B49A68]" />
                  )}
                  <span>{soc.label}</span>
                </a>
              ))}
            </div>
          </div>

          {/* Dynamic CMS Footer Menu Columns */}
          {(footer.menus || []).slice(0, 4).map((col, idx) => (
            <div key={col.id} className="lg:col-span-2 space-y-4">
              <h3 className="font-sans text-xs font-semibold tracking-[0.16em] uppercase text-[#B49A68]">
                {col.title}
              </h3>
              <div className="flex flex-col gap-2.5">
                {col.links.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => navigate(l.href)}
                    className={linkClass}
                  >
                    {l.label}
                  </button>
                ))}
                {idx === Math.min(3, (footer.menus?.length || 1) - 1) && (
                  <button
                    type="button"
                    onClick={() => navigate('/admin')}
                    className="text-sm text-[#B49A68] hover:text-[#F5F1E8] text-left cursor-pointer pt-2"
                  >
                    Admin Dashboard
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-14 pt-8 border-t border-[#292929] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#F5F1E8]/60">
          <p>{footer.copyright}</p>
          <p className="text-[#F5F1E8]/80">
            Exclusive Payment Model: <span className="text-[#B49A68]">100% Cash on Delivery</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
