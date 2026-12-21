import { CURRENCY_META, detectCurrencyFromTimezone, sanitizeCurrencyCode } from './calculators/format.ts';
import type {
  BuyWishlistItem,
  BuyWishlistStatus,
  CurrencyCode,
  HistorySnapshot,
  JobOfferInputs,
  KeepMovingState,
  PayPeriod,
  SavedScenario,
  SubscriptionCategory,
  SubscriptionItem,
} from './calculators/types.ts';

export const STORAGE_KEY = 'keepmoving_state_v1';

// Automatic in-memory fallback when localStorage is blocked (e.g. Safari Private Mode)
let memoryFallbackState: KeepMovingState | null = null;

export function createDefaultSubscriptions(currency: CurrencyCode): SubscriptionItem[] {
  if (currency === 'INR') {
    return [
      { id: 'sub-stream', name: 'Video Streaming', amount: 649, cycle: 'monthly', category: 'Streaming', active: true },
      { id: 'sub-music', name: 'Music & Cloud', amount: 249, cycle: 'monthly', category: 'Apps', active: true },
      { id: 'sub-gym', name: 'Gym Membership', amount: 1800, cycle: 'monthly', category: 'Fitness', active: true },
      { id: 'sub-food', name: 'Delivery Pass', amount: 399, cycle: 'monthly', category: 'Food', active: true },
      { id: 'sub-apps', name: 'Productivity App', amount: 899, cycle: 'monthly', category: 'Apps', active: true },
    ];
  }
  if (currency === 'SAR') {
    return [
      { id: 'sub-stream', name: 'Video Streaming', amount: 55, cycle: 'monthly', category: 'Streaming', active: true },
      { id: 'sub-music', name: 'Music & Cloud', amount: 32, cycle: 'monthly', category: 'Apps', active: true },
      { id: 'sub-gym', name: 'Gym Membership', amount: 299, cycle: 'monthly', category: 'Fitness', active: true },
      { id: 'sub-food', name: 'Delivery Pass', amount: 29, cycle: 'monthly', category: 'Food', active: true },
      { id: 'sub-apps', name: 'Productivity App', amount: 75, cycle: 'monthly', category: 'Apps', active: true },
    ];
  }
  if (currency === 'AED') {
    return [
      { id: 'sub-stream', name: 'Video Streaming', amount: 55, cycle: 'monthly', category: 'Streaming', active: true },
      { id: 'sub-music', name: 'Music & Cloud', amount: 35, cycle: 'monthly', category: 'Apps', active: true },
      { id: 'sub-gym', name: 'Gym Membership', amount: 320, cycle: 'monthly', category: 'Fitness', active: true },
      { id: 'sub-food', name: 'Delivery Pass', amount: 39, cycle: 'monthly', category: 'Food', active: true },
      { id: 'sub-apps', name: 'Productivity App', amount: 75, cycle: 'monthly', category: 'Apps', active: true },
    ];
  }
  if (currency === 'EUR') {
    return [
      { id: 'sub-stream', name: 'Video Streaming', amount: 15, cycle: 'monthly', category: 'Streaming', active: true },
      { id: 'sub-music', name: 'Music & Cloud', amount: 11, cycle: 'monthly', category: 'Apps', active: true },
      { id: 'sub-gym', name: 'Gym Membership', amount: 45, cycle: 'monthly', category: 'Fitness', active: true },
      { id: 'sub-food', name: 'Delivery Pass', amount: 10, cycle: 'monthly', category: 'Food', active: true },
      { id: 'sub-apps', name: 'Productivity App', amount: 19, cycle: 'monthly', category: 'Apps', active: true },
    ];
  }
  return [
    { id: 'sub-stream', name: 'Video Streaming', amount: 18, cycle: 'monthly', category: 'Streaming', active: true },
    { id: 'sub-music', name: 'Music & Cloud', amount: 14, cycle: 'monthly', category: 'Apps', active: true },
    { id: 'sub-gym', name: 'Gym Membership', amount: 55, cycle: 'monthly', category: 'Fitness', active: true },
    { id: 'sub-food', name: 'Delivery Pass', amount: 12, cycle: 'monthly', category: 'Food', active: true },
    { id: 'sub-apps', name: 'Productivity App', amount: 22, cycle: 'monthly', category: 'Apps', active: true },
  ];
}

