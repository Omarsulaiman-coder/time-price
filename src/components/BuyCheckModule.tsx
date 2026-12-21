import React, { useEffect, useState } from 'react';
import { Check, Clock, Download, Lock, ShoppingBag, Trash2, X } from 'lucide-react';
import {
  CURRENCY_META,
  formatMoney,
  getCurrencySymbol,
  scrubDecimalInput,
} from '../lib/calculators/format.ts';
import type {
  BuyInputs,
  BuyResult,
  BuyWishlistItem,
  BuyWishlistStatus,
  CurrencyCode,
  VerdictTone,
} from '../lib/calculators/types.ts';
import { getCooldownInfo, summarizeWishlist } from '../lib/calculators/wishlist.ts';
import { playSynthCue } from '../lib/audio.ts';

interface BuyCheckModuleProps {
  inputs: BuyInputs;
  result: BuyResult;
  importedTrueWage: number;
  currency: CurrencyCode;
  displayCurrency?: string;
  privacyOn: boolean;
  tone: VerdictTone;
  sfxOn: boolean;
  onChange: (patch: Partial<BuyInputs>) => void;
  onOpenExport: () => void;
  wishlist?: BuyWishlistItem[];
  onAddToWishlist?: () => void;
  onUpdateWishlistStatus?: (id: string, status: BuyWishlistStatus) => void;
  onDeleteWishlistItem?: (id: string) => void;
}

function handleSpotlightMove(e: React.MouseEvent<HTMLElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
}

function handleSpotlightLeave(e: React.MouseEvent<HTMLElement>) {
  e.currentTarget.style.setProperty('--mx', '-400px');
  e.currentTarget.style.setProperty('--my', '-400px');
}

