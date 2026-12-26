import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Ruler, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ProductCategory } from '../types/index.ts';

interface MeasurementRow {
  size: string;
  values: number[];
}

interface ChartConfig {
  title: string;
  note: string;
  headers: string[];
  rows: MeasurementRow[];
}

function getChartForCategory(category: ProductCategory): ChartConfig {
  switch (category) {
    case 'Hoodies':
    case 'Sweatshirts':
      return {
        title: `${category} Garment Measurements`,
        note: 'Boxy dropped-shoulder silhouette crafted in heavyweight French terry. Take your usual size for a relaxed drape, or size down for a cleaner frame.',
        headers: ['Size', 'Chest', 'Length', 'Shoulder', 'Sleeve'],
        rows: [
          { size: 'XS', values: [44, 26.5, 22, 21.5] },
          { size: 'S', values: [46, 27.5, 23, 22] },
          { size: 'M', values: [48, 28.5, 24, 22.5] },
          { size: 'L', values: [50, 29.5, 25, 23] },
          { size: 'XL', values: [52, 30.5, 26, 23.5] },
          { size: 'XXL', values: [54, 31.5, 27, 24] },
        ],
      };
    case 'Trousers':
      return {
        title: 'Trousers Garment Measurements',
        note: 'Tailored mid-to-high rise waist with generous straight-to-wide leg drape. Measure around your natural waistline.',
        headers: ['Size', 'Waist', 'Hip', 'Inseam', 'Outseam'],
        rows: [
          { size: '28', values: [29, 40, 30, 41] },
          { size: '30', values: [31, 42, 30.5, 41.5] },
          { size: '32', values: [33, 44, 31, 42] },
          { size: '34', values: [35, 46, 31, 42.5] },
          { size: '36', values: [37, 48, 31.5, 43] },
        ],
      };
    case 'Shirts':
      return {
        title: 'Architectural Shirts Measurements',
        note: 'Structured relaxed tailoring with clean shoulder line. Designed to wear buttoned up or layered open over heavyweight tees.',
        headers: ['Size', 'Chest', 'Length', 'Shoulder', 'Sleeve'],
        rows: [
          { size: 'S', values: [42, 28.5, 19.5, 24] },
          { size: 'M', values: [44, 29.5, 20.5, 24.5] },
          { size: 'L', values: [46, 30.5, 21.5, 25] },
          { size: 'XL', values: [48, 31.5, 22.5, 25.5] },
          { size: 'XXL', values: [50, 32, 23.5, 26] },
        ],
      };
    case 'Accessories':
      return {
        title: 'Accessory Dimensions',
        note: 'Every ZEVRN leather and hardware piece is sized proportionally for daily carry.',
        headers: ['Size', 'Width', 'Height', 'Depth', 'Strap Drop'],
        rows: [{ size: 'One Size', values: [9.5, 6.5, 2.75, 22] }],
      };
    default:
      return {
        title: `${category} Garment Measurements`,
        note: 'Cut with an architectural drop-shoulder proportion. Stay true to size for the intended relaxed fit, or size down one for a closer silhouette.',
        headers: ['Size', 'Chest', 'Length', 'Shoulder', 'Sleeve'],
        rows: [
          { size: 'S', values: [44, 28, 21.5, 9] },
          { size: 'M', values: [46, 29, 22.5, 9.5] },
          { size: 'L', values: [48, 30, 23.5, 10] },
          { size: 'XL', values: [50, 31, 24.5, 10.5] },
          { size: 'XXL', values: [52, 32, 25.5, 11] },
        ],
      };
  }
}

interface ProductSizeGuideModalProps {
  open: boolean;
  onClose: () => void;
  category: ProductCategory;
  fitRecommendation?: string;
  onOpenFullGuide: () => void;
}

export function ProductSizeGuideModal({
  open,
  onClose,
  category,
  fitRecommendation,
  onOpenFullGuide,
}: ProductSizeGuideModalProps) {
  const [unit, setUnit] = useState<'in' | 'cm'>('in');
  const shouldReduceMotion = useReducedMotion();
  const chart = getChartForCategory(category);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const formatVal = (inches: number) =>
    unit === 'in' ? inches.toFixed(inches % 1 === 0 ? 0 : 1) : (inches * 2.54).toFixed(1);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Size Guide"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}
          className="fixed inset-0 z-50 bg-[#101010]/70 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 16, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.985 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-2xl bg-[#F5F1E8] text-[#101010] border border-[#101010]/15 p-6 sm:p-8 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#101010]/12">
              <div>
                <div className="flex items-center gap-2 text-[11px] tracking-[0.18em] uppercase text-[#B49A68]">
                  <Ruler className="w-3.5 h-3.5" />
                  <span>ZEVRN Atelier Sizing</span>
                </div>
                <h2 className="font-display text-3xl text-[#101010] mt-1">{chart.title}</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close size guide"
                className="p-2 text-[#101010] hover:text-[#B49A68] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs sm:text-sm text-[#292929]/85 leading-relaxed max-w-md">
                {fitRecommendation || chart.note}
              </p>

              {/* Functional unit segmented control */}
              <div className="inline-flex border border-[#101010]/20 bg-[#FFFFFF] shrink-0">
                <button
                  type="button"
                  onClick={() => setUnit('in')}
                  className={`px-3.5 py-2 text-[11px] font-semibold tracking-[0.14em] uppercase transition-colors cursor-pointer ${
                    unit === 'in' ? 'bg-[#101010] text-[#F5F1E8]' : 'text-[#292929] hover:text-[#101010]'
                  }`}
                >
                  Inches
                </button>
                <button
                  type="button"
                  onClick={() => setUnit('cm')}
                  className={`px-3.5 py-2 text-[11px] font-semibold tracking-[0.14em] uppercase transition-colors cursor-pointer ${
                    unit === 'cm' ? 'bg-[#101010] text-[#F5F1E8]' : 'text-[#292929] hover:text-[#101010]'
                  }`}
                >
                  CM
                </button>
              </div>
            </div>

            <div className="mt-6 overflow-x-auto bg-[#FFFFFF] border border-[#101010]/10">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#101010]/10 text-[11px] tracking-[0.14em] uppercase text-[#292929]/70">
                    {chart.headers.map((h) => (
                      <th key={h} className="px-4 py-3 font-semibold whitespace-nowrap">
                        {h}
                        {h !== 'Size' ? ` (${unit})` : ''}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#101010]/8 text-xs font-mono tabular-nums">
                  {chart.rows.map((row) => (
                    <tr key={row.size} className="hover:bg-[#F5F1E8]/60 transition-colors">
                      <td className="px-4 py-3 font-sans font-semibold text-[#101010] whitespace-nowrap">
                        {row.size}
                      </td>
                      {row.values.map((v, idx) => (
                        <td key={idx} className="px-4 py-3 text-[#292929]">
                          {formatVal(v)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-5 pt-4 border-t border-[#101010]/10 flex flex-wrap items-center justify-between gap-3 text-xs text-[#292929]/75">
              <span>Measurements are taken flat across the garment. Tolerance ±0.5 {unit === 'in' ? 'in' : 'cm'}.</span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFullGuide();
                }}
                className="font-semibold text-[#101010] underline underline-offset-4 hover:text-[#B49A68] cursor-pointer whitespace-nowrap"
              >
                Open Full Size Guide
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
