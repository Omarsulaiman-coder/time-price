import React from 'react';
import { Clock, Target, Wallet } from 'lucide-react';
import { formatMoney, scrubDecimalInput } from '../lib/calculators/format.ts';
import type { FreedomGoals } from '../lib/calculators/types.ts';

interface FreedomGoalBarProps {
  goals: FreedomGoals;
  projectedMonthlyFreeHours: number;
  activeMonthlySubs: number;
  displayCurrency: string;
  privacyOn: boolean;
  editable?: boolean;
  onChange?: (patch: Partial<FreedomGoals>) => void;
}

export function FreedomGoalBar({
  goals,
  projectedMonthlyFreeHours,
  activeMonthlySubs,
  displayCurrency,
  privacyOn,
  editable = false,
  onChange,
}: FreedomGoalBarProps) {
  const safeHoursGoal = Math.max(1, goals.monthlyFreeHoursGoal);
  const hoursPct = Math.min(100, Math.round((projectedMonthlyFreeHours / safeHoursGoal) * 100));
  const hoursMet = projectedMonthlyFreeHours >= safeHoursGoal;

  const safeBudget = Math.max(0, goals.monthlySubsBudget);
  const budgetPct =
    safeBudget > 0 ? Math.min(100, Math.round((activeMonthlySubs / safeBudget) * 100)) : 100;
  const overBudget = activeMonthlySubs > safeBudget;

  return (
    <section
      aria-label="Monthly freedom goals"
      className="rounded-2xl border border-slate-200/80 bg-surface p-5 sm:p-6 dark:border-white/10"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3.5 dark:border-white/10">
        <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-brand">
          <Target className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Freedom Goals // Monthly Targets</span>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
          Synced Across 01 Wage · 07 Subs · 08 Reclaim
        </span>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* Goal 1: Monthly Reclaimed Free Hours */}
        <div className="rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-800 dark:text-neutral-200">
              <Clock className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
              <span>Reclaimed Free Hours / Mo</span>
            </span>
            <span
              className={`font-mono text-xs font-bold tabular-nums ${
                hoursMet
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-700 dark:text-neutral-300'
              }`}
            >
              {projectedMonthlyFreeHours.toFixed(1)} / {safeHoursGoal} hrs ({hoursPct}%)
            </span>
          </div>

          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-surface">
            <div
              className={`h-full transition-[width] duration-200 ${
                hoursMet ? 'bg-emerald-500' : 'bg-brand'
              }`}
              style={{ width: `${hoursPct}%` }}
            />
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] text-slate-500 dark:text-neutral-400">
              {hoursMet
                ? 'Target pace achieved'
                : `${(safeHoursGoal - projectedMonthlyFreeHours).toFixed(1)} hrs short of monthly target`}
            </span>
            {editable && onChange && (
              <label className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase text-slate-500 dark:text-neutral-400">
                <span>Goal</span>
                <input
                  type="number"
                  min={1}
                  max={500}
                  aria-label="Monthly free hours goal"
                  value={goals.monthlyFreeHoursGoal}
                  onWheel={(e) => e.currentTarget.blur()}
                  onChange={(e) =>
                    onChange({
                      monthlyFreeHoursGoal: Math.max(
                        1,
                        Math.min(500, Math.round(Number(e.target.value) || 1)),
                      ),
                    })
                  }
                  className="h-7 w-16 rounded border border-slate-300 bg-surface px-1.5 text-center font-mono text-[11px] font-bold tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/15 dark:text-white"
                />
                <span>hrs</span>
              </label>
            )}
          </div>
        </div>

        {/* Goal 2: Monthly Subscriptions Budget */}
        <div className="rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-800 dark:text-neutral-200">
              <Wallet className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
              <span>Monthly Subs Cap</span>
            </span>
            {privacyOn ? (
              <span className="km-redacted text-[11px]">{displayCurrency} REDACTED</span>
            ) : (
              <span
                className={`font-mono text-xs font-bold tabular-nums ${
                  overBudget
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {formatMoney(activeMonthlySubs, displayCurrency, { decimals: 0 })} /{' '}
                {formatMoney(safeBudget, displayCurrency, { decimals: 0 })}
              </span>
            )}
          </div>

          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-surface">
            <div
              className={`h-full transition-[width] duration-200 ${
                overBudget ? 'bg-rose-500' : 'bg-emerald-500'
              }`}
              style={{ width: `${budgetPct}%` }}
            />
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] text-slate-500 dark:text-neutral-400">
              {privacyOn
                ? 'Cap status redacted while Privacy is ON'
                : overBudget
                  ? `${formatMoney(activeMonthlySubs - safeBudget, displayCurrency, { decimals: 0 })} over cap`
                  : `${formatMoney(safeBudget - activeMonthlySubs, displayCurrency, { decimals: 0 })} headroom left`}
            </span>
            {editable && onChange && !privacyOn && (
              <label className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase text-slate-500 dark:text-neutral-400">
                <span>Cap ({displayCurrency})</span>
                <input
                  type="text"
                  inputMode="decimal"
                  aria-label="Monthly subscriptions budget cap"
                  value={String(goals.monthlySubsBudget)}
                  onChange={(e) =>
                    onChange({ monthlySubsBudget: scrubDecimalInput(e.target.value) })
                  }
                  className="h-7 w-20 rounded border border-slate-300 bg-surface px-1.5 text-center font-mono text-[11px] font-bold tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/15 dark:text-white"
                />
              </label>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
