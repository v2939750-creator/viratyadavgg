import { useEffect, useState } from 'react';

const LOADER_SESSION_KEY = 'zevrn_intro_seen_v2';

interface BrandLoaderProps {
  logoText?: string;
  logoImageUrl?: string;
}

type RevealPhase = 'intro' | 'logo-out' | 'curtain-open';

/**
 * Cinematic full-screen split-curtain reveal overlay for ZEVRN.
 * Acts strictly as an overlay above the existing website once per session,
 * parting horizontally to uncover the homepage without altering any UI or layout.
 */
export function BrandLoader({ logoText = 'ZEVRN', logoImageUrl }: BrandLoaderProps) {
  const [shouldRender, setShouldRender] = useState<boolean>(() => {
    try {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
      return sessionStorage.getItem(LOADER_SESSION_KEY) !== '1';
    } catch {
      return false;
    }
  });
  const [phase, setPhase] = useState<RevealPhase>('intro');
  const [logoError, setLogoError] = useState(false);

  useEffect(() => {
    if (!shouldRender) return;

    try {
      sessionStorage.setItem(LOADER_SESSION_KEY, '1');
    } catch {
      // ignore storage restrictions
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    let cancelled = false;
    let onLoad: (() => void) | undefined;
    let capTimer: ReturnType<typeof setTimeout> | undefined;
    let splitTimer: ReturnType<typeof setTimeout> | undefined;
    let removeTimer: ReturnType<typeof setTimeout> | undefined;

    const startRevealSequence = () => {
      if (cancelled) return;
      // Step 1: Gracefully fade out centered logo emblem
      setPhase('logo-out');

      // Step 2: Part the left & right obsidian curtain panels horizontally
      splitTimer = setTimeout(() => {
        if (cancelled) return;
        setPhase('curtain-open');
        document.body.style.overflow = prevOverflow;

        // Step 3: Unmount overlay cleanly after the 920ms curtain slide finishes
        removeTimer = setTimeout(() => {
          if (!cancelled) setShouldRender(false);
        }, 980);
      }, 150);
    };

    // Brief editorial beat so the logo reveal reads smoothly before parting
    const minTimer = setTimeout(() => {
      if (document.readyState === 'complete') {
        startRevealSequence();
      } else {
        onLoad = () => startRevealSequence();
        window.addEventListener('load', onLoad, { once: true });
        // Safety cap so slow third-party resources never hold the curtain closed
        capTimer = setTimeout(() => {
          if (onLoad) window.removeEventListener('load', onLoad);
          startRevealSequence();
        }, 1200);
      }
    }, 880);

    return () => {
      cancelled = true;
      document.body.style.overflow = prevOverflow;
      clearTimeout(minTimer);
      if (capTimer) clearTimeout(capTimer);
      if (splitTimer) clearTimeout(splitTimer);
      if (removeTimer) clearTimeout(removeTimer);
      if (onLoad) window.removeEventListener('load', onLoad);
    };
  }, [shouldRender]);

  if (!shouldRender) return null;

  const isLogoExiting = phase === 'logo-out' || phase === 'curtain-open';
  const isCurtainOpen = phase === 'curtain-open';

  return (
    <div
      aria-hidden={isCurtainOpen}
      role="status"
      aria-label="Loading ZEVRN"
      className={`zevrn-curtain-root fixed inset-0 z-[100] overflow-hidden ${
        isCurtainOpen ? 'pointer-events-none' : ''
      }`}
    >
      {/* Left obsidian curtain panel */}
      <div
        aria-hidden="true"
        className={`zevrn-curtain-panel zevrn-curtain-panel-left absolute inset-y-0 left-0 bg-[#101010] ${
          isCurtainOpen ? 'is-open' : ''
        }`}
      >
        <div
          className={`zevrn-curtain-edge-glow absolute inset-y-0 right-0 w-px bg-[#B49A68]/45 ${
            isCurtainOpen ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>

      {/* Right obsidian curtain panel */}
      <div
        aria-hidden="true"
        className={`zevrn-curtain-panel zevrn-curtain-panel-right absolute inset-y-0 right-0 bg-[#101010] ${
          isCurtainOpen ? 'is-open' : ''
        }`}
      >
        <div
          className={`zevrn-curtain-edge-glow absolute inset-y-0 left-0 w-px bg-[#B49A68]/45 ${
            isCurtainOpen ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>

      {/* Upper & lower center gold parting seams framing the emblem cleanly */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute left-1/2 top-0 h-[calc(50%-92px)] -translate-x-1/2 w-px z-10 transition-opacity duration-300 ${
          isCurtainOpen ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <div className="zevrn-curtain-seam-v h-full w-full bg-gradient-to-b from-transparent to-[#B49A68]/45" />
      </div>
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute left-1/2 bottom-0 h-[calc(50%-92px)] -translate-x-1/2 w-px z-10 transition-opacity duration-300 ${
          isCurtainOpen ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <div className="zevrn-curtain-seam-v h-full w-full bg-gradient-to-t from-transparent to-[#B49A68]/45" />
      </div>

      {/* Centered brand mark & minimal hairline indicator */}
      <div
        className={`zevrn-curtain-content relative z-20 h-full w-full flex flex-col items-center justify-center px-6 text-center bg-transparent ${
          isLogoExiting ? 'is-exiting' : ''
        }`}
      >
        {logoImageUrl && !logoError ? (
          <img
            src={logoImageUrl}
            alt={logoText}
            onError={() => setLogoError(true)}
            className="zevrn-loader-wordmark h-10 sm:h-12 w-auto object-contain brightness-0 invert"
          />
        ) : (
          <span className="zevrn-curtain-logo-in font-display text-4xl sm:text-5xl md:text-6xl font-semibold text-[#F5F1E8] pl-[0.34em] select-none">
            {logoText}
          </span>
        )}

        {/* Signature gold hairline reveal */}
        <div
          aria-hidden="true"
          className="zevrn-loader-hairline mt-4 h-px w-28 sm:w-40 bg-[#B49A68]"
        />

        <p className="zevrn-loader-sub mt-3 text-[10px] sm:text-[11px] tracking-[0.28em] uppercase text-[#B49A68]/90 select-none">
          Wear Your Identity
        </p>

        {/* Whisper-thin loading indicator below emblem */}
        <div className="mt-7 w-24 sm:w-28 h-px bg-[#F5F1E8]/15 overflow-hidden">
          <div className="zevrn-loader-indicator h-full w-1/2 bg-[#B49A68]" />
        </div>
      </div>
    </div>
  );
}
