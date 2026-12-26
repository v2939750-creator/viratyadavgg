import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Minus, Plus, Ruler } from 'lucide-react';
import { useState } from 'react';
import type { Product, SiteSettings } from '../types/index.ts';

interface AccordionItem {
  id: string;
  title: string;
  content: React.ReactNode;
}

interface ProductDetailsAccordionProps {
  product: Product;
  fitRecommendation: string;
  siteSettings: SiteSettings;
  onOpenSizeGuide: () => void;
}

export function ProductDetailsAccordion({
  product,
  fitRecommendation,
  siteSettings,
  onOpenSizeGuide,
}: ProductDetailsAccordionProps) {
  const [openId, setOpenId] = useState<string>('description');
  const shouldReduceMotion = useReducedMotion();

  const freeThreshold = siteSettings.checkoutConfig?.freeShippingThreshold ?? 2999;
  const standardFee = siteSettings.checkoutConfig?.standardShippingFee ?? 149;

  const items: AccordionItem[] = [
    {
      id: 'description',
      title: 'Product Description',
      content: (
        <div className="space-y-3 text-sm text-[#292929]/90 leading-relaxed">
          <p>{product.description}</p>
          <p className="text-xs text-[#292929]/70 font-mono">
            Style SKU: {product.sku} · Line: {product.gender} · Collection:{' '}
            {product.collectionSlug.replace(/-/g, ' ')}
          </p>
        </div>
      ),
    },
    {
      id: 'fabric',
      title: 'Fabric & Material',
      content: (
        <div className="space-y-2.5 text-sm text-[#292929]/90 leading-relaxed">
          <p>
            {product.fabricDetails ||
              'Crafted from heavyweight natural-fiber textiles milled exclusively for ZEVRN and finished for enduring structure.'}
          </p>
          <p className="text-xs text-[#292929]/75">
            Care: Cold gentle wash inside out with mild detergent. Do not bleach. Dry flat in shade and iron on reverse at low heat.
          </p>
        </div>
      ),
    },
    {
      id: 'fit',
      title: 'Fit & Size',
      content: (
        <div className="space-y-3 text-sm text-[#292929]/90 leading-relaxed">
          <p>{fitRecommendation}</p>
          <p className="text-xs text-[#292929]/75">
            Available sizes: {product.sizes.join(', ')}. Between sizes? Size down for a sharper drape or stay true for the signature oversized streetwear proportion.
          </p>
          <button
            type="button"
            onClick={onOpenSizeGuide}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#101010] underline underline-offset-4 hover:text-[#B49A68] cursor-pointer"
          >
            <Ruler className="w-3.5 h-3.5" />
            <span>View Measurement Chart</span>
          </button>
        </div>
      ),
    },
    {
      id: 'shipping',
      title: 'Shipping Information',
      content: (
        <div className="space-y-2.5 text-sm text-[#292929]/90 leading-relaxed">
          <p>
            Dispatched within 24–48 business hours from our studio across India via insured express couriers. Typical delivery takes 3–6 business days depending on PIN code.
          </p>
          <p className="text-xs text-[#292929]/80 font-mono tabular-nums">
            Complimentary shipping on orders above ₹{freeThreshold.toLocaleString('en-IN')} · Standard fee ₹
            {standardFee.toLocaleString('en-IN')} · 100% Cash on Delivery available.
          </p>
          {siteSettings.policies?.shippingPolicy && (
            <p className="text-xs text-[#292929]/70">{siteSettings.policies.shippingPolicy}</p>
          )}
        </div>
      ),
    },
    {
      id: 'returns',
      title: 'Return & Exchange Policy',
      content: (
        <div className="space-y-2.5 text-sm text-[#292929]/90 leading-relaxed">
          <p>
            {siteSettings.policies?.returnPolicy ||
              'Enjoy a 7-day hassle-free size exchange or return on unworn garments with original tags and packaging intact.'}
          </p>
          <p className="text-xs text-[#292929]/75">
            Need help with a size swap? Contact our concierge at {siteSettings.contact?.email || 'zevrn74@gmail.com'} with your order number.
          </p>
        </div>
      ),
    },
  ];

  return (
    <div className="border-t border-[#101010]/12 divide-y divide-[#101010]/12">
      {items.map((item) => {
        const isOpen = openId === item.id;
        return (
          <div key={item.id}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenId(isOpen ? '' : item.id)}
              className="w-full py-4 flex items-center justify-between gap-4 text-left group cursor-pointer"
            >
              <span className="text-xs font-semibold tracking-[0.14em] uppercase text-[#101010] group-hover:text-[#B49A68] transition-colors">
                {item.title}
              </span>
              <span className="text-[#292929] group-hover:text-[#B49A68] transition-colors shrink-0">
                {isOpen ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              </span>
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  key="content"
                  initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, height: 0 }}
                  animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, height: 'auto' }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                  transition={{ duration: shouldReduceMotion ? 0 : 0.26, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div className="pb-5 pr-6">{item.content}</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
