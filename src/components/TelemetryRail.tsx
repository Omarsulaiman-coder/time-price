import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, HelpCircle, Search } from 'lucide-react';
import type { PageId } from '../lib/calculators/types.ts';
import type { ThemeId } from '../lib/theme.ts';
import { BrandMark } from './BrandMark.tsx';
import { PWAInstallButton } from './PWAInstallButton.tsx';
import { ThemeSwitcher } from './ThemeSwitcher.tsx';
import { playSynthCue } from '../lib/audio.ts';

interface TelemetryRailProps {
  activePage: PageId;
  onSelectPage: (page: PageId) => void;
  privacyOn: boolean;
  onTogglePrivacy: () => void;
  onOpenPalette: () => void;
  onOpenHotkeys?: () => void;
  sfxOn: boolean;
  themeId: ThemeId;
  onSelectTheme: (id: ThemeId) => void;
  focused?: boolean;
  onExitFocus?: () => void;
}

const NAV_ITEMS: Array<{ id: Exclude<PageId, 'home'>; label: string; shortLabel: string }> = [
  { id: 'wage', label: '01 Wage', shortLabel: 'Wage' },
  { id: 'phone', label: '02 Phone', shortLabel: 'Phone' },
  { id: 'receipt', label: '03 Receipt', shortLabel: 'Receipt' },
  { id: 'buy', label: '05 Buy', shortLabel: 'Buy' },
  { id: 'compare', label: '06 Compare', shortLabel: 'Compare' },
  { id: 'subs', label: '07 Subs', shortLabel: 'Subs' },
  { id: 'reclaim', label: '08 Reclaim', shortLabel: 'Reclaim' },
  { id: 'ledger', label: '04 Ledger', shortLabel: 'Ledger' },
  { id: 'protocol', label: 'Protocol', shortLabel: 'Protocol' },
];

