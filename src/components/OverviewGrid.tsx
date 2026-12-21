import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Download,
  Lock,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CURRENCY_META,
  SUPPORTED_CURRENCIES,
  formatDistance,
  formatMoney,
  sanitizeCurrencyCode,
} from '../lib/calculators/format.ts';
import type {
  BuyResult,
  CurrencyCode,
  JobCompareResult,
  KeepMovingState,
  ModuleId,
  PhoneResult,
  ReceiptResult,
  ReclaimResult,
  SubscriptionCategory,
  SubscriptionsResult,
  WageResult,
} from '../lib/calculators/types.ts';
import type { ExportModuleKey } from '../lib/pngExporter.ts';
import { playSynthCue } from '../lib/audio.ts';
import { WeekBudgetBar } from './WeekBudgetBar.tsx';

interface OverviewGridProps {
  state: KeepMovingState;
  wageResult: WageResult;
  phoneResult: PhoneResult;
  receiptResult: ReceiptResult;
  buyResult: BuyResult;
  compareResult: JobCompareResult;
  subsResult: SubscriptionsResult;
  reclaimResult?: ReclaimResult;
  displayCurrency?: string;
  onCurrencyChange: (currency: CurrencyCode) => void;
  onCustomCurrencyChange?: (code: string) => void;
  onToggleUnit: () => void;
  onToggleTone: () => void;
  onToggleSfx: () => void;
  onOpenPage: (page: ModuleId) => void;
  onOpenExport: (mod: ExportModuleKey) => void;
  onOpenQuickSetup?: () => void;
  onOpenProtocol?: () => void;
}

const SUB_CAT_COLORS: Record<SubscriptionCategory, string> = {
  Streaming: 'bg-rose-500',
  Apps: 'bg-sky-500',
  Fitness: 'bg-emerald-500',
  Food: 'bg-amber-500',
  Other: 'bg-slate-400 dark:bg-neutral-500',
};

const BARCODE_BARS = [2, 1, 3, 1, 1, 2, 1, 2, 3, 1, 1, 2, 1, 3, 2, 1, 1, 2, 2, 1, 3, 1, 2, 1];

function handleSpotlightMove(e: React.MouseEvent<HTMLElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
}

function handleSpotlightLeave(e: React.MouseEvent<HTMLElement>) {
  e.currentTarget.style.setProperty('--mx', '-400px');
  e.currentTarget.style.setProperty('--my', '-400px');
}

