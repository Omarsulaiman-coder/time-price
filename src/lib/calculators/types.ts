export type CurrencyCode = 'SAR' | 'INR' | 'AED' | 'USD' | 'EUR';
export type PayPeriod = 'MONTHLY' | 'ANNUAL' | 'BIWEEKLY' | 'HOURLY';
export type DistanceUnit = 'KM' | 'MI';
export type VerdictTone = 'CLEAN' | 'SPICY';
export type ModuleId = 'wage' | 'phone' | 'receipt' | 'buy' | 'compare' | 'subs' | 'reclaim' | 'ledger';
export type PageId = 'home' | ModuleId | 'protocol';
export type ExportFormat = 'story' | 'feed' | 'thermal';
export type PhoneBasis = '24H' | '16H';
export type SubscriptionCycle = 'monthly' | 'yearly';
export type SubscriptionCategory = 'Streaming' | 'Apps' | 'Fitness' | 'Food' | 'Other';

export interface WageInputs {
  salary: number;
  payPeriod?: PayPeriod;
  commuteCost: number;
  contractedHours: number;
  unpaidOvertime: number;
  workingDays: number;
  commuteMinutes: number;
  stressLevel: number;
  whatIfCutOtHours: number;
  whatIfTrimCommuteMins: number;
}

export interface LifePriceItem {
  label: string;
  price: number;
  hoursNeeded: number;
}

export interface WageResult {
  weeklyCommuteHours: number;
  monthlyPaidHours: number;
  totalWeeklyHours: number;
  monthlyTotalHours: number;
  nominalHourly: number;
  trueHourly: number;
  effectivePayDropPct: number;
  keptRatePct: number;
  erosionPct: number;
  annualCommuteDays: number;
  annualUnpaidOvertimeHours: number;
  commuteExceedsSalary: boolean;
  zeroHoursGuard: boolean;
  whatIfTrueHourly: number;
  whatIfGainPerHour: number;
  whatIfReclaimedHoursPerYear: number;
  priceToLifeHours: LifePriceItem[];
  verdictTitle: string;
  verdictDetail: string;
}

export interface PhoneInputs {
  age: number;
  primaryDrain: string;
  dailyTime: string; // HH:MM
  basis: PhoneBasis;
  whatIfReclaimMins: number;
}

export interface PhoneResult {
  age: number;
  horizonEndpointAge: number;
  horizonYears: number;
  usingTenYearProjection: boolean;
  dailyMinutes: number;
  dailyHours: number;
  basisHoursPerDay: number;
  annualHours: number;
  annualFullDays24h: number;
  projectedYearsLost: number;
  projectedPctOfHorizon: number;
  activeLossCells: number;
  reclaimMinutes: number;
  reclaimedHoursPerYear: number;
  reclaimedDaysPerYear: number;
  reclaimedCells: number;
  postReclaimYearsLost: number;
  verdictTitle: string;
  verdictDetail: string;
}

export interface ReceiptInputs {
  dailyTime: string; // HH:MM
  primaryLeak: string;
  hourlyRate: number;
  importWageFromModule01: boolean;
  thumbMetersPerHour: number;
  enableThumbDistance: boolean;
}

export interface ReceiptResult {
  dailyHours: number;
  dailyMinutes: number;
  annualHours: number;
  annualFullDays24h: number;
  effectiveHourlyRate: number;
  potentialTimeValueAnnual: number;
  thumbMetersAnnual: number;
  thumbKmAnnual: number;
  thumbMilesAnnual: number;
  booksEquivalent: number;
  burjKhalifaMultiples: number;
  verdictTitle: string;
  verdictDetail: string;
}

export interface BuyInputs {
  itemName: string;
  price: number;
  expectedUses: number;
  customHourlyRate: number;
  importWageFromModule01: boolean;
}

export interface BuyResult {
  effectiveHourlyRate: number;
  realWorkingHours: number;
  workdays8h: number;
  fullDays24h: number;
  pctOfMonthlyNet: number;
  costPerUse: number;
  scrollDaysEquivalent: number;
  verdictTitle: string;
  verdictDetail: string;
  severity: 'low' | 'moderate' | 'high' | 'extreme';
}

export type BuyWishlistStatus = 'waiting' | 'bought' | 'skipped';

