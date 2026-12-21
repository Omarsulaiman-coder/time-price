import { CURRENCY_META } from './format.ts';
import type { CurrencyCode, PayPeriod, VerdictTone, WageInputs, WageResult } from './types.ts';

const WEEKS_PER_MONTH = 4.33;

export const PAY_PERIOD_LABELS: Record<PayPeriod, string> = {
  MONTHLY: 'Monthly',
  ANNUAL: 'Annual',
  BIWEEKLY: 'Bi-weekly',
  HOURLY: 'Hourly',
};

export function convertPayToMonthly(
  amount: number,
  period: PayPeriod,
  contractedHoursPerWeek: number,
): number {
  const safe = Math.max(0, Number.isFinite(amount) ? amount : 0);
  const hours = Math.max(0, Number.isFinite(contractedHoursPerWeek) ? contractedHoursPerWeek : 40);
  if (period === 'ANNUAL') return safe / 12;
  if (period === 'BIWEEKLY') return (safe * 26) / 12;
  if (period === 'HOURLY') return safe * (hours > 0 ? hours : 40) * WEEKS_PER_MONTH;
  return safe;
}

export function convertMonthlyToPay(
  monthly: number,
  period: PayPeriod,
  contractedHoursPerWeek: number,
): number {
  const safe = Math.max(0, Number.isFinite(monthly) ? monthly : 0);
  const hours = Math.max(0, Number.isFinite(contractedHoursPerWeek) ? contractedHoursPerWeek : 40);
  if (period === 'ANNUAL') return safe * 12;
  if (period === 'BIWEEKLY') return (safe * 12) / 26;
  if (period === 'HOURLY') return safe / ((hours > 0 ? hours : 40) * WEEKS_PER_MONTH);
  return safe;
}