export function TelemetryRail({
  activePage,
  onSelectPage,
  privacyOn,
  onTogglePrivacy,
  onOpenPalette,
  onOpenHotkeys,
  sfxOn,
  themeId,
  onSelectTheme,
  focused = false,
  onExitFocus,
}: TelemetryRailProps) {
  const [scrollProgress, setScrollProgress] = useState(0);
  const mobileNavRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const activeBtn = mobileNavRef.current?.querySelector<HTMLButtonElement>('[aria-current="page"]');
    activeBtn?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }, [activePage]);

  useEffect(() => {
    const updateScroll = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      if (scrollable <= 0) {
        setScrollProgress(0);
        return;
      }
      setScrollProgress(Math.min(1, Math.max(0, window.scrollY / scrollable)));
    };
    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', updateScroll);
    };
  }, [activePage]);

  const renderNavLinks = (className: string, useShort: boolean) => (
    <>
      {NAV_ITEMS.map((item) => {
        const active = activePage === item.id;
        return (
          <button
            key={item.id}
            type="button"
            aria-current={active ? 'page' : undefined}
            onClick={() => {
              playSynthCue('click', sfxOn);
              onSelectPage(item.id);
            }}
            className={`${className} transition-colors duration-150 underline-offset-8 whitespace-nowrap shrink-0 ${
              active
                ? 'font-semibold text-slate-950 underline decoration-brand dark:text-white'
                : 'hover:text-slate-900 hover:underline decoration-slate-400 dark:hover:text-white'
            }`}
          >
            {useShort ? item.shortLabel : item.label}
          </button>
        );
      })}
    </>
  );

  return (
    <header className="no-print sticky top-0 z-50 border-b border-slate-200/80 bg-canvas/85 backdrop-blur-xl dark:border-white/10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] origin-left bg-brand transition-transform duration-75 will-change-transform"
        style={{ transform: `scaleX(${scrollProgress})` }}
      />

      <div className="mx-auto flex h-14 sm:h-15 max-w-[1440px] items-center justify-between gap-2 sm:gap-3 px-3 sm:px-5 lg:px-8">
        {/* Zone 1: BrandMark + KeepMoving Wordmark (Returns to Overview Home) */}
        <button
          type="button"
          onClick={() => {
            playSynthCue('click', sfxOn);
            onSelectPage('home');
          }}
          aria-label="KeepMoving Overview Home"
          title="Return to Overview"
          className="group inline-flex items-center gap-2 font-display text-base lg:text-lg font-bold tracking-tight text-slate-950 dark:text-white whitespace-nowrap shrink-0"
        >
          <BrandMark className="h-[17px] w-[17px] transition-transform duration-300 km-ease group-hover:scale-105" />
          <span>KeepMoving</span>
        </button>

        {/* Zone 2: Row-Wise Navigation Inline Inside Header (Hidden in focused single-tool mode) */}
        {!focused ? (
          <nav
            aria-label="Diagnostic Pages"
            className="hidden md:flex items-center md:gap-2.5 lg:gap-3.5 xl:gap-4 text-slate-600 dark:text-slate-400"
          >
            {renderNavLinks('text-[12px] lg:text-[13px] font-medium', true)}
          </nav>
        ) : (
          <div className="hidden sm:flex items-center">
            <button
              type="button"
              onClick={() => {
                playSynthCue('click', sfxOn);
                if (onExitFocus) onExitFocus();
                else onSelectPage('home');
              }}
              className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-600 transition-colors hover:text-brand dark:text-neutral-400 dark:hover:text-white whitespace-nowrap"
            >
              See all 8 tools →
            </button>
          </div>
        )}

        {/* Zone 3: Search (Cmd+K) + PWA Install + ThemeSwitcher + Privacy Toggle */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {focused && (
            <button
              type="button"
              onClick={() => {
                playSynthCue('click', sfxOn);
                if (onExitFocus) onExitFocus();
                else onSelectPage('home');
              }}
              className="inline-flex sm:hidden h-8 items-center rounded-lg border border-slate-200 bg-surface px-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-slate-700 hover:border-brand dark:border-white/15 dark:text-neutral-200 whitespace-nowrap shrink-0"
            >
              All 8 →
            </button>
          )}

          {!focused && (
            <button
              type="button"
              onClick={() => {
                playSynthCue('click', sfxOn);
                onOpenPalette();
              }}
              aria-label="Open command palette (Cmd+K or Ctrl+K)"
              title="Quick Command Palette (Cmd/Ctrl + K)"
              className="inline-flex h-8 sm:h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-surface px-2 text-[11px] font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-950 dark:border-white/15 dark:text-neutral-300 dark:hover:border-white/35 dark:hover:text-white shrink-0"
            >
              <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <kbd className="hidden xl:inline rounded bg-black/10 px-1 py-0.5 font-mono text-[10px] dark:bg-white/10">
                ⌘K
              </kbd>
            </button>
          )}

          {!focused && onOpenHotkeys && (
            <button
              type="button"
              onClick={() => {
                playSynthCue('click', sfxOn);
                onOpenHotkeys();
              }}
              aria-label="Open keyboard shortcuts guide"
              title="Keyboard Shortcuts (?)"
              className="hidden sm:inline-flex h-8 sm:h-9 w-8 sm:w-9 items-center justify-center rounded-lg border border-slate-200 bg-surface text-slate-600 transition-colors hover:border-slate-400 hover:text-slate-950 dark:border-white/15 dark:text-neutral-300 dark:hover:border-white/35 dark:hover:text-white shrink-0"
            >
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}

          <PWAInstallButton />
          <ThemeSwitcher themeId={themeId} onSelectTheme={onSelectTheme} />

          <button
            type="button"
            onClick={() => {
              playSynthCue('click', sfxOn);
              onTogglePrivacy();
            }}
            aria-pressed={privacyOn}
            title="Toggle Privacy Mode (Hotkey: P)"
            className={`inline-flex h-8 sm:h-9 items-center gap-1.5 rounded-lg border px-2 sm:px-2.5 lg:px-3 text-[11px] lg:text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              privacyOn
                ? 'border-amber-500/70 bg-amber-500/15 text-amber-600 dark:text-amber-400'
                : 'border-slate-200 bg-surface text-slate-900 hover:border-slate-400 dark:border-white/15 dark:text-white dark:hover:border-white/35'
            }`}
          >
            {privacyOn ? (
              <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{privacyOn ? 'Privacy: ON' : 'Privacy'}</span>
            <kbd className="hidden xl:inline rounded bg-black/10 px-1 py-0.5 font-mono text-[10px] dark:bg-white/10">
              P
            </kbd>
          </button>
        </div>
      </div>

      {/* Tablet/Mobile (<768px): Slim Row-Wise Scrollable Module Strip (Hidden in focused mode) */}
      {!focused && (
        <nav
          ref={mobileNavRef}
          aria-label="Diagnostic Pages Mobile"
          className="flex md:hidden items-center justify-between gap-3.5 overflow-x-auto border-t border-slate-200/70 px-3 py-2 text-slate-600 dark:border-white/10 dark:text-slate-400"
        >
          {renderNavLinks('text-xs font-medium', true)}
        </nav>
      )}
    </header>
  );
}