export function createDefaultState(currencyOverride?: CurrencyCode): KeepMovingState {
  const currency = currencyOverride ?? detectCurrencyFromTimezone();
  const meta = CURRENCY_META[currency];
  return {
    version: 1,
    saveToDevice: true,
    currency,
    customCurrency: '',
    unit: 'KM',
    privacyOn: false,
    tone: 'CLEAN',
    sfxOn: false,
    activeModule: 'wage',
    completedModules: {
      wage: false,
      phone: false,
      receipt: false,
      buy: false,
      compare: false,
      subs: false,
      reclaim: false,
    },
    wage: {
      salary: meta.sampleSalary,
      payPeriod: 'MONTHLY',
      commuteCost: meta.sampleCommuteCost,
      contractedHours: 40,
      unpaidOvertime: 6,
      workingDays: 5,
      commuteMinutes: 90,
      stressLevel: 6,
      whatIfCutOtHours: 0,
      whatIfTrimCommuteMins: 0,
    },
    phone: {
      age: 25,
      primaryDrain: 'Short-Form Reels / TikTok',
      dailyTime: '05:30',
      basis: '24H',
      whatIfReclaimMins: 0,
    },
    receipt: {
      dailyTime: '03:00',
      primaryLeak: 'Bedtime Doomscroll',
      hourlyRate: meta.defaultHourlyFallback,
      importWageFromModule01: true,
      thumbMetersPerHour: 90,
      enableThumbDistance: true,
    },
    buy: {
      itemName: 'Flagship Phone',
      price: meta.phonePrice,
      expectedUses: 365,
      customHourlyRate: meta.defaultHourlyFallback,
      importWageFromModule01: true,
    },
    compare: {
      offerA: {
        label: 'Current Office Role',
        salary: meta.sampleSalary,
        commuteCost: meta.sampleCommuteCost,
        contractedHours: 40,
        unpaidOvertime: 6,
        officeDaysPerWeek: 5,
        commuteMinutesPerOfficeDay: 90,
        stressLevel: 6,
      },
      offerB: {
        label: 'Hybrid / WFH Offer',
        salary: Math.round(meta.sampleSalary * 0.96),
        commuteCost: Math.round(meta.sampleCommuteCost * 0.35),
        contractedHours: 40,
        unpaidOvertime: 2,
        officeDaysPerWeek: 2,
        commuteMinutesPerOfficeDay: 70,
        stressLevel: 4,
      },
    },
    subs: {
      items: createDefaultSubscriptions(currency),
      annualReturnPct: 7,
      customHourlyRate: meta.defaultHourlyFallback,
      importWageFromModule01: true,
    },
    reclaim: {
      scrollTrimEnabled: true,
      dailyScrollTrimMins: 45,
      subsCutEnabled: true,
      subsMonthlyTarget: Math.round(meta.sampleCommuteCost * 0.12),
      commuteTrimEnabled: false,
      commuteDaysTrimPerWeek: 1,
      checkedDays: [],
      note: '30-Day Time & Money Reclaim',
    },
    goals: {
      monthlyFreeHoursGoal: 20,
      monthlySubsBudget: Math.round(
        createDefaultSubscriptions(currency).reduce(
          (sum, it) => sum + (it.cycle === 'yearly' ? it.amount / 12 : it.amount),
          0,
        ) * 0.8,
      ),
    },
    scenarios: [],
    wishlist: [],
    history: [],
  };
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

function sanitizeOffer(raw: unknown, fallback: JobOfferInputs): JobOfferInputs {
  if (!raw || typeof raw !== 'object') return fallback;
  const o = raw as Record<string, unknown>;
  return {
    label: typeof o.label === 'string' && o.label.trim() ? o.label.slice(0, 60) : fallback.label,
    salary: clampNum(o.salary, 0, 100_000_000, fallback.salary),
    commuteCost: clampNum(o.commuteCost, 0, 100_000_000, fallback.commuteCost),
    contractedHours: clampNum(o.contractedHours, 0, 168, fallback.contractedHours),
    unpaidOvertime: clampNum(o.unpaidOvertime, 0, 100, fallback.unpaidOvertime),
    officeDaysPerWeek: clampNum(o.officeDaysPerWeek, 0, 7, fallback.officeDaysPerWeek),
    commuteMinutesPerOfficeDay: clampNum(o.commuteMinutesPerOfficeDay, 0, 600, fallback.commuteMinutesPerOfficeDay),
    stressLevel: clampNum(o.stressLevel, 1, 10, fallback.stressLevel),
  };
}

const VALID_SUB_CATS = new Set<SubscriptionCategory>(['Streaming', 'Apps', 'Fitness', 'Food', 'Other']);
const VALID_WISHLIST_STATUS = new Set<BuyWishlistStatus>(['waiting', 'bought', 'skipped']);

export function sanitizeState(raw: unknown): KeepMovingState {
  const def = createDefaultState();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Record<string, unknown>;
  if (obj.version !== 1) return def;

  const validCurrencies = new Set(['SAR', 'INR', 'AED', 'USD', 'EUR']);
  const currency = (validCurrencies.has(String(obj.currency)) ? obj.currency : def.currency) as CurrencyCode;
  const customCurrency = typeof obj.customCurrency === 'string' ? sanitizeCurrencyCode(obj.customCurrency) : '';
  const unit = obj.unit === 'MI' ? 'MI' : 'KM';
  const tone = obj.tone === 'SPICY' ? 'SPICY' : 'CLEAN';
  const validModules = new Set(['wage', 'phone', 'receipt', 'buy', 'compare', 'subs', 'reclaim', 'ledger']);
  const activeModule = (validModules.has(String(obj.activeModule)) ? obj.activeModule : 'wage') as KeepMovingState['activeModule'];

  const comp = (obj.completedModules && typeof obj.completedModules === 'object'
    ? obj.completedModules
    : {}) as Record<string, unknown>;
  const w = (obj.wage && typeof obj.wage === 'object' ? obj.wage : {}) as Record<string, unknown>;
  const p = (obj.phone && typeof obj.phone === 'object' ? obj.phone : {}) as Record<string, unknown>;
  const r = (obj.receipt && typeof obj.receipt === 'object' ? obj.receipt : {}) as Record<string, unknown>;
  const b = (obj.buy && typeof obj.buy === 'object' ? obj.buy : {}) as Record<string, unknown>;
  const cmp = (obj.compare && typeof obj.compare === 'object' ? obj.compare : {}) as Record<string, unknown>;
  const s = (obj.subs && typeof obj.subs === 'object' ? obj.subs : {}) as Record<string, unknown>;
  const rc = (obj.reclaim && typeof obj.reclaim === 'object' ? obj.reclaim : {}) as Record<string, unknown>;

  const rawItems = Array.isArray(s.items) ? s.items : null;
  const items: SubscriptionItem[] = rawItems
    ? rawItems
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .slice(0, 50)
        .map((it, idx) => ({
          id: typeof it.id === 'string' && it.id.trim() ? it.id.slice(0, 48) : `sub-${idx}`,
          name: typeof it.name === 'string' && it.name.trim() ? it.name.slice(0, 48) : 'Subscription',
          amount: clampNum(it.amount, 0, 10_000_000, 0),
          cycle: it.cycle === 'yearly' ? 'yearly' : 'monthly',
          category: (VALID_SUB_CATS.has(it.category as SubscriptionCategory) ? it.category : 'Other') as SubscriptionCategory,
          active: typeof it.active === 'boolean' ? it.active : true,
        }))
    : createDefaultSubscriptions(currency);

  const rawHistory = Array.isArray(obj.history) ? obj.history : [];
  const history: HistorySnapshot[] = rawHistory
    .filter((h): h is Record<string, unknown> => Boolean(h && typeof h === 'object'))
    .slice(-60)
    .map((h, idx) => ({
      id: typeof h.id === 'string' && h.id.trim() ? h.id.slice(0, 48) : `snap-${idx}`,
      dateISO: typeof h.dateISO === 'string' && h.dateISO.trim() ? h.dateISO.slice(0, 32) : new Date().toISOString(),
      label: typeof h.label === 'string' ? h.label.slice(0, 60) : '',
      currency: (validCurrencies.has(String(h.currency)) ? h.currency : currency) as CurrencyCode,
      trueHourly: clampNum(h.trueHourly, 0, 1_000_000, 0),
      phoneDailyHours: clampNum(h.phoneDailyHours, 0, 24, 0),
      receiptDailyHours: clampNum(h.receiptDailyHours, 0, 24, 0),
      subsMonthly: clampNum(h.subsMonthly, 0, 10_000_000, 0),
    }));

  const rawWishlist = Array.isArray(obj.wishlist) ? obj.wishlist : [];
  const wishlist: BuyWishlistItem[] = rawWishlist
    .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
    .slice(0, 50)
    .map((it, idx) => ({
      id: typeof it.id === 'string' && it.id.trim() ? it.id.slice(0, 48) : `wish-${idx}`,
      name: typeof it.name === 'string' && it.name.trim() ? it.name.slice(0, 80) : 'Saved Item',
      price: clampNum(it.price, 0, 100_000_000, 0),
      expectedUses: Math.round(clampNum(it.expectedUses, 1, 100_000, 1)),
      addedAtISO:
        typeof it.addedAtISO === 'string' && it.addedAtISO.trim()
          ? it.addedAtISO.slice(0, 32)
          : new Date().toISOString(),
      cooldownHours: Math.round(clampNum(it.cooldownHours, 1, 720, 72)),
      status: VALID_WISHLIST_STATUS.has(it.status as BuyWishlistStatus)
        ? (it.status as BuyWishlistStatus)
        : 'waiting',
    }));

  const meta = CURRENCY_META[currency];

  const validPayPeriods = new Set<PayPeriod>(['MONTHLY', 'ANNUAL', 'BIWEEKLY', 'HOURLY']);
  const payPeriod = (validPayPeriods.has(String(w.payPeriod) as PayPeriod) ? w.payPeriod : 'MONTHLY') as PayPeriod;

  const rawChecked = Array.isArray(rc.checkedDays) ? rc.checkedDays : [];
  const checkedDays = Array.from(
    new Set(
      rawChecked
        .map((d) => (typeof d === 'number' && Number.isFinite(d) ? Math.floor(d) : NaN))
        .filter((d) => Number.isFinite(d) && d >= 1 && d <= 30),
    ),
  ).sort((a, b) => a - b);

  const rawGoals = (obj.goals && typeof obj.goals === 'object' ? obj.goals : {}) as Record<string, unknown>;
  const goals = {
    monthlyFreeHoursGoal: clampNum(rawGoals.monthlyFreeHoursGoal, 1, 500, def.goals.monthlyFreeHoursGoal),
    monthlySubsBudget: clampNum(rawGoals.monthlySubsBudget, 0, 10_000_000, Math.round(meta.sampleCommuteCost * 0.2)),
  };

  const rawScenarios = Array.isArray(obj.scenarios) ? obj.scenarios : [];
  const scenarios: SavedScenario[] = rawScenarios
    .filter((sc): sc is Record<string, unknown> => Boolean(sc && typeof sc === 'object'))
    .slice(-20)
    .map((sc, idx) => {
      const scCurrency = (validCurrencies.has(String(sc.currency)) ? sc.currency : currency) as CurrencyCode;
      const scCustomCurrency =
        typeof sc.customCurrency === 'string' ? sanitizeCurrencyCode(sc.customCurrency) : '';
      const scWage = (sc.wage && typeof sc.wage === 'object' ? sc.wage : {}) as Record<string, unknown>;
      const scPhone = (sc.phone && typeof sc.phone === 'object' ? sc.phone : {}) as Record<string, unknown>;
      const scReceipt = (sc.receipt && typeof sc.receipt === 'object' ? sc.receipt : {}) as Record<string, unknown>;
      const scSubs = (sc.subs && typeof sc.subs === 'object' ? sc.subs : {}) as Record<string, unknown>;
      const scReclaim = (sc.reclaim && typeof sc.reclaim === 'object' ? sc.reclaim : {}) as Record<string, unknown>;
      const scSummary = (sc.summary && typeof sc.summary === 'object' ? sc.summary : {}) as Record<string, unknown>;
      const scPayPeriod = (validPayPeriods.has(String(scWage.payPeriod) as PayPeriod)
        ? scWage.payPeriod
        : 'MONTHLY') as PayPeriod;
      const scItemsRaw = Array.isArray(scSubs.items) ? scSubs.items : null;
      const scItems: SubscriptionItem[] = scItemsRaw
        ? scItemsRaw
            .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
            .slice(0, 50)
            .map((it, i) => ({
              id: typeof it.id === 'string' && it.id.trim() ? it.id.slice(0, 48) : `sub-${i}`,
              name: typeof it.name === 'string' && it.name.trim() ? it.name.slice(0, 48) : 'Subscription',
              amount: clampNum(it.amount, 0, 10_000_000, 0),
              cycle: it.cycle === 'yearly' ? 'yearly' : 'monthly',
              category: (VALID_SUB_CATS.has(it.category as SubscriptionCategory) ? it.category : 'Other') as SubscriptionCategory,
              active: typeof it.active === 'boolean' ? it.active : true,
            }))
        : createDefaultSubscriptions(scCurrency);
      const scCheckedRaw = Array.isArray(scReclaim.checkedDays) ? scReclaim.checkedDays : [];
      const scCheckedDays = Array.from(
        new Set(
          scCheckedRaw
            .map((d) => (typeof d === 'number' && Number.isFinite(d) ? Math.floor(d) : NaN))
            .filter((d) => Number.isFinite(d) && d >= 1 && d <= 30),
        ),
      ).sort((a, b) => a - b);

      return {
        id: typeof sc.id === 'string' && sc.id.trim() ? sc.id.slice(0, 48) : `sc-${idx}`,
        name: typeof sc.name === 'string' && sc.name.trim() ? sc.name.slice(0, 60) : `Scenario ${idx + 1}`,
        savedAtISO:
          typeof sc.savedAtISO === 'string' && sc.savedAtISO.trim()
            ? sc.savedAtISO.slice(0, 32)
            : new Date().toISOString(),
        currency: scCurrency,
        customCurrency: scCustomCurrency,
        wage: {
          salary: clampNum(scWage.salary, 0, 100_000_000, meta.sampleSalary),
          payPeriod: scPayPeriod,
          commuteCost: clampNum(scWage.commuteCost, 0, 100_000_000, meta.sampleCommuteCost),
          contractedHours: clampNum(scWage.contractedHours, 0, 168, def.wage.contractedHours),
          unpaidOvertime: clampNum(scWage.unpaidOvertime, 0, 100, def.wage.unpaidOvertime),
          workingDays: clampNum(scWage.workingDays, 0, 7, def.wage.workingDays),
          commuteMinutes: clampNum(scWage.commuteMinutes, 0, 600, def.wage.commuteMinutes),
          stressLevel: clampNum(scWage.stressLevel, 1, 10, def.wage.stressLevel),
          whatIfCutOtHours: clampNum(scWage.whatIfCutOtHours, 0, 100, 0),
          whatIfTrimCommuteMins: clampNum(scWage.whatIfTrimCommuteMins, 0, 600, 0),
        },
        phone: {
          age: clampNum(scPhone.age, 5, 110, def.phone.age),
          primaryDrain:
            typeof scPhone.primaryDrain === 'string' && scPhone.primaryDrain.trim()
              ? scPhone.primaryDrain.slice(0, 80)
              : def.phone.primaryDrain,
          dailyTime:
            typeof scPhone.dailyTime === 'string' && /^\d{1,2}:\d{2}$/.test(scPhone.dailyTime)
              ? scPhone.dailyTime
              : def.phone.dailyTime,
          basis: scPhone.basis === '16H' ? '16H' : '24H',
          whatIfReclaimMins: clampNum(scPhone.whatIfReclaimMins, 0, 180, 0),
        },
        receipt: {
          dailyTime:
            typeof scReceipt.dailyTime === 'string' && /^\d{1,2}:\d{2}$/.test(scReceipt.dailyTime)
              ? scReceipt.dailyTime
              : def.receipt.dailyTime,
          primaryLeak:
            typeof scReceipt.primaryLeak === 'string' && scReceipt.primaryLeak.trim()
              ? scReceipt.primaryLeak.slice(0, 80)
              : def.receipt.primaryLeak,
          hourlyRate: clampNum(scReceipt.hourlyRate, 0, 1_000_000, meta.defaultHourlyFallback),
          importWageFromModule01:
            typeof scReceipt.importWageFromModule01 === 'boolean' ? scReceipt.importWageFromModule01 : true,
          thumbMetersPerHour: clampNum(scReceipt.thumbMetersPerHour, 0, 1000, 90),
          enableThumbDistance:
            typeof scReceipt.enableThumbDistance === 'boolean' ? scReceipt.enableThumbDistance : true,
        },
        subs: {
          items: scItems,
          annualReturnPct: clampNum(scSubs.annualReturnPct, 0, 30, 7),
          customHourlyRate: clampNum(scSubs.customHourlyRate, 0, 1_000_000, meta.defaultHourlyFallback),
          importWageFromModule01:
            typeof scSubs.importWageFromModule01 === 'boolean' ? scSubs.importWageFromModule01 : true,
        },
        reclaim: {
          scrollTrimEnabled: typeof scReclaim.scrollTrimEnabled === 'boolean' ? scReclaim.scrollTrimEnabled : true,
          dailyScrollTrimMins: clampNum(scReclaim.dailyScrollTrimMins, 0, 240, 45),
          subsCutEnabled: typeof scReclaim.subsCutEnabled === 'boolean' ? scReclaim.subsCutEnabled : true,
          subsMonthlyTarget: clampNum(
            scReclaim.subsMonthlyTarget,
            0,
            10_000_000,
            Math.round(meta.sampleCommuteCost * 0.12),
          ),
          commuteTrimEnabled: typeof scReclaim.commuteTrimEnabled === 'boolean' ? scReclaim.commuteTrimEnabled : false,
          commuteDaysTrimPerWeek: clampNum(scReclaim.commuteDaysTrimPerWeek, 0, 7, 1),
          checkedDays: scCheckedDays,
          note: typeof scReclaim.note === 'string' ? scReclaim.note.slice(0, 80) : '30-Day Time & Money Reclaim',
        },
        summary: {
          trueHourly: clampNum(scSummary.trueHourly, 0, 1_000_000, 0),
          phoneDailyHours: clampNum(scSummary.phoneDailyHours, 0, 24, 0),
          subsMonthly: clampNum(scSummary.subsMonthly, 0, 10_000_000, 0),
        },
      };
    });

  return {
    version: 1,
    saveToDevice: typeof obj.saveToDevice === 'boolean' ? obj.saveToDevice : true,
    currency,
    customCurrency,
    unit,
    privacyOn: Boolean(obj.privacyOn),
    tone,
    sfxOn: Boolean(obj.sfxOn),
    activeModule,
    completedModules: {
      wage: Boolean(comp.wage),
      phone: Boolean(comp.phone),
      receipt: Boolean(comp.receipt),
      buy: Boolean(comp.buy),
      compare: Boolean(comp.compare),
      subs: Boolean(comp.subs),
      reclaim: Boolean(comp.reclaim),
    },
    wage: {
      salary: clampNum(w.salary, 0, 100_000_000, meta.sampleSalary),
      payPeriod,
      commuteCost: clampNum(w.commuteCost, 0, 100_000_000, meta.sampleCommuteCost),
      contractedHours: clampNum(w.contractedHours, 0, 168, def.wage.contractedHours),
      unpaidOvertime: clampNum(w.unpaidOvertime, 0, 100, def.wage.unpaidOvertime),
      workingDays: clampNum(w.workingDays, 0, 7, def.wage.workingDays),
      commuteMinutes: clampNum(w.commuteMinutes, 0, 600, def.wage.commuteMinutes),
      stressLevel: clampNum(w.stressLevel, 1, 10, def.wage.stressLevel),
      whatIfCutOtHours: clampNum(w.whatIfCutOtHours, 0, 100, 0),
      whatIfTrimCommuteMins: clampNum(w.whatIfTrimCommuteMins, 0, 600, 0),
    },
    phone: {
      age: clampNum(p.age, 5, 110, def.phone.age),
      primaryDrain:
        typeof p.primaryDrain === 'string' && p.primaryDrain.trim()
          ? p.primaryDrain.slice(0, 80)
          : def.phone.primaryDrain,
      dailyTime:
        typeof p.dailyTime === 'string' && /^\d{1,2}:\d{2}$/.test(p.dailyTime)
          ? p.dailyTime
          : def.phone.dailyTime,
      basis: p.basis === '16H' ? '16H' : '24H',
      whatIfReclaimMins: clampNum(p.whatIfReclaimMins, 0, 180, 0),
    },
    receipt: {
      dailyTime:
        typeof r.dailyTime === 'string' && /^\d{1,2}:\d{2}$/.test(r.dailyTime)
          ? r.dailyTime
          : def.receipt.dailyTime,
      primaryLeak:
        typeof r.primaryLeak === 'string' && r.primaryLeak.trim()
          ? r.primaryLeak.slice(0, 80)
          : def.receipt.primaryLeak,
      hourlyRate: clampNum(r.hourlyRate, 0, 1_000_000, meta.defaultHourlyFallback),
      importWageFromModule01:
        typeof r.importWageFromModule01 === 'boolean' ? r.importWageFromModule01 : true,
      thumbMetersPerHour: clampNum(r.thumbMetersPerHour, 0, 1000, 90),
      enableThumbDistance:
        typeof r.enableThumbDistance === 'boolean' ? r.enableThumbDistance : true,
    },
    buy: {
      itemName:
        typeof b.itemName === 'string' && b.itemName.trim()
          ? b.itemName.slice(0, 80)
          : def.buy.itemName,
      price: clampNum(b.price, 0, 100_000_000, meta.phonePrice),
      expectedUses: clampNum(b.expectedUses, 1, 100_000, 365),
      customHourlyRate: clampNum(b.customHourlyRate, 0, 1_000_000, meta.defaultHourlyFallback),
      importWageFromModule01:
        typeof b.importWageFromModule01 === 'boolean' ? b.importWageFromModule01 : true,
    },
    compare: {
      offerA: sanitizeOffer(cmp.offerA, {
        ...def.compare.offerA,
        salary: meta.sampleSalary,
        commuteCost: meta.sampleCommuteCost,
      }),
      offerB: sanitizeOffer(cmp.offerB, {
        ...def.compare.offerB,
        salary: Math.round(meta.sampleSalary * 0.96),
        commuteCost: Math.round(meta.sampleCommuteCost * 0.35),
      }),
    },
    subs: {
      items,
      annualReturnPct: clampNum(s.annualReturnPct, 0, 30, 7),
      customHourlyRate: clampNum(s.customHourlyRate, 0, 1_000_000, meta.defaultHourlyFallback),
      importWageFromModule01:
        typeof s.importWageFromModule01 === 'boolean' ? s.importWageFromModule01 : true,
    },
    reclaim: {
      scrollTrimEnabled: typeof rc.scrollTrimEnabled === 'boolean' ? rc.scrollTrimEnabled : true,
      dailyScrollTrimMins: clampNum(rc.dailyScrollTrimMins, 0, 240, 45),
      subsCutEnabled: typeof rc.subsCutEnabled === 'boolean' ? rc.subsCutEnabled : true,
      subsMonthlyTarget: clampNum(rc.subsMonthlyTarget, 0, 10_000_000, Math.round(meta.sampleCommuteCost * 0.12)),
      commuteTrimEnabled: typeof rc.commuteTrimEnabled === 'boolean' ? rc.commuteTrimEnabled : false,
      commuteDaysTrimPerWeek: clampNum(rc.commuteDaysTrimPerWeek, 0, 7, 1),
      checkedDays,
      note: typeof rc.note === 'string' ? rc.note.slice(0, 80) : '30-Day Time & Money Reclaim',
    },
    goals,
    scenarios,
    wishlist,
    history,
  };
}

export function loadPersistedState(): KeepMovingState {
  if (memoryFallbackState) return memoryFallbackState;
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createDefaultState();
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    return sanitizeState(parsed);
  } catch {
    return memoryFallbackState ?? createDefaultState();
  }
}

