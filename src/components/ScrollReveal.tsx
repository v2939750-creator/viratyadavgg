import { type ReactNode, useEffect, useRef, useState } from 'react';

interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  /** Stagger step index (0–6) mapped to CSS delay classes without inline styles */
  stagger?: number;
  variant?: 'default' | 'image';
}

/**
 * Subtle viewport reveal powered by native IntersectionObserver + CSS transforms.
 * Reveals once on entry and never permanently hides or resizes content.
 */
export function ScrollReveal({
  children,
  className = '',
  stagger = 0,
  variant = 'default',
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return true;
    return !('IntersectionObserver' in window);
  });

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -36px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  const delayIndex = Math.max(0, Math.min(6, stagger));
  const baseClass = variant === 'image' ? 'zevrn-reveal-image' : 'zevrn-reveal';

  return (
    <div
      ref={ref}
      className={`${baseClass} zevrn-delay-${delayIndex} ${visible ? 'zevrn-reveal-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
}
