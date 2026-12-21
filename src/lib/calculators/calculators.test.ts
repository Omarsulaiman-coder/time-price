import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectCurrencyFromTimezone,
  formatMoney,
  formatMinutesToHHMM,
  parseTimeToMinutes,
  resolveDisplayCurrency,
  sanitizeCurrencyCode,
  scrubDecimalInput,
  stepTimeString,
} from './format.ts';
import {
  calculateTrueHourlyWage,
  convertMonthlyToPay,
  convertPayToMonthly,
} from './wage.ts';
import { calculatePhoneLifeCost } from './phone.ts';
import { calculateDoomscrollReceipt } from './receipt.ts';
import { calculateBuyCheck } from './buy.ts';
import { calculateJobCompare } from './compare.ts';
import { calculateSubscriptions } from './subscriptions.ts';
import { calculateReclaimPlan, calculateStreaks } from './reclaim.ts';
import { calculateWeekBudget } from './weekBudget.ts';
import { buildPlainTextSummary } from './shareText.ts';
import { getCooldownInfo, summarizeWishlist } from './wishlist.ts';
import { diffScenarios } from './scenarioDiff.ts';
import { calculateRunwayProjection } from './runway.ts';
import { decryptBackup, encryptBackup, isEncryptedBackup } from '../encryptedBackup.ts';
import { buildHistoryCsv, buildSubscriptionsCsv, csvCell } from '../csvExporter.ts';
import { formatHashForPage, parsePageFromHash } from '../routing.ts';
import {
  clearAllPersistedData,
  createDefaultState,
  parseBackup,
  sanitizeState,
  serializeBackup,
} from '../storage.ts';

test('detectCurrencyFromTimezone and formatMoney handle locales and privacy masking', () => {
  assert.equal(detectCurrencyFromTimezone('Asia/Riyadh'), 'SAR');
  assert.equal(detectCurrencyFromTimezone('Asia/Kolkata'), 'INR');
  assert.equal(detectCurrencyFromTimezone('Asia/Dubai'), 'AED');
  assert.equal(detectCurrencyFromTimezone('Europe/Berlin'), 'EUR');
  assert.equal(detectCurrencyFromTimezone('America/New_York'), 'USD');

  assert.equal(formatMoney(125000, 'INR', { decimals: 0 }), '₹1,25,000');
  assert.equal(formatMoney(14000, 'SAR', { privacyOn: true }), 'SAR REDACTED');
  assert.equal(formatMoney(1500, 'GBP', { decimals: 0 }), 'GBP 1,500');
  assert.equal(sanitizeCurrencyCode('gbp!'), 'GBP');
  assert.equal(sanitizeCurrencyCode('x'), '');
  assert.equal(resolveDisplayCurrency('USD', 'CAD'), 'CAD');
  assert.equal(resolveDisplayCurrency('USD', ''), 'USD');
  assert.equal(scrubDecimalInput('SAR 14,500.50'), 14500.5);
});

test('time parsers clamp HH:MM cleanly within 00:00..24:00', () => {
  assert.equal(parseTimeToMinutes('05:30'), 330);
  assert.equal(parseTimeToMinutes('99:00'), 1440);
  assert.equal(formatMinutesToHHMM(345), '05:45');
  assert.equal(stepTimeString('05:30', 15), '05:45');
  assert.equal(stepTimeString('00:00', -15), '00:00');
});

