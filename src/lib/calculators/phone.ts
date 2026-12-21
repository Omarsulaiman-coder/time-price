import { parseTimeToMinutes } from './format.ts';
import type { PhoneInputs, PhoneResult, VerdictTone } from './types.ts';

export const PHONE_DRAINS = [
  'Short-Form Reels / TikTok',
  'X / News Doomscrolling',
  'YouTube Autoplay Rabbitholes',
  'Work Chat After Hours',
  'Mobile Gaming / Feeds',
] as const;

export function calculatePhoneLifeCost(inputs: PhoneInputs, tone: VerdictTone): PhoneResult {
  const age = Math.max(5, Math.min(110, Math.round(Number.isFinite(inputs.age) ? inputs.age : 25)));
  const dailyMinutes = parseTimeToMinutes(inputs.dailyTime);
  const dailyHours = dailyMinutes / 60;

  // Age 80 illustrative comparison endpoint; if age >= 80 switch to labeled 10-year forward projection
  const usingTenYearProjection = age >= 80;
  const horizonEndpointAge = usingTenYearProjection ? age + 10 : 80;
  const horizonYears = usingTenYearProjection ? 10 : Math.max(1, 80 - age);

  const basisHoursPerDay = inputs.basis === '16H' ? 16 : 24;
  const effectiveDailyHours = inputs.basis === '16H' ? Math.min(dailyHours, 16) : dailyHours;

  const annualHours = dailyHours * 365;
  const annualFullDays24h = annualHours / 24;
  const projectedYearsLost = (effectiveDailyHours / basisHoursPerDay) * horizonYears;
  const projectedPctOfHorizon = (effectiveDailyHours / basisHoursPerDay) * 100;

  const activeLossCells = Math.max(0, Math.min(100, Math.round(projectedPctOfHorizon)));

  // What-If Reclaim fader (0-180 mins/day)
  const reclaimMinutes = Math.min(
    dailyMinutes,
    Math.max(0, Math.min(180, Math.round(inputs.whatIfReclaimMins || 0))),
  );
  const postReclaimDailyHours = Math.max(0, (dailyMinutes - reclaimMinutes) / 60);
  const postReclaimEffectiveHours =
    inputs.basis === '16H' ? Math.min(postReclaimDailyHours, 16) : postReclaimDailyHours;
  const postReclaimCells = Math.max(
    0,
    Math.min(100, Math.round((postReclaimEffectiveHours / basisHoursPerDay) * 100)),
  );
  const reclaimedCells = Math.max(0, activeLossCells - postReclaimCells);
  const reclaimedHoursPerYear = (reclaimMinutes / 60) * 365;
  const reclaimedDaysPerYear = reclaimedHoursPerYear / 24;
  const postReclaimYearsLost = (postReclaimEffectiveHours / basisHoursPerDay) * horizonYears;

  let verdictTitle = 'Moderate Screen Allocation';
  let verdictDetail = '';

  if (projectedPctOfHorizon >= 32) {
    verdictTitle = tone === 'SPICY' ? 'Multi-Year Attention Mortgage' : 'Severe Screen Allocation';
    verdictDetail =
      tone === 'SPICY'
        ? `${projectedYearsLost.toFixed(1)} full years across your horizon traded to glass and notifications.`
        : `${projectedYearsLost.toFixed(1)} years projected over your ${horizonYears}-year comparison horizon.`;
  } else if (projectedPctOfHorizon >= 18) {
    verdictTitle = tone === 'SPICY' ? 'Silent Calendar Bleed' : 'Elevated Screen Time';
    verdictDetail =
      tone === 'SPICY'
        ? `${annualFullDays24h.toFixed(1)} full 24h days a year spent staring downward.`
        : `${annualFullDays24h.toFixed(1)} full 24-hour days per year at your current daily rate.`;
  } else {
    verdictTitle = tone === 'SPICY' ? 'Controlled Glass Hygiene' : 'Low Screen Footprint';
    verdictDetail =
      tone === 'SPICY'
        ? `Only ${projectedPctOfHorizon.toFixed(1)}% of your ${basisHoursPerDay}h cycle allocated to your phone.`
        : `${projectedPctOfHorizon.toFixed(1)}% of your ${basisHoursPerDay}-hour window at current usage.`;
  }

  return {
    age,
    horizonEndpointAge,
    horizonYears,
    usingTenYearProjection,
    dailyMinutes,
    dailyHours,
    basisHoursPerDay,
    annualHours,
    annualFullDays24h,
    projectedYearsLost,
    projectedPctOfHorizon,
    activeLossCells,
    reclaimMinutes,
    reclaimedHoursPerYear,
    reclaimedDaysPerYear,
    reclaimedCells,
    postReclaimYearsLost,
    verdictTitle,
    verdictDetail,
  };
}