export interface BuyWishlistItem {
  id: string;
  name: string;
  price: number;
  expectedUses: number;
  addedAtISO: string;
  cooldownHours: number;
  status: BuyWishlistStatus;
}

export interface JobOfferInputs {
  label: string;
  salary: number;
  commuteCost: number;
  contractedHours: number;
  unpaidOvertime: number;
  officeDaysPerWeek: number;
  commuteMinutesPerOfficeDay: number;
  stressLevel: number;
}

export interface JobCompareInputs {
  offerA: JobOfferInputs;
  offerB: JobOfferInputs;
}

export interface JobCompareResult {
  a: WageResult;
  b: WageResult;
  annualNetA: number;
  annualNetB: number;
  annualNetDeltaBminusA: number;
  trueHourlyDeltaBminusA: number;
  annualHoursA: number;
  annualHoursB: number;
  annualHoursSavedBoverA: number;
  annualFullDaysSavedBoverA: number;
  winner: 'A' | 'B' | 'TIE';
  verdictTitle: string;
  verdictDetail: string;
}

export interface SubscriptionItem {
  id: string;
  name: string;
  amount: number;
  cycle: SubscriptionCycle;
  category: SubscriptionCategory;
  active: boolean;
}

export interface SubscriptionsInputs {
  items: SubscriptionItem[];
  annualReturnPct: number;
  customHourlyRate: number;
  importWageFromModule01: boolean;
}

export interface SubscriptionsResult {
  activeCount: number;
  pausedCount: number;
  activeMonthly: number;
  pausedMonthly: number;
  annualCost: number;
  pausedAnnualSavings: number;
  tenYearSimpleCost: number;
  tenYearCompoundedCost: number;
  effectiveHourlyRate: number;
  workHoursPerYear: number;
  workdays8hPerYear: number;
  categoryTotals: Array<{ category: SubscriptionCategory; monthly: number; sharePct: number }>;
  verdictTitle: string;
  verdictDetail: string;
}

export interface HistorySnapshot {
  id: string;
  dateISO: string;
  label: string;
  currency: CurrencyCode;
  trueHourly: number;
  phoneDailyHours: number;
  receiptDailyHours: number;
  subsMonthly: number;
}

export interface ReclaimPlanState {
  scrollTrimEnabled: boolean;
  dailyScrollTrimMins: number;
  subsCutEnabled: boolean;
  subsMonthlyTarget: number;
  commuteTrimEnabled: boolean;
  commuteDaysTrimPerWeek: number;
  checkedDays: number[]; // unique day numbers 1..30
  note: string;
}

export interface ReclaimResult {
  completedDaysCount: number;
  currentStreak: number;
  longestStreak: number;
  dailyHoursSaved: number;
  dailyMoneySaved: number;
  totalHoursSaved: number;
  totalMoneySaved: number;
  projected30DayHours: number;
  projected30DayMoney: number;
  projectedAnnualHours: number;
  projectedAnnualMoney: number;
  activeTargetsCount: number;
}

export interface FreedomGoals {
  monthlyFreeHoursGoal: number;
  monthlySubsBudget: number;
}

export interface SavedScenario {
  id: string;
  name: string;
  savedAtISO: string;
  currency: CurrencyCode;
  customCurrency?: string;
  wage: WageInputs;
  phone: PhoneInputs;
  receipt: ReceiptInputs;
  subs: SubscriptionsInputs;
  reclaim: ReclaimPlanState;
  summary: {
    trueHourly: number;
    phoneDailyHours: number;
    subsMonthly: number;
  };
}

export interface KeepMovingState {
  version: 1;
  saveToDevice: boolean;
  currency: CurrencyCode;
  customCurrency?: string;
  unit: DistanceUnit;
  privacyOn: boolean;
  tone: VerdictTone;
  sfxOn: boolean;
  activeModule: ModuleId;
  completedModules: {
    wage: boolean;
    phone: boolean;
    receipt: boolean;
    buy: boolean;
    compare: boolean;
    subs: boolean;
    reclaim?: boolean;
  };
  wage: WageInputs;
  phone: PhoneInputs;
  receipt: ReceiptInputs;
  buy: BuyInputs;
  compare: JobCompareInputs;
  subs: SubscriptionsInputs;
  reclaim: ReclaimPlanState;
  goals: FreedomGoals;
  scenarios: SavedScenario[];
  wishlist: BuyWishlistItem[];
  history: HistorySnapshot[];
}