test('calculateTrueHourlyWage computes 4.33 weeks/month formulas and guards edge cases', () => {
  const res = calculateTrueHourlyWage(
    {
      salary: 14000,
      commuteCost: 950,
      contractedHours: 40,
      unpaidOvertime: 6,
      workingDays: 5,
      commuteMinutes: 90,
      stressLevel: 7,
      whatIfCutOtHours: 6,
      whatIfTrimCommuteMins: 45,
    },
    'SAR',
    'CLEAN',
  );

  // weeklyCommuteHours = (90 * 5) / 60 = 7.5
  assert.equal(res.weeklyCommuteHours, 7.5);
  assert.ok(Math.abs(res.nominalHourly - 14000 / (40 * 4.33)) < 1e-6);
  // totalWeeklyHours = 40 + 6 + 7.5 = 53.5
  assert.equal(res.totalWeeklyHours, 53.5);
  assert.ok(Math.abs(res.trueHourly - (14000 - 950) / (53.5 * 4.33)) < 1e-6);
  assert.equal(res.commuteExceedsSalary, false);
  assert.ok(res.whatIfTrueHourly > res.trueHourly);

  // Guard 0 contracted hours
  const zeroHours = calculateTrueHourlyWage(
    {
      salary: 5000,
      commuteCost: 200,
      contractedHours: 0,
      unpaidOvertime: 0,
      workingDays: 5,
      commuteMinutes: 0,
      stressLevel: 3,
      whatIfCutOtHours: 0,
      whatIfTrimCommuteMins: 0,
    },
    'USD',
    'CLEAN',
  );
  assert.equal(zeroHours.zeroHoursGuard, true);
  assert.equal(zeroHours.nominalHourly, 0);
  assert.equal(Number.isFinite(zeroHours.trueHourly), true);

  // Guard commuteCost >= salary clamp
  const clamped = calculateTrueHourlyWage(
    {
      salary: 1000,
      commuteCost: 1500,
      contractedHours: 40,
      unpaidOvertime: 0,
      workingDays: 5,
      commuteMinutes: 60,
      stressLevel: 5,
      whatIfCutOtHours: 0,
      whatIfTrimCommuteMins: 0,
    },
    'USD',
    'CLEAN',
  );
  assert.equal(clamped.commuteExceedsSalary, true);
  assert.equal(clamped.trueHourly, 0);
});

test('calculatePhoneLifeCost handles 24H vs 16H basis, age>=80 projection, and reclaim cells', () => {
  const res24 = calculatePhoneLifeCost(
    {
      age: 25,
      primaryDrain: 'Short-Form Reels / TikTok',
      dailyTime: '06:00',
      basis: '24H',
      whatIfReclaimMins: 120,
    },
    'CLEAN',
  );
  // 6/24 = 25% of 55 years = 13.75 years
  assert.equal(res24.horizonYears, 55);
  assert.equal(res24.activeLossCells, 25);
  assert.ok(Math.abs(res24.projectedYearsLost - 13.75) < 1e-6);
  // reclaim 120m -> 4/24 = 16.66% -> 17 cells -> 8 reclaimed cells
  assert.equal(res24.reclaimedCells, 8);

  const res16 = calculatePhoneLifeCost(
    {
      age: 25,
      primaryDrain: 'Short-Form Reels / TikTok',
      dailyTime: '04:00',
      basis: '16H',
      whatIfReclaimMins: 0,
    },
    'SPICY',
  );
  assert.equal(res16.activeLossCells, 25);

  const age85 = calculatePhoneLifeCost(
    {
      age: 85,
      primaryDrain: 'X / News Doomscrolling',
      dailyTime: '02:00',
      basis: '24H',
      whatIfReclaimMins: 0,
    },
    'CLEAN',
  );
  assert.equal(age85.usingTenYearProjection, true);
  assert.equal(age85.horizonYears, 10);
  assert.equal(age85.horizonEndpointAge, 95);
});

test('calculateDoomscrollReceipt imports wage and computes Potential Time Value & thumb distance', () => {
  const res = calculateDoomscrollReceipt(
    {
      dailyTime: '03:00',
      primaryLeak: 'Bedtime Doomscroll',
      hourlyRate: 50,
      importWageFromModule01: true,
      thumbMetersPerHour: 90,
      enableThumbDistance: true,
    },
    80,
    'CLEAN',
  );
  assert.equal(res.annualHours, 3 * 365);
  assert.equal(res.potentialTimeValueAnnual, 3 * 365 * 80);
  assert.equal(res.thumbMetersAnnual, 3 * 365 * 90);
});