export function BuyCheckModule({
  inputs,
  result,
  importedTrueWage,
  currency,
  displayCurrency,
  privacyOn,
  tone,
  sfxOn,
  onChange,
  onOpenExport,
  wishlist = [],
  onAddToWishlist,
  onUpdateWishlistStatus,
  onDeleteWishlistItem,
}: BuyCheckModuleProps) {
  const activeCurrency = displayCurrency || currency;
  const currencySymbol = getCurrencySymbol(activeCurrency);
  const [priceRaw, setPriceRaw] = useState(String(inputs.price));
  const [rateRaw, setRateRaw] = useState(String(inputs.customHourlyRate));
  const [usesRaw, setUsesRaw] = useState(String(inputs.expectedUses));

  useEffect(() => {
    setPriceRaw(String(inputs.price));
  }, [inputs.price]);

  useEffect(() => {
    setRateRaw(String(inputs.customHourlyRate));
  }, [inputs.customHourlyRate]);

  useEffect(() => {
    setUsesRaw(String(inputs.expectedUses));
  }, [inputs.expectedUses]);

  const meta = CURRENCY_META[currency];
  const presets = [
    { label: 'Coffee', price: meta.coffeePrice, uses: 1 },
    { label: 'Weekend Flight', price: meta.flightPrice, uses: 1 },
    { label: 'Flagship Phone', price: meta.phonePrice, uses: 730 },
    { label: 'Watch / Jacket', price: Math.round(meta.flightPrice * 0.65), uses: 120 },
  ];

  const severityBadge =
    result.severity === 'extreme'
      ? 'border-rose-500/50 bg-rose-500/10 text-rose-600 dark:text-rose-400'
      : result.severity === 'high'
        ? 'border-amber-500/50 bg-amber-500/10 text-amber-600 dark:text-amber-400'
        : result.severity === 'moderate'
          ? 'border-sky-500/50 bg-sky-500/10 text-sky-600 dark:text-sky-400'
          : 'border-emerald-500/50 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400';

  const wishlistSummary = summarizeWishlist(wishlist, result.effectiveHourlyRate);
  const nowMs = Date.now();

  return (
    <div className="km-stage-enter space-y-6">
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left Controls */}
      <div
        onMouseMove={handleSpotlightMove}
        onMouseLeave={handleSpotlightLeave}
        className="km-grad-card km-spotlight-surface rounded-2xl bg-surface p-6 sm:p-8 lg:col-span-5"
      >
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4 dark:border-white/10">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-brand">
              05 // Price-to-Life Checker
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
              Should I Buy This?
            </h2>
          </div>
          <ShoppingBag className="h-5 w-5 text-brand" aria-hidden="true" />
        </div>

        {privacyOn && (
          <div className="relative z-10 mt-4 flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 font-mono text-[11px] text-amber-600 dark:text-amber-400">
            <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Privacy Mode active — monetary values redacted</span>
          </div>
        )}

        <div className="relative z-10 mt-6 space-y-5">
          <div>
            <label
              htmlFor="buy-item-name"
              className="block font-mono text-[11px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400"
            >
              Item Name
            </label>
            <input
              id="buy-item-name"
              type="text"
              maxLength={80}
              value={inputs.itemName}
              onChange={(e) => onChange({ itemName: e.target.value })}
              placeholder="e.g. Noise-Cancelling Headphones"
              className="mt-2 h-11 w-full rounded-lg border border-slate-200/90 bg-surface-2 px-3 font-sans text-sm font-medium text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="buy-price"
                className="block font-mono text-[11px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400"
              >
                Item Price ({currencySymbol})
              </label>
              {privacyOn ? (
                <div className="mt-2 flex h-11 items-center rounded-lg border border-amber-500/50 bg-surface-2 px-3">
                  <span className="km-redacted text-sm">{activeCurrency} REDACTED</span>
                </div>
              ) : (
                <input
                  id="buy-price"
                  type="text"
                  inputMode="decimal"
                  value={priceRaw}
                  onChange={(e) => {
                    setPriceRaw(e.target.value);
                    onChange({ price: scrubDecimalInput(e.target.value) });
                  }}
                  onBlur={() => {
                    const clean = scrubDecimalInput(priceRaw);
                    setPriceRaw(String(clean));
                    onChange({ price: clean });
                  }}
                  className="mt-2 h-11 w-full rounded-lg border border-slate-200/90 bg-surface-2 px-3 font-mono text-sm font-semibold tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
                />
              )}
            </div>

            <div>
              <label
                htmlFor="buy-uses"
                className="block font-mono text-[11px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400"
              >
                Expected Uses
              </label>
              <input
                id="buy-uses"
                type="number"
                min={1}
                max={100000}
                value={usesRaw}
                onChange={(e) => {
                  setUsesRaw(e.target.value);
                  const num = Math.max(1, Number.parseInt(e.target.value || '1', 10) || 1);
                  onChange({ expectedUses: num });
                }}
                onWheel={(e) => e.currentTarget.blur()}
                className="mt-2 h-11 w-full rounded-lg border border-slate-200/90 bg-surface-2 px-3 font-mono text-sm font-semibold tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
              />
            </div>
          </div>

          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400">
              Quick Presets ({activeCurrency})
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {presets.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    playSynthCue('click', sfxOn);
                    onChange({
                      itemName: preset.label,
                      price: preset.price,
                      expectedUses: preset.uses,
                    });
                  }}
                  className="rounded-lg border border-slate-200/90 bg-surface-2 px-3 py-1.5 font-mono text-[11px] font-semibold text-slate-700 transition-colors hover:border-brand hover:text-slate-950 dark:border-white/12 dark:text-neutral-300 dark:hover:text-white"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
            <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-900 dark:text-neutral-200">
              <input
                type="checkbox"
                checked={inputs.importWageFromModule01}
                onChange={(e) => {
                  playSynthCue('click', sfxOn);
                  onChange({ importWageFromModule01: e.target.checked });
                }}
                className="h-4 w-4 rounded accent-emerald-500"
              />
              <span>Use True Hourly Wage from Module 01</span>
            </label>

            <div className="mt-3">
              {inputs.importWageFromModule01 ? (
                <div className="flex items-center justify-between rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 font-mono text-xs">
                  <span className="text-emerald-700 dark:text-emerald-400">SYNCED RATE</span>
                  {privacyOn ? (
                    <span className="km-redacted">{activeCurrency} REDACTED</span>
                  ) : (
                    <span className="font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                      {formatMoney(importedTrueWage, activeCurrency, { decimals: 2 })} / hr
                    </span>
                  )}
                </div>
              ) : (
                <div>
                  <label
                    htmlFor="buy-custom-rate"
                    className="block font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400"
                  >
                    Custom Hourly Rate ({currencySymbol})
                  </label>
                  {privacyOn ? (
                    <div className="mt-1.5 flex h-10 items-center rounded-lg border border-amber-500/50 bg-surface px-3">
                      <span className="km-redacted text-xs">{activeCurrency} REDACTED</span>
                    </div>
                  ) : (
                    <input
                      id="buy-custom-rate"
                      type="text"
                      inputMode="decimal"
                      value={rateRaw}
                      onChange={(e) => {
                        setRateRaw(e.target.value);
                        onChange({ customHourlyRate: scrubDecimalInput(e.target.value) });
                      }}
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-surface px-3 font-mono text-sm font-semibold tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
                    />
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Right Readout */}
      <div
        onMouseMove={handleSpotlightMove}
        onMouseLeave={handleSpotlightLeave}
        className="km-grad-card km-spotlight-surface flex flex-col justify-between rounded-2xl bg-surface p-6 sm:p-8 lg:col-span-7"
      >
        <div className="relative z-10 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4 dark:border-white/10">
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-500 dark:text-neutral-400">
              Life-Cost Verdict // {inputs.itemName || 'Item'}
            </span>
            <span className={`rounded-full border px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.1em] ${severityBadge}`}>
              {tone} // {result.verdictTitle}
            </span>
          </div>

          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-500 dark:text-neutral-400">
              Real Working Hours Required
            </p>
            <div className="mt-2 flex flex-wrap items-baseline gap-3">
              <p className="font-display text-5xl font-bold tracking-tight tabular-nums text-slate-950 sm:text-6xl dark:text-white">
                {result.realWorkingHours.toFixed(1)}
              </p>
              <span className="font-mono text-sm uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                real hours ({result.workdays8h.toFixed(1)} shifts)
              </span>
            </div>
            <p className="mt-2 text-sm text-slate-600 dark:text-neutral-300">
              {result.verdictDetail}
            </p>
          </div>

          {/* 4-cell metric strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                8h Workdays
              </p>
              <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
                {result.workdays8h.toFixed(1)}d
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                24h Life Days
              </p>
              <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-slate-950 dark:text-white">
                {result.fullDays24h.toFixed(2)}d
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                Net Monthly %
              </p>
              <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
                {result.pctOfMonthlyNet.toFixed(1)}%
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                Cost / Use
              </p>
              {privacyOn ? (
                <span className="km-redacted mt-1.5 inline-block text-sm">{activeCurrency} REDACTED</span>
              ) : (
                <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {formatMoney(result.costPerUse, activeCurrency, {
                    decimals: result.costPerUse >= 100 ? 0 : 2,
                  })}
                </p>
              )}
            </div>
          </div>

          {/* Work-Shift Blocks Visualization */}
          <div className="rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
              <span>Shift Trade Visualizer (1 block = 1 workday of 8h)</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {result.scrollDaysEquivalent > 0
                  ? `≈ ${result.scrollDaysEquivalent.toFixed(1)} days of your phone time`
                  : 'Set phone hours to compare'}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-10 gap-1.5">
              {Array.from({ length: 20 }).map((_, idx) => {
                const fill = Math.max(0, Math.min(1, result.workdays8h - idx));
                const barColor =
                  result.severity === 'extreme'
                    ? 'bg-rose-500'
                    : result.severity === 'high'
                      ? 'bg-amber-500'
                      : 'bg-emerald-500';
                return (
                  <div
                    key={idx}
                    className="relative h-6 overflow-hidden rounded-[3px] bg-slate-300/50 dark:bg-white/[0.06]"
                    title={`Workday ${idx + 1}${fill > 0 && fill < 1 ? ` (${Math.round(fill * 100)}%)` : ''}`}
                  >
                    {fill > 0 && (
                      <div
                        className={`h-full transition-all ${barColor}`}
                        style={{ width: `${Math.round(fill * 100)}%` }}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="relative z-10 mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-5 dark:border-white/10">
          <p className="font-mono text-[11px] text-slate-500 dark:text-neutral-400">
            100% local · Shareable PNG respects [P] Privacy redaction
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {onAddToWishlist && (
              <button
                type="button"
                onClick={() => {
                  playSynthCue('click', sfxOn);
                  onAddToWishlist();
                }}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-amber-500/50 bg-amber-500/10 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-amber-700 transition-colors hover:bg-amber-500/20 dark:text-amber-400"
              >
                <Clock className="h-4 w-4" aria-hidden="true" />
                <span>Wait 72h</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                playSynthCue('click', sfxOn);
                onOpenExport();
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.1em] text-brand-fg transition-colors hover:bg-brand-hover"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Export Buy Card PNG</span>
            </button>
          </div>
        </div>
      </div>
    </div>

      {/* 72-Hour Cooling-Off Queue */}
      {onAddToWishlist && onUpdateWishlistStatus && onDeleteWishlistItem && (
        <section className="rounded-2xl border border-slate-200/80 bg-surface p-6 dark:border-white/10">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200/80 pb-4 dark:border-white/10">
            <div>
              <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-amber-600 dark:text-amber-400">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Impulse Cooling-Off Queue // Local Only</span>
              </p>
              <h3 className="mt-1 font-display text-xl font-bold text-slate-950 dark:text-white">
                Wait-72-Hours Wishlist ({wishlist.length})
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-3 font-mono sm:flex sm:items-center">
              <div className="rounded-xl border border-slate-200/80 bg-surface-2 px-3.5 py-2 dark:border-white/10">
                <p className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                  Waiting ({wishlistSummary.waitingCount})
                </p>
                <p className="mt-0.5 text-xs font-bold tabular-nums text-amber-600 dark:text-amber-400">
                  {wishlistSummary.waitingHours.toFixed(1)}h ({wishlistSummary.waitingWorkdays8h.toFixed(1)}d)
                </p>
              </div>
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2">
                <p className="text-[10px] uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Skipped &amp; Saved ({wishlistSummary.skippedCount})
                </p>
                {privacyOn ? (
                  <span className="km-redacted mt-0.5 inline-block text-[11px]">
                    {activeCurrency} REDACTED
                  </span>
                ) : (
                  <p className="mt-0.5 text-xs font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                    {formatMoney(wishlistSummary.skippedMoneySaved, activeCurrency, { decimals: 0 })} ·{' '}
                    {wishlistSummary.skippedWorkdaysSaved.toFixed(1)}d
                  </p>
                )}
              </div>
            </div>
          </div>

          {wishlist.length === 0 ? (
            <p className="mt-4 font-mono text-xs text-slate-500 dark:text-neutral-400">
              No tempting purchases parked yet. Click &ldquo;Wait 72h&rdquo; above to cool off before buying and tally the workdays you save by skipping.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {wishlist.slice().reverse().map((item) => {
                const cd = getCooldownInfo(item, nowMs);
                const itemHours =
                  result.effectiveHourlyRate > 0 ? item.price / result.effectiveHourlyRate : 0;
                const badgeCls =
                  item.status === 'skipped'
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                    : item.status === 'bought'
                      ? 'border-slate-300 bg-surface text-slate-600 dark:border-white/15 dark:text-neutral-400'
                      : cd.ready
                        ? 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                        : 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400';

                return (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10"
                  >
                    <div className="min-w-[220px] flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-display text-base font-bold text-slate-950 dark:text-white">
                          {item.name}
                        </p>
                        <span
                          className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${badgeCls}`}
                        >
                          {item.status === 'skipped'
                            ? 'Skipped'
                            : item.status === 'bought'
                              ? 'Bought'
                              : cd.ready
                                ? 'Ready to decide'
                                : `${Math.ceil(cd.remainingHours)}h left`}
                        </span>
                      </div>

                      <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-600 dark:text-neutral-300">
                        {privacyOn ? (
                          <span className="km-redacted text-[11px]">{activeCurrency} REDACTED</span>
                        ) : (
                          formatMoney(item.price, activeCurrency, { decimals: 0 })
                        )}{' '}
                        · {itemHours.toFixed(1)} hrs ({(itemHours / 8).toFixed(1)} shifts) · Parked{' '}
                        {item.addedAtISO.slice(0, 10)}
                      </p>

                      {item.status === 'waiting' && (
                        <div className="mt-2.5 h-1.5 w-full max-w-sm overflow-hidden rounded-full bg-slate-300/60 dark:bg-white/10">
                          <div
                            className={`h-full transition-[width] ${cd.ready ? 'bg-rose-500' : 'bg-amber-500'}`}
                            style={{ width: `${Math.round(cd.progressPct)}%` }}
                          />
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {item.status !== 'skipped' && (
                        <button
                          type="button"
                          onClick={() => {
                            playSynthCue('click', sfxOn);
                            onUpdateWishlistStatus(item.id, 'skipped');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/45 bg-emerald-500/10 px-3 py-1.5 font-mono text-[10px] font-semibold uppercase text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-400"
                        >
                          <Check className="h-3 w-3" aria-hidden="true" />
                          <span>Skip</span>
                        </button>
                      )}
                      {item.status !== 'bought' && (
                        <button
                          type="button"
                          onClick={() => {
                            playSynthCue('click', sfxOn);
                            onUpdateWishlistStatus(item.id, 'bought');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-surface px-3 py-1.5 font-mono text-[10px] font-semibold uppercase text-slate-700 hover:border-brand dark:border-white/15 dark:text-neutral-300"
                        >
                          <X className="h-3 w-3" aria-hidden="true" />
                          <span>Bought</span>
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label={`Remove ${item.name} from wishlist`}
                        onClick={() => onDeleteWishlistItem(item.id)}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-rose-500/60 hover:text-rose-600 dark:border-white/10 dark:text-neutral-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
