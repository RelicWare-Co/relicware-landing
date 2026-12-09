import { useCallback, useEffect, useRef, useState } from 'react';
import './BootSequence.css';

interface BootSequenceProps {
  onComplete: () => void;
}

type SplashPhase = 'intro' | 'splitting';

export const BootSequence = ({ onComplete }: BootSequenceProps) => {
  const [phase, setPhase] = useState<SplashPhase>('intro');
  const completedRef = useRef(false);
  const splitTimerRef = useRef<number | null>(null);
  const finishTimerRef = useRef<number | null>(null);

  const finishImmediately = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    onComplete();
  }, [onComplete]);

  const triggerSplit = useCallback(
    (exitDurationMs = 700) => {
      if (completedRef.current) return;

      if (splitTimerRef.current !== null) {
        window.clearTimeout(splitTimerRef.current);
        splitTimerRef.current = null;
      }

      setPhase('splitting');

      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
      }
      finishTimerRef.current = window.setTimeout(() => {
        finishImmediately();
      }, exitDurationMs);
    },
    [finishImmediately],
  );

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    if (prefersReducedMotion) {
      finishImmediately();
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Hold architectural lockup + crimson laser draw (~1.15s), then part curtains (~0.7s)
    splitTimerRef.current = window.setTimeout(() => {
      triggerSplit(700);
    }, 1150);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') {
        triggerSplit(520);
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      if (splitTimerRef.current !== null) {
        window.clearTimeout(splitTimerRef.current);
      }
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
      }
    };
  }, [finishImmediately, triggerSplit]);

  const isSplitting = phase === 'splitting';

  return (
    <div
      className={`splash-curtain ${isSplitting ? 'is-splitting' : ''}`}
      role="region"
      aria-label="Presentación de Relicware"
    >
      {/* Top & bottom architectural curtains that part along the laser seam */}
      <div className="curtain-panel curtain-top" aria-hidden="true">
        <div className="curtain-grid" />
        <div className="curtain-corner top-left" />
        <div className="curtain-corner top-right" />
        <div className="curtain-meta top-meta">
          <span>RELICWARE</span>
          <span>INGENIERÍA DE SOFTWARE</span>
        </div>
      </div>

      <div className="curtain-panel curtain-bottom" aria-hidden="true">
        <div className="curtain-grid" />
        <div className="curtain-corner bottom-left" />
        <div className="curtain-corner bottom-right" />
      </div>

      {/* Central crimson laser beam tracing the split axis */}
      <div className="curtain-laser-track" aria-hidden="true">
        <div className="curtain-laser-beam" />
      </div>

      {/* Executive geometric emblem & wordmark lockup */}
      <div className="splash-lockup" aria-hidden="true">
        <div className="splash-emblem">
          <svg
            viewBox="0 0 64 64"
            fill="none"
            className="splash-emblem-svg"
            aria-hidden="true"
          >
            <polygon
              className="emblem-outer"
              points="32,4 56,18 56,46 32,60 8,46 8,18"
            />
            <polygon
              className="emblem-inner"
              points="32,16 45,23.5 45,40.5 32,48 19,40.5 19,23.5"
            />
            <circle className="emblem-core" cx="32" cy="32" r="3" />
          </svg>
        </div>

        <div className="splash-wordmark-wrap">
          <span className="splash-wordmark">RELICWARE</span>
        </div>

        <p className="splash-tagline">
          Software a medida · IA · Cloud
        </p>
      </div>

      <button
        type="button"
        className="splash-skip-btn"
        aria-label="Omitir introducción"
        onClick={() => triggerSplit(480)}
        tabIndex={isSplitting ? -1 : 0}
      >
        Omitir
      </button>
    </div>
  );
};