test('calculateBuyCheck converts price into working hours, workdays, and cost per use', () => {
  const res = calculateBuyCheck(
    {
      itemName: 'Laptop',
      price: 1600,
      expectedUses: 400,
      customHourlyRate: 25,
      importWageFromModule01: true,
    },
    40,
    4000,
    4,
    'CLEAN',
  );
  assert.equal(res.realWorkingHours, 40);
  assert.equal(res.workdays8h, 5);
  assert.equal(res.pctOfMonthlyNet, 40);
  assert.equal(res.costPerUse, 4);
  assert.equal(res.scrollDaysEquivalent, 10);
  assert.equal(res.severity, 'extreme');
});

test('calculateJobCompare detects WFH advantage in true hourly rate and hours saved', () => {
  const cmp = calculateJobCompare(
    {
      offerA: {
        label: 'Office',
        salary: 6000,
        commuteCost: 500,
        contractedHours: 40,
        unpaidOvertime: 6,
        officeDaysPerWeek: 5,
        commuteMinutesPerOfficeDay: 90,
        stressLevel: 7,
      },
      offerB: {
        label: 'Remote',
        salary: 5800,
        commuteCost: 0,
        contractedHours: 40,
        unpaidOvertime: 1,
        officeDaysPerWeek: 0,
        commuteMinutesPerOfficeDay: 0,
        stressLevel: 3,
      },
    },
    'USD',
    'CLEAN',
  );
  assert.equal(cmp.winner, 'B');
  assert.ok(cmp.annualHoursSavedBoverA > 500);
  assert.ok(cmp.annualNetDeltaBminusA > 0);
});

test('calculateSubscriptions computes annual total, 10-year compounding, and paused savings', () => {
  const res = calculateSubscriptions(
    {
      items: [
        { id: '1', name: 'Streaming', amount: 20, cycle: 'monthly', category: 'Streaming', active: true },
        { id: '2', name: 'App Yearly', amount: 120, cycle: 'yearly', category: 'Apps', active: true },
        { id: '3', name: 'Paused Gym', amount: 50, cycle: 'monthly', category: 'Fitness', active: false },
      ],
      annualReturnPct: 7,
      customHourlyRate: 20,
      importWageFromModule01: true,
    },
    30,
    'CLEAN',
  );
  assert.equal(res.activeCount, 2);
  assert.equal(res.pausedCount, 1);
  assert.equal(res.activeMonthly, 30);
  assert.equal(res.annualCost, 360);
  assert.equal(res.pausedAnnualSavings, 600);
  assert.ok(res.tenYearCompoundedCost > res.tenYearSimpleCost);
  assert.equal(res.workHoursPerYear, 12);
});

test('hash routing parses static slugs only and strips query params', () => {
  assert.equal(parsePageFromHash(''), 'home');
  assert.equal(parsePageFromHash('#/'), 'home');
  assert.equal(parsePageFromHash('#/buy?salary=9999'), 'buy');
  assert.equal(parsePageFromHash('#/compare'), 'compare');
  assert.equal(parsePageFromHash('#/subs'), 'subs');
  assert.equal(parsePageFromHash('#/unknown'), 'home');
  assert.equal(formatHashForPage('home'), '#/');
  assert.equal(formatHashForPage('buy'), '#/buy');
});

test('storage sanitizer clamps malformed values cleanly and clearAllPersistedData resets state', () => {
  const dirty = sanitizeState({
    version: 1,
    currency: 'INR',
    wage: { salary: -50, workingDays: 99 },
    phone: { age: 500, basis: 'INVALID' },
    buy: { price: -10, expectedUses: 0 },
    history: [{ id: 'h1', dateISO: '2026-01-01', label: 'Jan', trueHourly: 42, phoneDailyHours: 99 }],
  });
  assert.equal(dirty.currency, 'INR');
  assert.equal(dirty.wage.salary, 0);
  assert.equal(dirty.wage.workingDays, 7);
  assert.equal(dirty.phone.age, 110);
  assert.equal(dirty.phone.basis, '24H');
  assert.equal(dirty.buy.price, 0);
  assert.equal(dirty.buy.expectedUses, 1);
  assert.equal(dirty.history.length, 1);
  assert.equal(dirty.history[0].phoneDailyHours, 24);

  const fallback = createDefaultState('USD');
  assert.equal(fallback.currency, 'USD');
  const cleared = clearAllPersistedData('SAR');
  assert.equal(cleared.currency, 'SAR');
  assert.equal(cleared.completedModules.wage, false);
  assert.equal(cleared.history.length, 0);
});

