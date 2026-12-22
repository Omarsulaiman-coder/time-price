import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Link2,
  Redo2,
  RotateCcw,
  Sparkles,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CURRENCY_META, SUPPORTED_CURRENCIES, sanitizeCurrencyCode } from '../lib/calculators/format.ts';
import type { CurrencyCode, DistanceUnit, PageId, VerdictTone } from '../lib/calculators/types.ts';
import { buildToolShareUrl } from '../lib/routing.ts';
import { playSynthCue } from '../lib/audio.ts';
import { ContextualPartnerCard, StaticSponsorSlot } from './MonetizationBlocks.tsx';

interface PageShellProps {
  pageId: Exclude<PageId, 'home'>;
  code: string;
  title: string;
  purpose: string;
  summaryText: string;
  currency: CurrencyCode;
  customCurrency?: string;
  unit: DistanceUnit;
  tone: VerdictTone;
  sfxOn: boolean;
  showInstrumentBar?: boolean;
  prevPage?: { id: PageId; label: string };
  nextPage?: { id: PageId; label: string };
  onNavigate: (page: PageId) => void;
  onCurrencyChange: (currency: CurrencyCode) => void;
  onCustomCurrencyChange?: (code: string) => void;
  onToggleUnit: () => void;
  onToggleTone: () => void;
  onToggleSfx: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  onResetTool?: () => void;
  onCopySummary?: () => void;
  focused?: boolean;
  onExitFocus?: () => void;
  children: React.ReactNode;
}

const PAGE_ACCENTS: Record<
  Exclude<PageId, 'home'>,
  { text: string; bar: string; glow: string }
> = {
  wage: {
    text: 'text-emerald-600 dark:text-emerald-400',
    bar: 'bg-emerald-500',
    glow: 'radial-gradient(60% 80% at 90% 10%, rgba(16,185,129,0.14), transparent 70%)',
  },
  phone: {
    text: 'text-rose-600 dark:text-rose-400',
    bar: 'bg-rose-500',
    glow: 'radial-gradient(60% 80% at 90% 10%, rgba(244,63,94,0.14), transparent 70%)',
  },
  receipt: {
    text: 'text-amber-600 dark:text-amber-400',
    bar: 'bg-amber-500',
    glow: 'radial-gradient(60% 80% at 90% 10%, rgba(245,158,11,0.14), transparent 70%)',
  },
  buy: {
    text: 'text-amber-600 dark:text-amber-400',
    bar: 'bg-amber-500',
    glow: 'radial-gradient(60% 80% at 90% 10%, rgba(245,158,11,0.12), transparent 70%)',
  },
  compare: {
    text: 'text-emerald-600 dark:text-emerald-400',
    bar: 'bg-emerald-500',
    glow: 'radial-gradient(60% 80% at 90% 10%, rgba(16,185,129,0.13), transparent 70%)',
  },
  subs: {
    text: 'text-rose-600 dark:text-rose-400',
    bar: 'bg-rose-500',
    glow: 'radial-gradient(60% 80% at 90% 10%, rgba(244,63,94,0.13), transparent 70%)',
  },
  reclaim: {
    text: 'text-emerald-600 dark:text-emerald-400',
    bar: 'bg-emerald-500',
    glow: 'radial-gradient(60% 80% at 90% 10%, rgba(16,185,129,0.14), transparent 70%)',
  },
  ledger: {
    text: 'text-brand',
    bar: 'bg-brand',
    glow: 'radial-gradient(60% 80% at 90% 10%, rgba(var(--brand-rgb),0.14), transparent 70%)',
  },
  protocol: {
    text: 'text-brand',
    bar: 'bg-brand',
    glow: 'radial-gradient(60% 80% at 90% 10%, rgba(var(--brand-rgb),0.14), transparent 70%)',
  },
};

