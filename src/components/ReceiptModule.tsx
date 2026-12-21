import React, { useEffect, useState } from 'react';
import { Download, Lock, Minus, Plus } from 'lucide-react';
import { SCROLL_LEAKS } from '../lib/calculators/receipt.ts';
import {
  formatDistance,
  formatMinutesToHHMM,
  formatMoney,
  getCurrencySymbol,
  parseTimeToMinutes,
  scrubDecimalInput,
  stepTimeString,
} from '../lib/calculators/format.ts';
import type {
  CurrencyCode,
  DistanceUnit,
  ReceiptInputs,
  ReceiptResult,
  VerdictTone,
} from '../lib/calculators/types.ts';
import { playSynthCue } from '../lib/audio.ts';

interface ReceiptModuleProps {
  inputs: ReceiptInputs;
  result: ReceiptResult;
  importedTrueWage: number;
  currency: CurrencyCode;
  displayCurrency?: string;
  unit: DistanceUnit;
  privacyOn: boolean;
  tone: VerdictTone;
  sfxOn: boolean;
  onChange: (patch: Partial<ReceiptInputs>) => void;
  onOpenExport: () => void;
}

const BARCODE_WIDTHS = [2, 1, 3, 1, 2, 2, 1, 1, 3, 2, 1, 2, 1, 3, 1, 2, 1, 1, 2, 3, 1, 2, 1, 2];

function handleSpotlightMove(e: React.MouseEvent<HTMLElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
}

function handleSpotlightLeave(e: React.MouseEvent<HTMLElement>) {
  e.currentTarget.style.setProperty('--mx', '-400px');
  e.currentTarget.style.setProperty('--my', '-400px');
}

