import React from 'react';
import { ArrowLeftRight, Copy, Download, Lock, Scale, Trophy } from 'lucide-react';
import {
  formatMoney,
  getCurrencySymbol,
  scrubDecimalInput,
} from '../lib/calculators/format.ts';
import type {
  CurrencyCode,
  JobCompareInputs,
  JobCompareResult,
  JobOfferInputs,
  VerdictTone,
  WageInputs,
} from '../lib/calculators/types.ts';
import { HardwareFader } from './HardwareFader.tsx';
import { playSynthCue } from '../lib/audio.ts';

interface JobCompareModuleProps {
  inputs: JobCompareInputs;
  result: JobCompareResult;
  currentWage: WageInputs;
  currency: CurrencyCode;
  displayCurrency?: string;
  privacyOn: boolean;
  tone: VerdictTone;
  sfxOn: boolean;
  onChange: (next: JobCompareInputs) => void;
  onOpenExport: () => void;
}

function OfferColumn({
  idPrefix,
  title,
  offer,
  wageRes,
  currency,
  privacyOn,
  sfxOn,
  isWinner,
  onPatch,
}: {
  idPrefix: string;
  title: string;
  offer: JobOfferInputs;
  wageRes: JobCompareResult['a'];
  currency: CurrencyCode | string;
  privacyOn: boolean;
  sfxOn: boolean;
  isWinner: boolean;
  onPatch: (patch: Partial<JobOfferInputs>) => void;
}) {
  const currencySymbol = getCurrencySymbol(currency);

  return (
    <div
      className={`km-grad-card rounded-2xl bg-surface p-6 transition-all ${
        isWinner ? 'ring-2 ring-emerald-500/70' : ''
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-4 dark:border-white/10">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-brand">
            {title}
          </p>
          <input
            aria-label={`${title} name`}
            type="text"
            maxLength={60}
            value={offer.label}
            onChange={(e) => onPatch({ label: e.target.value })}
            className="mt-1 w-full rounded-lg border border-transparent bg-transparent font-display text-xl font-bold text-slate-950 hover:border-slate-200 focus:border-brand focus:bg-surface-2 focus:px-2 focus:outline-none dark:text-white dark:hover:border-white/15"
          />
        </div>
        {isWinner && (
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/50 bg-emerald-500/15 px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400">
            <Trophy className="h-3 w-3" aria-hidden="true" />
            <span>Winner</span>
          </span>
        )}
      </div>

      {/* Live Output Banner */}
      <div className="mt-4 rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
        <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
          True Effective Hourly Rate
        </p>
        {privacyOn ? (
          <span className="km-redacted mt-1.5 inline-block text-2xl">{currency} REDACTED / HR</span>
        ) : (
          <p
            className={`mt-1 font-display text-3xl font-bold tabular-nums ${
              isWinner
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-slate-950 dark:text-white'
            }`}
          >
            {formatMoney(wageRes.trueHourly, currency, { decimals: 2 })}
            <span className="ml-1 font-mono text-xs font-normal text-slate-500 dark:text-neutral-400">
              / hr
            </span>
          </p>
        )}
        <p className="mt-1.5 font-mono text-[11px] tabular-nums text-slate-600 dark:text-neutral-400">
          Kept {wageRes.keptRatePct.toFixed(1)}% · {wageRes.totalWeeklyHours.toFixed(1)}h/wk total · {wageRes.annualCommuteDays.toFixed(1)}d/yr transit
        </p>
        <div className="mt-2.5 flex h-1.5 w-full overflow-hidden rounded-full bg-surface">
          <div
            className="h-full bg-emerald-500"
            style={{ width: `${Math.max(0, Math.min(100, wageRes.keptRatePct))}%` }}
          />
          <div
            className="h-full bg-rose-500"
            style={{ width: `${Math.max(0, Math.min(100, wageRes.erosionPct))}%` }}
          />
        </div>
      </div>

      {/* Inputs */}
      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${idPrefix}-salary`}
            className="block font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400"
          >
            Monthly Net Pay ({currencySymbol})
          </label>
          {privacyOn ? (
            <div className="mt-1.5 flex h-10 items-center rounded-lg border border-amber-500/50 bg-surface-2 px-3">
              <span className="km-redacted text-xs">{currency} REDACTED</span>
            </div>
          ) : (
            <input
              id={`${idPrefix}-salary`}
              type="text"
              inputMode="decimal"
              value={offer.salary}
              onChange={(e) => onPatch({ salary: scrubDecimalInput(e.target.value) })}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200/90 bg-surface-2 px-3 font-mono text-sm font-semibold tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
            />
          )}
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-commute-cost`}
            className="block font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400"
          >
            Monthly Commute Cost ({currencySymbol})
          </label>
          {privacyOn ? (
            <div className="mt-1.5 flex h-10 items-center rounded-lg border border-amber-500/50 bg-surface-2 px-3">
              <span className="km-redacted text-xs">{currency} REDACTED</span>
            </div>
          ) : (
            <input
              id={`${idPrefix}-commute-cost`}
              type="text"
              inputMode="decimal"
              value={offer.commuteCost}
              onChange={(e) => onPatch({ commuteCost: scrubDecimalInput(e.target.value) })}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200/90 bg-surface-2 px-3 font-mono text-sm font-semibold tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
            />
          )}
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-contracted`}
            className="block font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400"
          >
            Contracted Hrs / Wk
          </label>
          <input
            id={`${idPrefix}-contracted`}
            type="number"
            min={0}
            max={168}
            value={offer.contractedHours}
            onWheel={(e) => e.currentTarget.blur()}
            onChange={(e) => onPatch({ contractedHours: Math.max(0, Math.min(168, Number(e.target.value) || 0)) })}
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200/90 bg-surface-2 px-3 font-mono text-sm font-semibold tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-ot`}
            className="block font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400"
          >
            Unpaid OT Hrs / Wk
          </label>
          <input
            id={`${idPrefix}-ot`}
            type="number"
            min={0}
            max={100}
            value={offer.unpaidOvertime}
            onWheel={(e) => e.currentTarget.blur()}
            onChange={(e) => onPatch({ unpaidOvertime: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })}
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200/90 bg-surface-2 px-3 font-mono text-sm font-semibold tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-office-days`}
            className="block font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400"
          >
            In-Office Days / Wk (0 = WFH)
          </label>
          <input
            id={`${idPrefix}-office-days`}
            type="number"
            min={0}
            max={7}
            value={offer.officeDaysPerWeek}
            onWheel={(e) => e.currentTarget.blur()}
            onChange={(e) => onPatch({ officeDaysPerWeek: Math.max(0, Math.min(7, Number(e.target.value) || 0)) })}
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200/90 bg-surface-2 px-3 font-mono text-sm font-semibold tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-commute-min`}
            className="block font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400"
          >
            Commute Min / Office Day
          </label>
          <input
            id={`${idPrefix}-commute-min`}
            type="number"
            min={0}
            max={600}
            value={offer.commuteMinutesPerOfficeDay}
            onWheel={(e) => e.currentTarget.blur()}
            onChange={(e) => onPatch({ commuteMinutesPerOfficeDay: Math.max(0, Math.min(600, Number(e.target.value) || 0)) })}
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200/90 bg-surface-2 px-3 font-mono text-sm font-semibold tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
          />
        </div>
      </div>

      <div className="mt-4">
        <HardwareFader
          id={`${idPrefix}-stress`}
          label="Stress / Burnout Load"
          min={1}
          max={10}
          step={1}
          value={offer.stressLevel}
          displayValue={`${offer.stressLevel} / 10`}
          onChange={(v) => onPatch({ stressLevel: v })}
          tone="amber"
          sfxOn={sfxOn}
        />
      </div>
    </div>
  );
}

export function JobCompareModule({
  inputs,
  result,
  currentWage,
  currency,
  displayCurrency,
  privacyOn,
  tone,
  sfxOn,
  onChange,
  onOpenExport,
}: JobCompareModuleProps) {
  const activeCurrency = displayCurrency || currency;
  const hourlyDiff = result.trueHourlyDeltaBminusA;
  const netDiff = result.annualNetDeltaBminusA;
  const hoursSaved = result.annualHoursSavedBoverA;

  return (
    <div className="km-stage-enter space-y-6">
      {/* Winner Banner */}
      <div className="rounded-2xl border border-slate-200/80 bg-surface p-6 dark:border-white/10">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-brand">
              <Scale className="h-3.5 w-3.5" aria-hidden="true" />
              <span>06 // Verdict ({tone})</span>
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
              {result.verdictTitle}
            </h2>
            <p className="mt-1.5 max-w-[65ch] text-sm text-slate-600 dark:text-neutral-300">
              {result.verdictDetail}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playSynthCue('click', sfxOn);
                onChange({
                  ...inputs,
                  offerA: {
                    ...inputs.offerA,
                    label: 'Current Role (Module 01)',
                    salary: currentWage.salary,
                    commuteCost: currentWage.commuteCost,
                    contractedHours: currentWage.contractedHours,
                    unpaidOvertime: currentWage.unpaidOvertime,
                    officeDaysPerWeek: currentWage.workingDays,
                    commuteMinutesPerOfficeDay: currentWage.commuteMinutes,
                    stressLevel: currentWage.stressLevel,
                  },
                });
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-surface-2 px-3 py-2 font-mono text-[11px] font-semibold text-slate-800 hover:border-brand dark:border-white/12 dark:text-neutral-200"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sync 01 Wage → A</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playSynthCue('click', sfxOn);
                onChange({ offerA: inputs.offerB, offerB: inputs.offerA });
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-2 font-mono text-[11px] font-semibold text-brand-fg hover:bg-brand-hover"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Swap A ↔ B</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playSynthCue('click', sfxOn);
                onOpenExport();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-surface-2 px-3 py-2 font-mono text-[11px] font-semibold text-slate-900 hover:border-brand dark:border-white/12 dark:text-white"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export Compare PNG</span>
            </button>
          </div>
        </div>

        {privacyOn && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 font-mono text-[11px] text-amber-600 dark:text-amber-400">
            <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Privacy Mode active — compensation deltas redacted</span>
          </div>
        )}

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
              Hourly Rate Delta (B vs A)
            </p>
            {privacyOn ? (
              <span className="km-redacted mt-1.5 inline-block text-lg">{activeCurrency} REDACTED</span>
            ) : (
              <p
                className={`mt-1 font-display text-2xl font-bold tabular-nums ${
                  hourlyDiff >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {hourlyDiff >= 0 ? '+' : '-'}
                {formatMoney(Math.abs(hourlyDiff), activeCurrency, { decimals: 2 })} / hr
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
              Annual Net Delta (After Transit)
            </p>
            {privacyOn ? (
              <span className="km-redacted mt-1.5 inline-block text-lg">{activeCurrency} REDACTED</span>
            ) : (
              <p
                className={`mt-1 font-display text-2xl font-bold tabular-nums ${
                  netDiff >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {netDiff >= 0 ? '+' : '-'}
                {formatMoney(Math.abs(netDiff), activeCurrency, { decimals: 0 })} / yr
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
              Time Delta (B vs A)
            </p>
            <p
              className={`mt-1 font-display text-2xl font-bold tabular-nums ${
                hoursSaved >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {hoursSaved >= 0 ? '+' : '-'}
              {Math.round(Math.abs(hoursSaved)).toLocaleString('en-US')} hrs/yr
            </p>
            <p className="font-mono text-[10px] text-slate-500 dark:text-neutral-400">
              {hoursSaved >= 0 ? 'reclaimed' : 'extra spent'} ({Math.abs(result.annualFullDaysSavedBoverA).toFixed(1)} full 24h days)
            </p>
          </div>
        </div>
      </div>

      {/* Side-by-Side Offer Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <OfferColumn
          idPrefix="offer-a"
          title="Option A"
          offer={inputs.offerA}
          wageRes={result.a}
          currency={activeCurrency}
          privacyOn={privacyOn}
          sfxOn={sfxOn}
          isWinner={result.winner === 'A'}
          onPatch={(patch) => onChange({ ...inputs, offerA: { ...inputs.offerA, ...patch } })}
        />

        <OfferColumn
          idPrefix="offer-b"
          title="Option B"
          offer={inputs.offerB}
          wageRes={result.b}
          currency={activeCurrency}
          privacyOn={privacyOn}
          sfxOn={sfxOn}
          isWinner={result.winner === 'B'}
          onPatch={(patch) => onChange({ ...inputs, offerB: { ...inputs.offerB, ...patch } })}
        />
      </div>
    </div>
  );
}
