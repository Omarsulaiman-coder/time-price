import React from 'react';
import { Download, EyeOff } from 'lucide-react';
import { formatMoney } from '../lib/calculators/format.ts';
import type {
  BuyResult,
  CurrencyCode,
  JobCompareResult,
  ModuleId,
  PhoneResult,
  ReceiptResult,
  ReclaimResult,
  SubscriptionsResult,
  WageResult,
} from '../lib/calculators/types.ts';

interface MobileBottomBarProps {
  activeModule: ModuleId;
  currency: CurrencyCode | string;
  privacyOn: boolean;
  wageResult: WageResult;
  phoneResult: PhoneResult;
  receiptResult: ReceiptResult;
  buyResult?: BuyResult;
  compareResult?: JobCompareResult;
  subsResult?: SubscriptionsResult;
  reclaimResult?: ReclaimResult;
  completedCount?: number;
  onTogglePrivacy: () => void;
  onOpenExport: () => void;
}

export function MobileBottomBar({
  activeModule,
  currency,
  privacyOn,
  wageResult,
  phoneResult,
  receiptResult,
  buyResult,
  compareResult,
  subsResult,
  reclaimResult,
  completedCount,
  onTogglePrivacy,
  onOpenExport,
}: MobileBottomBarProps) {
  let summaryLabel = 'True Rate';
  let summaryValue = privacyOn
    ? `${currency} REDACTED`
    : formatMoney(wageResult.trueHourly, currency, { decimals: 2 });

  if (activeModule === 'phone') {
    summaryLabel = 'Horizon Loss';
    summaryValue = `${phoneResult.projectedYearsLost.toFixed(1)} yrs`;
  } else if (activeModule === 'receipt') {
    summaryLabel = 'Time Value';
    summaryValue = privacyOn
      ? `${currency} REDACTED`
      : formatMoney(receiptResult.potentialTimeValueAnnual, currency, { decimals: 0 });
  } else if (activeModule === 'buy' && buyResult) {
    summaryLabel = 'Work Hours';
    summaryValue = `${buyResult.realWorkingHours.toFixed(1)} hrs`;
  } else if (activeModule === 'compare' && compareResult) {
    summaryLabel = 'Best Offer';
    summaryValue =
      compareResult.winner === 'TIE'
        ? 'Tie'
        : `Option ${compareResult.winner}`;
  } else if (activeModule === 'subs' && subsResult) {
    summaryLabel = 'Subs / Yr';
    summaryValue = privacyOn
      ? `${currency} REDACTED`
      : formatMoney(subsResult.annualCost, currency, { decimals: 0 });
  } else if (activeModule === 'reclaim') {
    summaryLabel = 'Reclaim Plan';
    summaryValue = reclaimResult
      ? `${reclaimResult.completedDaysCount}/30 · ${reclaimResult.currentStreak}d streak`
      : '0/30 · 0d streak';
  } else if (activeModule === 'ledger') {
    summaryLabel = 'Device Ledger';
    summaryValue = `${completedCount ?? 0}/7 calibrated`;
  }

  return (
    <div className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/80 bg-canvas/95 px-3 py-2 backdrop-blur-md md:hidden dark:border-white/12">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400">
            {summaryLabel}
          </p>
          <p
            className={`truncate font-mono text-sm font-bold tabular-nums ${
              privacyOn && (activeModule === 'wage' || activeModule === 'receipt' || activeModule === 'subs')
                ? 'text-amber-500'
                : activeModule === 'phone' || activeModule === 'subs'
                  ? 'text-rose-500'
                  : 'text-emerald-500'
            }`}
          >
            {summaryValue}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onTogglePrivacy}
            aria-pressed={privacyOn}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-2 font-mono text-[10px] font-bold uppercase ${
              privacyOn
                ? 'border-amber-500/60 bg-amber-500/15 text-amber-500'
                : 'border-slate-200 bg-surface text-slate-900 dark:border-white/15 dark:text-white'
            }`}
          >
            <EyeOff className="h-3 w-3" aria-hidden="true" />
            <span>{privacyOn ? 'Masked' : 'Privacy'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenExport}
            className="inline-flex items-center gap-1 rounded-lg bg-brand px-3 py-2 font-mono text-[10px] font-bold uppercase text-brand-fg"
          >
            <Download className="h-3 w-3" aria-hidden="true" />
            <span>Export</span>
          </button>
        </div>
      </div>
    </div>
  );
}
