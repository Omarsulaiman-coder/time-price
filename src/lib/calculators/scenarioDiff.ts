import type { SavedScenario } from './types.ts';

export interface ScenarioDiffResult {
  trueHourlyDeltaBminusA: number;
  phoneDailyDeltaBminusA: number;
  subsMonthlyDeltaBminusA: number;
  rateWinner: 'A' | 'B' | 'TIE';
  phoneWinner: 'A' | 'B' | 'TIE';
  subsWinner: 'A' | 'B' | 'TIE';
  mixedCurrencies: boolean;
}

export function diffScenarios(a: SavedScenario, b: SavedScenario): ScenarioDiffResult {
  const currA = a.customCurrency || a.currency;
  const currB = b.customCurrency || b.currency;
  const mixedCurrencies = currA !== currB;

  const trueHourlyDeltaBminusA = b.summary.trueHourly - a.summary.trueHourly;
  const phoneDailyDeltaBminusA = b.summary.phoneDailyHours - a.summary.phoneDailyHours;
  const subsMonthlyDeltaBminusA = b.summary.subsMonthly - a.summary.subsMonthly;

  const rateWinner =
    mixedCurrencies || Math.abs(trueHourlyDeltaBminusA) < 0.01
      ? 'TIE'
      : trueHourlyDeltaBminusA > 0
        ? 'B'
        : 'A';

  const phoneWinner =
    Math.abs(phoneDailyDeltaBminusA) < 0.05
      ? 'TIE'
      : phoneDailyDeltaBminusA < 0
        ? 'B'
        : 'A';

  const subsWinner =
    mixedCurrencies || Math.abs(subsMonthlyDeltaBminusA) < 0.5
      ? 'TIE'
      : subsMonthlyDeltaBminusA < 0
        ? 'B'
        : 'A';

  return {
    trueHourlyDeltaBminusA,
    phoneDailyDeltaBminusA,
    subsMonthlyDeltaBminusA,
    rateWinner,
    phoneWinner,
    subsWinner,
    mixedCurrencies,
  };
}