export function OverviewGrid({
  state,
  wageResult,
  phoneResult,
  receiptResult,
  buyResult,
  compareResult,
  subsResult,
  reclaimResult,
  displayCurrency,
  onCurrencyChange,
  onCustomCurrencyChange,
  onToggleUnit,
  onToggleTone,
  onToggleSfx,
  onOpenPage,
  onOpenExport,
  onOpenQuickSetup,
  onOpenProtocol,
}: OverviewGridProps) {
  const [editingCustom, setEditingCustom] = useState(false);
  const [draftCode, setDraftCode] = useState(state.customCurrency || '');
  const showCustomInput = editingCustom || Boolean(state.customCurrency);

  const activeCurrency = displayCurrency || state.currency;
  const moduleKeys = ['wage', 'phone', 'receipt', 'buy', 'compare', 'subs', 'reclaim'] as const;
  const completedCount = moduleKeys.filter((k) => state.completedModules[k]).length;

  // 01 Wage semicircle retention gauge geometry
  const keptPct = Math.max(0, Math.min(100, wageResult.keptRatePct));
  const erosionPct = Math.max(0, Math.min(100, wageResult.erosionPct));
  const gaugeRadius = 56;
  const gaugeArcLength = Math.PI * gaugeRadius;
  const gaugeFillLength = (keptPct / 100) * gaugeArcLength;

  // 02 Phone 50-cell mini horizon matrix (each cell = 2% of horizon)
  const phoneLossCells50 = Math.max(0, Math.min(50, Math.round(phoneResult.activeLossCells / 2)));
  const phoneReclaimCells50 = Math.max(
    0,
    Math.min(phoneLossCells50, Math.round(phoneResult.reclaimedCells / 2)),
  );
  const phoneNetLossCells50 = Math.max(0, phoneLossCells50 - phoneReclaimCells50);

  // 05 Buy Check 20-block shift trade visualizer (1 block = 0.5 shift, full row = 10 shifts)
  const shiftBlocksTotal = 20;
  const filledShiftBlocks = Math.max(0, Math.min(shiftBlocksTotal, buyResult.workdays8h));
  const fullShiftBlocks = Math.floor(filledShiftBlocks);
  const partialShiftFill = filledShiftBlocks - fullShiftBlocks;
  const waitingWishlistCount = state.wishlist.filter((it) => it.status === 'waiting').length;

  // 06 Job Compare bars
  const maxOfferRate = Math.max(1, compareResult.a.trueHourly, compareResult.b.trueHourly);
  const offerAPct = Math.max(6, Math.min(100, (compareResult.a.trueHourly / maxOfferRate) * 100));
  const offerBPct = Math.max(6, Math.min(100, (compareResult.b.trueHourly / maxOfferRate) * 100));

  // 07 Subscriptions top categories
  const topCategories = subsResult.categoryTotals
    .filter((c) => c.monthly > 0)
    .slice(0, 4);

  // 08 Reclaim 30-day grid
  const checkedDaySet = new Set(state.reclaim.checkedDays);
  const completedDays = reclaimResult
    ? reclaimResult.completedDaysCount
    : state.reclaim.checkedDays.length;
  const currentStreak = reclaimResult ? reclaimResult.currentStreak : 0;

  return (
    <section
      id="stage-dock"
      className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16"
    >
      {/* Header + Global Calibration Switches */}
      <div className="flex flex-col justify-between gap-6 border-b border-slate-200/80 pb-6 lg:flex-row lg:items-end dark:border-white/10">
        <div>
          <p className="inline-flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-neutral-400">
            <span className="h-px w-6 bg-current opacity-45" aria-hidden="true" />
            <span>01 · Diagnostic Suite</span>
          </p>
          <h2 className="mt-3 font-display text-[clamp(2rem,3.4vw,3rem)] font-bold leading-[1.04] tracking-[-0.038em] text-slate-950 dark:text-white">
            Eight focused instruments,{' '}
            <em className="font-editorial km-editorial-shimmer text-[1.12em] font-normal">
              one local engine.
            </em>
          </h2>
          <p className="mt-2 max-w-[60ch] text-sm text-slate-600 dark:text-neutral-400">
            Live miniatures update instantly as you edit any tool. Select an instrument to calibrate inputs, compare scenarios, or export clean PNG cards.
          </p>
        </div>

        {/* Instrument Controls (Quick Setup, Currency, Distance Unit, Tone, SFX) */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenQuickSetup && (
            <button
              type="button"
              onClick={() => {
                playSynthCue('click', state.sfxOn);
                onOpenQuickSetup();
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand px-3.5 font-mono text-xs font-semibold text-brand-fg transition-colors hover:bg-brand-hover"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>60s Setup</span>
            </button>
          )}

          <label htmlFor="stage-currency" className="sr-only">
            Currency
          </label>
          <select
            id="stage-currency"
            aria-label="Currency selector"
            value={showCustomInput ? '__CUSTOM__' : state.currency}
            onChange={(e) => {
              playSynthCue('click', state.sfxOn);
              if (e.target.value === '__CUSTOM__') {
                setEditingCustom(true);
                setDraftCode(state.customCurrency || '');
              } else {
                setEditingCustom(false);
                onCustomCurrencyChange?.('');
                onCurrencyChange(e.target.value as CurrencyCode);
              }
            }}
            className="h-9 rounded-lg border border-slate-200 bg-surface px-2.5 font-mono text-xs font-semibold text-slate-900 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
          >
            {SUPPORTED_CURRENCIES.map((code) => (
              <option key={code} value={code}>
                {code} ({CURRENCY_META[code].symbol})
              </option>
            ))}
            {onCustomCurrencyChange && <option value="__CUSTOM__">Custom…</option>}
          </select>

          {showCustomInput && onCustomCurrencyChange && (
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
                } else if (!state.customCurrency) {
                  setEditingCustom(false);
                }
              }}
              className="h-9 w-16 rounded-lg border border-brand/60 bg-surface px-2 text-center font-mono text-xs font-bold uppercase text-slate-950 focus:outline-none dark:text-white"
            />
          )}

          <button
            type="button"
            onClick={() => {
              playSynthCue('click', state.sfxOn);
              onToggleUnit();
            }}
            className="h-9 rounded-lg border border-slate-200 bg-surface px-3 font-mono text-xs font-semibold text-slate-700 hover:border-slate-400 dark:border-white/12 dark:text-neutral-300"
          >
            {state.unit}
          </button>

          <button
            type="button"
            aria-pressed={state.tone === 'SPICY'}
            onClick={() => {
              playSynthCue('click', state.sfxOn);
              onToggleTone();
            }}
            className={`h-9 rounded-lg border px-3 font-mono text-xs font-semibold transition-colors ${
              state.tone === 'SPICY'
                ? 'border-rose-500/60 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                : 'border-slate-200 bg-surface text-slate-700 dark:border-white/12 dark:text-neutral-300'
            }`}
          >
            {state.tone}
          </button>

          <button
            type="button"
            aria-pressed={state.sfxOn}
            onClick={onToggleSfx}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 font-mono text-xs font-semibold transition-colors ${
              state.sfxOn
                ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : 'border-slate-200 bg-surface text-slate-600 dark:border-white/12 dark:text-neutral-400'
            }`}
          >
            {state.sfxOn ? (
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>SFX</span>
          </button>
        </div>
      </div>

      {/* 168-Hour Weekly Time Budget Bar */}
      <div className="mt-6">
        <WeekBudgetBar
          wage={state.wage}
          wageResult={wageResult}
          phoneResult={phoneResult}
          reclaimResult={reclaimResult}
          compact
        />
      </div>

      {/* BENTO ROW 1: Asymmetric Core Diagnostics (5 + 4 + 3 = 12 cols) */}
      <div className="mt-7 grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        {/* 01 True Hourly Wage — Featured Wide Card with Live SVG Gauge */}
        <article
          onMouseMove={handleSpotlightMove}
          onMouseLeave={handleSpotlightLeave}
          className="km-grad-card km-spotlight-surface km-bento-card group flex flex-col justify-between rounded-2xl bg-surface p-6 sm:p-7 lg:col-span-5"
        >
          <div className="relative z-10 flex h-full flex-col justify-between gap-6">
            <div>
              <div className="flex items-baseline justify-between gap-2 border-b border-slate-200/80 pb-3.5 dark:border-white/10">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-brand">
                  01 · Money Diagnostic
                </p>
                <span className="font-mono text-[10px] uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  {state.completedModules.wage ? 'Calibrated' : 'Sample Ready'}
                </span>
              </div>

              <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <h3 className="font-display text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
                    True Hourly Wage
                  </h3>
                  <p className="mt-1.5 max-w-[34ch] text-xs leading-relaxed text-slate-600 dark:text-neutral-300">
                    What you really keep per hour after commute fares, transit minutes, and unpaid overtime.
                  </p>
                  <div className="mt-4">
                    {state.privacyOn ? (
                      <span className="km-redacted text-2xl">{activeCurrency} REDACTED</span>
                    ) : (
                      <p className="font-display text-4xl font-bold leading-none tabular-nums text-slate-950 dark:text-white">
                        {formatMoney(wageResult.trueHourly, activeCurrency, { decimals: 2 })}
                        <span className="ml-1.5 font-mono text-xs font-normal text-slate-500 dark:text-neutral-400">
                          / hr
                        </span>
                      </p>
                    )}
                    <p className="mt-2 font-mono text-[11px] tabular-nums text-slate-600 dark:text-neutral-400">
                      {state.privacyOn ? (
                        <span>Pay drop -{wageResult.effectivePayDropPct.toFixed(1)}% · Nominal redacted</span>
                      ) : (
                        <span>
                          vs {formatMoney(wageResult.nominalHourly, activeCurrency, { decimals: 2 })} nominal ·{' '}
                          <span className="text-rose-600 dark:text-rose-400">
                            -{wageResult.effectivePayDropPct.toFixed(1)}%
                          </span>
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                {/* Live SVG Semicircle Retention Gauge */}
                <div className="mx-auto flex shrink-0 flex-col items-center sm:mx-0">
                  <svg
                    viewBox="0 0 160 94"
                    className="h-[94px] w-[160px]"
                    role="img"
                    aria-label={`Wage retention gauge: ${keptPct.toFixed(0)} percent kept, ${erosionPct.toFixed(0)} percent eroded`}
                  >
                    {/* Calibrated Outer Reference Ticks */}
                    <line x1="12" y1="78" x2="5" y2="78" stroke="currentColor" strokeWidth="1.25" className="text-slate-300 dark:text-white/25" />
                    <line x1="80" y1="10" x2="80" y2="3" stroke="currentColor" strokeWidth="1.25" className="text-slate-300 dark:text-white/25" />
                    <line x1="148" y1="78" x2="155" y2="78" stroke="currentColor" strokeWidth="1.25" className="text-slate-300 dark:text-white/25" />
                    {/* Base Track */}
                    <path
                      d="M 24 78 A 56 56 0 0 1 136 78"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="12"
                      strokeLinecap="round"
                      className="text-rose-500/25 dark:text-rose-500/30"
                    />
                    {/* Active Retained Arc */}
                    <path
                      d="M 24 78 A 56 56 0 0 1 136 78"
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="12"
                      strokeLinecap="round"
                      strokeDasharray={`${gaugeFillLength} ${gaugeArcLength}`}
                    />
                    <text
                      x="80"
                      y="66"
                      textAnchor="middle"
                      className="fill-slate-950 font-display text-[22px] font-bold tabular-nums dark:fill-white"
                    >
                      {keptPct.toFixed(0)}%
                    </text>
                    <text
                      x="80"
                      y="82"
                      textAnchor="middle"
                      className="fill-slate-500 font-mono text-[8.5px] uppercase tracking-[0.14em] dark:fill-neutral-400"
                    >
                      Kept Rate
                    </text>
                  </svg>
                </div>
              </div>
            </div>

            {/* Open Hairline Breakdown Bar */}
            <div>
              <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                <span>Kept {keptPct.toFixed(0)}%</span>
                <span className="text-rose-600 dark:text-rose-400">Erosion {erosionPct.toFixed(0)}%</span>
              </div>
              <div className="flex h-2 w-full overflow-hidden rounded-full bg-surface-2">
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${keptPct}%` }}
                />
                <div
                  className="h-full bg-rose-500 transition-all duration-300"
                  style={{ width: `${erosionPct}%` }}
                />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-4 border-t border-slate-200/80 pt-3.5 dark:border-white/10">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                    Commute / Year
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                    {wageResult.annualCommuteDays.toFixed(1)} full days
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                    Unpaid Overtime
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                    {Math.round(wageResult.annualUnpaidOvertimeHours).toLocaleString('en-US')} hrs/yr
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-6 flex items-center justify-between gap-2 border-t border-slate-200/80 pt-4 dark:border-white/10">
            <button
              type="button"
              onClick={() => {
                playSynthCue('click', state.sfxOn);
                onOpenPage('wage');
              }}
              className="inline-flex min-h-[40px] items-center gap-2 text-xs font-semibold text-slate-950 transition-colors hover:text-brand dark:text-white"
            >
              <span>Open 01 Wage</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Export 01 Wage PNG"
              onClick={() => {
                playSynthCue('click', state.sfxOn);
                onOpenExport('wage');
              }}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:border-brand hover:text-brand dark:border-white/12 dark:text-neutral-300"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </article>

        {/* 02 Phone Life-Cost — Live 10x5 Horizon Block Matrix */}
        <article
          onMouseMove={handleSpotlightMove}
          onMouseLeave={handleSpotlightLeave}
          className="km-grad-card km-spotlight-surface km-bento-card group flex flex-col justify-between rounded-2xl bg-surface p-6 sm:p-7 lg:col-span-4"
        >
          <div className="relative z-10 flex h-full flex-col justify-between gap-5">
            <div>
              <div className="flex items-baseline justify-between gap-2 border-b border-slate-200/80 pb-3.5 dark:border-white/10">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-rose-600 dark:text-rose-400">
                  02 · Time Diagnostic
                </p>
                <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                  {state.phone.basis} window
                </span>
              </div>

              <h3 className="mt-4 font-display text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
                Phone Life-Cost
              </h3>
              <div className="mt-3 flex items-baseline gap-2">
                <p className="font-display text-4xl font-bold leading-none tabular-nums text-rose-600 dark:text-rose-400">
                  {phoneResult.projectedYearsLost.toFixed(1)}
                </p>
                <span className="font-mono text-xs text-slate-500 dark:text-neutral-400">
                  yrs ({phoneResult.projectedPctOfHorizon.toFixed(0)}% of horizon)
                </span>
              </div>
              <p className="mt-1.5 font-mono text-[11px] tabular-nums text-slate-600 dark:text-neutral-400">
                {Math.round(phoneResult.annualHours).toLocaleString('en-US')} hrs/yr ·{' '}
                {phoneResult.annualFullDays24h.toFixed(1)} full days/yr
              </p>
            </div>

            {/* Live 50-Cell Horizon Matrix (echoing the PDF cover & hero) */}
            <div>
              <div
                role="img"
                aria-label={`Horizon matrix showing ${phoneNetLossCells50} consumed cells and ${phoneReclaimCells50} reclaimed cells out of 50`}
                className="grid grid-cols-10 gap-1.5"
              >
                {Array.from({ length: 50 }).map((_, idx) => {
                  const isLoss = idx < phoneNetLossCells50;
                  const isReclaimed =
                    idx >= phoneNetLossCells50 && idx < phoneNetLossCells50 + phoneReclaimCells50;
                  return (
                    <span
                      key={idx}
                      className={`aspect-square rounded-[3px] transition-colors duration-200 ${
                        isLoss
                          ? 'bg-rose-500'
                          : isReclaimed
                            ? 'bg-emerald-500'
                            : 'bg-slate-200/80 dark:bg-white/[0.08]'
                      }`}
                    />
                  );
                })}
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-slate-500 dark:text-neutral-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-[2px] bg-rose-500" aria-hidden="true" />
                  Screen time
                </span>
                {phoneResult.reclaimMinutes > 0 && (
                  <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                    <span className="h-2 w-2 rounded-[2px] bg-emerald-500" aria-hidden="true" />
                    Reclaimed ({phoneResult.reclaimMinutes}m/d)
                  </span>
                )}
                <span>
                  {state.privacyOn ? 'Age redacted' : `To age ${phoneResult.horizonEndpointAge}`}
                </span>
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-6 flex items-center justify-between gap-2 border-t border-slate-200/80 pt-4 dark:border-white/10">
            <button
              type="button"
              onClick={() => {
                playSynthCue('click', state.sfxOn);
                onOpenPage('phone');
              }}
              className="inline-flex min-h-[40px] items-center gap-2 text-xs font-semibold text-slate-950 transition-colors hover:text-brand dark:text-white"
            >
              <span>Open 02 Phone</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Export 02 Phone PNG"
              onClick={() => {
                playSynthCue('click', state.sfxOn);
                onOpenExport('phone');
              }}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:border-brand hover:text-brand dark:border-white/12 dark:text-neutral-300"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </article>

        {/* 03 Doomscroll Receipt — Authentic Miniature Serrated Thermal Slip */}
        <article
          onMouseMove={handleSpotlightMove}
          onMouseLeave={handleSpotlightLeave}
          className="km-grad-card km-spotlight-surface km-bento-card group flex flex-col justify-between rounded-2xl bg-surface p-6 lg:col-span-3"
        >
          <div className="relative z-10 flex h-full flex-col justify-between gap-4">
            <div className="flex items-baseline justify-between gap-2 border-b border-slate-200/80 pb-3.5 dark:border-white/10">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-amber-600 dark:text-amber-400">
                03 · Habit Audit
              </p>
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                {state.receipt.dailyTime}/day
              </span>
            </div>

            {/* Physical Thermal Slip Miniature */}
            <div className="mx-auto w-full max-w-[260px] drop-shadow-[0_10px_22px_rgba(15,23,42,0.16)] transition-transform duration-200 group-hover:-rotate-[0.8deg] dark:drop-shadow-[0_12px_28px_rgba(0,0,0,0.55)]">
              <div className="km-mini-receipt-edge-top" aria-hidden="true" />
              <div className="bg-[#f3f2ec] px-4 py-3.5 font-mono text-[10px] text-neutral-900">
                <div className="border-b border-dashed border-neutral-400 pb-2 text-center">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-neutral-950">
                    Doomscroll Slip
                  </p>
                  <p className="text-[8.5px] uppercase tracking-[0.12em] text-neutral-500">
                    {state.receipt.primaryLeak}
                  </p>
                </div>

                <div className="space-y-1.5 border-b border-dashed border-neutral-400 py-2.5 tabular-nums">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-neutral-600">ANNUAL HRS</span>
                    <span className="font-bold text-neutral-950">
                      {Math.round(receiptResult.annualHours).toLocaleString('en-US')} h
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-neutral-600">BOOKS EQUIV</span>
                    <span className="font-bold text-neutral-950">~{receiptResult.booksEquivalent}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-neutral-600">THUMB DIST</span>
                    <span className="font-bold text-neutral-950">
                      {state.receipt.enableThumbDistance
                        ? formatDistance(receiptResult.thumbKmAnnual, state.unit)
                        : 'OFF'}
                    </span>
                  </div>
                </div>

                <div className="pt-2.5 text-center">
                  <p className="text-[8.5px] uppercase tracking-[0.14em] text-neutral-500">
                    Potential Time Value
                  </p>
                  {state.privacyOn ? (
                    <span className="km-redacted mt-1 inline-flex text-[11px]">
                      {activeCurrency} REDACTED
                    </span>
                  ) : (
                    <p className="mt-0.5 font-display text-xl font-bold tabular-nums text-neutral-950">
                      {formatMoney(receiptResult.potentialTimeValueAnnual, activeCurrency, { decimals: 0 })}
                    </p>
                  )}
                </div>

                {/* Decorative Barcode */}
                <div className="mt-3 flex h-6 items-end justify-center gap-[2px]" aria-hidden="true">
                  {BARCODE_BARS.map((w, i) => (
                    <span
                      key={i}
                      className="h-full bg-neutral-900"
                      style={{ width: `${w}px` }}
                    />
                  ))}
                </div>
              </div>
              <div className="km-mini-receipt-edge-bottom" aria-hidden="true" />
            </div>
          </div>

          <div className="relative z-10 mt-5 flex items-center justify-between gap-2 border-t border-slate-200/80 pt-4 dark:border-white/10">
            <button
              type="button"
              onClick={() => {
                playSynthCue('click', state.sfxOn);
                onOpenPage('receipt');
              }}
              className="inline-flex min-h-[40px] items-center gap-2 text-xs font-semibold text-slate-950 transition-colors hover:text-brand dark:text-white"
            >
              <span>Open 03 Receipt</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Export 03 Receipt PNG"
              onClick={() => {
                playSynthCue('click', state.sfxOn);
                onOpenExport('receipt');
              }}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:border-brand hover:text-brand dark:border-white/12 dark:text-neutral-300"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </article>
      </div>

      {/* ARCHITECTURAL DARK BANNER: 04 Local Device Ledger (echoes Hero & PDF Page 2) */}
      <article
        onMouseMove={handleSpotlightMove}
        onMouseLeave={handleSpotlightLeave}
        className="km-grad-card km-grad-card-dark km-spotlight-surface km-hatch-surface relative mt-6 overflow-hidden rounded-2xl bg-neutral-950 p-6 text-white sm:p-8"
      >
        <div className="km-hairline-sweep" aria-hidden="true" />
        <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 z-20 font-mono text-[10px] leading-none text-white/30">+</span>
        <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 z-20 font-mono text-[10px] leading-none text-white/30">+</span>
        <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 z-20 font-mono text-[10px] leading-none text-white/30">+</span>
        <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 z-20 font-mono text-[10px] leading-none text-white/30">+</span>

        <div className="relative z-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
          {/* Left Identity & 3-Tab Preview Strip */}
          <div className="lg:col-span-5">
            <p className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>04 · Local Device Ledger</span>
            </p>
            <h3 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Your private command center
            </h3>
            <p className="mt-2 max-w-[44ch] text-xs leading-relaxed text-neutral-300">
              Unifies all seven diagnostics in browser memory with AES-GCM encrypted JSON backups, dated check-in trends, and print-ready Annual Reports.
            </p>

            {/* 3-Tab Architectural Strip */}
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/10 pt-4 font-mono text-[10px] uppercase tracking-[0.12em] text-neutral-400">
              <span className="text-white">01 Overview</span>
              <span aria-hidden="true">·</span>
              <span>02 Scenarios &amp; Growth</span>
              <span aria-hidden="true">·</span>
              <span>03 History &amp; Backups</span>
            </div>
          </div>

          {/* Middle Live Telemetry & 7-Segment Calibration Meter */}
          <div className="lg:col-span-4">
            <div className="grid grid-cols-3 gap-4 border-b border-white/10 pb-4">
              <div>
                <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-neutral-400">
                  Calibrated
                </p>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-emerald-400">
                  {completedCount}
                  <span className="text-sm font-normal text-neutral-400">/7</span>
                </p>
              </div>
              <div>
                <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-neutral-400">
                  Scenarios
                </p>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-white">
                  {state.scenarios.length}
                </p>
              </div>
              <div>
                <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-neutral-400">
                  Check-ins
                </p>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-white">
                  {state.history.length}
                </p>
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] text-neutral-400">
                <span>{state.saveToDevice ? 'Saved locally on device' : 'Memory only (ephemeral)'}</span>
                <span className="inline-flex items-center gap-1 text-emerald-400">
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  Zero cloud
                </span>
              </div>
              <div className="flex h-2 w-full gap-1.5">
                {moduleKeys.map((k) => (
                  <div
                    key={k}
                    title={`${k.toUpperCase()}: ${state.completedModules[k] ? 'Calibrated' : 'Default'}`}
                    className={`h-full flex-1 rounded-sm transition-colors ${
                      state.completedModules[k] ? 'bg-emerald-500' : 'bg-white/12'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Right Primary Banner Actions */}
          <div className="flex flex-wrap items-center gap-3 lg:col-span-3 lg:flex-col lg:items-stretch">
            <button
              type="button"
              onClick={() => {
                playSynthCue('click', state.sfxOn);
                onOpenPage('ledger');
              }}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-white px-5 py-2.5 text-xs font-semibold text-neutral-950 transition-colors hover:bg-neutral-200 lg:flex-none"
            >
              <span>Open 04 Ledger</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                playSynthCue('click', state.sfxOn);
                onOpenExport('report');
              }}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:border-white/50"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Annual Report PNG</span>
            </button>
          </div>
        </div>
      </article>

      {/* BENTO ROW 2: Decision & Habit Instruments (4 live-visual cards) */}
      <div className="mt-12 border-t border-slate-200/80 pt-8 dark:border-white/10">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="inline-flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-neutral-400">
            <span className="h-px w-6 bg-current opacity-45" aria-hidden="true" />
            <span>02 · Decision &amp; Recurring Spend Tools</span>
          </p>
          <p className="font-mono text-[11px] text-slate-500 dark:text-neutral-400">
            Synced automatically with your true hourly rate
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 items-stretch gap-5 md:grid-cols-2 xl:grid-cols-4">
          {/* 05 Buy Check — Live 20-Block Shift Trade Visualizer */}
          <article
            onMouseMove={handleSpotlightMove}
            onMouseLeave={handleSpotlightLeave}
            className="km-grad-card km-spotlight-surface km-bento-card group flex flex-col justify-between rounded-2xl bg-surface p-6"
          >
            <div className="relative z-10 flex h-full flex-col justify-between gap-5">
              <div>
                <div className="flex items-baseline justify-between gap-2 border-b border-slate-200/80 pb-3 dark:border-white/10">
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-brand">
                    05 · Price Checker
                  </p>
                  <span className="font-mono text-[10px] text-slate-500 dark:text-neutral-400">
                    {waitingWishlistCount > 0 ? `${waitingWishlistCount} waiting` : '72h rule'}
                  </span>
                </div>
                <h3 className="mt-3.5 font-display text-xl font-bold tracking-tight text-slate-950 dark:text-white">
                  Should I Buy This?
                </h3>
                <p className="mt-1 truncate font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                  {state.buy.itemName || 'Current item'} ·{' '}
                  {state.privacyOn ? (
                    <span className="km-redacted text-[9px]">REDACTED</span>
                  ) : (
                    formatMoney(state.buy.price, activeCurrency, { decimals: 0 })
                  )}
                </p>
                <p className="mt-2.5 font-display text-3xl font-bold leading-none tabular-nums text-slate-950 dark:text-white">
                  {buyResult.realWorkingHours.toFixed(1)}
                  <span className="ml-1.5 font-mono text-xs font-normal text-slate-500 dark:text-neutral-400">
                    hrs ({buyResult.workdays8h.toFixed(1)} shifts)
                  </span>
                </p>
              </div>

              {/* 20-Block Shift Trade Grid */}
              <div>
                <div
                  role="img"
                  aria-label={`Purchase requires ${buyResult.workdays8h.toFixed(1)} 8-hour work shifts`}
                  className="grid grid-cols-10 gap-1"
                >
                  {Array.from({ length: shiftBlocksTotal }).map((_, idx) => {
                    const fillPct =
                      idx < fullShiftBlocks
                        ? 100
                        : idx === fullShiftBlocks
                          ? Math.round(partialShiftFill * 100)
                          : 0;
                    return (
                      <div
                        key={idx}
                        className="relative h-3.5 overflow-hidden rounded-[2px] bg-slate-200/80 dark:bg-white/[0.08]"
                      >
                        {fillPct > 0 && (
                          <div
                            className="h-full bg-amber-500"
                            style={{ width: `${fillPct}%` }}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-slate-500 dark:text-neutral-400">
                  <span>1 block = 8h shift</span>
                  <span className="truncate">{buyResult.pctOfMonthlyNet.toFixed(1)}% monthly net</span>
                </div>
              </div>
            </div>

            <div className="relative z-10 mt-5 flex items-center justify-between gap-2 border-t border-slate-200/80 pt-4 dark:border-white/10">
              <button
                type="button"
                onClick={() => {
                  playSynthCue('click', state.sfxOn);
                  onOpenPage('buy');
                }}
                className="inline-flex min-h-[40px] items-center gap-2 text-xs font-semibold text-slate-950 transition-colors hover:text-brand dark:text-white"
              >
                <span>Open 05 Buy Check</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Export 05 Buy Check PNG"
                onClick={() => {
                  playSynthCue('click', state.sfxOn);
                  onOpenExport('buy');
                }}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:border-brand hover:text-brand dark:border-white/12 dark:text-neutral-300"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </article>

          {/* 06 Job Offer Comparator — Live Option A vs Option B Comparison Bars */}
          <article
            onMouseMove={handleSpotlightMove}
            onMouseLeave={handleSpotlightLeave}
            className="km-grad-card km-spotlight-surface km-bento-card group flex flex-col justify-between rounded-2xl bg-surface p-6"
          >
            <div className="relative z-10 flex h-full flex-col justify-between gap-5">
              <div>
                <div className="flex items-baseline justify-between gap-2 border-b border-slate-200/80 pb-3 dark:border-white/10">
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
                    06 · WFH vs Office
                  </p>
                  <span className="font-mono text-[10px] uppercase text-emerald-600 dark:text-emerald-400">
                    {compareResult.winner === 'TIE' ? 'Tie' : `${compareResult.winner} leads`}
                  </span>
                </div>
                <h3 className="mt-3.5 font-display text-xl font-bold tracking-tight text-slate-950 dark:text-white">
                  Job Offer Comparator
                </h3>
                <p className="mt-2.5 truncate font-display text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                  {compareResult.winner === 'TIE'
                    ? 'Dead Heat'
                    : compareResult.winner === 'B'
                      ? state.compare.offerB.label
                      : state.compare.offerA.label}
                </p>
              </div>

              {/* A vs B True Hourly Bars */}
              <div className="space-y-3">
                <div>
                  <div className="mb-1 flex items-center justify-between gap-2 font-mono text-[10px]">
                    <span className="truncate font-semibold text-slate-700 dark:text-neutral-200">
                      A · {state.compare.offerA.label}
                    </span>
                    {state.privacyOn ? (
                      <span className="km-redacted text-[9px]">REDACTED</span>
                    ) : (
                      <span className="shrink-0 tabular-nums text-slate-600 dark:text-neutral-400">
                        {formatMoney(compareResult.a.trueHourly, activeCurrency, { decimals: 1 })}/h
                      </span>
                    )}
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-2">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        compareResult.winner === 'A'
                          ? 'bg-emerald-500'
                          : 'bg-slate-400 dark:bg-neutral-500'
                      }`}
                      style={{ width: `${offerAPct}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between gap-2 font-mono text-[10px]">
                    <span className="truncate font-semibold text-slate-700 dark:text-neutral-200">
                      B · {state.compare.offerB.label}
                    </span>
                    {state.privacyOn ? (
                      <span className="km-redacted text-[9px]">REDACTED</span>
                    ) : (
                      <span className="shrink-0 tabular-nums text-slate-600 dark:text-neutral-400">
                        {formatMoney(compareResult.b.trueHourly, activeCurrency, { decimals: 1 })}/h
                      </span>
                    )}
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-2">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        compareResult.winner === 'B'
                          ? 'bg-emerald-500'
                          : 'bg-slate-400 dark:bg-neutral-500'
                      }`}
                      style={{ width: `${offerBPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="relative z-10 mt-5 border-t border-slate-200/80 pt-4 dark:border-white/10">
              <button
                type="button"
                onClick={() => {
                  playSynthCue('click', state.sfxOn);
                  onOpenPage('compare');
                }}
                className="inline-flex min-h-[40px] items-center gap-2 text-xs font-semibold text-slate-950 transition-colors hover:text-brand dark:text-white"
              >
                <span>Open 06 Compare</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
              </button>
            </div>
          </article>

          {/* 07 Subscription Bleed — Live Category Spend Bars */}
          <article
            onMouseMove={handleSpotlightMove}
            onMouseLeave={handleSpotlightLeave}
            className="km-grad-card km-spotlight-surface km-bento-card group flex flex-col justify-between rounded-2xl bg-surface p-6"
          >
            <div className="relative z-10 flex h-full flex-col justify-between gap-5">
              <div>
                <div className="flex items-baseline justify-between gap-2 border-b border-slate-200/80 pb-3 dark:border-white/10">
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-rose-600 dark:text-rose-400">
                    07 · Recurring Audit
                  </p>
                  <span className="font-mono text-[10px] tabular-nums text-slate-500 dark:text-neutral-400">
                    {subsResult.activeCount} active
                  </span>
                </div>
                <h3 className="mt-3.5 font-display text-xl font-bold tracking-tight text-slate-950 dark:text-white">
                  Subscription Bleed
                </h3>
                <div className="mt-2.5">
                  {state.privacyOn ? (
                    <span className="km-redacted text-xl">{activeCurrency} REDACTED</span>
                  ) : (
                    <p className="font-display text-3xl font-bold leading-none tabular-nums text-rose-600 dark:text-rose-400">
                      {formatMoney(subsResult.annualCost, activeCurrency, { decimals: 0 })}
                      <span className="ml-1.5 font-mono text-xs font-normal text-slate-500 dark:text-neutral-400">
                        / yr
                      </span>
                    </p>
                  )}
                </div>
              </div>

              {/* Horizontal Category Share Bars */}
              <div className="space-y-2">
                {topCategories.length > 0 ? (
                  topCategories.map((cat) => (
                    <div key={cat.category} className="grid grid-cols-[68px_1fr_32px] items-center gap-2 font-mono text-[10px]">
                      <span className="truncate text-slate-600 dark:text-neutral-300">
                        {cat.category}
                      </span>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
                        <div
                          className={`h-full rounded-full ${SUB_CAT_COLORS[cat.category]}`}
                          style={{ width: `${Math.max(6, Math.min(100, cat.sharePct))}%` }}
                        />
                      </div>
                      <span className="text-right tabular-nums text-slate-500 dark:text-neutral-400">
                        {cat.sharePct.toFixed(0)}%
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="font-mono text-[11px] text-slate-500 dark:text-neutral-400">
                    All subscriptions currently paused.
                  </p>
                )}
              </div>
            </div>

            <div className="relative z-10 mt-5 border-t border-slate-200/80 pt-4 dark:border-white/10">
              <button
                type="button"
                onClick={() => {
                  playSynthCue('click', state.sfxOn);
                  onOpenPage('subs');
                }}
                className="inline-flex min-h-[40px] items-center gap-2 text-xs font-semibold text-slate-950 transition-colors hover:text-brand dark:text-white"
              >
                <span>Open 07 Subscriptions</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
              </button>
            </div>
          </article>

          {/* 08 30-Day Reclaim Plan — Live 30-Day Check-In Grid */}
          <article
            onMouseMove={handleSpotlightMove}
            onMouseLeave={handleSpotlightLeave}
            className="km-grad-card km-spotlight-surface km-bento-card group flex flex-col justify-between rounded-2xl bg-surface p-6"
          >
            <div className="relative z-10 flex h-full flex-col justify-between gap-5">
              <div>
                <div className="flex items-baseline justify-between gap-2 border-b border-slate-200/80 pb-3 dark:border-white/10">
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
                    08 · Action Plan
                  </p>
                  <span className="font-mono text-[10px] tabular-nums text-emerald-600 dark:text-emerald-400">
                    {currentStreak}d streak
                  </span>
                </div>
                <h3 className="mt-3.5 font-display text-xl font-bold tracking-tight text-slate-950 dark:text-white">
                  30-Day Reclaim Plan
                </h3>
                <p className="mt-2.5 font-display text-3xl font-bold leading-none tabular-nums text-emerald-600 dark:text-emerald-400">
                  {completedDays}
                  <span className="ml-1.5 font-mono text-xs font-normal text-slate-500 dark:text-neutral-400">
                    / 30 days complete
                  </span>
                </p>
              </div>

              {/* Live 10x3 Check-In Calendar Grid */}
              <div>
                <div
                  role="img"
                  aria-label={`30-day habit check-in grid with ${completedDays} days checked`}
                  className="grid grid-cols-10 gap-1"
                >
                  {Array.from({ length: 30 }).map((_, idx) => {
                    const dayNum = idx + 1;
                    const done = checkedDaySet.has(dayNum);
                    return (
                      <span
                        key={dayNum}
                        title={`Day ${dayNum}${done ? ' ✓' : ''}`}
                        className={`aspect-square rounded-[3px] transition-colors duration-150 ${
                          done
                            ? 'bg-emerald-500'
                            : 'bg-slate-200/80 dark:bg-white/[0.08]'
                        }`}
                      />
                    );
                  })}
                </div>
                <p className="mt-2 font-mono text-[10px] text-slate-500 dark:text-neutral-400">
                  {reclaimResult
                    ? `${reclaimResult.activeTargetsCount} active target${reclaimResult.activeTargetsCount === 1 ? '' : 's'} · ${reclaimResult.totalHoursSaved.toFixed(1)}h reclaimed`
                    : 'Check off daily reclaimed habits locally'}
                </p>
              </div>
            </div>

            <div className="relative z-10 mt-5 border-t border-slate-200/80 pt-4 dark:border-white/10">
              <button
                type="button"
                onClick={() => {
                  playSynthCue('click', state.sfxOn);
                  onOpenPage('reclaim');
                }}
                className="inline-flex min-h-[40px] items-center gap-2 text-xs font-semibold text-slate-950 transition-colors hover:text-brand dark:text-white"
              >
                <span>Open 08 Reclaim</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
              </button>
            </div>
          </article>
        </div>
      </div>

      {/* Editorial Manifesto Divider (Instrument Serif Signature Band) */}
      <div className="relative my-14 overflow-hidden border-y border-slate-200/80 py-10 sm:py-12 dark:border-white/10">
        <div
          className="pointer-events-none absolute inset-0 opacity-60 km-hero-aurora"
          aria-hidden="true"
        />
        <div className="relative z-10 mx-auto max-w-4xl text-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-brand">
            KeepMoving Principle
          </p>
          <blockquote className="mt-4 font-editorial text-[clamp(1.9rem,3.6vw,3.1rem)] italic leading-[1.12] tracking-[-0.015em] text-slate-950 dark:text-white">
            &ldquo;Salary isn&rsquo;t what lands in your bank account. It&rsquo;s what remains after transit, overtime, and the scroll.&rdquo;
          </blockquote>
          <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-500 dark:text-neutral-400">
            100% Local · Zero Accounts · Zero Cloud Sync
          </p>
        </div>
      </div>

      {/* SECTION 03: Editorial Architecture Pipeline & Printable Field Guide Showcase */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7">
          <p className="inline-flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-neutral-400">
            <span className="h-px w-6 bg-current opacity-45" aria-hidden="true" />
            <span>03 · How Your Local Engine Works</span>
          </p>
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
            {[
              {
                num: '01',
                title: 'Input Locally',
                desc: 'Numbers stay inside your browser tab memory or localStorage—never sent to any server.',
              },
              {
                num: '02',
                title: 'Sync True Wage',
                desc: 'Your real hourly rate automatically powers Buy Check, Receipt, and Subscriptions.',
              },
              {
                num: '03',
                title: 'Audit & Reclaim',
                desc: 'Pause unused recurring spend, trim commute days, and log a 30-day streak.',
              },
              {
                num: '04',
                title: 'Lock Backup',
                desc: 'Export AES-GCM 256-bit encrypted JSON files or clean redacted PNG share cards.',
              },
            ].map((step) => (
              <div key={step.num} className="border-l-2 border-slate-300/80 pl-4 dark:border-white/15">
                <p className="font-mono text-[10px] font-bold tracking-[0.14em] text-brand">
                  {step.num}
                </p>
                <h4 className="mt-1 font-display text-base font-bold text-slate-950 dark:text-white">
                  {step.title}
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-neutral-400">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>

        {onOpenProtocol && (
          <div className="km-grad-card km-grad-card-dark km-hatch-surface relative overflow-hidden rounded-2xl bg-neutral-950 p-6 text-white sm:p-7 lg:col-span-5">
            <div className="km-hairline-sweep" aria-hidden="true" />
            <span aria-hidden="true" className="pointer-events-none absolute top-2.5 left-2.5 z-20 font-mono text-[10px] leading-none text-white/30">+</span>
            <span aria-hidden="true" className="pointer-events-none absolute top-2.5 right-2.5 z-20 font-mono text-[10px] leading-none text-white/30">+</span>

            <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-emerald-400">
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>4-Page Field Guide</span>
                </p>
                <h4 className="mt-2 font-display text-xl font-bold tracking-tight text-white">
                  Read or print the manual
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-neutral-300">
                  Visual diagrams for every formula, shortcuts, PWA install, and encrypted backups.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    playSynthCue('click', state.sfxOn);
                    onOpenProtocol();
                  }}
                  className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-neutral-950 transition-colors hover:bg-neutral-200"
                >
                  <span>Open Guide</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              {/* Real Mini Fanned PDF Pages */}
              <button
                type="button"
                onClick={() => {
                  playSynthCue('click', state.sfxOn);
                  onOpenProtocol();
                }}
                aria-label="Open 4-page PDF field guide preview"
                className="group relative mx-auto flex h-[156px] w-[144px] shrink-0 items-center justify-center sm:mx-0"
              >
                <img
                  src="/guide-pages/page-2.png?v=2"
                  alt=""
                  aria-hidden="true"
                  className="absolute w-[92px] translate-x-6 rotate-[9deg] rounded-md border border-white/20 bg-white shadow-xl transition-transform duration-300 group-hover:translate-x-8 group-hover:rotate-[12deg]"
                />
                <img
                  src="/guide-pages/page-1.png?v=2"
                  alt="KeepMoving 4-page handbook cover"
                  className="relative z-10 w-[96px] -translate-x-2 rotate-[-3deg] rounded-md border border-white/25 bg-white shadow-2xl transition-transform duration-300 group-hover:-translate-y-1.5 group-hover:rotate-[-1deg]"
                />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