export function calculateTrueHourlyWage(
  inputs: WageInputs,
  currency: CurrencyCode,
  tone: VerdictTone,
): WageResult {
  const salary = Math.max(0, Number.isFinite(inputs.salary) ? inputs.salary : 0);
  const commuteCost = Math.max(0, Number.isFinite(inputs.commuteCost) ? inputs.commuteCost : 0);
  const contractedHours = Math.max(0, Number.isFinite(inputs.contractedHours) ? inputs.contractedHours : 0);
  const unpaidOvertime = Math.max(0, Number.isFinite(inputs.unpaidOvertime) ? inputs.unpaidOvertime : 0);
  const workingDays = Math.max(0, Math.min(7, Number.isFinite(inputs.workingDays) ? inputs.workingDays : 0));
  const commuteMinutes = Math.max(0, Number.isFinite(inputs.commuteMinutes) ? inputs.commuteMinutes : 0);
  const stressLevel = Math.max(1, Math.min(10, Math.round(inputs.stressLevel || 1)));

  const weeklyCommuteHours = (commuteMinutes * workingDays) / 60;
  const monthlyPaidHours = contractedHours * WEEKS_PER_MONTH;

  const nominalHourly = contractedHours > 0 ? salary / monthlyPaidHours : 0;

  const totalWeeklyHours = contractedHours + unpaidOvertime + weeklyCommuteHours;
  const monthlyTotalHours = totalWeeklyHours * WEEKS_PER_MONTH;
  const netMonthlyTakeHome = Math.max(0, salary - commuteCost);
  const commuteExceedsSalary = salary > 0 ? commuteCost >= salary : commuteCost > 0;
  const zeroHoursGuard = contractedHours <= 0 || totalWeeklyHours <= 0;

  const trueHourly = totalWeeklyHours > 0 ? netMonthlyTakeHome / monthlyTotalHours : 0;

  const effectivePayDropPct =
    nominalHourly > 0 ? Math.max(0, ((nominalHourly - trueHourly) / nominalHourly) * 100) : 0;
  const keptRatePct = nominalHourly > 0 ? Math.max(0, 100 - effectivePayDropPct) : 0;
  const erosionPct = nominalHourly > 0 ? Math.min(100, effectivePayDropPct) : 0;

  const annualCommuteDays = (weeklyCommuteHours * 52) / 24;
  const annualUnpaidOvertimeHours = unpaidOvertime * 52;

  // What-If Reclaim projection
  const cutOt = Math.min(unpaidOvertime, Math.max(0, inputs.whatIfCutOtHours || 0));
  const trimCommute = Math.min(commuteMinutes, Math.max(0, inputs.whatIfTrimCommuteMins || 0));
  const whatIfWeeklyCommute = ((commuteMinutes - trimCommute) * workingDays) / 60;
  const whatIfTotalWeeklyHours = contractedHours + (unpaidOvertime - cutOt) + whatIfWeeklyCommute;
  const whatIfTrueHourly =
    whatIfTotalWeeklyHours > 0 ? netMonthlyTakeHome / (whatIfTotalWeeklyHours * WEEKS_PER_MONTH) : 0;
  const whatIfGainPerHour = Math.max(0, whatIfTrueHourly - trueHourly);
  const whatIfReclaimedHoursPerYear = Math.max(0, (totalWeeklyHours - whatIfTotalWeeklyHours) * 52);

  // Price-to-Life-Hours benchmark (auto-scaled per currency)
  const meta = CURRENCY_META[currency];
  const priceItems = [
    { label: 'Specialty Coffee', price: meta.coffeePrice },
    { label: 'Weekend Flight', price: meta.flightPrice },
    { label: 'Flagship Phone', price: meta.phonePrice },
  ].map((item) => ({
    label: item.label,
    price: item.price,
    hoursNeeded: trueHourly > 0 ? item.price / trueHourly : 0,
  }));

  // Diagnostic Verdict
  let verdictTitle = 'Nominal Parity';
  let verdictDetail = 'Minimal pay erosion outside contracted hours.';

  if (zeroHoursGuard) {
    verdictTitle = 'Zero-Hour Guard';
    verdictDetail = 'Enter positive weekly contracted hours to calibrate your wage rate.';
  } else if (commuteExceedsSalary) {
    verdictTitle = 'Net-Zero Clamp';
    verdictDetail = 'Monthly commute expenses exceed take-home pay; true hourly rate is clamped to zero.';
  } else if (effectivePayDropPct >= 35 || stressLevel >= 8) {
    verdictTitle = tone === 'SPICY' ? 'Silent Overtime Subsidy' : 'High Rate Erosion';
    verdictDetail =
      tone === 'SPICY'
        ? `You are gifting ${effectivePayDropPct.toFixed(1)}% of your nominal rate back in unbilled commute & stress tax.`
        : `Unpaid overtime and transit trim ${effectivePayDropPct.toFixed(1)}% from your nominal rate.`;
  } else if (effectivePayDropPct >= 18) {
    verdictTitle = tone === 'SPICY' ? 'Quiet Margin Leak' : 'Moderate Rate Drag';
    verdictDetail =
      tone === 'SPICY'
        ? `${annualCommuteDays.toFixed(1)} full 24h days a year disappear just getting to your desk.`
        : `${annualCommuteDays.toFixed(1)} full 24h days/year are allocated to transit.`;
  } else {
    verdictTitle = tone === 'SPICY' ? 'Tight Compensation Hygiene' : 'Low Rate Erosion';
    verdictDetail =
      tone === 'SPICY'
        ? `You retain ${keptRatePct.toFixed(1)}% of your headline rate—rare discipline.`
        : `You retain ${keptRatePct.toFixed(1)}% of your contracted hourly rate.`;
  }

  return {
    weeklyCommuteHours,
    monthlyPaidHours,
    totalWeeklyHours,
    monthlyTotalHours,
    nominalHourly,
    trueHourly,
    effectivePayDropPct,
    keptRatePct,
    erosionPct,
    annualCommuteDays,
    annualUnpaidOvertimeHours,
    commuteExceedsSalary,
    zeroHoursGuard,
    whatIfTrueHourly,
    whatIfGainPerHour,
    whatIfReclaimedHoursPerYear,
    priceToLifeHours: priceItems,
    verdictTitle,
    verdictDetail,
  };
}
