import { AnimatePresence, motion } from 'motion/react';

export type CurtainState = 'idle' | 'covering' | 'revealing';

interface PageTransitionCurtainProps {
  state: CurtainState;
  logoText?: string;
}

const CURTAIN_EASE: [number, number, number, number] = [0.76, 0, 0.24, 1];

/**
 * Full-viewport obsidian curtain transition overlay rendered with Framer Motion.
 * Covers the outgoing page smoothly from below, swaps the route cleanly at full cover,
 * and glides upward to reveal the incoming page with zero flashes or layout jumps.
 */
export function PageTransitionCurtain({ state, logoText = 'ZEVRN' }: PageTransitionCurtainProps) {
  const isActive = state !== 'idle';

  return (
    <AnimatePresence>
      {isActive && (
        <motion.div
          key="zevrn-route-curtain"
          aria-hidden="true"
          className="fixed inset-0 z-[90] overflow-hidden pointer-events-none"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 1 }}
        >
          <motion.div
            className="absolute inset-0 bg-[#101010] flex items-center justify-center will-change-transform"
            initial={{ y: '100%' }}
            animate={
              state === 'covering'
                ? { y: '0%' }
                : { y: '-100%' }
            }
            transition={{
              duration: state === 'covering' ? 0.3 : 0.44,
              ease: CURTAIN_EASE,
            }}
          >
            {/* Leading gold hairline edge (top during cover) */}
            <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-[#B49A68]/65 to-transparent" />

            {/* Subtle editorial brand watermark while fully covered */}
            <motion.div
              className="flex flex-col items-center text-center select-none px-6"
              initial={{ opacity: 0, y: 8 }}
              animate={
                state === 'covering'
                  ? { opacity: 1, y: 0 }
                  : { opacity: 0, y: -6 }
              }
              transition={{
                duration: state === 'covering' ? 0.2 : 0.16,
                delay: state === 'covering' ? 0.1 : 0,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <span className="font-display text-2xl sm:text-3xl font-semibold tracking-[0.36em] text-[#F5F1E8] pl-[0.36em]">
                {logoText}
              </span>
              <div className="mt-2.5 h-px w-16 bg-[#B49A68]/75" />
            </motion.div>

            {/* Trailing gold hairline edge (bottom during reveal) */}
            <div className="absolute bottom-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-[#B49A68]/65 to-transparent" />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
