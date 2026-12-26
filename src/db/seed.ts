import {
  DEFAULT_SITE_SETTINGS,
  IMG_ATELIER,
  IMG_HERO,
  IMG_HOODIE,
  IMG_SWEAT,
  IMG_TEE,
  IMG_TROUSER,
} from '../constants/defaultSettings.ts';
import { db } from './database.ts';

export { DEFAULT_SITE_SETTINGS };

export function seedDatabase() {
  const productCountRow = db.prepare('SELECT COUNT(*) as count FROM products').get() as { count: number };
  if (productCountRow.count === 0) {
    const initialProducts = [
      {
        sku: 'ZEV-OT-001',
        slug: 'nocturne-heavyweight-oversized-tee',
        name: 'Nocturne 320 GSM Oversized Tee',
        description:
          'Cut in an architectural boxy silhouette from enzyme-washed 320 GSM organic combed cotton. Finished with a thick 1.2-inch high-density mock rib collar and tonal ZEVRN back-neck lock.',
        category: 'Oversized T-Shirts',
        gender: 'Unisex',
        collection_slug: 'nocturne-street',
        price: 2499,
        discount_price: 1999,
        sizes: ['S', 'M', 'L', 'XL', 'XXL'],
        colors: [
          { name: 'Washed Charcoal', hex: '#292929' },
          { name: 'Deep Black', hex: '#101010' },
          { name: 'Warm Ivory', hex: '#F5F1E8' },
        ],
        images: [IMG_TEE, IMG_ATELIER],
        stock: 42,
        is_new_arrival: 1,
        is_best_seller: 1,
        is_featured: 1,
        is_visible: 1,
        fabric_details: '100% Combed Organic Cotton · 320 GSM · Enzyme Pre-Washed',
      },
      {
        sku: 'ZEV-HD-002',
        slug: 'monolith-460-heavy-hoodie',
        name: 'Monolith 460 GSM Boxy Hoodie',
        description:
          'Sculpted from ultra-dense 460 GSM loop-back French terry with a double-layered self-standing hood, concealed side-seam pockets, and zero-drawcord clean neckline.',
        category: 'Hoodies',
        gender: 'Unisex',
        collection_slug: 'signature-monolith',
        price: 5499,
        discount_price: 4799,
        sizes: ['S', 'M', 'L', 'XL'],
        colors: [
          { name: 'Deep Black', hex: '#101010' },
          { name: 'Charcoal', hex: '#292929' },
        ],
        images: [IMG_HOODIE, IMG_HERO],
        stock: 28,
        is_new_arrival: 1,
        is_best_seller: 1,
        is_featured: 1,
        is_visible: 1,
        fabric_details: '100% Heavyweight French Terry · 460 GSM · Double-Lined Hood',
      },
      {
        sku: 'ZEV-TR-003',
        slug: 'atelier-pleated-wide-trousers',
        name: 'Atelier Pleated Wide Trousers',
        description:
          'Tailored double-pleat wide-leg trousers crafted from structured charcoal wool-blend suiting. Designed with elongated belt loops, brushed horn buttons, and fluid full-length drape.',
        category: 'Trousers',
        gender: 'Women',
        collection_slug: 'ivory-atelier',
        price: 4999,
        discount_price: null,
        sizes: ['28', '30', '32', '34', '36'],
        colors: [
          { name: 'Slate Charcoal', hex: '#292929' },
          { name: 'Deep Black', hex: '#101010' },
        ],
        images: [IMG_TROUSER, IMG_HERO],
        stock: 24,
        is_new_arrival: 1,
        is_best_seller: 0,
        is_featured: 1,
        is_visible: 1,
        fabric_details: '70% Virgin Wool Blend · 30% Viscose Twill · Breathable Half-Lining',
      },
      {
        sku: 'ZEV-SW-004',
        slug: 'bone-ivory-atelier-sweatshirt',
        name: 'Ivory Atelier Terry Sweatshirt',
        description:
          'Warm bone-ivory crewneck cut with dropped shoulders, deep ribbed hem tension, and tonal chain-stitch branding at the left cuff.',
        category: 'Sweatshirts',
        gender: 'Women',
        collection_slug: 'ivory-atelier',
        price: 3999,
        discount_price: 3499,
        sizes: ['XS', 'S', 'M', 'L', 'XL'],
        colors: [
          { name: 'Warm Ivory', hex: '#F5F1E8' },
          { name: 'Muted Sand', hex: '#D8CFC0' },
        ],
        images: [IMG_SWEAT, IMG_ATELIER],
        stock: 35,
        is_new_arrival: 1,
        is_best_seller: 1,
        is_featured: 1,
        is_visible: 1,
        fabric_details: '100% Loopback Cotton Terry · 420 GSM · Garment Softened',
      },
      {
        sku: 'ZEV-TS-005',
        slug: 'era-280-essential-tshirt',
        name: 'Era 280 GSM Essential T-Shirt',
        description:
          'Refined everyday crewneck in dense 280 GSM interlock cotton with clean set-in sleeves and a crisp structured drape tailored for layering under overshirts or coats.',
        category: 'T-Shirts',
        gender: 'Men',
        collection_slug: 'signature-monolith',
        price: 1899,
        discount_price: 1599,
        sizes: ['S', 'M', 'L', 'XL', 'XXL'],
        colors: [
          { name: 'Deep Black', hex: '#101010' },
          { name: 'Pure White', hex: '#FFFFFF' },
        ],
        images: [IMG_TEE, IMG_HERO],
        stock: 60,
        is_new_arrival: 0,
        is_best_seller: 1,
        is_featured: 0,
        is_visible: 1,
        fabric_details: '100% Supima Interlock Cotton · 280 GSM',
      },
      {
        sku: 'ZEV-SH-006',
        slug: 'poplin-architectural-overshirt',
        name: 'Ivory Poplin Architectural Shirt',
        description:
          'Crisp high-twist cotton poplin overshirt featuring a concealed placket, articulated cuffs, and relaxed atelier drape engineered for day-to-evening versatility.',
        category: 'Shirts',
        gender: 'Unisex',
        collection_slug: 'ivory-atelier',
        price: 3699,
        discount_price: null,
        sizes: ['S', 'M', 'L', 'XL'],
        colors: [
          { name: 'Warm Ivory', hex: '#F5F1E8' },
          { name: 'Deep Black', hex: '#101010' },
        ],
        images: [IMG_TROUSER, IMG_SWEAT],
        stock: 19,
        is_new_arrival: 1,
        is_best_seller: 0,
        is_featured: 1,
        is_visible: 1,
        fabric_details: '100% High-Twist Egyptian Poplin · Mother-of-Pearl Concealed Buttons',
      },
      {
        sku: 'ZEV-TR-007',
        slug: 'sovereign-pleated-cargo-trouser',
        name: 'Sovereign Structured Cargo Trouser',
        description:
          'Low-profile tailored cargo pant combining crisp front pleats with flush concealed utility pockets and adjustable ankle tabs.',
        category: 'Trousers',
        gender: 'Men',
        collection_slug: 'nocturne-street',
        price: 4499,
        discount_price: 3999,
        sizes: ['28', '30', '32', '34', '36'],
        colors: [
          { name: 'Washed Charcoal', hex: '#292929' },
          { name: 'Deep Black', hex: '#101010' },
        ],
        images: [IMG_TEE, IMG_HERO],
        stock: 22,
        is_new_arrival: 0,
        is_best_seller: 1,
        is_featured: 0,
        is_visible: 1,
        fabric_details: '98% Heavy Cotton Ripstop · 2% Elastane',
      },
      {
        sku: 'ZEV-AC-008',
        slug: 'atelier-brass-leather-crossbody',
        name: 'Monolith Structured Crossbody Bag',
        description:
          'Geometric minimalist crossbody crafted from full-grain vegetable-tanned leather with custom brushed muted-gold ZEVRN hardware and suede interior.',
        category: 'Accessories',
        gender: 'Unisex',
        collection_slug: 'signature-monolith',
        price: 6499,
        discount_price: 5799,
        sizes: ['One Size'],
        colors: [
          { name: 'Deep Black / Gold Hardware', hex: '#101010' },
        ],
        images: [IMG_HERO, IMG_ATELIER],
        stock: 14,
        is_new_arrival: 1,
        is_best_seller: 1,
        is_featured: 1,
        is_visible: 1,
        fabric_details: 'Full-Grain Calf Leather · Brushed Brass Hardware',
      },
    ];

    const insertProduct = db.prepare(`
      INSERT INTO products (
        sku, slug, name, description, category, gender, collection_slug,
        price, discount_price, sizes_json, colors_json, images_json,
        stock, is_new_arrival, is_best_seller, is_featured, is_visible, fabric_details
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertReview = db.prepare(`
      INSERT INTO reviews (product_id, customer_name, rating, title, comment, verified_purchase)
      VALUES (?, ?, ?, ?, ?, 1)
    `);

    for (const p of initialProducts) {
      const result = insertProduct.run(
        p.sku,
        p.slug,
        p.name,
        p.description,
        p.category,
        p.gender,
        p.collection_slug,
        p.price,
        p.discount_price,
        JSON.stringify(p.sizes),
        JSON.stringify(p.colors),
        JSON.stringify(p.images),
        p.stock,
        p.is_new_arrival,
        p.is_best_seller,
        p.is_featured,
        p.is_visible,
        p.fabric_details
      );
      const productId = Number(result.lastInsertRowid);
      insertReview.run(
        productId,
        'Rohan Verma',
        5,
        'Impeccable weight and drape',
        'Fabric feels extraordinary right out of the box. Stitching and finishing rival top global houses.'
      );
    }
  }

  const couponCount = db.prepare('SELECT COUNT(*) as count FROM coupons').get() as { count: number };
  if (couponCount.count === 0) {
    db.prepare(
      `INSERT INTO coupons (code, discount_type, discount_value, min_order_amount, is_active) VALUES (?, ?, ?, ?, 1)`
    ).run('ZEVRN10', 'percentage', 10, 1999);
    db.prepare(
      `INSERT INTO coupons (code, discount_type, discount_value, min_order_amount, is_active) VALUES (?, ?, ?, ?, 1)`
    ).run('ERA500', 'flat', 500, 3999);
  }

  const settingsRow = db
    .prepare('SELECT key FROM site_settings WHERE key = ?')
    .get('main') as { key: string } | undefined;
  if (!settingsRow) {
    db.prepare('INSERT INTO site_settings (key, value_json) VALUES (?, ?)').run(
      'main',
      JSON.stringify(DEFAULT_SITE_SETTINGS)
    );
  }
}