test('serializeBackup and parseBackup roundtrip valid state and reject invalid payloads', () => {
  const base = createDefaultState('INR');
  base.wage.salary = 150000;
  base.history = [
    {
      id: 'snap-1',
      dateISO: '2026-12-21T00:00:00.000Z',
      label: 'Baseline',
      currency: 'INR',
      trueHourly: 650,
      phoneDailyHours: 4.5,
      receiptDailyHours: 2.5,
      subsMonthly: 2000,
    },
  ];
  const json = serializeBackup(base);
  const ok = parseBackup(json);
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.state.currency, 'INR');
    assert.equal(ok.state.wage.salary, 150000);
    assert.equal(ok.state.history.length, 1);
  }

  assert.equal(parseBackup('not json').ok, false);
  assert.equal(parseBackup(JSON.stringify({ version: 99 })).ok, false);
  assert.equal(parseBackup('').ok, false);
});

test('pay period converters roundtrip annual, biweekly, and hourly amounts accurately', () => {
  const annual = 120000;
  const monthlyFromAnnual = convertPayToMonthly(annual, 'ANNUAL', 40);
  assert.equal(monthlyFromAnnual, 10000);
  assert.equal(convertMonthlyToPay(monthlyFromAnnual, 'ANNUAL', 40), annual);

  const biweekly = 2600;
  const monthlyFromBiweekly = convertPayToMonthly(biweekly, 'BIWEEKLY', 40);
  assert.ok(Math.abs(monthlyFromBiweekly - (2600 * 26) / 12) < 1e-6);
  assert.ok(Math.abs(convertMonthlyToPay(monthlyFromBiweekly, 'BIWEEKLY', 40) - biweekly) < 1e-6);

  const hourly = 50;
  const monthlyFromHourly = convertPayToMonthly(hourly, 'HOURLY', 40);
  assert.ok(Math.abs(monthlyFromHourly - 50 * 40 * 4.33) < 1e-6);
  assert.ok(Math.abs(convertMonthlyToPay(monthlyFromHourly, 'HOURLY', 40) - hourly) < 1e-6);
});

test('reclaim plan calculates streaks and cumulative time/money saved', () => {
  const streaks = calculateStreaks([1, 2, 3, 5, 6, 7, 8]);
  assert.equal(streaks.currentStreak, 4);
  assert.equal(streaks.longestStreak, 4);

  const res = calculateReclaimPlan(
    {
      scrollTrimEnabled: true,
      dailyScrollTrimMins: 60,
      subsCutEnabled: true,
      subsMonthlyTarget: 300,
      commuteTrimEnabled: false,
      commuteDaysTrimPerWeek: 1,
      checkedDays: [1, 2, 3, 4, 5],
      note: 'Test plan',
    },
    {
      salary: 6000,
      commuteCost: 400,
      contractedHours: 40,
      unpaidOvertime: 0,
      workingDays: 5,
      commuteMinutes: 60,
      stressLevel: 5,
      whatIfCutOtHours: 0,
      whatIfTrimCommuteMins: 0,
    },
    30,
  );
  assert.equal(res.completedDaysCount, 5);
  assert.equal(res.currentStreak, 5);
  assert.equal(res.dailyHoursSaved, 1);
  assert.equal(res.totalHoursSaved, 5);
  assert.equal(res.dailyMoneySaved, 40);
  assert.equal(res.totalMoneySaved, 200);
  assert.equal(res.activeTargetsCount, 2);
});

