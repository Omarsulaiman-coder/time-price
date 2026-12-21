import type {
  PhoneResult,
  ReclaimResult,
  WageInputs,
  WageResult,
} from './types.ts';

export interface WeekBudgetSlice {
  id: 'sleep' | 'paidWork' | 'hiddenWork' | 'screenTime' | 'freeTime';
  label: string;
  hours: number;
  pct: number;
}

export interface WeekBudgetResult {
  totalWeekHours: 168;
  sleepHours: number;
  paidWorkHours: number;
  hiddenWorkHours: number;
  screenTimeHours: number;
  freeHours: number;
  overflowHours: number;
  reclaimableHoursPerWeek: number;
  slices: WeekBudgetSlice[];
}

export const HOURS_PER_WEEK = 168;

export function calculateWeekBudget(params: {
  wage: WageInputs;
  wageResult: WageResult;
  phoneResult: PhoneResult;
  reclaimResult?: ReclaimResult;
  sleepHoursPerNight?: number;
}): WeekBudgetResult {
  const { wage, wageResult, phoneResult, reclaimResult } = params;
  const clampedSleepPerNight = Math.max(4, Math.min(12, params.sleepHoursPerNight ?? 8));
  const sleepHours = clampedSleepPerNight * 7;
  const paidWorkHours = Math.max(0, wage.contractedHours);
  const hiddenWorkHours = Math.max(0, wage.unpaidOvertime + wageResult.weeklyCommuteHours);
  const rawScreenHours = Math.max(0, phoneResult.dailyHours * 7);

  // Clamp total displayed slices so stacked bar never exceeds 168h, reporting any overflow honestly
  const committedWithoutScreen = sleepHours + paidWorkHours + hiddenWorkHours;
  const rawTotal = committedWithoutScreen + rawScreenHours;
  const overflowHours = Math.max(0, rawTotal - HOURS_PER_WEEK);
  const freeHours = Math.max(0, HOURS_PER_WEEK - rawTotal);

  const safeDivisor = Math.max(HOURS_PER_WEEK, rawTotal);

  const slices: WeekBudgetSlice[] = [
    {
      id: 'sleep',
      label: 'Sleep',
      hours: sleepHours,
      pct: (sleepHours / safeDivisor) * 100,
    },
    {
      id: 'paidWork',
      label: 'Paid Work',
      hours: paidWorkHours,
      pct: (paidWorkHours / safeDivisor) * 100,
    },
    {
      id: 'hiddenWork',
      label: 'Commute & OT',
      hours: hiddenWorkHours,
      pct: (hiddenWorkHours / safeDivisor) * 100,
    },
    {
      id: 'screenTime',
      label: 'Phone / Screen',
      hours: rawScreenHours,
      pct: (rawScreenHours / safeDivisor) * 100,
    },
    {
      id: 'freeTime',
      label: 'True Free Time',
      hours: freeHours,
      pct: (freeHours / safeDivisor) * 100,
    },
  ];

  const reclaimableHoursPerWeek = reclaimResult
    ? Math.max(0, reclaimResult.dailyHoursSaved * 7)
    : 0;

  return {
    totalWeekHours: HOURS_PER_WEEK,
    sleepHours,
    paidWorkHours,
    hiddenWorkHours,
    screenTimeHours: rawScreenHours,
    freeHours,
    overflowHours,
    reclaimableHoursPerWeek,
    slices,
  };
}
