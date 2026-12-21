export interface RunwayPoint {
  year: number;
  contributed: number;
  compounded: number;
}

export interface RunwayProjectionResult {
  monthlyContribution: number;
  annualReturnPct: number;
  year1: number;
  year5: number;
  year10: number;
  year10Contributed: number;
  year10Growth: number;
  runwayMonthsAtYear5: number;
  runwayMonthsAtYear10: number;
  curve: RunwayPoint[];
}

function futureValueMonthly(monthly: number, annualRatePct: number, years: number): number {
  const safeMonthly = Math.max(0, monthly);
  const months = Math.max(0, Math.round(years * 12));
  if (months === 0 || safeMonthly === 0) return 0;
  const r = Math.max(0, annualRatePct) / 100 / 12;
  if (r === 0) return safeMonthly * months;
  return safeMonthly * ((Math.pow(1 + r, months) - 1) / r);
}

export function calculateRunwayProjection(params: {
  monthlyContribution: number;
  monthlyExpenses: number;
  annualReturnPct: number;
}): RunwayProjectionResult {
  const monthlyContribution = Math.max(0, params.monthlyContribution);
  const monthlyExpenses = Math.max(0, params.monthlyExpenses);
  const annualReturnPct = Math.max(0, Math.min(25, params.annualReturnPct));

  const curve: RunwayPoint[] = [];
  for (let yr = 0; yr <= 10; yr += 1) {
    curve.push({
      year: yr,
      contributed: monthlyContribution * yr * 12,
      compounded: futureValueMonthly(monthlyContribution, annualReturnPct, yr),
    });
  }

  const year1 = curve[1].compounded;
  const year5 = curve[5].compounded;
  const year10 = curve[10].compounded;
  const year10Contributed = curve[10].contributed;
  const year10Growth = Math.max(0, year10 - year10Contributed);

  return {
    monthlyContribution,
    annualReturnPct,
    year1,
    year5,
    year10,
    year10Contributed,
    year10Growth,
    runwayMonthsAtYear5: monthlyExpenses > 0 ? year5 / monthlyExpenses : 0,
    runwayMonthsAtYear10: monthlyExpenses > 0 ? year10 / monthlyExpenses : 0,
    curve,
  };
}
