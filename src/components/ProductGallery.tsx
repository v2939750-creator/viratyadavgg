import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { EditorialImage } from './EditorialImage.tsx';

interface ProductGalleryProps {
  images: string[];
  productName: string;
  selectedImage: number;
  setSelectedImage: React.Dispatch<React.SetStateAction<number>>;
}

export function ProductGallery({
  images,
  productName,
  selectedImage,
  setSelectedImage,
}: ProductGalleryProps) {
  const shouldReduceMotion = useReducedMotion();
  const [hoverZoom, setHoverZoom] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxZoomed, setLightboxZoomed] = useState(false);
  const [lightboxOrigin, setLightboxOrigin] = useState({ x: 50, y: 50 });
  const touchStartX = useRef<number | null>(null);

  const totalImages = images.length;
  const activeSrc = images[selectedImage] || images[0] || '';

  const prevImage = () => {
    if (totalImages <= 1) return;
    setSelectedImage((idx) => (idx - 1 + totalImages) % totalImages);
    setLightboxZoomed(false);
  };

  const nextImage = () => {
    if (totalImages <= 1) return;
    setSelectedImage((idx) => (idx + 1) % totalImages);
    setLightboxZoomed(false);
  };

  useEffect(() => {
    if (!lightboxOpen && totalImages <= 1) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && lightboxOpen) {
        setLightboxOpen(false);
        setLightboxZoomed(false);
      } else if (e.key === 'ArrowRight' && totalImages > 1) {
        setSelectedImage((idx) => (idx + 1) % totalImages);
        setLightboxZoomed(false);
      } else if (e.key === 'ArrowLeft' && totalImages > 1) {
        setSelectedImage((idx) => (idx - 1 + totalImages) % totalImages);
        setLightboxZoomed(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [totalImages, lightboxOpen, setSelectedImage]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || totalImages <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const diff = endX - touchStartX.current;
    if (Math.abs(diff) > 45) {
      if (diff < 0) nextImage();
      else prevImage();
    }
    touchStartX.current = null;
  };

  return (
    <div className="lg:sticky lg:top-24">
      <div className="flex flex-col-reverse lg:flex-row gap-3.5 sm:gap-4 items-start">
        {/* Thumbnail Rail: below on mobile/tablet, vertical beside main image on desktop */}
        {totalImages > 1 && (
          <div
            aria-label="Product image thumbnails"
            className="flex lg:flex-col gap-2.5 sm:gap-3 overflow-x-auto lg:overflow-y-auto w-full lg:w-[88px] xl:w-[96px] shrink-0 pb-1 lg:pb-0 lg:max-h-[760px]"
          >
            {images.map((img, idx) => {
              const isActive = selectedImage === idx;
              return (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImage(idx)}
                  aria-label={`View image ${idx + 1} of ${totalImages}`}
                  aria-current={isActive ? 'true' : undefined}
                  className={`relative shrink-0 w-[68px] sm:w-[82px] lg:w-full aspect-[3/4] bg-[#EBE5D8] overflow-hidden border transition-all duration-200 cursor-pointer ${
                    isActive
                      ? 'border-[#101010] opacity-100'
                      : 'border-[#101010]/10 opacity-60 hover:opacity-100 hover:border-[#101010]/40'
                  }`}
                >
                  <EditorialImage
                    src={img}
                    alt={`${productName} thumbnail ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-[#B49A68]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Primary High-Resolution Stage */}
        <div className="relative flex-1 w-full">
          <div
            className="relative aspect-[3/4] w-full bg-[#EBE5D8] overflow-hidden group cursor-zoom-in select-none"
            onMouseEnter={() => setHoverZoom(true)}
            onMouseLeave={() => setHoverZoom(false)}
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const x = ((e.clientX - rect.left) / rect.width) * 100;
              const y = ((e.clientY - rect.top) / rect.height) * 100;
              setZoomOrigin({
                x: Math.max(0, Math.min(100, x)),
                y: Math.max(0, Math.min(100, y)),
              });
            }}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onClick={() => setLightboxOpen(true)}
          >
            <div
              className="w-full h-full transition-transform duration-300 ease-out"
              style={{
                transform: hoverZoom && !shouldReduceMotion ? 'scale(1.65)' : 'scale(1)',
                transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
              }}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`${activeSrc}-${selectedImage}`}
                  initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0.25, scale: 1.015 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0.2 }}
                  transition={{ duration: shouldReduceMotion ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="w-full h-full"
                >
                  <EditorialImage
                    src={activeSrc}
                    alt={`${productName} — view ${selectedImage + 1}`}
                    className="w-full h-full object-cover"
                    priority
                  />
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Subtle minimal corner controls */}
            <div className="absolute top-3.5 right-3.5 flex items-center gap-2 z-10">
              <button
                type="button"
                aria-label="Open full-screen image zoom"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxOpen(true);
                }}
                className="p-2.5 bg-[#FFFFFF]/92 text-[#101010] hover:bg-[#101010] hover:text-[#F5F1E8] transition-colors cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </div>

            {/* Quiet image counter bottom-left */}
            {totalImages > 1 && (
              <div className="absolute bottom-3.5 left-3.5 z-10 pointer-events-none bg-[#101010]/72 text-[#F5F1E8] px-2.5 py-1 text-[11px] font-mono tabular-nums tracking-wider">
                {String(selectedImage + 1).padStart(2, '0')} / {String(totalImages).padStart(2, '0')}
              </div>
            )}

            {/* Hover hint bottom-right on desktop */}
            <div className="hidden lg:block absolute bottom-3.5 right-3.5 z-10 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-[#FFFFFF]/88 text-[#101010] px-2.5 py-1 text-[11px] tracking-[0.08em]">
              Click to expand
            </div>

            {/* Next / Previous Navigation Arrows */}
            {totalImages > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous product image"
                  onClick={(e) => {
                    e.stopPropagation();
                    prevImage();
                  }}
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-10 p-2.5 bg-[#FFFFFF]/88 text-[#101010] hover:bg-[#101010] hover:text-[#F5F1E8] transition-all duration-200 lg:opacity-0 lg:group-hover:opacity-100 focus:opacity-100 cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  aria-label="Next product image"
                  onClick={(e) => {
                    e.stopPropagation();
                    nextImage();
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-10 p-2.5 bg-[#FFFFFF]/88 text-[#101010] hover:bg-[#101010] hover:text-[#F5F1E8] transition-all duration-200 lg:opacity-0 lg:group-hover:opacity-100 focus:opacity-100 cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>

          {/* Minimal hairline slide progress indicator on mobile */}
          {totalImages > 1 && (
            <div className="mt-2.5 h-[2px] w-full bg-[#101010]/10 overflow-hidden lg:hidden">
              <div
                className="h-full bg-[#101010] transition-transform duration-300 ease-out origin-left"
                style={{
                  width: `${100 / totalImages}%`,
                  transform: `translateX(${selectedImage * 100}%)`,
                }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Full-Screen Zoom Lightbox */}
      <AnimatePresence>
        {lightboxOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`${productName} full-screen gallery`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}
            className="fixed inset-0 z-50 bg-[#101010]/96 text-[#F5F1E8] flex flex-col justify-between p-4 sm:p-8"
            onClick={() => {
              setLightboxOpen(false);
              setLightboxZoomed(false);
            }}
          >
            <div
              className="flex items-center justify-between gap-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-xs font-mono tracking-wider uppercase text-[#B49A68] truncate">
                {productName} · {String(selectedImage + 1).padStart(2, '0')} /{' '}
                {String(totalImages).padStart(2, '0')}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setLightboxZoomed((z) => !z)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#F5F1E8]/30 text-xs uppercase tracking-wider hover:border-[#B49A68] transition-colors cursor-pointer"
                >
                  {lightboxZoomed ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
                  <span>{lightboxZoomed ? 'Reset Zoom' : 'Zoom 2×'}</span>
                </button>
                <button
                  type="button"
                  aria-label="Close full-screen gallery"
                  onClick={() => {
                    setLightboxOpen(false);
                    setLightboxZoomed(false);
                  }}
                  className="p-2 border border-[#F5F1E8]/30 hover:border-[#B49A68] transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div
              className="relative flex-1 flex items-center justify-center overflow-hidden my-4"
              onClick={(e) => e.stopPropagation()}
              onMouseMove={(e) => {
                if (!lightboxZoomed) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const x = ((e.clientX - rect.left) / rect.width) * 100;
                const y = ((e.clientY - rect.top) / rect.height) * 100;
                setLightboxOrigin({
                  x: Math.max(0, Math.min(100, x)),
                  y: Math.max(0, Math.min(100, y)),
                });
              }}
            >
              {totalImages > 1 && (
                <button
                  type="button"
                  aria-label="Previous image"
                  onClick={prevImage}
                  className="absolute left-0 sm:left-2 top-1/2 -translate-y-1/2 z-20 p-3 bg-[#101010]/80 border border-[#F5F1E8]/30 text-[#F5F1E8] hover:border-[#B49A68] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}

              <div
                onClick={() => setLightboxZoomed((z) => !z)}
                style={{
                  transform: lightboxZoomed ? 'scale(2)' : 'scale(1)',
                  transformOrigin: `${lightboxOrigin.x}% ${lightboxOrigin.y}%`,
                }}
                className={`transition-transform duration-300 ease-out flex items-center justify-center max-h-[74vh] max-w-full ${
                  lightboxZoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'
                }`}
              >
                <EditorialImage
                  src={activeSrc}
                  alt={productName}
                  className="max-h-[74vh] w-auto object-contain mx-auto"
                />
              </div>

              {totalImages > 1 && (
                <button
                  type="button"
                  aria-label="Next image"
                  onClick={nextImage}
                  className="absolute right-0 sm:right-2 top-1/2 -translate-y-1/2 z-20 p-3 bg-[#101010]/80 border border-[#F5F1E8]/30 text-[#F5F1E8] hover:border-[#B49A68] transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>

            {totalImages > 1 && (
              <div
                className="flex justify-center gap-2.5 overflow-x-auto py-1"
                onClick={(e) => e.stopPropagation()}
              >
                {images.map((img, idx) => (
                  <button
                    key={`lb-${idx}`}
                    type="button"
                    onClick={() => {
                      setSelectedImage(idx);
                      setLightboxZoomed(false);
                    }}
                    aria-label={`Inspect image ${idx + 1}`}
                    className={`w-14 aspect-[3/4] overflow-hidden border-2 transition-opacity cursor-pointer ${
                      selectedImage === idx
                        ? 'border-[#B49A68] opacity-100'
                        : 'border-transparent opacity-45 hover:opacity-90'
                    }`}
                  >
                    <EditorialImage
                      src={img}
                      alt={`${productName} preview ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
