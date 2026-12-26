import type { SiteSettings } from '../types/index.ts';

export const IMG_HERO = '/src/assets/images/hero_zevrn_editorial_1796292884579.jpg';
export const IMG_TEE = '/src/assets/images/product_oversized_tee_1796292886127.jpg';
export const IMG_HOODIE = '/src/assets/images/product_heavy_hoodie_1796292885899.jpg';
export const IMG_TROUSER = '/src/assets/images/product_tailored_trouser_1796292886277.jpg';
export const IMG_SWEAT = '/src/assets/images/product_craft_sweatshirt_1796292886067.jpg';
export const IMG_ATELIER = '/src/assets/images/story_zevrn_atelier_1796292887192.jpg';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  announcementBar: {
    enabled: true,
    text: '100% Cash on Delivery Across India · Complimentary Shipping Above ₹2,999',
    linkLabel: 'Explore Drop 01',
    linkHref: '/new-arrivals',
    bgColor: '#101010',
    textColor: '#F5F1E8',
  },
  navigation: {
    logoText: 'ZEVRN',
    logoImageUrl: '',
    promoText: '100% COD',
    shopAllLabel: 'Shop All',
    newArrivalsLabel: 'New Arrivals',
    bestSellersLabel: 'Best Sellers',
    collectionsLabel: 'Collections',
    aboutLabel: 'Atelier',
    links: [
      { id: 'nav-shop', label: 'Shop All', href: '/shop', visible: true, hasShopDropdown: true },
      { id: 'nav-new', label: 'New Arrivals', href: '/new-arrivals', visible: true },
      { id: 'nav-best', label: 'Best Sellers', href: '/best-sellers', visible: true },
      { id: 'nav-men', label: 'Men', href: '/men', visible: true },
      { id: 'nav-women', label: 'Women', href: '/women', visible: true },
      { id: 'nav-col', label: 'Collections', href: '/collections', visible: true },
      { id: 'nav-about', label: 'Atelier', href: '/about', visible: true },
    ],
  },
  hero: {
    visible: true,
    layout: 'full-bleed',
    eyebrow: 'Wear Your Identity · Define Your Era',
    headline: 'NOT MADE TO FOLLOW.',
    description: 'Discover a new expression of everyday luxury.',
    primaryCtaLabel: 'Shop Now',
    primaryCtaHref: '/shop',
    secondaryCtaLabel: 'Explore Collection',
    secondaryCtaHref: '/collections',
    imageUrl: IMG_HERO,
  },
  featuredProductsSection: {
    visible: true,
    eyebrow: 'Signature Silhouettes',
    heading: 'Atelier Showcase',
    description: 'Architectural essentials sculpted from custom-milled heavyweight organic cottons.',
    maxCount: 3,
    selectedProductIds: [],
  },
  homepageCategories: {
    visible: true,
    eyebrow: 'Wardrobe Architecture',
    heading: 'Shop by Category',
    items: [
      {
        id: 'cat-oversized',
        name: 'Oversized T-Shirts',
        slug: 'oversized-t-shirts',
        description: '320 GSM boxy drop-shoulder jerseys.',
        imageUrl: IMG_TEE,
        visible: true,
      },
      {
        id: 'cat-hoodies',
        name: 'Hoodies',
        slug: 'hoodies',
        description: '460 GSM double-lined French terry.',
        imageUrl: IMG_HOODIE,
        visible: true,
      },
      {
        id: 'cat-sweatshirts',
        name: 'Sweatshirts',
        slug: 'sweatshirts',
        description: 'Relaxed bone-ivory luxury layers.',
        imageUrl: IMG_SWEAT,
        visible: true,
      },
      {
        id: 'cat-trousers',
        name: 'Trousers',
        slug: 'trousers',
        description: 'Pleated wide-leg wool & cotton twill.',
        imageUrl: IMG_TROUSER,
        visible: true,
      },
    ],
  },
  collectionsSection: {
    visible: true,
    eyebrow: 'Capsules',
    heading: 'Featured Collections',
  },
  exclusiveBanner: {
    eyebrow: 'Limited Atelier Edition',
    headline: 'Monolith Archive · Series IV',
    description:
      'Architectural silhouettes engineered from 460 GSM combed French terry and Japanese twill. Cut in strictly numbered batches.',
    ctaLabel: 'Discover Monolith',
    ctaHref: '/collections/signature-monolith',
    imageUrl: IMG_ATELIER,
  },
  promotionalBanners: [
    {
      id: 'banner-monolith',
      eyebrow: 'Limited Atelier Edition',
      headline: 'Monolith Archive · Series IV',
      description:
        'Architectural silhouettes engineered from 460 GSM combed French terry and Japanese twill. Cut in strictly numbered batches.',
      ctaLabel: 'Discover Monolith',
      ctaHref: '/collections/signature-monolith',
      imageUrl: IMG_ATELIER,
      visible: true,
    },
  ],
  brandStory: {
    visible: true,
    eyebrow: 'The House of ZEVRN',
    headline: 'Wear Your Identity. Define Your Era.',
    paragraphs: [
      'Born at the intersection of brutalist architecture and Indian textile mastery, ZEVRN exists for individuals who reject fleeting hype in favor of enduring form.',
      'Every piece begins with custom-milled heavyweight organic cottons, sculpted shoulder proportions, and tonal hardware—crafted to age with authority rather than discardability.',
    ],
    imageUrl: IMG_ATELIER,
  },
  featuredCollections: [
    {
      slug: 'signature-monolith',
      title: 'Signature Monolith',
      subtitle: 'Heavyweight Essential Uniforms',
      description:
        'Precision-cut boxy tees, structured 460 GSM hoodies, and tonal layers engineered for daily permanence.',
      image: IMG_HOODIE,
      season: 'Autumn / Winter Archive',
      visible: true,
    },
    {
      slug: 'ivory-atelier',
      title: 'Ivory Atelier',
      subtitle: 'Relaxed Architectural Tailoring',
      description:
        'Fluid wide-leg trousers, crisp poplin shirting, and warm bone French terry sculpted with effortless drape.',
      image: IMG_TROUSER,
      season: 'Capsule IV',
      visible: true,
    },
    {
      slug: 'nocturne-street',
      title: 'Nocturne Street',
      subtitle: 'Washed Charcoal & Onyx',
      description:
        'Enzyme-washed 320 GSM jerseys and utility staples carrying lived-in depth from the very first wear.',
      image: IMG_TEE,
      season: 'Core Edition',
      visible: true,
    },
  ],
  testimonialsSection: {
    visible: true,
    eyebrow: 'Client Dispatches',
    heading: 'Worn Across India',
  },
  testimonials: [
    {
      id: 'rev-1',
      name: 'Aarav Mehra',
      city: 'New Delhi',
      garment: 'Nocturne 320 GSM Oversized Tee',
      quote:
        'The collar structure and fabric weight outperform European luxury labels costing three times as much. Cash on delivery arrived sealed in matte archival packaging.',
      rating: 5,
      visible: true,
    },
    {
      id: 'rev-2',
      name: 'Rhea Kapoor',
      city: 'Mumbai',
      garment: 'Ivory Atelier Pleated Trousers',
      quote:
        'Finally an Indian label that understands proportion. The drape sits cleanly over boots and sneakers alike without losing crease integrity.',
      rating: 5,
      visible: true,
    },
    {
      id: 'rev-3',
      name: 'Kabir Malhotra',
      city: 'Bengaluru',
      garment: 'Monolith 460 GSM Hoodie',
      quote:
        'Zero shrinkage after wash, double-lined hood actually holds its architectural frame, and the COD courier verification was seamless.',
      rating: 5,
      visible: true,
    },
  ],
  instagramGallery: {
    visible: true,
    handle: '@zevrn.in',
    profileUrl: 'https://www.instagram.com/zevrn.in/',
    posts: [
      { id: 'ig-1', imageUrl: IMG_HERO, caption: 'Architectural silhouettes in raw travertine.' },
      { id: 'ig-2', imageUrl: IMG_TEE, caption: '320 GSM enzyme-washed onyx drape.' },
      { id: 'ig-3', imageUrl: IMG_HOODIE, caption: 'Monolith double-lined hood study.' },
      { id: 'ig-4', imageUrl: IMG_TROUSER, caption: 'Tailored fluidity · Ivory Atelier.' },
      { id: 'ig-5', imageUrl: IMG_SWEAT, caption: 'Bone French terry · Capsule IV.' },
      { id: 'ig-6', imageUrl: IMG_ATELIER, caption: 'Pattern room · ZEVRN Atelier.' },
    ],
  },
  newsletterSection: {
    visible: true,
    eyebrow: 'Private Access',
    heading: 'Receive Capsule Dispatches',
    description: 'First access to limited heavyweight drops, atelier releases, and private restock alerts.',
    buttonLabel: 'Subscribe',
  },
  contact: {
    phone: '+91 7838990698',
    email: 'zevrn74@gmail.com',
    whatsappNumber: '917838990698',
    whatsappPrefill: 'Hello ZEVRN Team! I need assistance with your products.',
    instagramHandle: '@zevrn.in',
    instagramUrl: 'https://www.instagram.com/zevrn.in/',
    atelierAddress: 'ZEVRN Design Atelier, New Delhi, India',
    supportHours: 'Monday – Saturday · 10:00 AM to 7:00 PM IST',
  },
  checkoutConfig: {
    guestCheckoutEnabled: true,
    codOnlyMessage:
      'ZEVRN operates exclusively on 100% Cash on Delivery. Pay in cash directly to our courier partner when your order arrives at your doorstep.',
    standardShippingFee: 149,
    freeShippingThreshold: 2999,
  },
  emailNotifications: {
    adminEmail: 'zevrn74@gmail.com',
    notifyAdminOnOrder: true,
    sendCustomerOrderConfirmation: true,
    sendStatusUpdates: true,
  },
  aboutPage: {
    headline: 'A New Grammar of Indian Luxury Streetwear.',
    lead: 'ZEVRN was founded on a refusal to choose between streetwear energy and sartorial permanence.',
    sections: [
      {
        title: 'Material Integrity',
        body: 'We source dense 280–460 GSM combed cottons, custom mineral-dyed jerseys, and breathable wool-blends built to hold architectural volume over years of wear.',
      },
      {
        title: 'Trust-First Cash on Delivery',
        body: 'Luxury should never demand blind trust before you touch the fabric. Every ZEVRN order is dispatched nationwide with 100% Cash on Delivery—inspect your parcel on arrival and pay upon delivery.',
      },
      {
        title: 'Limited Batch Craft',
        body: 'Rather than mass overproduction, ZEVRN releases tight, numbered capsules engineered in collaboration with master pattern-makers.',
      },
    ],
  },
  faqs: [
    {
      id: 'faq-1',
      category: 'Payment & COD',
      question: 'Do you accept online payments, UPI, or cards?',
      answer:
        'No. ZEVRN operates exclusively on a 100% Cash on Delivery (COD) model. You pay the exact order total in cash directly when your package is delivered to your address.',
    },
    {
      id: 'faq-2',
      category: 'Shipping',
      question: 'How long does Cash on Delivery shipping take?',
      answer:
        'Orders are confirmed within 12 hours, packed at our atelier within 24 hours, and delivered across major Indian metros in 2–4 business days (4–7 days for remote PIN codes).',
    },
    {
      id: 'faq-3',
      category: 'Sizing',
      question: 'How do ZEVRN oversized silhouettes fit?',
      answer:
        'Our Oversized T-Shirts and Hoodies feature a dropped shoulder and boxy chest drape. Take your usual size for the intended editorial fit, or size down once for a closer profile.',
    },
    {
      id: 'faq-4',
      category: 'Returns',
      question: 'Can I exchange or return a COD order?',
      answer:
        'Yes. Unworn garments with intact tags and archival packaging are eligible for a 7-day size exchange or return pickup.',
    },
  ],
  policies: {
    shippingPolicy:
      'All ZEVRN orders ship via insured express courier across India. Orders above ₹2,999 qualify for complimentary shipping; orders below ₹2,999 carry a flat ₹149 Cash on Delivery handling & dispatch fee. Dispatch occurs within 24–48 business hours with live tracking updates sent via email.',
    returnPolicy:
      'We offer a 7-day hassle-free return and size exchange window from the date of delivery. Garments must remain unworn, unwashed, and include original ZEVRN tags and packaging. COD refunds are settled via bank transfer within 3–5 business days after quality inspection.',
    privacyPolicy:
      'ZEVRN respects your privacy. Customer names, delivery addresses, email addresses, and phone numbers are collected solely to fulfill Cash on Delivery orders, provide delivery updates, and manage customer accounts. We never sell or rent personal information to third parties.',
    termsConditions:
      'By placing a Cash on Delivery order on zevrn.in, you agree to provide accurate delivery details and remain reachable on your registered phone number during courier dispatch. ZEVRN reserves the right to cancel unverified or fraudulent orders.',
  },
  footer: {
    tagline: 'WEAR YOUR IDENTITY. DEFINE YOUR ERA.',
    description:
      'Architectural streetwear and luxury wardrobe essentials engineered in limited capsules. Delivered across India with 100% Cash on Delivery.',
    copyright: `© ${new Date().getFullYear()} ZEVRN. All rights reserved. zevrn.in`,
    socialLinks: [
      { id: 'soc-ig', label: 'Instagram (@zevrn.in)', url: 'https://www.instagram.com/zevrn.in/', visible: true },
    ],
    menus: [
      {
        id: 'menu-collections',
        title: 'Collections',
        links: [
          { id: 'l-1', label: 'Shop All', href: '/shop' },
          { id: 'l-2', label: 'New Arrivals', href: '/new-arrivals' },
          { id: 'l-3', label: 'Best Sellers', href: '/best-sellers' },
          { id: 'l-4', label: 'Men', href: '/men' },
          { id: 'l-5', label: 'Women', href: '/women' },
          { id: 'l-6', label: 'Unisex', href: '/unisex' },
        ],
      },
      {
        id: 'menu-categories',
        title: 'Categories',
        links: [
          { id: 'c-1', label: 'Oversized T-Shirts', href: '/category/oversized-t-shirts' },
          { id: 'c-2', label: 'T-Shirts', href: '/category/t-shirts' },
          { id: 'c-3', label: 'Hoodies', href: '/category/hoodies' },
          { id: 'c-4', label: 'Sweatshirts', href: '/category/sweatshirts' },
          { id: 'c-5', label: 'Shirts', href: '/category/shirts' },
          { id: 'c-6', label: 'Trousers', href: '/category/trousers' },
          { id: 'c-7', label: 'Accessories', href: '/category/accessories' },
        ],
      },
      {
        id: 'menu-care',
        title: 'Client Care',
        links: [
          { id: 'cc-1', label: 'Track Order', href: '/track-order' },
          { id: 'cc-2', label: 'Size Guide', href: '/size-guide' },
          { id: 'cc-3', label: 'FAQs', href: '/faq' },
          { id: 'cc-4', label: 'About ZEVRN', href: '/about' },
          { id: 'cc-5', label: 'Contact Us', href: '/contact' },
          { id: 'cc-6', label: 'My Account', href: '/account' },
        ],
      },
      {
        id: 'menu-policies',
        title: 'Policies',
        links: [
          { id: 'p-1', label: 'Shipping Policy', href: '/shipping-policy' },
          { id: 'p-2', label: 'Return & Refund', href: '/return-policy' },
          { id: 'p-3', label: 'Privacy Policy', href: '/privacy-policy' },
          { id: 'p-4', label: 'Terms & Conditions', href: '/terms' },
        ],
      },
    ],
  },
  marketing: {
    googleAnalyticsId: '',
    metaPixelId: '',
  },
  homepageSectionOrder: [
    'hero',
    'curatedShelf',
    'categories',
    'collections',
    'featuredProducts',
    'promotionalBanners',
    'brandStory',
    'testimonials',
    'instagram',
    'newsletter',
  ],
};
