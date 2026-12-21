import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Palette } from 'lucide-react';
import { THEME_PRESETS, type ThemeId } from '../lib/theme.ts';

interface ThemeSwitcherProps {
  themeId: ThemeId;
  onSelectTheme: (id: ThemeId) => void;
}

export function ThemeSwitcher({ themeId, onSelectTheme }: ThemeSwitcherProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const current = THEME_PRESETS.find((t) => t.id === themeId) ?? THEME_PRESETS[0];

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Select interface theme (current: ${current.name})`}
        className="inline-flex h-8 sm:h-9 items-center gap-1.5 sm:gap-2 rounded-lg border border-slate-200 bg-surface px-2 sm:px-2.5 text-[11px] lg:text-xs font-semibold text-slate-900 transition-colors hover:border-slate-400 dark:border-neutral-800 dark:text-white dark:hover:border-neutral-600 whitespace-nowrap"
      >
        <Palette className="h-3.5 w-3.5 text-brand shrink-0" aria-hidden="true" />
        <span
          className="h-2.5 w-2.5 rounded-full shrink-0 border border-black/25 dark:border-white/30"
          style={{ backgroundColor: current.swatches[2] }}
          aria-hidden="true"
        />
        <span className="hidden md:inline">{current.name}</span>
        <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Interface themes"
          className="absolute right-0 top-11 z-50 w-64 rounded-xl border border-slate-200 bg-surface p-1.5 shadow-xl dark:border-neutral-800"
        >
          <div className="px-2.5 py-1.5 text-[11px] font-semibold text-slate-500 dark:text-neutral-400">
            Workspace Theme
          </div>
          <div className="space-y-0.5">
            {THEME_PRESETS.map((preset) => {
              const selected = preset.id === themeId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    onSelectTheme(preset.id);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left transition-colors ${
                    selected
                      ? 'bg-brand-soft text-slate-950 dark:text-white'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-neutral-300 dark:hover:bg-neutral-900'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex items-center -space-x-1 shrink-0" aria-hidden="true">
                      {preset.swatches.map((hex, i) => (
                        <span
                          key={i}
                          className="h-3.5 w-3.5 rounded-full border border-black/25 dark:border-white/30"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">{preset.name}</p>
                      <p className="text-[10px] text-slate-500 dark:text-neutral-400">
                        {preset.id === 'monochrome-black'
                          ? 'Black canvas · White text'
                          : preset.id === 'monochrome-white'
                            ? 'White canvas · Black text'
                            : preset.mode === 'dark'
                              ? 'Dark mode'
                              : 'Light mode'}
                      </p>
                    </div>
                  </div>
                  {selected && <Check className="h-3.5 w-3.5 text-brand shrink-0" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function ThemeCardsGrid({ themeId, onSelectTheme }: ThemeSwitcherProps) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {THEME_PRESETS.map((preset) => {
        const active = preset.id === themeId;
        return (
          <button
            key={preset.id}
            type="button"
            onClick={() => onSelectTheme(preset.id)}
            aria-pressed={active}
            className={`group flex flex-col justify-between rounded-xl border p-4 text-left transition-colors ${
              active
                ? 'border-brand bg-brand-soft'
                : 'border-slate-200 bg-surface hover:border-slate-400 dark:border-neutral-800 dark:hover:border-neutral-600'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                {preset.swatches.map((hex, idx) => (
                  <span
                    key={idx}
                    className="h-4 w-4 rounded-full border border-black/25 dark:border-white/30"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
              <span className="font-mono text-[10px] font-semibold text-slate-500 dark:text-neutral-400">
                {preset.mode.toUpperCase()}
              </span>
            </div>
            <div className="mt-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-slate-950 dark:text-white">{preset.name}</p>
                {active && <Check className="h-4 w-4 text-brand shrink-0" aria-hidden="true" />}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-neutral-400">
                {preset.description}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}
