import { calculateTrueHourlyWage } from './wage.ts';
import type {
  CurrencyCode,
  JobCompareInputs,
  JobCompareResult,
  JobOfferInputs,
  VerdictTone,
} from './types.ts';

function toWageInputs(offer: JobOfferInputs) {
  return {
    salary: offer.salary,
    commuteCost: offer.commuteCost,
    contractedHours: offer.contractedHours,
    unpaidOvertime: offer.unpaidOvertime,
    workingDays: offer.officeDaysPerWeek,
    commuteMinutes: offer.commuteMinutesPerOfficeDay,
    stressLevel: offer.stressLevel,
    whatIfCutOtHours: 0,
    whatIfTrimCommuteMins: 0,
  };
}

export function calculateJobCompare(
  inputs: JobCompareInputs,
  currency: CurrencyCode,
  tone: VerdictTone,
): JobCompareResult {
  const a = calculateTrueHourlyWage(toWageInputs(inputs.offerA), currency, tone);
  const b = calculateTrueHourlyWage(toWageInputs(inputs.offerB), currency, tone);

  const annualNetA = Math.max(0, inputs.offerA.salary - inputs.offerA.commuteCost) * 12;
  const annualNetB = Math.max(0, inputs.offerB.salary - inputs.offerB.commuteCost) * 12;
  const annualNetDeltaBminusA = annualNetB - annualNetA;
  const trueHourlyDeltaBminusA = b.trueHourly - a.trueHourly;

  const annualHoursA = a.totalWeeklyHours * 52;
  const annualHoursB = b.totalWeeklyHours * 52;
  const annualHoursSavedBoverA = annualHoursA - annualHoursB;
  const annualFullDaysSavedBoverA = annualHoursSavedBoverA / 24;

  const eps = 0.01;
  let winner: JobCompareResult['winner'] = 'TIE';
  if (trueHourlyDeltaBminusA > eps) winner = 'B';
  else if (trueHourlyDeltaBminusA < -eps) winner = 'A';

  const labelA = inputs.offerA.label.trim() || 'Offer A';
  const labelB = inputs.offerB.label.trim() || 'Offer B';

  let verdictTitle = 'Dead Heat on Hourly Rate';
  let verdictDetail = 'Both options yield nearly identical effective hourly pay. Weigh stress and flexibility.';

  if (winner === 'B') {
    verdictTitle =
      tone === 'SPICY' ? `${labelB} Wins Real Pay` : `${labelB} Leads Effective Rate`;
    verdictDetail =
      annualHoursSavedBoverA > 0
        ? `${labelB} pays more per real hour and gives back ${Math.round(annualHoursSavedBoverA).toLocaleString('en-US')} hrs/yr (${annualFullDaysSavedBoverA.toFixed(1)} full 24h days).`
        : `${labelB} pays more per real hour even after factoring commute costs and unpaid overtime.`;
  } else if (winner === 'A') {
    verdictTitle =
      tone === 'SPICY' ? `${labelA} Still Beats ${labelB}` : `${labelA} Leads Effective Rate`;
    verdictDetail =
      annualHoursSavedBoverA < 0
        ? `${labelA} delivers higher true hourly pay and saves ${Math.round(Math.abs(annualHoursSavedBoverA)).toLocaleString('en-US')} hrs/yr vs. ${labelB}.`
        : `${labelA} retains stronger net pay per effective hour worked.`;
  }

  return {
    a,
    b,
    annualNetA,
    annualNetB,
    annualNetDeltaBminusA,
    trueHourlyDeltaBminusA,
    annualHoursA,
    annualHoursB,
    annualHoursSavedBoverA,
    annualFullDaysSavedBoverA,
    winner,
    verdictTitle,
    verdictDetail,
  };
}
