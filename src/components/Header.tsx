import { ChevronDown, Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useStore } from '../context/StoreContext.tsx';

const SHOP_CATEGORIES = [
  { label: 'All Pieces', href: '/shop' },
  { label: 'T-Shirts', href: '/category/t-shirts' },
  { label: 'Oversized T-Shirts', href: '/category/oversized-t-shirts' },
  { label: 'Hoodies', href: '/category/hoodies' },
  { label: 'Sweatshirts', href: '/category/sweatshirts' },
  { label: 'Shirts', href: '/category/shirts' },
  { label: 'Trousers', href: '/category/trousers' },
  { label: 'Accessories', href: '/category/accessories' },
  { label: 'Unisex Edit', href: '/unisex' },
];

export function Header() {
  const {
    pathname,
    navigate,
    siteSettings,
    cartCount,
    setIsCartOpen,
    setIsSearchOpen,
    customerUser,
    wishlistIds,
  } = useStore();
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [shopDropdownOpen, setShopDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const { announcementBar, navigation } = siteSettings;

  const navLinks = (navigation.links && navigation.links.length > 0
    ? navigation.links
    : [
        { id: 'nav-shop', label: navigation.shopAllLabel || 'Shop All', href: '/shop', visible: true, hasShopDropdown: true },
        { id: 'nav-new', label: navigation.newArrivalsLabel || 'New Arrivals', href: '/new-arrivals', visible: true },
        { id: 'nav-best', label: navigation.bestSellersLabel || 'Best Sellers', href: '/best-sellers', visible: true },
        { id: 'nav-men', label: 'Men', href: '/men', visible: true },
        { id: 'nav-women', label: 'Women', href: '/women', visible: true },
        { id: 'nav-col', label: navigation.collectionsLabel || 'Collections', href: '/collections', visible: true },
        { id: 'nav-about', label: navigation.aboutLabel || 'Atelier', href: '/about', visible: true },
      ]
  ).filter((l) => l.visible !== false);

  const handleLink = (href: string) => {
    setMobileMenuOpen(false);
    setShopDropdownOpen(false);
    navigate(href);
  };

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShopDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const isShopActive =
    pathname === '/shop' || pathname === '/unisex' || pathname.startsWith('/category/');

  const announcementBg = announcementBar.bgColor || '#101010';
  const announcementText = announcementBar.textColor || '#F5F1E8';

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-[#F5F1E8]/95 backdrop-blur-md border-b border-[#101010]/10">
        {announcementBar.enabled && !announcementDismissed && (
          <div
            className="relative px-9 py-2 text-[11px] sm:text-xs flex items-center justify-center"
            style={{ backgroundColor: announcementBg, color: announcementText }}
          >
            <div className="flex items-center justify-center gap-2 max-w-full overflow-hidden">
              <span className="tracking-wide truncate">{announcementBar.text}</span>
              {announcementBar.linkLabel && (
                <>
                  <span aria-hidden="true" className="text-[#B49A68] shrink-0">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={() => handleLink(announcementBar.linkHref || '/new-arrivals')}
                    className="text-[#B49A68] hover:opacity-80 underline underline-offset-4 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {announcementBar.linkLabel}
                  </button>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => setAnnouncementDismissed(true)}
              aria-label="Dismiss announcement"
              className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 p-1 cursor-pointer"
              style={{ color: announcementText }}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Single-row 3-zone Editorial Navigation Bar */}
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4 lg:gap-6">
          {/* Zone 1: Brand Wordmark/Logo + Mobile Menu Trigger */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ml-2 text-[#101010] hover:text-[#B49A68] transition-colors cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                handleLink('/');
              }}
              className="flex items-center gap-2.5 font-display text-2xl sm:text-[28px] leading-none font-semibold tracking-[0.26em] text-[#101010] whitespace-nowrap shrink-0"
            >
              {navigation.logoImageUrl ? (
                <img
                  src={navigation.logoImageUrl}
                  alt={navigation.logoText || 'ZEVRN'}
                  className="h-7 w-auto object-contain"
                />
              ) : (
                <span>{navigation.logoText || 'ZEVRN'}</span>
              )}
            </a>
            {navigation.promoText && (
              <span className="hidden xl:inline-block text-[10px] font-mono uppercase tracking-[0.16em] text-[#B49A68] border-l border-[#101010]/15 pl-2.5">
                {navigation.promoText}
              </span>
            )}
          </div>

          {/* Zone 2: Desktop Single-Line Navigation */}
          <nav
            className="hidden lg:flex items-center justify-center gap-5 xl:gap-7 text-[11px] xl:text-xs font-medium uppercase tracking-[0.12em] text-[#292929]"
            aria-label="Main navigation"
          >
            {navLinks.map((item) => {
              if (item.hasShopDropdown || item.href === '/shop') {
                return (
                  <div
                    key={item.id}
                    ref={dropdownRef}
                    className="relative"
                    onMouseEnter={() => setShopDropdownOpen(true)}
                    onMouseLeave={() => setShopDropdownOpen(false)}
                  >
                    <button
                      type="button"
                      onClick={() => setShopDropdownOpen((prev) => !prev)}
                      aria-expanded={shopDropdownOpen}
                      className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 py-1.5 transition-colors border-b cursor-pointer ${
                        isShopActive
                          ? 'text-[#101010] border-[#B49A68]'
                          : 'border-transparent hover:text-[#101010] hover:border-[#101010]/30'
                      }`}
                    >
                      <span>{item.label}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${shopDropdownOpen ? 'rotate-180 text-[#B49A68]' : ''}`}
                      />
                    </button>

                    <div
                      aria-hidden={!shopDropdownOpen}
                      className={`absolute left-0 top-full pt-2 w-56 z-50 transition-all duration-200 ease-out ${
                        shopDropdownOpen
                          ? 'opacity-100 translate-y-0 pointer-events-auto'
                          : 'opacity-0 -translate-y-1.5 pointer-events-none'
                      }`}
                    >
                      <div className="bg-[#FFFFFF] border border-[#101010]/15 shadow-xl py-2">
                        {SHOP_CATEGORIES.map((cat) => (
                          <a
                            key={cat.href}
                            href={cat.href}
                            tabIndex={shopDropdownOpen ? undefined : -1}
                            onClick={(e) => {
                              e.preventDefault();
                              handleLink(cat.href);
                            }}
                            className={`block px-4 py-2 text-[11px] uppercase tracking-[0.12em] transition-colors duration-200 ${
                              pathname === cat.href
                                ? 'bg-[#101010] text-[#F5F1E8]'
                                : 'text-[#292929] hover:bg-[#F5F1E8] hover:text-[#101010]'
                            }`}
                          >
                            {cat.label}
                          </a>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              }

              const active =
                pathname === item.href ||
                (item.href === '/collections' && pathname.startsWith('/collections/'));
              return (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    handleLink(item.href);
                  }}
                  className={`whitespace-nowrap shrink-0 py-1.5 transition-colors border-b ${
                    active
                      ? 'text-[#101010] border-[#B49A68]'
                      : 'border-transparent hover:text-[#101010] hover:border-[#101010]/30'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Compact Utility Icons & Bag CTA */}
          <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              aria-label="Search catalog"
              className="p-2 text-[#101010] hover:text-[#B49A68] transition-colors cursor-pointer"
            >
              <Search className="w-[18px] h-[18px]" />
            </button>

            <button
              type="button"
              onClick={() => handleLink('/wishlist')}
              aria-label="Wishlist"
              className="relative hidden sm:inline-flex items-center justify-center p-2 text-[#101010] hover:text-[#B49A68] transition-colors cursor-pointer"
            >
              <Heart className="w-[18px] h-[18px]" />
              {wishlistIds.length > 0 && (
                <span
                  key={wishlistIds.length}
                  className="absolute top-0.5 right-0.5 min-w-[14px] h-[14px] px-1 bg-[#101010] text-[#F5F1E8] text-[9px] font-mono tabular-nums flex items-center justify-center animate-[zevrn-cart-bump_360ms_cubic-bezier(0.22,1,0.36,1)]"
                >
                  {wishlistIds.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleLink(customerUser ? '/account' : '/login')}
              aria-label={customerUser ? 'My Account' : 'Sign In'}
              className="relative p-2 text-[#101010] hover:text-[#B49A68] transition-colors cursor-pointer"
            >
              <User className="w-[18px] h-[18px]" />
              {customerUser && (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-[#B49A68]"
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="ml-1 inline-flex items-center gap-2 bg-[#101010] text-[#F5F1E8] hover:bg-[#292929] px-3.5 sm:px-4 py-2 text-xs font-medium tracking-wider uppercase transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#B49A68]" />
              <span className="hidden xs:inline sm:inline">Bag</span>
              <span key={cartCount} className="font-mono tabular-nums zevrn-cart-bump">
                ({cartCount})
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Full-Screen Editorial Drawer (Rendered outside <header> so fixed inset-0 fills full viewport) */}
      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="fixed inset-0 z-50 bg-[#101010] text-[#F5F1E8] flex flex-col justify-between p-6 overflow-y-auto lg:hidden zevrn-modal-backdrop"
        >
          <div>
            <div className="flex items-center justify-between border-b border-[#292929] pb-4">
              <span className="font-display text-2xl tracking-[0.26em]">ZEVRN</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="p-2 text-[#F5F1E8] hover:text-[#B49A68] cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="mt-7 space-y-3.5">
              {[
                { label: 'Home', href: '/' },
                { label: 'Shop All', href: '/shop' },
                { label: 'New Arrivals', href: '/new-arrivals' },
                { label: 'Best Sellers', href: '/best-sellers' },
                { label: 'Men', href: '/men' },
                { label: 'Women', href: '/women' },
                { label: 'Unisex', href: '/unisex' },
                { label: 'Collections', href: '/collections' },
                { label: 'About ZEVRN', href: '/about' },
              ].map((link) => (
                <button
                  key={link.href}
                  type="button"
                  onClick={() => handleLink(link.href)}
                  className={`block w-full text-left font-display text-2xl sm:text-3xl transition-colors cursor-pointer ${
                    pathname === link.href ? 'text-[#B49A68]' : 'text-[#F5F1E8] hover:text-[#B49A68]'
                  }`}
                >
                  {link.label}
                </button>
              ))}
            </div>

            <div className="mt-7 pt-6 border-t border-[#292929]">
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#B49A68] mb-3">Categories & Client Services</p>
              <div className="grid grid-cols-2 gap-3 text-sm text-[#F5F1E8]/80">
                <button type="button" onClick={() => handleLink('/category/t-shirts')} className="text-left hover:text-[#B49A68] cursor-pointer">T-Shirts</button>
                <button type="button" onClick={() => handleLink('/category/oversized-t-shirts')} className="text-left hover:text-[#B49A68] cursor-pointer">Oversized Tees</button>
                <button type="button" onClick={() => handleLink('/category/hoodies')} className="text-left hover:text-[#B49A68] cursor-pointer">Hoodies</button>
                <button type="button" onClick={() => handleLink('/category/sweatshirts')} className="text-left hover:text-[#B49A68] cursor-pointer">Sweatshirts</button>
                <button type="button" onClick={() => handleLink('/category/shirts')} className="text-left hover:text-[#B49A68] cursor-pointer">Shirts</button>
                <button type="button" onClick={() => handleLink('/category/trousers')} className="text-left hover:text-[#B49A68] cursor-pointer">Trousers</button>
                <button type="button" onClick={() => handleLink('/category/accessories')} className="text-left hover:text-[#B49A68] cursor-pointer">Accessories</button>
                <button type="button" onClick={() => handleLink('/wishlist')} className="text-left hover:text-[#B49A68] cursor-pointer">Wishlist</button>
                <button type="button" onClick={() => handleLink('/track-order')} className="text-left hover:text-[#B49A68] cursor-pointer">Track Order</button>
                <button type="button" onClick={() => handleLink('/contact')} className="text-left hover:text-[#B49A68] cursor-pointer">Contact Us</button>
                <button type="button" onClick={() => handleLink(customerUser ? '/account' : '/login')} className="text-left hover:text-[#B49A68] cursor-pointer">
                  {customerUser ? 'My Account' : 'Sign In'}
                </button>
                <button type="button" onClick={() => handleLink('/admin')} className="text-left text-[#B49A68] cursor-pointer">Admin Studio</button>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-[#292929] text-xs text-[#F5F1E8]/60 space-y-1">
            <p>100% Cash on Delivery Across India</p>
            <p>WhatsApp & Support: {siteSettings.contact.phone}</p>
          </div>
        </div>
      )}
    </>
  );
}
