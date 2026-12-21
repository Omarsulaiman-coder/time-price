import { formatDistance, formatMoney } from './format.ts';
import type { ExportModuleKey } from '../pngExporter.ts';
import type {
  BuyResult,
  DistanceUnit,
  JobCompareResult,
  KeepMovingState,
  PhoneResult,
  ReceiptResult,
  ReclaimResult,
  SubscriptionsResult,
  WageResult,
} from './types.ts';

export interface ShareTextParams {
  module: ExportModuleKey;
  currency: string;
  unit: DistanceUnit;
  privacyOn: boolean;
  state: KeepMovingState;
  wageResult: WageResult;
  phoneResult: PhoneResult;
  receiptResult: ReceiptResult;
  buyResult?: BuyResult;
  compareResult?: JobCompareResult;
  subsResult?: SubscriptionsResult;
  reclaimResult?: ReclaimResult;
}

export function buildPlainTextSummary(params: ShareTextParams): string {
  const {
    module,
    currency,
    unit,
    privacyOn,
    state,
    wageResult,
    phoneResult,
    receiptResult,
    buyResult,
    compareResult,
    subsResult,
    reclaimResult,
  } = params;

  const redacted = `${currency} REDACTED`;
  const money = (v: number, decimals = 0) =>
    privacyOn ? redacted : formatMoney(v, currency, { decimals });

  const footer = '\nGenerated locally on hours.keepmoving.co.in (zero cloud)';

  if (module === 'wage') {
    return [
      'KeepMoving // 01 True Hourly Wage',
      `Nominal rate: ${money(wageResult.nominalHourly, 2)}/hr`,
      `True rate: ${money(wageResult.trueHourly, 2)}/hr (-${wageResult.effectivePayDropPct.toFixed(1)}% pay drop)`,
      `Commute & unpaid OT: ${wageResult.annualCommuteDays.toFixed(1)} transit days/yr, ${Math.round(wageResult.annualUnpaidOvertimeHours)} OT hrs/yr`,
      `Verdict: ${wageResult.verdictTitle}`,
    ].join('\n') + footer;
  }

  if (module === 'phone') {
    const ageLabel = privacyOn ? 'AGE REDACTED' : `Age ${state.phone.age}`;
    return [
      'KeepMoving // 02 Phone Life-Cost',
      `${ageLabel} · ${state.phone.dailyTime}/day (${state.phone.basis} basis)`,
      `Projected total: ${phoneResult.projectedYearsLost.toFixed(1)} yrs (${phoneResult.projectedPctOfHorizon.toFixed(0)}% of horizon)`,
      `Annual pace: ${Math.round(phoneResult.annualHours).toLocaleString('en-US')} hrs/yr (${phoneResult.annualFullDays24h.toFixed(1)} full 24h days)`,
      `Verdict: ${phoneResult.verdictTitle}`,
    ].join('\n') + footer;
  }

  if (module === 'receipt') {
    return [
      'KeepMoving // 03 Doomscroll Receipt',
      `Leak: ${state.receipt.primaryLeak} (${state.receipt.dailyTime}/day)`,
      `Annual time: ${Math.round(receiptResult.annualHours).toLocaleString('en-US')} hrs/yr (${receiptResult.annualFullDays24h.toFixed(1)} full days)`,
      `Potential Time Value: ${money(receiptResult.potentialTimeValueAnnual)}/yr`,
      `Equivalents: ~${receiptResult.booksEquivalent} books${state.receipt.enableThumbDistance ? ` · ${formatDistance(receiptResult.thumbKmAnnual, unit)} scrolled` : ''}`,
    ].join('\n') + footer;
  }

  if (module === 'buy' && buyResult) {
    return [
      'KeepMoving // 05 Should I Buy This?',
      `Item: ${state.buy.itemName || 'Purchase'} (${money(state.buy.price)})`,
      `Real work cost: ${buyResult.realWorkingHours.toFixed(1)} hrs (${buyResult.workdays8h.toFixed(1)} full 8h shifts)`,
      `Share of monthly net pay: ${buyResult.pctOfMonthlyNet.toFixed(1)}%`,
      `Verdict: ${buyResult.verdictTitle}`,
    ].join('\n') + footer;
  }

  if (module === 'compare' && compareResult) {
    return [
      'KeepMoving // 06 Job Offer Comparator',
      `${state.compare.offerA.label}: ${money(compareResult.a.trueHourly, 2)}/hr`,
      `${state.compare.offerB.label}: ${money(compareResult.b.trueHourly, 2)}/hr`,
      `Time difference (B vs A): ${compareResult.annualHoursSavedBoverA >= 0 ? '+' : ''}${Math.round(compareResult.annualHoursSavedBoverA).toLocaleString('en-US')} hrs/yr`,
      `Verdict: ${compareResult.verdictTitle}`,
    ].join('\n') + footer;
  }

  if (module === 'subs' && subsResult) {
    return [
      'KeepMoving // 07 Subscription Bleed',
      `Active subscriptions: ${subsResult.activeCount}`,
      `Annual spend: ${money(subsResult.annualCost)}/yr (${subsResult.workHoursPerYear.toFixed(0)} work hrs/yr)`,
      `10-year compounded cost (${state.subs.annualReturnPct}%): ${money(subsResult.tenYearCompoundedCost)}`,
      `Verdict: ${subsResult.verdictTitle}`,
    ].join('\n') + footer;
  }

  if (module === 'reclaim' && reclaimResult) {
    return [
      'KeepMoving // 08 30-Day Reclaim Plan',
      `Progress: ${reclaimResult.completedDaysCount}/30 days complete (streak: ${reclaimResult.currentStreak}d, best: ${reclaimResult.longestStreak}d)`,
      `Reclaimed so far: ${reclaimResult.totalHoursSaved.toFixed(1)} hrs · ${money(reclaimResult.totalMoneySaved)}`,
      `Projected annual pace: ${Math.round(reclaimResult.projectedAnnualHours)} hrs/yr · ${money(reclaimResult.projectedAnnualMoney)}/yr`,
    ].join('\n') + footer;
  }

  // Combined annual report
  return [
    'KeepMoving // Annual Life & Money Report',
    `01 True Hourly Wage: ${money(wageResult.trueHourly, 2)}/hr (-${wageResult.effectivePayDropPct.toFixed(1)}% drop)`,
    `02 Phone Life-Cost: ${phoneResult.projectedYearsLost.toFixed(1)} yrs (${phoneResult.annualFullDays24h.toFixed(1)}d/yr)`,
    `03 Doomscroll Receipt: ${money(receiptResult.potentialTimeValueAnnual)}/yr (${receiptResult.annualFullDays24h.toFixed(1)}d/yr)`,
    subsResult ? `07 Active Subscriptions: ${money(subsResult.annualCost)}/yr (${subsResult.activeCount} active)` : '',
    reclaimResult ? `08 Reclaim Plan: ${reclaimResult.completedDaysCount}/30 days (${reclaimResult.currentStreak}d streak)` : '',
  ]
    .filter(Boolean)
    .join('\n') + footer;
}
