import type {
  AdminNotification,
  ContactMessage,
  Coupon,
  CustomerAddress,
  EmailLog,
  Order,
  Product,
  ProductReview,
  SiteSettings,
} from '../types/index.ts';
import { DEFAULT_SITE_SETTINGS } from '../db/seed.ts';

export function mapProductRow(row: Record<string, unknown>): Product {
  return {
    id: Number(row.id),
    sku: String(row.sku),
    slug: String(row.slug),
    name: String(row.name),
    description: String(row.description),
    category: row.category as Product['category'],
    gender: row.gender as Product['gender'],
    collectionSlug: String(row.collection_slug || 'signature-monolith'),
    price: Number(row.price),
    discountPrice: row.discount_price !== null && row.discount_price !== undefined ? Number(row.discount_price) : null,
    sizes: safeJsonParse<string[]>(row.sizes_json, ['S', 'M', 'L', 'XL']),
    colors: safeJsonParse<{ name: string; hex: string }[]>(row.colors_json, [{ name: 'Deep Black', hex: '#101010' }]),
    images: safeJsonParse<string[]>(row.images_json, []),
    stock: Number(row.stock),
    isNewArrival: Boolean(row.is_new_arrival),
    isBestSeller: Boolean(row.is_best_seller),
    isFeatured: Boolean(row.is_featured),
    isVisible: Boolean(row.is_visible),
    fabricDetails: String(row.fabric_details || ''),
    fitDetails: String(row.fit_details || ''),
    unavailableSizes: safeJsonParse<string[]>(row.unavailable_sizes_json, []),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapOrderRow(row: Record<string, unknown>): Order {
  return {
    id: Number(row.id),
    orderNumber: String(row.order_number),
    userId: row.user_id !== null && row.user_id !== undefined ? Number(row.user_id) : null,
    customerName: String(row.customer_name),
    customerEmail: String(row.customer_email),
    customerPhone: String(row.customer_phone),
    addressLine: String(row.address_line),
    city: String(row.city),
    state: String(row.state),
    pinCode: String(row.pin_code),
    items: safeJsonParse(row.items_json, []),
    subtotal: Number(row.subtotal),
    discountAmount: Number(row.discount_amount || 0),
    couponCode: row.coupon_code ? String(row.coupon_code) : null,
    shippingCharge: Number(row.shipping_charge || 0),
    totalAmount: Number(row.total_amount),
    paymentMethod: 'Cash on Delivery',
    codStatus: row.cod_status as Order['codStatus'],
    orderStatus: row.order_status as Order['orderStatus'],
    trackingNumber: row.tracking_number ? String(row.tracking_number) : null,
    courierName: row.courier_name ? String(row.courier_name) : null,
    notes: row.notes ? String(row.notes) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapReviewRow(row: Record<string, unknown>): ProductReview {
  return {
    id: Number(row.id),
    productId: Number(row.product_id),
    customerName: String(row.customer_name),
    rating: Number(row.rating),
    title: String(row.title),
    comment: String(row.comment),
    verifiedPurchase: Boolean(row.verified_purchase),
    createdAt: String(row.created_at),
  };
}

export function mapAddressRow(row: Record<string, unknown>): CustomerAddress {
  return {
    id: Number(row.id),
    userId: Number(row.user_id),
    label: String(row.label),
    fullName: String(row.full_name),
    phone: String(row.phone),
    addressLine: String(row.address_line),
    city: String(row.city),
    state: String(row.state),
    pinCode: String(row.pin_code),
    isDefault: Boolean(row.is_default),
  };
}

export function mapCouponRow(row: Record<string, unknown>): Coupon {
  return {
    id: Number(row.id),
    code: String(row.code),
    discountType: row.discount_type as Coupon['discountType'],
    discountValue: Number(row.discount_value),
    minOrderAmount: Number(row.min_order_amount),
    isActive: Boolean(row.is_active),
    createdAt: String(row.created_at),
  };
}

export function mapContactRow(row: Record<string, unknown>): ContactMessage {
  return {
    id: Number(row.id),
    name: String(row.name),
    email: String(row.email),
    phone: String(row.phone || ''),
    subject: String(row.subject),
    message: String(row.message),
    status: row.status as ContactMessage['status'],
    createdAt: String(row.created_at),
  };
}

export function mapNotificationRow(row: Record<string, unknown>): AdminNotification {
  return {
    id: Number(row.id),
    type: row.type as AdminNotification['type'],
    title: String(row.title),
    message: String(row.message),
    orderNumber: row.order_number ? String(row.order_number) : null,
    isRead: Boolean(row.is_read),
    createdAt: String(row.created_at),
  };
}

export function mapEmailLogRow(row: Record<string, unknown>): EmailLog {
  return {
    id: Number(row.id),
    recipient: String(row.recipient),
    subject: String(row.subject),
    bodyPreview: String(row.body_preview),
    eventType: String(row.event_type),
    status: String(row.status),
    createdAt: String(row.created_at),
  };
}

export function mergeSiteSettings(raw: unknown): SiteSettings {
  if (!raw || typeof raw !== 'object') return DEFAULT_SITE_SETTINGS;
  const r = raw as Partial<SiteSettings>;
  return {
    announcementBar: { ...DEFAULT_SITE_SETTINGS.announcementBar, ...(r.announcementBar || {}) },
    navigation: {
      ...DEFAULT_SITE_SETTINGS.navigation,
      ...(r.navigation || {}),
      links:
        Array.isArray(r.navigation?.links) && r.navigation.links.length > 0
          ? r.navigation.links
          : DEFAULT_SITE_SETTINGS.navigation.links,
    },
    hero: { ...DEFAULT_SITE_SETTINGS.hero, ...(r.hero || {}) },
    featuredProductsSection: {
      ...DEFAULT_SITE_SETTINGS.featuredProductsSection,
      ...(r.featuredProductsSection || {}),
      selectedProductIds: Array.isArray(r.featuredProductsSection?.selectedProductIds)
        ? r.featuredProductsSection.selectedProductIds.map((id) => Number(id)).filter((n) => !Number.isNaN(n))
        : DEFAULT_SITE_SETTINGS.featuredProductsSection.selectedProductIds,
    },
    homepageCategories: {
      ...DEFAULT_SITE_SETTINGS.homepageCategories,
      ...(r.homepageCategories || {}),
      items:
        Array.isArray(r.homepageCategories?.items) && r.homepageCategories.items.length > 0
          ? r.homepageCategories.items
          : DEFAULT_SITE_SETTINGS.homepageCategories.items,
    },
    collectionsSection: {
      ...DEFAULT_SITE_SETTINGS.collectionsSection,
      ...(r.collectionsSection || {}),
    },
    exclusiveBanner: { ...DEFAULT_SITE_SETTINGS.exclusiveBanner, ...(r.exclusiveBanner || {}) },
    promotionalBanners:
      Array.isArray(r.promotionalBanners) && r.promotionalBanners.length > 0
        ? r.promotionalBanners
        : r.exclusiveBanner
        ? [{ id: 'banner-primary', ...DEFAULT_SITE_SETTINGS.exclusiveBanner, ...r.exclusiveBanner, visible: true }]
        : DEFAULT_SITE_SETTINGS.promotionalBanners,
    brandStory: {
      ...DEFAULT_SITE_SETTINGS.brandStory,
      ...(r.brandStory || {}),
      paragraphs:
        Array.isArray(r.brandStory?.paragraphs) && r.brandStory.paragraphs.length > 0
          ? r.brandStory.paragraphs
          : DEFAULT_SITE_SETTINGS.brandStory.paragraphs,
    },
    featuredCollections:
      Array.isArray(r.featuredCollections) && r.featuredCollections.length > 0
        ? r.featuredCollections
        : DEFAULT_SITE_SETTINGS.featuredCollections,
    testimonialsSection: {
      ...DEFAULT_SITE_SETTINGS.testimonialsSection,
      ...(r.testimonialsSection || {}),
    },
    testimonials:
      Array.isArray(r.testimonials) && r.testimonials.length > 0
        ? r.testimonials
        : DEFAULT_SITE_SETTINGS.testimonials,
    instagramGallery: {
      ...DEFAULT_SITE_SETTINGS.instagramGallery,
      ...(r.instagramGallery || {}),
      posts:
        Array.isArray(r.instagramGallery?.posts) && r.instagramGallery.posts.length > 0
          ? r.instagramGallery.posts
          : DEFAULT_SITE_SETTINGS.instagramGallery.posts,
    },
    newsletterSection: {
      ...DEFAULT_SITE_SETTINGS.newsletterSection,
      ...(r.newsletterSection || {}),
    },
    contact: { ...DEFAULT_SITE_SETTINGS.contact, ...(r.contact || {}) },
    checkoutConfig: { ...DEFAULT_SITE_SETTINGS.checkoutConfig, ...(r.checkoutConfig || {}) },
    emailNotifications: {
      ...DEFAULT_SITE_SETTINGS.emailNotifications,
      ...(r.emailNotifications || {}),
    },
    aboutPage: { ...DEFAULT_SITE_SETTINGS.aboutPage, ...(r.aboutPage || {}) },
    faqs: Array.isArray(r.faqs) ? r.faqs : DEFAULT_SITE_SETTINGS.faqs,
    policies: { ...DEFAULT_SITE_SETTINGS.policies, ...(r.policies || {}) },
    footer: {
      ...DEFAULT_SITE_SETTINGS.footer,
      ...(r.footer || {}),
      socialLinks:
        Array.isArray(r.footer?.socialLinks) && r.footer.socialLinks.length > 0
          ? r.footer.socialLinks
          : DEFAULT_SITE_SETTINGS.footer.socialLinks,
      menus:
        Array.isArray(r.footer?.menus) && r.footer.menus.length > 0
          ? r.footer.menus
          : DEFAULT_SITE_SETTINGS.footer.menus,
    },
    marketing: { ...DEFAULT_SITE_SETTINGS.marketing, ...(r.marketing || {}) },
    homepageSectionOrder:
      Array.isArray(r.homepageSectionOrder) && r.homepageSectionOrder.length > 0
        ? r.homepageSectionOrder
        : DEFAULT_SITE_SETTINGS.homepageSectionOrder,
  };
}

export function safeJsonParse<T>(value: unknown, fallback: T): T {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'object') return value as T;
  if (typeof value !== 'string') return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function isSafeAssetUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('//')) return false;
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
