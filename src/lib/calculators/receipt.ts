import { parseTimeToMinutes } from './format.ts';
import type { ReceiptInputs, ReceiptResult, VerdictTone } from './types.ts';

export const SCROLL_LEAKS = [
  'Bedtime Doomscroll',
  'Short-Video Algorithmic Loop',
  'Morning Bed-Lock Feeds',
  'Wait-Line Micro-Checks',
  'Breaking News Refresh',
] as const;

const BURJ_KHALIFA_METERS = 828;
const AVG_HOURS_PER_BOOK = 6.5;

export function calculateDoomscrollReceipt(
  inputs: ReceiptInputs,
  importedTrueHourlyWage: number,
  tone: VerdictTone,
): ReceiptResult {
  const dailyMinutes = parseTimeToMinutes(inputs.dailyTime);
  const dailyHours = dailyMinutes / 60;
  const annualHours = dailyHours * 365;
  const annualFullDays24h = annualHours / 24;

  const effectiveHourlyRate = inputs.importWageFromModule01
    ? Math.max(0, Number.isFinite(importedTrueHourlyWage) ? importedTrueHourlyWage : 0)
    : Math.max(0, Number.isFinite(inputs.hourlyRate) ? inputs.hourlyRate : 0);

  const potentialTimeValueAnnual = annualHours * effectiveHourlyRate;

  const thumbMetersPerHour = Math.max(
    0,
    Number.isFinite(inputs.thumbMetersPerHour) ? inputs.thumbMetersPerHour : 90,
  );
  const thumbMetersAnnual = inputs.enableThumbDistance ? annualHours * thumbMetersPerHour : 0;
  const thumbKmAnnual = thumbMetersAnnual / 1000;
  const thumbMilesAnnual = thumbKmAnnual * 0.621371;

  const booksEquivalent = Math.round(annualHours / AVG_HOURS_PER_BOOK);
  const burjKhalifaMultiples = thumbMetersAnnual / BURJ_KHALIFA_METERS;

  let verdictTitle = 'MODERATE SCROLL TAX';
  let verdictDetail = '';

  if (annualFullDays24h >= 40) {
    verdictTitle = tone === 'SPICY' ? 'FULL-TIME SWIPE SHIFT' : 'HIGH HABIT VOLUME';
    verdictDetail =
      tone === 'SPICY'
        ? `${annualFullDays24h.toFixed(1)} full 24h days a year scrolling—longer than most annual vacations.`
        : `${Math.round(annualHours)} annual hours (${annualFullDays24h.toFixed(1)} full 24h days) on ${inputs.primaryLeak}.`;
  } else if (annualFullDays24h >= 18) {
    verdictTitle = tone === 'SPICY' ? 'UNBILLED FEED DRIFT' : 'ELEVATED HABIT VOLUME';
    verdictDetail =
      tone === 'SPICY'
        ? `Enough unbilled focus hours to finish ${booksEquivalent} full-length books every year.`
        : `${Math.round(annualHours)} annual hours equivalent to ~${booksEquivalent} books.`;
  } else {
    verdictTitle = tone === 'SPICY' ? 'LOW NOISE FLOOR' : 'CONTAINED HABIT VOLUME';
    verdictDetail =
      tone === 'SPICY'
        ? `Quiet feed footprint at ${annualFullDays24h.toFixed(1)} full 24h days/year.`
        : `${Math.round(annualHours)} annual non-work scroll hours recorded.`;
  }

  return {
    dailyHours,
    dailyMinutes,
    annualHours,
    annualFullDays24h,
    effectiveHourlyRate,
    potentialTimeValueAnnual,
    thumbMetersAnnual,
    thumbKmAnnual,
    thumbMilesAnnual,
    booksEquivalent,
    burjKhalifaMultiples,
    verdictTitle,
    verdictDetail,
  };
}