export function PageShell({
  pageId,
  code,
  title,
  purpose,
  summaryText,
  currency,
  customCurrency = '',
  unit,
  tone,
  sfxOn,
  showInstrumentBar = true,
  prevPage,
  nextPage,
  onNavigate,
  onCurrencyChange,
  onCustomCurrencyChange,
  onToggleUnit,
  onToggleTone,
  onToggleSfx,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  onResetTool,
  onCopySummary,
  focused = false,
  onExitFocus,
  children,
}: PageShellProps) {
  const [editingCustom, setEditingCustom] = useState(false);
  const [draftCode, setDraftCode] = useState(customCurrency || '');
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const showCustomInput = editingCustom || Boolean(customCurrency);
  const accent = PAGE_ACCENTS[pageId];

  const handleCopyToolLink = async () => {
    playSynthCue('click', sfxOn);
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const url = buildToolShareUrl(pageId, pageId !== 'protocol', origin);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCopyClick = async () => {
    playSynthCue('click', sfxOn);
    if (onCopySummary) {
      onCopySummary();
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 1800);
      return;
    }
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="km-stage-enter">
      {/* Architectural Hero Band Wrapping All 9 Dedicated Pages */}
      <div className="relative overflow-hidden border-b border-slate-200/80 dark:border-white/10">
        <div className="pointer-events-none absolute inset-0 km-arch-grid opacity-70" aria-hidden="true" />
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: accent.glow }}
          aria-hidden="true"
        />

        <div className="relative z-10 mx-auto max-w-[1440px] px-4 pt-6 pb-8 sm:px-6 lg:px-8 lg:pt-8 lg:pb-10">
          {/* Top Breadcrumb + Global Calibration Bar */}
          <div className="no-print flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 pb-4 dark:border-white/10">
            <div className="flex flex-wrap items-center gap-3">
              {!focused ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      playSynthCue('click', sfxOn);
                      onNavigate('home');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-surface/90 px-3 py-1.5 font-mono text-xs font-semibold text-slate-800 transition-colors hover:border-brand dark:border-white/12 dark:text-neutral-200"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Overview</span>
                  </button>

                  <span className="font-mono text-xs text-slate-400" aria-hidden="true">
                    /
                  </span>
                </>
              ) : (
                <span className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-neutral-400">
                  KeepMoving ·
                </span>
              )}

              <span className={`font-mono text-xs font-semibold uppercase tracking-[0.14em] ${accent.text}`}>
                {focused ? title : `${code} · ${title}`}
              </span>

              {pageId !== 'protocol' && (
                <button
                  type="button"
                  onClick={() => void handleCopyToolLink()}
                  title="Copy direct focused link to share this single tool (zero personal data included)"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-surface/90 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-600 transition-colors hover:border-brand hover:text-brand dark:border-white/12 dark:text-neutral-300"
                >
                  {copiedLink ? (
                    <Check className="h-3 w-3 text-emerald-500" aria-hidden="true" />
                  ) : (
                    <Link2 className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>{copiedLink ? 'Link copied' : 'Copy tool link'}</span>
                </button>
              )}
            </div>

            {showInstrumentBar && (
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="page-currency" className="sr-only">
                  Currency
                </label>
                <select
                  id="page-currency"
                  aria-label="Currency selector"
                  value={showCustomInput ? '__CUSTOM__' : currency}
                  onChange={(e) => {
                    playSynthCue('click', sfxOn);
                    if (e.target.value === '__CUSTOM__') {
                      setEditingCustom(true);
                      setDraftCode(customCurrency || '');
                    } else {
                      setEditingCustom(false);
                      onCustomCurrencyChange?.('');
                      onCurrencyChange(e.target.value as CurrencyCode);
                    }
                  }}
                  className="h-8 rounded-lg border border-slate-200 bg-surface px-2.5 font-mono text-xs font-semibold text-slate-900 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
                >
                  {SUPPORTED_CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c} ({CURRENCY_META[c].symbol})
                    </option>
                  ))}
                  {onCustomCurrencyChange && <option value="__CUSTOM__">Custom…</option>}
                </select>

                {showCustomInput && onCustomCurrencyChange && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const clean = sanitizeCurrencyCode(draftCode);
                      if (clean) {
                        onCustomCurrencyChange(clean);
                        setDraftCode(clean);
                      }
                    }}
                    className="inline-flex items-center gap-1"
                  >
                    <input
                      type="text"
                      aria-label="Custom currency code"
                      value={draftCode}
                      maxLength={5}
                      placeholder="GBP"
                      onChange={(e) => {
                        const next = e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);
                        setDraftCode(next);
                        if (next.length >= 3) onCustomCurrencyChange(next);
                      }}
                      onBlur={() => {
                        const clean = sanitizeCurrencyCode(draftCode);
                        if (clean) {
                          onCustomCurrencyChange(clean);
                        } else if (!customCurrency) {
                          setEditingCustom(false);
                        }
                      }}
                      className="h-8 w-16 rounded-lg border border-brand/60 bg-surface px-2 text-center font-mono text-xs font-bold uppercase text-slate-950 focus:outline-none dark:text-white"
                    />
                  </form>
                )}

                <button
                  type="button"
                  onClick={() => {
                    playSynthCue('click', sfxOn);
                    onToggleUnit();
                  }}
                  className="h-8 rounded-lg border border-slate-200 bg-surface px-2.5 font-mono text-xs font-semibold text-slate-700 hover:border-slate-400 dark:border-white/12 dark:text-neutral-300"
                >
                  {unit}
                </button>

                <button
                  type="button"
                  aria-pressed={tone === 'SPICY'}
                  onClick={() => {
                    playSynthCue('click', sfxOn);
                    onToggleTone();
                  }}
                  className={`h-8 rounded-lg border px-2.5 font-mono text-xs font-semibold transition-colors ${
                    tone === 'SPICY'
                      ? 'border-rose-500/60 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                      : 'border-slate-200 bg-surface text-slate-700 dark:border-white/12 dark:text-neutral-300'
                  }`}
                >
                  {tone}
                </button>

                <button
                  type="button"
                  aria-pressed={sfxOn}
                  onClick={onToggleSfx}
                  className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 font-mono text-xs font-semibold transition-colors ${
                    sfxOn
                      ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : 'border-slate-200 bg-surface text-slate-600 dark:border-white/12 dark:text-neutral-400'
                  }`}
                >
                  {sfxOn ? (
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>SFX</span>
                </button>

                {(onUndo || onRedo || onResetTool) && (
                  <div className="flex items-center gap-1 border-l border-slate-200 pl-2 dark:border-white/12">
                    {onUndo && (
                      <button
                        type="button"
                        disabled={!canUndo}
                        onClick={() => {
                          playSynthCue('click', sfxOn);
                          onUndo();
                        }}
                        aria-label="Undo last change"
                        title="Undo (Cmd/Ctrl+Z)"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-surface text-slate-700 hover:border-brand disabled:opacity-35 dark:border-white/12 dark:text-neutral-300"
                      >
                        <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                    {onRedo && (
                      <button
                        type="button"
                        disabled={!canRedo}
                        onClick={() => {
                          playSynthCue('click', sfxOn);
                          onRedo();
                        }}
                        aria-label="Redo change"
                        title="Redo (Cmd/Ctrl+Shift+Z)"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-surface text-slate-700 hover:border-brand disabled:opacity-35 dark:border-white/12 dark:text-neutral-300"
                      >
                        <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                    {onResetTool && (
                      <button
                        type="button"
                        onClick={() => {
                          playSynthCue('click', sfxOn);
                          onResetTool();
                        }}
                        aria-label={`Reset ${title} to defaults`}
                        title="Reset this tool to defaults"
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-surface px-2 font-mono text-[10px] font-semibold uppercase text-slate-600 hover:border-rose-500/60 hover:text-rose-600 dark:border-white/12 dark:text-neutral-400 dark:hover:text-rose-400"
                      >
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        <span className="hidden sm:inline">Reset</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Monumental Architectural Title + Open Live Summary Strip */}
          <div className="relative mt-7 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
            {/* Oversized subtle editorial index watermark */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-6 right-0 hidden select-none font-display text-[9rem] font-bold leading-none tracking-[-0.06em] text-slate-950/[0.045] lg:block dark:text-white/[0.05]"
            >
              {code}
            </span>

            <div className="relative z-10 lg:col-span-6">
              <div className="flex items-center gap-3">
                <span className={`h-[2px] w-7 ${accent.bar}`} aria-hidden="true" />
                <p className={`font-mono text-[11px] font-semibold uppercase tracking-[0.16em] ${accent.text}`}>
                  {code} · Dedicated Instrument
                </p>
              </div>
              <h1 className="mt-3 font-display text-[clamp(2.25rem,4vw,3.6rem)] font-bold leading-[1.02] tracking-[-0.04em] text-slate-950 dark:text-white">
                {title}
              </h1>
              <p className="mt-3 max-w-[54ch] text-sm leading-relaxed text-slate-600 sm:text-[15px] dark:text-neutral-300">
                {purpose}
              </p>
            </div>

            <div className="relative z-10 border-l-2 border-brand/60 pl-5 lg:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-neutral-400">
                  <Sparkles className={`h-3.5 w-3.5 ${accent.text}`} aria-hidden="true" />
                  <span>Live Selection Summary</span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopyClick()}
                  className="no-print inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-600 transition-colors hover:text-brand dark:text-neutral-300"
                >
                  {copiedSummary ? (
                    <Check className="h-3 w-3 text-emerald-500" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>{copiedSummary ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <p
                data-testid="page-live-summary"
                className="mt-2 text-sm font-medium leading-relaxed text-slate-900 dark:text-neutral-100"
              >
                {summaryText}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Dedicated Workspace */}
      <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {children}

        <ContextualPartnerCard pageId={pageId} />

        {/* Next-Step Funnel Banner back to KeepMoving.co.in */}
        {pageId !== 'protocol' && (
          <section
            aria-label="Back to KeepMoving.co.in"
            className="no-print km-hatch-surface relative mt-10 overflow-hidden rounded-2xl bg-neutral-950 p-6 text-white sm:p-7"
          >
            <div className="km-hairline-sweep" aria-hidden="true" />
            <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 font-mono text-[10px] leading-none text-white/30">+</span>
            <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 font-mono text-[10px] leading-none text-white/30">+</span>
            <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-[56ch]">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-400">
                  Next Step · KeepMoving.co.in
                </p>
                <h2 className="mt-1.5 font-display text-lg font-bold tracking-tight text-white sm:text-xl">
                  Got your number? Turn it into momentum.
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-neutral-300 sm:text-sm">
                  Visit the main KeepMoving.co.in site for more guides, practical frameworks, and new drops—or share this tool directly with a friend.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <a
                  href="https://keepmoving.co.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-black transition-colors hover:bg-emerald-400 whitespace-nowrap"
                >
                  <span>Back to KeepMoving.co.in</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopyToolLink()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-black/50 px-3.5 py-2.5 text-xs font-semibold text-white transition-colors hover:border-white/50 whitespace-nowrap"
                >
                  {copiedLink ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  ) : (
                    <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{copiedLink ? 'Tool link copied' : 'Copy tool link'}</span>
                </button>
              </div>
            </div>
          </section>
        )}

        <div className="mt-6">
          <StaticSponsorSlot />
        </div>

        {/* Bottom Architectural Navigation (simplified in single-tool focus mode) */}
        <div className="no-print mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200/80 pt-7 dark:border-white/10">
          {focused ? (
            <div className="flex w-full flex-wrap items-center justify-between gap-4">
              <p className="text-xs text-slate-600 dark:text-neutral-400">
                100% local in your browser · Your inputs carry over if you explore the rest of KeepMoving.
              </p>
              <button
                type="button"
                onClick={() => {
                  playSynthCue('click', sfxOn);
                  if (onExitFocus) onExitFocus();
                  else onNavigate('home');
                }}
                className="group inline-flex items-center gap-2.5 rounded-lg bg-brand px-4 py-2.5 text-xs font-semibold text-brand-fg transition-colors hover:bg-brand-hover whitespace-nowrap"
              >
                <span>Explore all 8 tools</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <>
              {prevPage ? (
                <button
                  type="button"
                  onClick={() => {
                    playSynthCue('click', sfxOn);
                    onNavigate(prevPage.id);
                  }}
                  className="group inline-flex items-center gap-3 text-left transition-colors hover:text-brand"
                >
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-surface text-slate-700 transition-colors group-hover:border-brand group-hover:text-brand dark:border-white/12 dark:text-neutral-300">
                    <ArrowLeft className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500 dark:text-neutral-400">
                      Previous
                    </span>
                    <span className="block font-display text-sm font-bold text-slate-950 dark:text-white">
                      {prevPage.label}
                    </span>
                  </span>
                </button>
              ) : (
                <span />
              )}

              {nextPage && (
                <button
                  type="button"
                  onClick={() => {
                    playSynthCue('click', sfxOn);
                    onNavigate(nextPage.id);
                  }}
                  className="group inline-flex items-center gap-3 text-right transition-colors"
                >
                  <span>
                    <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500 dark:text-neutral-400">
                      Next Instrument
                    </span>
                    <span className="block font-display text-sm font-bold text-slate-950 dark:text-white">
                      {nextPage.label}
                    </span>
                  </span>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-brand text-brand-fg transition-colors group-hover:bg-brand-hover">
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
