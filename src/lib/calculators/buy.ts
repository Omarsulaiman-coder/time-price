import type { BuyInputs, BuyResult, VerdictTone } from './types.ts';

export function calculateBuyCheck(
  inputs: BuyInputs,
  importedTrueWage: number,
  netMonthlySalary: number,
  phoneDailyHours: number,
  tone: VerdictTone,
): BuyResult {
  const price = Math.max(0, Number.isFinite(inputs.price) ? inputs.price : 0);
  const expectedUses = Math.max(1, Number.isFinite(inputs.expectedUses) ? Math.round(inputs.expectedUses) : 1);
  const rawRate = inputs.importWageFromModule01 ? importedTrueWage : inputs.customHourlyRate;
  const effectiveHourlyRate = Math.max(0, Number.isFinite(rawRate) ? rawRate : 0);

  const realWorkingHours = effectiveHourlyRate > 0 ? price / effectiveHourlyRate : 0;
  const workdays8h = realWorkingHours / 8;
  const fullDays24h = realWorkingHours / 24;
  const pctOfMonthlyNet = netMonthlySalary > 0 ? (price / netMonthlySalary) * 100 : 0;
  const costPerUse = price / expectedUses;
  const safeScrollHrs = Math.max(0, Number.isFinite(phoneDailyHours) ? phoneDailyHours : 0);
  const scrollDaysEquivalent = safeScrollHrs > 0 ? realWorkingHours / safeScrollHrs : 0;

  let severity: BuyResult['severity'] = 'low';
  let verdictTitle = tone === 'SPICY' ? 'Pocket Change' : 'Light Work Cost';
  let verdictDetail =
    tone === 'SPICY'
      ? 'Easily absorbed without denting your week.'
      : `Costs roughly ${realWorkingHours.toFixed(1)} effective working hours.`;

  if (effectiveHourlyRate <= 0) {
    severity = 'low';
    verdictTitle = 'Set Hourly Rate';
    verdictDetail = 'Calibrate Module 01 or enter a custom hourly rate to measure work hours.';
  } else if (realWorkingHours >= 40) {
    severity = 'extreme';
    verdictTitle = tone === 'SPICY' ? 'Full Work-Week Ransom' : 'Major Life Trade';
    verdictDetail =
      tone === 'SPICY'
        ? `That is ${workdays8h.toFixed(1)} full 8-hour shifts traded for one purchase. Wait 30 days.`
        : `Requires ${workdays8h.toFixed(1)} full 8-hour workdays (${pctOfMonthlyNet.toFixed(0)}% of net monthly pay).`;
  } else if (realWorkingHours >= 16) {
    severity = 'high';
    verdictTitle = tone === 'SPICY' ? 'Heavy Shift Sacrifice' : 'Significant Commitment';
    verdictDetail =
      tone === 'SPICY'
        ? `Multiple full workdays vanish for this checkout. Make sure you'll still care in 90 days.`
        : `Takes ${workdays8h.toFixed(1)} workdays to fund at your current true hourly wage.`;
  } else if (realWorkingHours >= 4) {
    severity = 'moderate';
    verdictTitle = tone === 'SPICY' ? 'Sleep On It (48h)' : 'Pause & Compare';
    verdictDetail =
      tone === 'SPICY'
        ? `Half a workday or more on the line. Give it 48 hours before tapping Buy.`
        : `Equals ${realWorkingHours.toFixed(1)} effective work hours (~${pctOfMonthlyNet.toFixed(1)}% of monthly net).`;
  }

  return {
    effectiveHourlyRate,
    realWorkingHours,
    workdays8h,
    fullDays24h,
    pctOfMonthlyNet,
    costPerUse,
    scrollDaysEquivalent,
    verdictTitle,
    verdictDetail,
    severity,
  };
}