export function persistState(state: KeepMovingState): void {
  memoryFallbackState = state;
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (!state.saveToDevice) {
      window.localStorage.removeItem(STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Graceful Safari Private Mode / quota fallback via memoryFallbackState
  }
}

export function clearAllPersistedData(currency?: CurrencyCode): KeepMovingState {
  const fresh = createDefaultState(currency);
  memoryFallbackState = fresh;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore storage denial
  }
  return fresh;
}

export interface BackupEnvelope {
  app: 'keepmoving.co.in';
  schemaVersion: 1;
  exportedAt: string;
  state: KeepMovingState;
}

export function serializeBackup(state: KeepMovingState): string {
  const payload: BackupEnvelope = {
    app: 'keepmoving.co.in',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    state,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseBackup(
  rawJson: string,
): { ok: true; state: KeepMovingState } | { ok: false; error: string } {
  if (!rawJson || typeof rawJson !== 'string') {
    return { ok: false, error: 'Selected file is empty.' };
  }
  if (rawJson.length > 2_000_000) {
    return { ok: false, error: 'Backup file exceeds the 2 MB safety limit.' };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'File is not valid JSON.' };
  }
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Backup JSON must contain an object.' };
  }
  const obj = parsed as Record<string, unknown>;
  const candidate =
    obj.state && typeof obj.state === 'object' ? (obj.state as Record<string, unknown>) : obj;
  if (candidate.version !== 1) {
    return { ok: false, error: 'Unsupported backup format or schema version.' };
  }
  return { ok: true, state: sanitizeState(candidate) };
}