test('csvExporter neutralizes formula injection and escapes quotes cleanly', () => {
  assert.equal(csvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(csvCell('+cmd'), "'+cmd");
  assert.equal(csvCell('Netflix, "4K"'), '"Netflix, ""4K"""');

  const subsCsv = buildSubscriptionsCsv(
    [{ id: '1', name: '=EvilSub', amount: 120, cycle: 'yearly', category: 'Apps', active: true }],
    'USD',
  );
  assert.ok(subsCsv.includes("'=EvilSub"));
  assert.ok(subsCsv.includes('10.00'));

  const histCsv = buildHistoryCsv([
    {
      id: 'h1',
      dateISO: '2026-12-21T00:00:00.000Z',
      label: 'Baseline, Q4',
      currency: 'USD',
      trueHourly: 30.5,
      phoneDailyHours: 4.25,
      receiptDailyHours: 2.0,
      subsMonthly: 95,
    },
  ]);
  assert.ok(histCsv.includes('"Baseline, Q4"'));
  assert.ok(histCsv.includes('30.50'));
});

test('freedom goals and saved scenarios sanitize malformed input and roundtrip in backups', () => {
  const dirty = sanitizeState({
    version: 1,
    currency: 'USD',
    goals: { monthlyFreeHoursGoal: 9999, monthlySubsBudget: -20 },
    scenarios: [
      {
        id: 'sc-1',
        name: 'Remote Move',
        savedAtISO: '2026-12-21T00:00:00.000Z',
        currency: 'USD',
        customCurrency: 'gbp!',
        wage: { salary: 8000, payPeriod: 'MONTHLY', workingDays: 99 },
        reclaim: { checkedDays: [1, 1, 3, 99] },
        summary: { trueHourly: 42.5, phoneDailyHours: 3.5, subsMonthly: 80 },
      },
    ],
  });
  assert.equal(dirty.goals.monthlyFreeHoursGoal, 500);
  assert.equal(dirty.goals.monthlySubsBudget, 0);
  assert.equal(dirty.scenarios.length, 1);
  assert.equal(dirty.scenarios[0].customCurrency, 'GBP');
  assert.equal(dirty.scenarios[0].wage.workingDays, 7);
  assert.deepEqual(dirty.scenarios[0].reclaim.checkedDays, [1, 3]);

  const parsed = parseBackup(serializeBackup(dirty));
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.state.scenarios.length, 1);
    assert.equal(parsed.state.scenarios[0].name, 'Remote Move');
    assert.equal(parsed.state.goals.monthlyFreeHoursGoal, 500);
  }
});

test('calculateWeekBudget balances 168 hours and guards against overcommit overflow', () => {
  const base = createDefaultState('USD');
  const wageRes = calculateTrueHourlyWage(base.wage, 'USD', 'CLEAN');
  const phoneRes = calculatePhoneLifeCost(base.phone, 'CLEAN');

  const normal = calculateWeekBudget({
    wage: base.wage,
    wageResult: wageRes,
    phoneResult: phoneRes,
    sleepHoursPerNight: 8,
  });
  assert.equal(normal.totalWeekHours, 168);
  assert.equal(normal.sleepHours, 56);
  assert.equal(normal.overflowHours, 0);
  const sumHours = normal.slices.reduce((acc, s) => acc + s.hours, 0);
  assert.ok(Math.abs(sumHours - 168) < 1e-6);

  const extreme = calculateWeekBudget({
    wage: { ...base.wage, contractedHours: 80, unpaidOvertime: 30, commuteMinutes: 180 },
    wageResult: calculateTrueHourlyWage(
      { ...base.wage, contractedHours: 80, unpaidOvertime: 30, commuteMinutes: 180 },
      'USD',
      'CLEAN',
    ),
    phoneResult: calculatePhoneLifeCost({ ...base.phone, dailyTime: '08:00' }, 'CLEAN'),
    sleepHoursPerNight: 8,
  });
  assert.ok(extreme.overflowHours > 0);
  assert.equal(extreme.freeHours, 0);
});