export function ReceiptModule({
  inputs,
  result,
  importedTrueWage,
  currency,
  displayCurrency,
  unit,
  privacyOn,
  tone,
  sfxOn,
  onChange,
  onOpenExport,
}: ReceiptModuleProps) {
  const activeCurrency = displayCurrency || currency;
  const currencySymbol = getCurrencySymbol(activeCurrency);
  const [timeDraft, setTimeDraft] = useState(inputs.dailyTime);
  const [rateDraft, setRateDraft] = useState(String(inputs.hourlyRate));

  useEffect(() => {
    setTimeDraft(inputs.dailyTime);
  }, [inputs.dailyTime]);

  useEffect(() => {
    setRateDraft(String(inputs.hourlyRate));
  }, [inputs.hourlyRate]);

  const handleStepMinutes = (delta: number) => {
    playSynthCue('click', sfxOn);
    const next = stepTimeString(inputs.dailyTime, delta);
    setTimeDraft(next);
    onChange({ dailyTime: next });
  };

  const commitTimeDraft = (raw: string) => {
    const normalized = formatMinutesToHHMM(parseTimeToMinutes(raw));
    setTimeDraft(normalized);
    onChange({ dailyTime: normalized });
  };

  const currencyLabel = currencySymbol;

  return (
    <div className="km-stage-enter grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left Workspace Card */}
      <div
        onMouseMove={handleSpotlightMove}
        onMouseLeave={handleSpotlightLeave}
        className="km-grad-card km-spotlight-surface rounded-2xl bg-surface p-6 sm:p-8 lg:col-span-5"
      >
        <div className="relative z-10 border-b border-slate-200/80 pb-4 dark:border-white/10">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-amber-600 dark:text-amber-400">
            03 // Habit Audit
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
            Doomscroll Receipt
          </h2>
        </div>

        <div className="relative z-10 mt-6 space-y-5">
          <div>
            <label
              htmlFor="receipt-daily-time"
              className="block font-mono text-[11px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400"
            >
              Daily Non-Work Scroll (HH:MM)
            </label>
            <div className="mt-2 flex w-full min-w-0 items-stretch gap-2">
              <button
                type="button"
                onClick={() => handleStepMinutes(-15)}
                aria-label="Subtract 15 scroll minutes"
                className="inline-flex min-w-[64px] shrink-0 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-surface-2 px-3 font-mono text-xs font-semibold text-slate-900 hover:border-brand dark:border-white/12 dark:text-white"
              >
                <Minus className="h-3 w-3" aria-hidden="true" />
                <span>15M</span>
              </button>

              <input
                id="receipt-daily-time"
                type="text"
                size={5}
                value={timeDraft}
                onChange={(e) => setTimeDraft(e.target.value)}
                onBlur={() => commitTimeDraft(timeDraft)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitTimeDraft(timeDraft);
                }}
                placeholder="03:00"
                className="h-11 min-w-0 flex-1 rounded-lg border border-slate-200/90 bg-surface-2 px-3 text-center font-mono text-base font-bold tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
              />

              <button
                type="button"
                onClick={() => handleStepMinutes(15)}
                aria-label="Add 15 scroll minutes"
                className="inline-flex min-w-[64px] shrink-0 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-surface-2 px-3 font-mono text-xs font-semibold text-slate-900 hover:border-rose-500 dark:border-white/12 dark:text-white"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
                <span>15M</span>
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="receipt-leak"
              className="block font-mono text-[11px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400"
            >
              Primary Leak Vector
            </label>
            <select
              id="receipt-leak"
              value={inputs.primaryLeak}
              onChange={(e) => {
                playSynthCue('click', sfxOn);
                onChange({ primaryLeak: e.target.value });
              }}
              className="mt-2 h-11 w-full rounded-lg border border-slate-200/90 bg-surface-2 px-3 font-mono text-xs text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
            >
              {SCROLL_LEAKS.map((leak) => (
                <option key={leak} value={leak}>
                  {leak}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
            <label className="flex cursor-pointer items-center gap-3 font-mono text-xs text-slate-900 dark:text-white">
              <input
                type="checkbox"
                checked={inputs.importWageFromModule01}
                onChange={(e) => {
                  playSynthCue('click', sfxOn);
                  onChange({ importWageFromModule01: e.target.checked });
                }}
                className="h-4 w-4 accent-emerald-500"
              />
              <span>Import True Hourly Wage from Module 01</span>
            </label>

            <div>
              <label
                htmlFor="receipt-hourly-rate"
                className="block font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400"
              >
                Hourly Valuation ({currencyLabel} / hr)
              </label>

              {privacyOn ? (
                <div className="mt-1.5 flex h-10 items-center rounded-lg border border-amber-500/45 bg-surface px-3">
                  <span className="km-redacted text-xs">{activeCurrency} REDACTED / HR</span>
                </div>
              ) : inputs.importWageFromModule01 ? (
                <div className="mt-1.5 flex h-10 items-center justify-between rounded-lg border border-emerald-500/40 bg-surface px-3 font-mono text-xs tabular-nums text-emerald-600 dark:text-emerald-400">
                  <span>SYNCED FROM MODULE 01</span>
                  <span className="font-bold">
                    {formatMoney(importedTrueWage, activeCurrency, { decimals: 2 })} / hr
                  </span>
                </div>
              ) : (
                <input
                  id="receipt-hourly-rate"
                  type="text"
                  inputMode="decimal"
                  value={rateDraft}
                  onChange={(e) => {
                    const next = e.target.value;
                    setRateDraft(next);
                    onChange({ hourlyRate: scrubDecimalInput(next) });
                  }}
                  onBlur={() => {
                    const clean = scrubDecimalInput(rateDraft);
                    setRateDraft(String(clean));
                    onChange({ hourlyRate: clean });
                  }}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200/90 bg-surface px-3 font-mono text-sm font-semibold tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
                />
              )}
            </div>

            {privacyOn && (
              <p className="flex items-center gap-1.5 font-mono text-[10px] text-amber-600 dark:text-amber-400">
                <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Potential Time Value redacted on receipt while Privacy is ON.</span>
              </p>
            )}
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
            <label className="flex cursor-pointer items-center justify-between gap-3 font-mono text-xs text-slate-900 dark:text-white">
              <span>Include Illustrative Thumb Travel</span>
              <input
                type="checkbox"
                checked={inputs.enableThumbDistance}
                onChange={(e) => {
                  playSynthCue('click', sfxOn);
                  onChange({ enableThumbDistance: e.target.checked });
                }}
                className="h-4 w-4 accent-emerald-500"
              />
            </label>

            {inputs.enableThumbDistance && (
              <div>
                <label
                  htmlFor="receipt-thumb-meters"
                  className="block font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400"
                >
                  Swipe Rate Estimate (Meters / Hr · Default 90 m/hr)
                </label>
                <input
                  id="receipt-thumb-meters"
                  type="number"
                  min={0}
                  max={1000}
                  step={5}
                  value={inputs.thumbMetersPerHour}
                  onWheel={(e) => (e.target as HTMLInputElement).blur()}
                  onChange={(e) =>
                    onChange({
                      thumbMetersPerHour: Math.max(0, Math.min(1000, Number(e.target.value) || 0)),
                    })
                  }
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200/90 bg-surface px-3 font-mono text-sm font-semibold tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right Workspace Card: Floating Serrated Thermal Paper Slip */}
      <div
        onMouseMove={handleSpotlightMove}
        onMouseLeave={handleSpotlightLeave}
        className="km-grad-card km-spotlight-surface flex flex-col items-center justify-center rounded-2xl bg-surface p-6 sm:p-8 lg:col-span-7"
      >
        <div className="relative z-10 w-full max-w-[440px] shadow-2xl">
          <div className="km-thermal-edge-top" aria-hidden="true" />

          <div className="bg-[#ECECE6] px-6 py-6 font-mono text-[#111113]">
            <div className="border-b border-dashed border-[#111113]/35 pb-4 text-center">
              <p className="text-[11px] font-bold tracking-[0.2em]">HOURS.KEEPMOVING.CO.IN</p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.14em] text-[#111113]/70">
                THERMAL HABIT RECEIPT // AUDIT SLIP 03
              </p>
            </div>

            <div className="space-y-2.5 border-b border-dashed border-[#111113]/35 py-4 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-[#111113]/70">PRIMARY LEAK</span>
                <span className="text-right font-bold uppercase">{inputs.primaryLeak}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#111113]/70">DAILY ALLOCATION</span>
                <span className="font-bold tabular-nums">{inputs.dailyTime} / DAY</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#111113]/70">ANNUAL SCROLL HOURS</span>
                <span className="font-bold tabular-nums">
                  {Math.round(result.annualHours).toLocaleString('en-US')} HRS/YR
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#111113]/70">FULL 24H DAYS LOST</span>
                <span className="font-bold tabular-nums">
                  {result.annualFullDays24h.toFixed(1)} DAYS/YR
                </span>
              </div>
              {inputs.enableThumbDistance && (
                <div className="flex justify-between gap-2">
                  <span className="text-[#111113]/70">
                    THUMB TRAVEL ({inputs.thumbMetersPerHour}M/HR)
                  </span>
                  <span className="font-bold tabular-nums">
                    {formatDistance(result.thumbKmAnnual, unit)} / YR
                  </span>
                </div>
              )}
            </div>

            <div className="border-b border-dashed border-[#111113]/35 py-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.08em]">
                  POTENTIAL TIME VALUE
                </span>
                {privacyOn ? (
                  <span className="rounded border border-[#B45309] bg-[#FFB800]/30 px-2 py-0.5 text-sm font-bold tracking-[0.1em] text-[#78350F]">
                    {activeCurrency} REDACTED
                  </span>
                ) : (
                  <span className="font-display text-2xl font-bold tracking-tight tabular-nums text-[#111113]">
                    {formatMoney(result.potentialTimeValueAnnual, activeCurrency, { decimals: 0 })}
                  </span>
                )}
              </div>
              <p className="mt-1 text-[10px] text-[#111113]/65">
                Illustrative opportunity benchmark at{' '}
                {privacyOn
                  ? `${activeCurrency} REDACTED/hr`
                  : `${formatMoney(result.effectiveHourlyRate, activeCurrency, { decimals: 2 })}/hr`}
                .
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 border-b border-dashed border-[#111113]/35 py-4 text-[11px]">
              <div className="border border-[#111113]/20 p-2.5">
                <p className="text-[9px] uppercase tracking-[0.1em] text-[#111113]/65">
                  READING EQUIVALENT
                </p>
                <p className="mt-1 text-base font-bold tabular-nums">
                  ~{result.booksEquivalent} BOOKS
                </p>
              </div>
              <div className="border border-[#111113]/20 p-2.5">
                <p className="text-[9px] uppercase tracking-[0.1em] text-[#111113]/65">
                  BURJ KHALIFA (828M)
                </p>
                <p className="mt-1 text-base font-bold tabular-nums">
                  {inputs.enableThumbDistance ? `${result.burjKhalifaMultiples.toFixed(1)}×` : 'OFF'}
                </p>
              </div>
            </div>

            <div className="py-4 text-center">
              <span className="inline-block border-2 border-[#ef4444] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#ef4444]">
                {tone} // {result.verdictTitle}
              </span>
              <p className="mt-2.5 text-[11px] leading-relaxed text-[#111113]/80">
                {result.verdictDetail}
              </p>
            </div>

            <div className="pt-2 text-center">
              <div
                aria-hidden="true"
                className="mx-auto flex h-9 w-full max-w-[260px] items-stretch justify-center gap-[2px]"
              >
                {BARCODE_WIDTHS.map((w, i) => (
                  <span
                    key={i}
                    className="bg-[#111113]"
                    style={{ width: `${w * 2}px` }}
                  />
                ))}
              </div>
              <p className="mt-1.5 text-[9px] tracking-[0.26em] text-[#111113]/65">
                KM-LOCAL-03-NO-CLOUD
              </p>
            </div>
          </div>

          <div className="km-thermal-edge-bottom" aria-hidden="true" />
        </div>

        <div className="relative z-10 mt-6 flex w-full max-w-[440px]">
          <button
            type="button"
            onClick={() => {
              playSynthCue('click', sfxOn);
              onOpenExport();
            }}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-brand-fg transition-colors hover:bg-brand-hover"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export Share Card PNG</span>
          </button>
        </div>
      </div>
    </div>
  );
}
