import React from 'react';
import { Check, Download, Flame, Printer, RotateCcw, Sparkles, Target } from 'lucide-react';
import { formatMoney, scrubDecimalInput } from '../lib/calculators/format.ts';
import type {
  FreedomGoals,
  ReclaimPlanState,
  ReclaimResult,
  WageInputs,
} from '../lib/calculators/types.ts';
import { FreedomGoalBar } from './FreedomGoalBar.tsx';
import { FreedomRunwayCard } from './FreedomRunwayCard.tsx';
import { playSynthCue } from '../lib/audio.ts';

interface ReclaimModuleProps {
  plan: ReclaimPlanState;
  result: ReclaimResult;
  wage: WageInputs;
  pausedMonthlySubs: number;
  displayCurrency: string;
  privacyOn: boolean;
  sfxOn: boolean;
  onChange: (patch: Partial<ReclaimPlanState>) => void;
  onResetDays: () => void;
  onOpenExport?: () => void;
  goals?: FreedomGoals;
  projectedMonthlyFreeHours?: number;
  activeMonthlySubs?: number;
  onGoalsChange?: (patch: Partial<FreedomGoals>) => void;
}

const DAYS = Array.from({ length: 30 }, (_, i) => i + 1);

export function ReclaimModule({
  plan,
  result,
  wage,
  pausedMonthlySubs,
  displayCurrency,
  privacyOn,
  sfxOn,
  onChange,
  onResetDays,
  onOpenExport,
  goals,
  projectedMonthlyFreeHours,
  activeMonthlySubs,
  onGoalsChange,
}: ReclaimModuleProps) {
  const checkedSet = new Set(plan.checkedDays);

  const toggleDay = (day: number) => {
    playSynthCue('click', sfxOn);
    const next = new Set(plan.checkedDays);
    if (next.has(day)) {
      next.delete(day);
    } else {
      next.add(day);
    }
    onChange({ checkedDays: Array.from(next).sort((a, b) => a - b) });
  };

  const checkNextDay = () => {
    const nextDay = DAYS.find((d) => !checkedSet.has(d));
    if (!nextDay) return;
    playSynthCue('click', sfxOn);
    onChange({ checkedDays: [...plan.checkedDays, nextDay].sort((a, b) => a - b) });
  };

  return (
    <div className="km-stage-enter space-y-6">
      {goals && projectedMonthlyFreeHours !== undefined && activeMonthlySubs !== undefined && (
        <FreedomGoalBar
          goals={goals}
          projectedMonthlyFreeHours={projectedMonthlyFreeHours}
          activeMonthlySubs={activeMonthlySubs}
          displayCurrency={displayCurrency}
          privacyOn={privacyOn}
          editable={Boolean(onGoalsChange)}
          onChange={onGoalsChange}
        />
      )}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Action Targets */}
      <div className="km-grad-card rounded-2xl bg-surface p-6 sm:p-8 lg:col-span-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4 dark:border-white/10">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-brand">
              08 // Action Targets
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
              30-Day Reclaim Plan
            </h2>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400">
            <Target className="h-3 w-3" aria-hidden="true" />
            <span>{result.activeTargetsCount} Active</span>
          </span>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="reclaim-note"
              className="block font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400"
            >
              Plan Focus Note
            </label>
            <input
              id="reclaim-note"
              type="text"
              maxLength={80}
              value={plan.note}
              onChange={(e) => onChange({ note: e.target.value })}
              placeholder="e.g. No bedtime doomscrolling for 30 days"
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200/90 bg-surface-2 px-3 text-sm text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
            />
          </div>

          {/* Target 1: Daily Scroll Trim */}
          <div className="rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
            <label className="flex cursor-pointer items-center justify-between gap-2">
              <span className="flex items-center gap-2.5 font-mono text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                <input
                  type="checkbox"
                  checked={plan.scrollTrimEnabled}
                  onChange={(e) => onChange({ scrollTrimEnabled: e.target.checked })}
                  className="h-4 w-4 rounded accent-emerald-500"
                />
                <span>Trim Daily Scrolling</span>
              </span>
              <span className="font-mono text-[11px] font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                {plan.dailyScrollTrimMins} min/day
              </span>
            </label>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {[15, 30, 45, 60, 90].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => onChange({ scrollTrimEnabled: true, dailyScrollTrimMins: mins })}
                  className={`rounded-md border px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${
                    plan.scrollTrimEnabled && plan.dailyScrollTrimMins === mins
                      ? 'border-brand bg-brand text-brand-fg'
                      : 'border-slate-200 bg-surface text-slate-700 hover:border-brand dark:border-white/12 dark:text-neutral-300'
                  }`}
                >
                  -{mins}m
                </button>
              ))}
            </div>
          </div>

          {/* Target 2: Pause Subscriptions */}
          <div className="rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
            <div className="flex items-center justify-between gap-2">
              <label className="flex cursor-pointer items-center gap-2.5 font-mono text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                <input
                  type="checkbox"
                  checked={plan.subsCutEnabled}
                  onChange={(e) => onChange({ subsCutEnabled: e.target.checked })}
                  className="h-4 w-4 rounded accent-emerald-500"
                />
                <span>Cut Monthly Subs</span>
              </label>
              {pausedMonthlySubs > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      subsCutEnabled: true,
                      subsMonthlyTarget: Math.round(pausedMonthlySubs),
                    })
                  }
                  className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-400"
                >
                  <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                  <span>Sync Paused</span>
                </button>
              )}
            </div>

            <div className="mt-3">
              {privacyOn ? (
                <div className="flex h-10 items-center rounded-lg border border-amber-500/40 bg-surface px-3">
                  <span className="km-redacted text-xs">{displayCurrency} REDACTED / MO</span>
                </div>
              ) : (
                <input
                  type="text"
                  inputMode="decimal"
                  aria-label="Monthly subscription savings target"
                  value={String(plan.subsMonthlyTarget)}
                  onChange={(e) =>
                    onChange({ subsMonthlyTarget: scrubDecimalInput(e.target.value) })
                  }
                  className="h-10 w-full rounded-lg border border-slate-200/90 bg-surface px-3 font-mono text-sm font-semibold tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
                />
              )}
              <p className="mt-1 font-mono text-[10px] text-slate-500 dark:text-neutral-400">
                Target savings per month in {displayCurrency}
              </p>
            </div>
          </div>

          {/* Target 3: Cut Commute Days */}
          <div className="rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
            <label className="flex cursor-pointer items-center justify-between gap-2">
              <span className="flex items-center gap-2.5 font-mono text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                <input
                  type="checkbox"
                  checked={plan.commuteTrimEnabled}
                  onChange={(e) => onChange({ commuteTrimEnabled: e.target.checked })}
                  className="h-4 w-4 rounded accent-emerald-500"
                />
                <span>Shift Office Days to WFH</span>
              </span>
              <span className="font-mono text-[11px] font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                {plan.commuteDaysTrimPerWeek}d/wk
              </span>
            </label>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {[1, 2, 3, 4, 5].map((days) => (
                <button
                  key={days}
                  type="button"
                  disabled={days > Math.max(1, wage.workingDays)}
                  onClick={() =>
                    onChange({ commuteTrimEnabled: true, commuteDaysTrimPerWeek: days })
                  }
                  className={`rounded-md border px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors disabled:opacity-40 ${
                    plan.commuteTrimEnabled && plan.commuteDaysTrimPerWeek === days
                      ? 'border-brand bg-brand text-brand-fg'
                      : 'border-slate-200 bg-surface text-slate-700 hover:border-brand dark:border-white/12 dark:text-neutral-300'
                  }`}
                >
                  -{days}d
                </button>
              ))}
            </div>
          </div>

          {/* Projected Totals */}
          <div className="rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400">
              Projected Full 30-Day / Annual Payoff
            </p>
            <div className="mt-2 grid grid-cols-2 gap-3 font-mono">
              <div>
                <p className="text-[10px] text-slate-500 dark:text-neutral-400">30-Day Target</p>
                <p className="mt-0.5 text-sm font-bold tabular-nums text-slate-950 dark:text-white">
                  {result.projected30DayHours.toFixed(1)} hrs
                </p>
                <p className="text-[11px] tabular-nums text-emerald-600 dark:text-emerald-400">
                  {privacyOn
                    ? `${displayCurrency} REDACTED`
                    : formatMoney(result.projected30DayMoney, displayCurrency, { decimals: 0 })}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 dark:text-neutral-400">Annualized Pace</p>
                <p className="mt-0.5 text-sm font-bold tabular-nums text-slate-950 dark:text-white">
                  {Math.round(result.projectedAnnualHours)} hrs/yr
                </p>
                <p className="text-[11px] tabular-nums text-emerald-600 dark:text-emerald-400">
                  {privacyOn
                    ? `${displayCurrency} REDACTED`
                    : `${formatMoney(result.projectedAnnualMoney, displayCurrency, { decimals: 0 })}/yr`}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right: 30-Day Check-In Matrix & Streak */}
      <div className="km-grad-card flex flex-col justify-between rounded-2xl bg-surface p-6 sm:p-8 lg:col-span-7">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4 dark:border-white/10">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400">
                Daily Streak Matrix // Local Browser Only
              </p>
              <h3 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
                {result.completedDaysCount} / 30 Days Completed
              </h3>
            </div>

            <div className="no-print flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={checkNextDay}
                disabled={result.completedDaysCount >= 30}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-brand px-4 font-mono text-xs font-semibold uppercase tracking-[0.08em] text-brand-fg hover:bg-brand-hover disabled:opacity-45"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Log Next Day</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playSynthCue('reset', sfxOn);
                  onResetDays();
                }}
                aria-label="Reset 30-day grid"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-surface-2 text-slate-600 hover:border-rose-500/60 hover:text-rose-600 dark:border-white/12 dark:text-neutral-300"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* 4 Live Readout Cells */}
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                Current Streak
              </p>
              <p className="mt-1 flex items-center gap-1.5 font-display text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
                <Flame className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{result.currentStreak}d</span>
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                Best Streak
              </p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-950 dark:text-white">
                {result.longestStreak}d
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                Hours Reclaimed
              </p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                {result.totalHoursSaved.toFixed(1)}h
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                Money Reclaimed
              </p>
              {privacyOn ? (
                <span className="km-redacted mt-1.5 inline-block text-xs">
                  {displayCurrency} REDACTED
                </span>
              ) : (
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {formatMoney(result.totalMoneySaved, displayCurrency, { decimals: 0 })}
                </p>
              )}
            </div>
          </div>

          {/* 30-Day Progress Bar */}
          <div className="mt-5">
            <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
              <span>Challenge Progress</span>
              <span className="tabular-nums">
                {Math.round((result.completedDaysCount / 30) * 100)}%
              </span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-surface-2">
              <div
                className="h-full bg-emerald-500 transition-[width] duration-200"
                style={{ width: `${Math.min(100, (result.completedDaysCount / 30) * 100)}%` }}
              />
            </div>
          </div>

          {/* 6x5 Grid of Day Cells */}
          <div
            role="group"
            aria-label="30-day check-in grid"
            className="mt-6 grid grid-cols-5 gap-2.5 sm:grid-cols-6"
          >
            {DAYS.map((day) => {
              const checked = checkedSet.has(day);
              return (
                <button
                  key={day}
                  type="button"
                  aria-pressed={checked}
                  aria-label={`Day ${day}${checked ? ' completed' : ''}`}
                  onClick={() => toggleDay(day)}
                  className={`flex h-14 flex-col items-center justify-center rounded-xl border font-mono transition-colors ${
                    checked
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:border-emerald-400 dark:text-emerald-300'
                      : 'border-slate-200/90 bg-surface-2 text-slate-600 hover:border-brand hover:text-slate-950 dark:border-white/10 dark:text-neutral-400 dark:hover:text-white'
                  }`}
                >
                  <span className="text-[10px] uppercase opacity-75">Day</span>
                  <span className="flex items-center gap-1 text-sm font-bold tabular-nums">
                    {checked && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                    {String(day).padStart(2, '0')}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="no-print mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-4 dark:border-white/10">
          <p className="font-mono text-[11px] text-slate-500 dark:text-neutral-400">
            Tap any day cell to log progress. Included in Ledger JSON backups.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playSynthCue('click', sfxOn);
                window.print();
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-surface-2 px-3.5 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-900 hover:border-brand dark:border-white/15 dark:text-white"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Print Sheet</span>
            </button>
            {onOpenExport && (
              <button
                type="button"
                onClick={() => {
                  playSynthCue('click', sfxOn);
                  onOpenExport();
                }}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-brand px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-brand-fg hover:bg-brand-hover"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Export Reclaim PNG</span>
              </button>
            )}
          </div>
        </div>
      </div>
      </div>
      <FreedomRunwayCard
        monthlyFreedCash={result.projected30DayMoney + pausedMonthlySubs}
        defaultMonthlyExpenses={Math.max(100, Math.round(wage.salary * 0.65))}
        displayCurrency={displayCurrency}
        privacyOn={privacyOn}
      />
    </div>
  );
}
