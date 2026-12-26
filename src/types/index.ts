export type ProductCategory =
  | 'T-Shirts'
  | 'Oversized T-Shirts'
  | 'Hoodies'
  | 'Sweatshirts'
  | 'Shirts'
  | 'Trousers'
  | 'Accessories';

export type GenderLine = 'Men' | 'Women' | 'Unisex';

export type OrderStatus =
  | 'New Order'
  | 'Confirmed'
  | 'Processing'
  | 'Packed'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled'
  | 'Returned';

export type CodPaymentStatus =
  | 'Payment Pending'
  | 'Payment Collected'
  | 'Payment Failed / Not Collected';

export interface Product {
  id: number;
  sku: string;
  slug: string;
  name: string;
  description: string;
  category: ProductCategory;
  gender: GenderLine;
  collectionSlug: string;
  price: number;
  discountPrice: number | null;
  sizes: string[];
  colors: { name: string; hex: string }[];
  images: string[];
  stock: number;
  isNewArrival: boolean;
  isBestSeller: boolean;
  isFeatured: boolean;
  isVisible: boolean;
  fabricDetails?: string;
  fitDetails?: string;
  unavailableSizes?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ProductReview {
  id: number;
  productId: number;
  customerName: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface CartItem {
  productId: number;
  slug: string;
  sku: string;
  name: string;
  image: string;
  price: number;
  size: string;
  color: string;
  quantity: number;
  maxStock: number;
}

export interface OrderItem {
  productId: number;
  sku: string;
  name: string;
  image: string;
  price: number;
  size: string;
  color: string;
  quantity: number;
}

export interface Order {
  id: number;
  orderNumber: string;
  userId: number | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  addressLine: string;
  city: string;
  state: string;
  pinCode: string;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  couponCode: string | null;
  shippingCharge: number;
  totalAmount: number;
  paymentMethod: 'Cash on Delivery';
  codStatus: CodPaymentStatus;
  orderStatus: OrderStatus;
  trackingNumber: string | null;
  courierName: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerUser {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: 'customer' | 'admin';
  emailVerified?: boolean;
  createdAt: string;
}

export interface CustomerAddress {
  id: number;
  userId: number;
  label: string;
  fullName: string;
  phone: string;
  addressLine: string;
  city: string;
  state: string;
  pinCode: string;
  isDefault: boolean;
}

export interface Coupon {
  id: number;
  code: string;
  discountType: 'percentage' | 'flat';
  discountValue: number;
  minOrderAmount: number;
  isActive: boolean;
  createdAt: string;
}

export interface ContactMessage {
  id: number;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: 'New' | 'In Review' | 'Resolved';
  createdAt: string;
}

export interface AdminNotification {
  id: number;
  type: 'order' | 'contact' | 'newsletter' | 'system';
  title: string;
  message: string;
  orderNumber: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface EmailLog {
  id: number;
  recipient: string;
  subject: string;
  bodyPreview: string;
  eventType: string;
  status: string;
  createdAt: string;
}

export interface CollectionMeta {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  season: string;
  visible?: boolean;
}

export interface CategoryTile {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  visible: boolean;
}

export interface PromotionalBanner {
  id: string;
  eyebrow: string;
  headline: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  imageUrl: string;
  visible: boolean;
}

export interface NavLinkItem {
  id: string;
  label: string;
  href: string;
  visible: boolean;
  hasShopDropdown?: boolean;
}

export type HomepageSectionKey =
  | 'hero'
  | 'curatedShelf'
  | 'categories'
  | 'collections'
  | 'featuredProducts'
  | 'promotionalBanners'
  | 'brandStory'
  | 'testimonials'
  | 'instagram'
  | 'newsletter';

export interface TestimonialItem {
  id: string;
  name: string;
  city: string;
  garment: string;
  quote: string;
  rating: number;
  visible?: boolean;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: string;
}

export interface FooterMenuColumn {
  id: string;
  title: string;
  links: { id: string; label: string; href: string }[];
}

export interface SiteSettings {
  announcementBar: {
    enabled: boolean;
    text: string;
    linkLabel: string;
    linkHref: string;
    bgColor: string;
    textColor: string;
  };
  navigation: {
    logoText: string;
    logoImageUrl: string;
    promoText: string;
    shopAllLabel: string;
    newArrivalsLabel: string;
    bestSellersLabel: string;
    collectionsLabel: string;
    aboutLabel: string;
    links: NavLinkItem[];
  };
  hero: {
    visible: boolean;
    layout: 'full-bleed' | 'split' | 'centered';
    eyebrow: string;
    headline: string;
    description: string;
    primaryCtaLabel: string;
    primaryCtaHref: string;
    secondaryCtaLabel: string;
    secondaryCtaHref: string;
    imageUrl: string;
  };
  featuredProductsSection: {
    visible: boolean;
    eyebrow: string;
    heading: string;
    description: string;
    maxCount: number;
    selectedProductIds: number[];
  };
  homepageCategories: {
    visible: boolean;
    eyebrow: string;
    heading: string;
    items: CategoryTile[];
  };
  collectionsSection: {
    visible: boolean;
    eyebrow: string;
    heading: string;
  };
  exclusiveBanner: {
    eyebrow: string;
    headline: string;
    description: string;
    ctaLabel: string;
    ctaHref: string;
    imageUrl: string;
  };
  promotionalBanners: PromotionalBanner[];
  brandStory: {
    visible: boolean;
    eyebrow: string;
    headline: string;
    paragraphs: string[];
    imageUrl: string;
  };
  featuredCollections: CollectionMeta[];
  testimonialsSection: {
    visible: boolean;
    eyebrow: string;
    heading: string;
  };
  testimonials: TestimonialItem[];
  instagramGallery: {
    visible: boolean;
    handle: string;
    profileUrl: string;
    posts: { id: string; imageUrl: string; caption: string }[];
  };
  newsletterSection: {
    visible: boolean;
    eyebrow: string;
    heading: string;
    description: string;
    buttonLabel: string;
  };
  contact: {
    phone: string;
    email: string;
    whatsappNumber: string;
    whatsappPrefill: string;
    instagramHandle: string;
    instagramUrl: string;
    atelierAddress: string;
    supportHours: string;
  };
  checkoutConfig: {
    guestCheckoutEnabled: boolean;
    codOnlyMessage: string;
    standardShippingFee: number;
    freeShippingThreshold: number;
  };
  emailNotifications: {
    adminEmail: string;
    notifyAdminOnOrder: boolean;
    sendCustomerOrderConfirmation: boolean;
    sendStatusUpdates: boolean;
  };
  aboutPage: {
    headline: string;
    lead: string;
    sections: { title: string; body: string }[];
  };
  faqs: FaqItem[];
  policies: {
    shippingPolicy: string;
    returnPolicy: string;
    privacyPolicy: string;
    termsConditions: string;
  };
  footer: {
    tagline: string;
    description: string;
    copyright: string;
    socialLinks: { id: string; label: string; url: string; visible: boolean }[];
    menus: FooterMenuColumn[];
  };
  marketing: {
    googleAnalyticsId: string;
    metaPixelId: string;
  };
  homepageSectionOrder: HomepageSectionKey[];
}