test('buildPlainTextSummary redacts sensitive money and age when privacyOn is true', () => {
  const state = createDefaultState('USD');
  const wageRes = calculateTrueHourlyWage(state.wage, 'USD', 'CLEAN');
  const phoneRes = calculatePhoneLifeCost(state.phone, 'CLEAN');
  const receiptRes = calculateDoomscrollReceipt(state.receipt, wageRes.trueHourly, 'CLEAN');

  const redactedWage = buildPlainTextSummary({
    module: 'wage',
    currency: 'USD',
    unit: 'KM',
    privacyOn: true,
    state: { ...state, privacyOn: true },
    wageResult: wageRes,
    phoneResult: phoneRes,
    receiptResult: receiptRes,
  });
  assert.ok(redactedWage.includes('USD REDACTED'));
  assert.ok(!redactedWage.includes(wageRes.trueHourly.toFixed(2)));

  const redactedPhone = buildPlainTextSummary({
    module: 'phone',
    currency: 'USD',
    unit: 'KM',
    privacyOn: true,
    state: { ...state, privacyOn: true },
    wageResult: wageRes,
    phoneResult: phoneRes,
    receiptResult: receiptRes,
  });
  assert.ok(redactedPhone.includes('AGE REDACTED'));
  assert.ok(!redactedPhone.includes(`Age ${state.phone.age}`));

  const clearWage = buildPlainTextSummary({
    module: 'wage',
    currency: 'USD',
    unit: 'KM',
    privacyOn: false,
    state,
    wageResult: wageRes,
    phoneResult: phoneRes,
    receiptResult: receiptRes,
  });
  assert.ok(!clearWage.includes('REDACTED'));
  assert.ok(clearWage.includes('KeepMoving // 01 True Hourly Wage'));
});

test('wishlist cooldown and summary calculate waiting workdays and skipped savings', () => {
  const now = Date.parse('2026-12-21T12:00:00.000Z');
  const items = [
    {
      id: 'w1',
      name: 'Headphones',
      price: 400,
      expectedUses: 100,
      addedAtISO: '2026-12-20T12:00:00.000Z', // 24h elapsed
      cooldownHours: 72,
      status: 'waiting' as const,
    },
    {
      id: 'w2',
      name: 'Jacket',
      price: 800,
      expectedUses: 50,
      addedAtISO: '2026-12-10T12:00:00.000Z', // > 72h elapsed
      cooldownHours: 72,
      status: 'skipped' as const,
    },
    {
      id: 'w3',
      name: 'Old Ready Item',
      price: 160,
      expectedUses: 10,
      addedAtISO: '2026-12-15T12:00:00.000Z',
      cooldownHours: 72,
      status: 'waiting' as const,
    },
    {
      id: 'w4',
      name: 'Book',
      price: 40,
      expectedUses: 1,
      addedAtISO: '2026-12-18T12:00:00.000Z',
      cooldownHours: 72,
      status: 'bought' as const,
    },
  ];

  const cd1 = getCooldownInfo(items[0], now);
  assert.equal(cd1.elapsedHours, 24);
  assert.equal(cd1.remainingHours, 48);
  assert.equal(cd1.ready, false);

  const cd3 = getCooldownInfo(items[2], now);
  assert.equal(cd3.ready, true);
  assert.equal(cd3.remainingHours, 0);

  const sum = summarizeWishlist(items, 20);
  assert.equal(sum.waitingCount, 2);
  assert.equal(sum.waitingMoney, 560);
  assert.equal(sum.waitingHours, 28);
  assert.equal(sum.waitingWorkdays8h, 3.5);
  assert.equal(sum.skippedCount, 1);
  assert.equal(sum.skippedMoneySaved, 800);
  assert.equal(sum.skippedWorkdaysSaved, 5);
  assert.equal(sum.boughtCount, 1);
});

