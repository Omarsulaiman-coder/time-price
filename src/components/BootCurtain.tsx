import React, { useEffect, useState } from 'react';
import { BrandMark } from './BrandMark.tsx';

interface BootCurtainProps {
  onComplete: () => void;
}

export function BootCurtain({ onComplete }: BootCurtainProps) {
  const [count, setCount] = useState(0);
  const [lifting, setLifting] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setDismissed(true);
      onComplete();
      return;
    }

    const start = performance.now();
    const duration = 340;
    let rafId = 0;

    const frame = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(eased * 100));

      if (progress < 1) {
        rafId = window.requestAnimationFrame(frame);
      } else {
        setLifting(true);
        window.setTimeout(() => {
          setDismissed(true);
          onComplete();
        }, 260);
      }
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [onComplete]);

  if (dismissed) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[100] flex flex-col justify-between bg-canvas px-6 py-8 text-slate-900 dark:text-white transition-transform duration-[260ms]"
      style={{
        transitionTimingFunction: 'cubic-bezier(0.77, 0, 0.175, 1)',
        transform: lifting ? 'translateY(-102%)' : 'translateY(0%)',
      }}
    >
      <div className="mx-auto flex w-full max-w-[1320px] items-center justify-between border-b border-slate-200/80 pb-4 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:border-white/10 dark:text-neutral-400">
        <span className="inline-flex items-center gap-2.5">
          <BrandMark className="h-4 w-4 text-brand" />
          <span>HOURS.KEEPMOVING.CO.IN</span>
        </span>
        <span>LOCAL SESSION · ZERO CLOUD</span>
      </div>

      <div className="mx-auto flex w-full max-w-[1320px] items-baseline justify-between">
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-brand">
          CALIBRATING INSTRUMENT
        </span>
        <span className="font-display text-[clamp(4rem,13vw,9rem)] font-bold leading-none tracking-[-0.05em] tabular-nums">
          {String(count).padStart(3, '0')}
        </span>
      </div>

      <div className="mx-auto w-full max-w-[1320px]">
        <div className="h-px w-full bg-slate-200 dark:bg-white/10">
          <div
            className="h-full bg-brand transition-[width] duration-75"
            style={{ width: `${count}%` }}
          />
        </div>
      </div>
    </div>
  );
}
