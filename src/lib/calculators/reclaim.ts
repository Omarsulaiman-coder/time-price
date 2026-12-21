import type { ReclaimPlanState, ReclaimResult, WageInputs } from './types.ts';

export function calculateStreaks(checkedDays: number[]): { currentStreak: number; longestStreak: number } {
  const unique = Array.from(
    new Set(
      checkedDays
        .map((d) => Math.floor(d))
        .filter((d) => Number.isFinite(d) && d >= 1 && d <= 30),
    ),
  ).sort((a, b) => a - b);

  if (unique.length === 0) return { currentStreak: 0, longestStreak: 0 };

  let longest = 1;
  let run = 1;
  for (let i = 1; i < unique.length; i += 1) {
    if (unique[i] === unique[i - 1] + 1) {
      run += 1;
      if (run > longest) longest = run;
    } else {
      run = 1;
    }
  }

  // Current streak = consecutive days counting backward from the highest checked day
  let current = 1;
  for (let i = unique.length - 1; i > 0; i -= 1) {
    if (unique[i] === unique[i - 1] + 1) {
      current += 1;
    } else {
      break;
    }
  }

  return { currentStreak: current, longestStreak: longest };
}

export function calculateReclaimPlan(
  plan: ReclaimPlanState,
  wage: WageInputs,
  trueHourly: number,
): ReclaimResult {
  const safeHourly = Math.max(0, Number.isFinite(trueHourly) ? trueHourly : 0);

  const scrollTrimHoursPerDay = plan.scrollTrimEnabled
    ? Math.max(0, Math.min(240, plan.dailyScrollTrimMins)) / 60
    : 0;
  const scrollTrimMoneyPerDay = scrollTrimHoursPerDay * safeHourly;

  const subsMoneyPerDay = plan.subsCutEnabled
    ? Math.max(0, plan.subsMonthlyTarget) / 30
    : 0;

  const safeWorkDays = Math.max(1, Math.min(7, wage.workingDays || 5));
  const trimCommuteDaysPerWeek = plan.commuteTrimEnabled
    ? Math.max(0, Math.min(safeWorkDays, plan.commuteDaysTrimPerWeek))
    : 0;
  const commuteHoursPerDay = ((wage.commuteMinutes / 60) * trimCommuteDaysPerWeek) / 7;
  const commuteCostPerDay =
    ((wage.commuteCost / 4.33) * (trimCommuteDaysPerWeek / safeWorkDays)) / 7;

  const dailyHoursSaved = scrollTrimHoursPerDay + commuteHoursPerDay;
  const dailyMoneySaved = scrollTrimMoneyPerDay + subsMoneyPerDay + commuteCostPerDay;

  const validDays = Array.from(
    new Set(
      plan.checkedDays
        .map((d) => Math.floor(d))
        .filter((d) => Number.isFinite(d) && d >= 1 && d <= 30),
    ),
  );
  const completedDaysCount = validDays.length;
  const { currentStreak, longestStreak } = calculateStreaks(validDays);

  const activeTargetsCount = [
    plan.scrollTrimEnabled && plan.dailyScrollTrimMins > 0,
    plan.subsCutEnabled && plan.subsMonthlyTarget > 0,
    plan.commuteTrimEnabled && plan.commuteDaysTrimPerWeek > 0,
  ].filter(Boolean).length;

  return {
    completedDaysCount,
    currentStreak,
    longestStreak,
    dailyHoursSaved,
    dailyMoneySaved,
    totalHoursSaved: dailyHoursSaved * completedDaysCount,
    totalMoneySaved: dailyMoneySaved * completedDaysCount,
    projected30DayHours: dailyHoursSaved * 30,
    projected30DayMoney: dailyMoneySaved * 30,
    projectedAnnualHours: dailyHoursSaved * 365,
    projectedAnnualMoney: dailyMoneySaved * 365,
    activeTargetsCount,
  };
}
