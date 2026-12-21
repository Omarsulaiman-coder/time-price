import React from 'react';
import { playSynthCue } from '../lib/audio.ts';

interface HardwareFaderProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  displayValue: string;
  onChange: (value: number) => void;
  tone?: 'emerald' | 'red' | 'amber' | 'brand';
  sfxOn: boolean;
  notches?: number;
  caption?: string;
  darkSurface?: boolean;
}

export function HardwareFader({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  displayValue,
  onChange,
  tone = 'brand',
  sfxOn,
  notches = 17,
  caption,
  darkSurface = false,
}: HardwareFaderProps) {
  const safeSpan = max - min || 1;
  const pct = Math.max(0, Math.min(100, ((value - min) / safeSpan) * 100));

  const accentHex =
    tone === 'red'
      ? '#ef4444'
      : tone === 'amber'
        ? '#f59e0b'
        : tone === 'emerald'
          ? '#10b981'
          : 'var(--brand)';

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <label
          htmlFor={id}
          className={`font-mono text-[11px] uppercase tracking-[0.14em] ${
            darkSurface ? 'text-neutral-400' : 'text-slate-500 dark:text-neutral-400'
          }`}
        >
          {label}
        </label>
        <span
          className="font-mono text-xs font-semibold tabular-nums"
          style={{ color: accentHex }}
        >
          {displayValue}
        </span>
      </div>

      {/* Teenage Engineering notched fader set inside rounded architectural bezel */}
      <div
        className={`relative flex h-10 items-center rounded-lg border px-3 ${
          darkSurface
            ? 'border-white/15 bg-black/70'
            : 'border-slate-200/90 bg-surface-2 dark:border-white/12'
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-3 top-1/2 flex -translate-y-1/2 justify-between"
        >
          {Array.from({ length: notches }).map((_, idx) => (
            <span
              key={idx}
              className={`w-px ${
                idx % 4 === 0
                  ? darkSurface
                    ? 'h-3.5 bg-white/30'
                    : 'h-3.5 bg-slate-400/60 dark:bg-white/25'
                  : darkSurface
                    ? 'h-2 bg-white/10'
                    : 'h-2 bg-slate-300/60 dark:bg-white/10'
              }`}
            />
          ))}
        </div>

        <div
          aria-hidden="true"
          className={`pointer-events-none relative h-[2px] w-full ${
            darkSurface ? 'bg-white/15' : 'bg-slate-300/70 dark:bg-white/15'
          }`}
        >
          <div
            className="h-full transition-[width] duration-75"
            style={{ width: `${pct}%`, backgroundColor: accentHex }}
          />
          <div
            className={`absolute top-1/2 flex h-6 w-3.5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-sm border shadow-sm ${
              darkSurface
                ? 'border-white bg-neutral-950'
                : 'border-slate-900 bg-white dark:border-white dark:bg-neutral-950'
            }`}
            style={{ left: `${pct}%` }}
          >
            <span className="h-3 w-[2px]" style={{ backgroundColor: accentHex }} />
          </div>
        </div>

        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => {
            const next = Number.parseFloat(e.target.value);
            playSynthCue('tick', sfxOn);
            onChange(next);
          }}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </div>

      {caption && (
        <p
          className={`font-mono text-[10px] ${
            darkSurface ? 'text-neutral-500' : 'text-slate-500 dark:text-neutral-500'
          }`}
        >
          {caption}
        </p>
      )}
    </div>
  );
}
