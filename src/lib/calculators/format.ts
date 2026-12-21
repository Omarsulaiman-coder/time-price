import type { CurrencyCode, DistanceUnit } from './types.ts';

export const SUPPORTED_CURRENCIES: CurrencyCode[] = ['SAR', 'INR', 'AED', 'USD', 'EUR'];

export const CURRENCY_META: Record<
  CurrencyCode,
  {
    code: CurrencyCode;
    symbol: string;
    locale: string;
    sampleSalary: number;
    sampleCommuteCost: number;
    defaultHourlyFallback: number;
    coffeePrice: number;
    flightPrice: number;
    phonePrice: number;
  }
> = {
  SAR: {
    code: 'SAR',
    symbol: 'SAR',
    locale: 'en-US',
    sampleSalary: 14000,
    sampleCommuteCost: 950,
    defaultHourlyFallback: 65,
    coffeePrice: 22,
    flightPrice: 1250,
    phonePrice: 4499,
  },
  INR: {
    code: 'INR',
    symbol: '₹',
    locale: 'en-IN',
    sampleSalary: 125000,
    sampleCommuteCost: 8500,
    defaultHourlyFallback: 650,
    coffeePrice: 280,
    flightPrice: 12500,
    phonePrice: 79900,
  },
  AED: {
    code: 'AED',
    symbol: 'AED',
    locale: 'en-US',
    sampleSalary: 16000,
    sampleCommuteCost: 1100,
    defaultHourlyFallback: 75,
    coffeePrice: 24,
    flightPrice: 1400,
    phonePrice: 4699,
  },
  USD: {
    code: 'USD',
    symbol: '$',
    locale: 'en-US',
    sampleSalary: 6200,
    sampleCommuteCost: 440,
    defaultHourlyFallback: 34,
    coffeePrice: 6,
    flightPrice: 380,
    phonePrice: 1199,
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    locale: 'en-IE',
    sampleSalary: 4800,
    sampleCommuteCost: 320,
    defaultHourlyFallback: 28,
    coffeePrice: 4.5,
    flightPrice: 290,
    phonePrice: 1149,
  },
};

export function detectCurrencyFromTimezone(tz?: string): CurrencyCode {
  let resolved = tz;
  if (!resolved) {
    try {
      resolved = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    } catch {
      resolved = '';
    }
  }
  const lower = resolved.toLowerCase();
  if (lower.includes('riyadh') || lower.includes('saudi')) return 'SAR';
  if (lower.includes('kolkata') || lower.includes('calcutta') || lower.includes('india')) return 'INR';
  if (lower.includes('dubai') || lower.includes('abu_dhabi')) return 'AED';
  if (
    lower.startsWith('europe/') &&
    !lower.includes('london') &&
    !lower.includes('zurich')
  ) {
    return 'EUR';
  }
  return 'USD';
}

export function sanitizeCurrencyCode(raw: string): string {
  const cleaned = raw.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);
  return cleaned.length >= 2 ? cleaned : '';
}

export function resolveDisplayCurrency(currency: CurrencyCode, customCurrency?: string): string {
  const clean = customCurrency ? sanitizeCurrencyCode(customCurrency) : '';
  return clean || currency;
}

export function getCurrencySymbol(currency: CurrencyCode | string): string {
  if (currency in CURRENCY_META) {
    return CURRENCY_META[currency as CurrencyCode].symbol;
  }
  return currency;
}

export function formatMoney(
  amount: number,
  currency: CurrencyCode | string,
  options: { decimals?: number; privacyOn?: boolean } = {},
): string {
  if (options.privacyOn) {
    return `${currency} REDACTED`;
  }
  const locale = currency in CURRENCY_META ? CURRENCY_META[currency as CurrencyCode].locale : 'en-US';
  const safe = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  const decimals = options.decimals ?? (safe >= 1000 ? 0 : 2);
  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safe);

  if (currency === 'INR') return `₹${formatted}`;
  if (currency === 'USD') return `$${formatted}`;
  if (currency === 'EUR') return `€${formatted}`;
  return `${currency} ${formatted}`;
}

export function formatNumber(value: number, currency: CurrencyCode | string, decimals = 0): string {
  const safe = Number.isFinite(value) ? value : 0;
  const locale = currency in CURRENCY_META ? CURRENCY_META[currency as CurrencyCode].locale : 'en-US';
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safe);
}

/**
 * Scrub pasted commas, currency codes/symbols, whitespace, and parse finite positive number.
 */
export function scrubDecimalInput(raw: string): number {
  const cleaned = raw
    .replace(/,/g, '')
    .replace(/[^\d.-]/g, '')
    .trim();
  if (!cleaned || cleaned === '-' || cleaned === '.') return 0;
  const parsed = Number.parseFloat(cleaned);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return parsed;
}

/**
 * Parse HH:MM or decimal hours cleanly, clamped strictly to [0, 1440] minutes (24:00).
 */
export function parseTimeToMinutes(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed) return 0;

  if (trimmed.includes(':')) {
    const [hPart, mPart] = trimmed.split(':');
    const h = Math.max(0, Number.parseInt(hPart || '0', 10) || 0);
    const m = Math.max(0, Math.min(59, Number.parseInt(mPart || '0', 10) || 0));
    return Math.min(1440, h * 60 + m);
  }

  const decimalHours = scrubDecimalInput(trimmed);
  return Math.min(1440, Math.max(0, Math.round(decimalHours * 60)));
}

export function formatMinutesToHHMM(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(1440, Math.round(totalMinutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function stepTimeString(raw: string, deltaMinutes: number): string {
  const current = parseTimeToMinutes(raw);
  return formatMinutesToHHMM(current + deltaMinutes);
}

export function formatDistance(km: number, unit: DistanceUnit): string {
  const safeKm = Number.isFinite(km) ? Math.max(0, km) : 0;
  if (unit === 'MI') {
    const miles = safeKm * 0.621371;
    return `${miles.toFixed(1)} mi`;
  }
  return `${safeKm.toFixed(1)} km`;
}
