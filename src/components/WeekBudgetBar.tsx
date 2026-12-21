import React, { useState } from 'react';
import { Clock } from 'lucide-react';
import { calculateWeekBudget } from '../lib/calculators/weekBudget.ts';
import type { PhoneResult, ReclaimResult, WageInputs, WageResult } from '../lib/calculators/types.ts';

interface WeekBudgetBarProps {
  wage: WageInputs;
  wageResult: WageResult;
  phoneResult: PhoneResult;
  reclaimResult?: ReclaimResult;
  compact?: boolean;
}

const SLICE_COLORS: Record<string, { bar: string; dot: string; text: string }> = {
  sleep: {
    bar: 'bg-slate-400 dark:bg-slate-600',
    dot: 'bg-slate-400 dark:bg-slate-500',
    text: 'text-slate-600 dark:text-neutral-300',
  },
  paidWork: {
    bar: 'bg-sky-500',
    dot: 'bg-sky-500',
    text: 'text-sky-600 dark:text-sky-400',
  },
  hiddenWork: {
    bar: 'bg-amber-500',
    dot: 'bg-amber-500',
    text: 'text-amber-600 dark:text-amber-400',
  },
  screenTime: {
    bar: 'bg-rose-500',
    dot: 'bg-rose-500',
    text: 'text-rose-600 dark:text-rose-400',
  },
  freeTime: {
    bar: 'bg-emerald-500',
    dot: 'bg-emerald-500',
    text: 'text-emerald-600 dark:text-emerald-400',
  },
};

const SLEEP_OPTIONS = [6, 7, 7.5, 8, 9];

export function WeekBudgetBar({
  wage,
  wageResult,
  phoneResult,
  reclaimResult,
  compact = false,
}: WeekBudgetBarProps) {
  const [sleepHoursPerNight, setSleepHoursPerNight] = useState<number>(8);

  const budget = calculateWeekBudget({
    wage,
    wageResult,
    phoneResult,
    reclaimResult,
    sleepHoursPerNight,
  });

  return (
    <section
      aria-label="168-hour weekly time budget"
      className={`rounded-2xl border border-slate-200/80 bg-surface dark:border-white/10 ${
        compact ? 'p-4 sm:p-5' : 'p-5 sm:p-6'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-brand" aria-hidden="true" />
          <div>
            <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-slate-950 dark:text-white">
              168-Hour Weekly Time Budget
            </h3>
            <p className="font-mono text-[10px] text-slate-500 dark:text-neutral-400">
              {budget.overflowHours > 0
                ? `Overcommitted by ${budget.overflowHours.toFixed(1)} hrs/wk — zero unscheduled buffer.`
                : `${budget.freeHours.toFixed(1)} hrs/wk truly unscheduled (${((budget.freeHours / 168) * 100).toFixed(1)}% of your week)`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
            Sleep/night:
          </span>
          <div className="inline-flex rounded-lg border border-slate-200 bg-surface-2 p-0.5 dark:border-white/12">
            {SLEEP_OPTIONS.map((hrs) => {
              const active = sleepHoursPerNight === hrs;
              return (
                <button
                  key={hrs}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSleepHoursPerNight(hrs)}
                  className={`rounded-md px-2 py-1 font-mono text-[10px] font-semibold tabular-nums transition-colors ${
                    active
                      ? 'bg-brand text-brand-fg'
                      : 'text-slate-600 hover:text-slate-950 dark:text-neutral-400 dark:hover:text-white'
                  }`}
                >
                  {hrs}h
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Stacked Proportional 168h Bar */}
      <div
        role="img"
        aria-label={`Weekly breakdown of 168 hours: ${budget.slices
          .map((s) => `${s.label} ${s.hours.toFixed(1)} hours`)
          .join(', ')}`}
        className="mt-4 flex h-5 w-full overflow-hidden rounded-lg bg-surface-2 ring-1 ring-inset ring-slate-200/80 dark:ring-white/10"
      >
        {budget.slices.map((slice) => {
          const style = SLICE_COLORS[slice.id];
          if (slice.hours <= 0) return null;
          return (
            <div
              key={slice.id}
              title={`${slice.label}: ${slice.hours.toFixed(1)} hrs/wk (${slice.pct.toFixed(1)}%)`}
              className={`${style.bar} h-full transition-all duration-300 first:rounded-l-lg last:rounded-r-lg`}
              style={{ width: `${slice.pct}%` }}
            />
          );
        })}
      </div>

      {/* Open Hairline Legend Columns (zero nested card-in-card borders) */}
      <div className="mt-4 grid grid-cols-2 gap-x-5 gap-y-3 border-t border-slate-200/80 pt-4 sm:grid-cols-3 lg:grid-cols-5 dark:border-white/10">
        {budget.slices.map((slice) => {
          const style = SLICE_COLORS[slice.id];
          return (
            <div key={slice.id} className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className={`h-2 w-2 shrink-0 rounded-sm ${style.dot}`} aria-hidden="true" />
                <span className="truncate font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                  {slice.label}
                </span>
              </div>
              <p className={`mt-1.5 font-display text-xl font-bold tabular-nums leading-none ${style.text}`}>
                {slice.hours.toFixed(1)}h
                <span className="ml-1.5 font-mono text-[10px] font-normal text-slate-500 dark:text-neutral-400">
                  {slice.pct.toFixed(0)}%
                </span>
              </p>
            </div>
          );
        })}
      </div>

      {budget.reclaimableHoursPerWeek > 0 && (
        <p className="mt-3 border-t border-slate-200/70 pt-2.5 font-mono text-[10px] text-emerald-600 dark:border-white/10 dark:text-emerald-400">
          Your active 08 Reclaim Plan targets +{budget.reclaimableHoursPerWeek.toFixed(1)} free hrs/wk ({(budget.reclaimableHoursPerWeek * 4.33).toFixed(1)} hrs/mo).
        </p>
      )}
    </section>
  );
}