test('diffScenarios detects winners and protects against mixed currencies', () => {
  const base = createDefaultState('USD');
  const scA = {
    id: 'a',
    name: 'Office',
    savedAtISO: '2026-12-20T00:00:00.000Z',
    currency: 'USD' as const,
    wage: base.wage,
    phone: base.phone,
    receipt: base.receipt,
    subs: base.subs,
    reclaim: base.reclaim,
    summary: { trueHourly: 30, phoneDailyHours: 5.0, subsMonthly: 120 },
  };
  const scB = {
    ...scA,
    id: 'b',
    name: 'Remote',
    summary: { trueHourly: 42, phoneDailyHours: 3.0, subsMonthly: 70 },
  };

  const same = diffScenarios(scA, scB);
  assert.equal(same.mixedCurrencies, false);
  assert.equal(same.rateWinner, 'B');
  assert.equal(same.phoneWinner, 'B');
  assert.equal(same.subsWinner, 'B');
  assert.equal(same.trueHourlyDeltaBminusA, 12);
  assert.equal(same.phoneDailyDeltaBminusA, -2);
  assert.equal(same.subsMonthlyDeltaBminusA, -50);

  const mixed = diffScenarios(scA, { ...scB, currency: 'EUR' as const });
  assert.equal(mixed.mixedCurrencies, true);
  assert.equal(mixed.rateWinner, 'TIE');
  assert.equal(mixed.subsWinner, 'TIE');
  assert.equal(mixed.phoneWinner, 'B');
});

test('calculateRunwayProjection computes linear 0% return, compounding growth, and runway months', () => {
  const linear = calculateRunwayProjection({
    monthlyContribution: 500,
    monthlyExpenses: 2000,
    annualReturnPct: 0,
  });
  assert.equal(linear.year1, 6000);
  assert.equal(linear.year5, 30000);
  assert.equal(linear.year10, 60000);
  assert.equal(linear.year10Growth, 0);
  assert.equal(linear.runwayMonthsAtYear5, 15);
  assert.equal(linear.runwayMonthsAtYear10, 30);

  const comp = calculateRunwayProjection({
    monthlyContribution: 500,
    monthlyExpenses: 2000,
    annualReturnPct: 7,
  });
  assert.ok(comp.year10 > linear.year10);
  assert.ok(comp.year10Growth > 20000);
  assert.equal(comp.curve.length, 11);
  assert.ok(comp.runwayMonthsAtYear10 > linear.runwayMonthsAtYear10);
});

test('encryptBackup and decryptBackup roundtrip via WebCrypto and reject wrong passphrases', async () => {
  const base = createDefaultState('USD');
  base.wage.salary = 9876;
  const plain = serializeBackup(base);
  assert.equal(isEncryptedBackup(plain), false);

  const shortPass = await encryptBackup(plain, '123');
  assert.equal(shortPass.ok, false);

  const enc = await encryptBackup(plain, 'correct-horse-99');
  assert.equal(enc.ok, true);
  if (!enc.ok) return;

  assert.equal(isEncryptedBackup(enc.data), true);
  assert.ok(!enc.data.includes('9876'));

  const bad = await decryptBackup(enc.data, 'wrong-passphrase');
  assert.equal(bad.ok, false);

  const good = await decryptBackup(enc.data, 'correct-horse-99');
  assert.equal(good.ok, true);
  if (!good.ok) return;

  const parsed = parseBackup(good.plainJson);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.state.wage.salary, 9876);
  }
});

test('sanitizeState clamps malformed wishlist entries and preserves valid ones', () => {
  const dirty = sanitizeState({
    version: 1,
    currency: 'USD',
    wishlist: [
      {
        id: 'w1',
        name: 'Watch',
        price: -100,
        expectedUses: 0,
        cooldownHours: 9999,
        status: 'invalid',
        addedAtISO: '2026-12-20T00:00:00.000Z',
      },
      {
        id: 'w2',
        name: 'Camera',
        price: 1200,
        expectedUses: 200,
        cooldownHours: 72,
        status: 'skipped',
        addedAtISO: '2026-12-19T00:00:00.000Z',
      },
    ],
  });
  assert.equal(dirty.wishlist.length, 2);
  assert.equal(dirty.wishlist[0].price, 0);
  assert.equal(dirty.wishlist[0].expectedUses, 1);
  assert.equal(dirty.wishlist[0].cooldownHours, 720);
  assert.equal(dirty.wishlist[0].status, 'waiting');
  assert.equal(dirty.wishlist[1].status, 'skipped');
  assert.equal(dirty.wishlist[1].price, 1200);
});

