import type {
  SubscriptionCategory,
  SubscriptionsInputs,
  SubscriptionsResult,
  VerdictTone,
} from './types.ts';

export const SUBSCRIPTION_CATEGORIES: SubscriptionCategory[] = [
  'Streaming',
  'Apps',
  'Fitness',
  'Food',
  'Other',
];

export function calculateSubscriptions(
  inputs: SubscriptionsInputs,
  importedTrueWage: number,
  tone: VerdictTone,
): SubscriptionsResult {
  let activeCount = 0;
  let pausedCount = 0;
  let activeMonthly = 0;
  let pausedMonthly = 0;

  const catMap = new Map<SubscriptionCategory, number>();
  for (const cat of SUBSCRIPTION_CATEGORIES) {
    catMap.set(cat, 0);
  }

  for (const item of inputs.items) {
    const amt = Math.max(0, Number.isFinite(item.amount) ? item.amount : 0);
    const monthly = item.cycle === 'yearly' ? amt / 12 : amt;
    if (item.active) {
      activeCount += 1;
      activeMonthly += monthly;
      catMap.set(item.category, (catMap.get(item.category) ?? 0) + monthly);
    } else {
      pausedCount += 1;
      pausedMonthly += monthly;
    }
  }

  const annualCost = activeMonthly * 12;
  const pausedAnnualSavings = pausedMonthly * 12;
  const tenYearSimpleCost = activeMonthly * 120;

  // Monthly compounding future value of an ordinary annuity over 120 months
  const annualRate = Math.max(0, Math.min(30, Number.isFinite(inputs.annualReturnPct) ? inputs.annualReturnPct : 7)) / 100;
  const monthlyRate = annualRate / 12;
  const tenYearCompoundedCost =
    monthlyRate > 0
      ? activeMonthly * ((Math.pow(1 + monthlyRate, 120) - 1) / monthlyRate)
      : tenYearSimpleCost;

  const rawRate = inputs.importWageFromModule01 ? importedTrueWage : inputs.customHourlyRate;
  const effectiveHourlyRate = Math.max(0, Number.isFinite(rawRate) ? rawRate : 0);
  const workHoursPerYear = effectiveHourlyRate > 0 ? annualCost / effectiveHourlyRate : 0;
  const workdays8hPerYear = workHoursPerYear / 8;

  const categoryTotals = SUBSCRIPTION_CATEGORIES.map((category) => {
    const monthly = catMap.get(category) ?? 0;
    return {
      category,
      monthly,
      sharePct: activeMonthly > 0 ? (monthly / activeMonthly) * 100 : 0,
    };
  }).filter((row) => row.monthly > 0);

  let verdictTitle = tone === 'SPICY' ? 'Lean Recurring Stack' : 'Low Recurring Load';
  let verdictDetail =
    pausedAnnualSavings > 0
      ? `Pausing ${pausedCount} item${pausedCount === 1 ? '' : 's'} already cuts ${Math.round(pausedMonthly)}/mo in recurring drag.`
      : 'Your recurring commitments stay compact relative to annual work hours.';

  if (workdays8hPerYear >= 10) {
    verdictTitle = tone === 'SPICY' ? 'Silent Payroll Parasite' : 'Heavy Recurring Bleed';
    verdictDetail =
      tone === 'SPICY'
        ? `Over ${workdays8hPerYear.toFixed(1)} full workdays every year go straight to auto-renewals before you even touch your money.`
        : `${workHoursPerYear.toFixed(0)} effective work hours/year fund your active subscriptions.`;
  } else if (workdays8hPerYear >= 4) {
    verdictTitle = tone === 'SPICY' ? 'Quiet Auto-Pay Creep' : 'Moderate Recurring Drag';
    verdictDetail = `Equals ${workdays8hPerYear.toFixed(1)} full 8-hour shifts per year—toggle items off below to simulate instant savings.`;
  }

  return {
    activeCount,
    pausedCount,
    activeMonthly,
    pausedMonthly,
    annualCost,
    pausedAnnualSavings,
    tenYearSimpleCost,
    tenYearCompoundedCost,
    effectiveHourlyRate,
    workHoursPerYear,
    workdays8hPerYear,
    categoryTotals,
    verdictTitle,
    verdictDetail,
  };
}
