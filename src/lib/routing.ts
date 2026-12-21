import type { PageId } from './calculators/types.ts';

const VALID_PAGES = new Set<PageId>([
  'home',
  'wage',
  'phone',
  'receipt',
  'buy',
  'compare',
  'subs',
  'reclaim',
  'ledger',
  'protocol',
]);

export interface ParsedRoute {
  page: PageId;
  focused: boolean;
}

export interface LeadCampaignLink {
  page: Exclude<PageId, 'home' | 'protocol' | 'ledger'>;
  code: string;
  label: string;
  angle: string;
  flagship?: boolean;
}

export const LEAD_CAMPAIGN_LINKS: LeadCampaignLink[] = [
  {
    page: 'receipt',
    code: '03',
    label: 'Doomscroll Receipt',
    angle: 'Best for short-form video hooks & shareable thermal slips',
    flagship: true,
  },
  {
    page: 'wage',
    code: '01',
    label: 'True Hourly Wage',
    angle: 'Best for salary, commute & unpaid overtime threads',
    flagship: true,
  },
  {
    page: 'compare',
    code: '06',
    label: 'Job Offer Comparator',
    angle: 'Best for Office vs. Remote / Hybrid career posts',
    flagship: true,
  },
  {
    page: 'phone',
    code: '02',
    label: 'Phone Life-Cost',
    angle: 'Visual 10×10 life horizon matrix for screen-time posts',
  },
  {
    page: 'buy',
    code: '05',
    label: 'Should I Buy This?',
    angle: 'Impulse-spend check converting price tags into workdays',
  },
  {
    page: 'subs',
    code: '07',
    label: 'Subscription Bleed',
    angle: '10-year compounded cost of forgotten monthly charges',
  },
  {
    page: 'reclaim',
    code: '08',
    label: '30-Day Reclaim Plan',
    angle: 'Follow-up challenge after someone sees their first score',
  },
];

export const PAGE_DOCUMENT_META: Record<PageId, { title: string; description: string }> = {
  home: {
    title: 'KeepMoving.co.in — True Hourly Wage & Life-Cost Calculator',
    description:
      'Calculate your true hourly wage, phone life-cost, job offers, subscription bleed, and purchase trade-offs — 100% locally in your browser with zero tracking.',
  },
  wage: {
    title: 'True Hourly Wage Calculator — KeepMoving.co.in',
    description:
      'Find what you actually earn per hour after commute expenses, transit time, and unpaid overtime — 100% privately in your browser.',
  },
  phone: {
    title: 'Phone Life-Cost Calculator — KeepMoving.co.in',
    description:
      'See how many full years and 24-hour days your daily phone usage consumes on an interactive 10×10 horizon matrix.',
  },
  receipt: {
    title: 'Doomscroll Receipt Generator — KeepMoving.co.in',
    description:
      'Turn daily scrolling into a printable thermal receipt showing annual hours, Potential Time Value, thumb distance, and books equivalent.',
  },
  buy: {
    title: 'Should I Buy This? (Work-Hours Check) — KeepMoving.co.in',
    description:
      'Convert any price tag into real working hours, 8-hour shifts, and percentage of monthly net pay before you spend.',
  },
  compare: {
    title: 'Job Offer Comparator (Office vs. Remote) — KeepMoving.co.in',
    description:
      'Compare two job offers side-by-side after commute expenses, office days, and unpaid overtime.',
  },
  subs: {
    title: 'Subscription Bleed Calculator — KeepMoving.co.in',
    description:
      'Audit recurring monthly charges, total work hours funding them, and 10-year compounded opportunity cost.',
  },
  reclaim: {
    title: '30-Day Time & Money Reclaim Plan — KeepMoving.co.in',
    description:
      'Track concrete daily targets over 30 days and measure real hours and money reclaimed locally on your device.',
  },
  ledger: {
    title: 'Device Ledger & Annual Report — KeepMoving.co.in',
    description:
      'Review all diagnostics, private check-in snapshots, CSV/JSON backups, and printable annual summaries.',
  },
  protocol: {
    title: 'Privacy Protocol, Direct Links & Field Guide — KeepMoving.co.in',
    description:
      'Open formulas, zero-blur Privacy Mode details, direct single-tool campaign links, and the printable 4-page PDF handbook.',
  },
};

function parseValidPage(raw: string | null | undefined): PageId | null {
  if (!raw) return null;
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned) return 'home';
  return VALID_PAGES.has(cleaned as PageId) ? (cleaned as PageId) : null;
}

function isTruthyFocusFlag(value: string | null): boolean {
  if (!value) return false;
  const normalized = value.trim().toLowerCase();
  return normalized === '1' || normalized === 'true' || normalized === 'yes';
}

/**
 * Parses static route slug only (never reads user financial/personal data from URL).
 * Example: "#/wage" -> "wage", "#/" or "" -> "home", "#/receipt?focus=1" -> "receipt".
 */
export function parsePageFromHash(hash: string): PageId {
  const cleaned = hash.replace(/^#\/?/, '').split('?')[0];
  return parseValidPage(cleaned) ?? 'home';
}

/**
 * Parses route and optional single-tool focus flag from hash and optional search string.
 * Only static allowlisted tool slugs ("wage", "receipt", etc.) and boolean focus=1 are read.
 * All other query parameters are ignored so personal data is never pulled from URLs.
 */
export function parseRouteFromLocation(hash: string, search = ''): ParsedRoute {
  const strippedHash = hash.replace(/^#\/?/, '');
  const [hashPathRaw, hashQueryRaw = ''] = strippedHash.split('?');
  const hashPage = hashPathRaw.trim() ? parseValidPage(hashPathRaw) : null;

  const hashParams = new URLSearchParams(hashQueryRaw);
  const searchParams = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);

  const queryTool =
    parseValidPage(searchParams.get('tool')) ?? parseValidPage(searchParams.get('lead'));
  const page = hashPage ?? queryTool ?? 'home';

  const focused =
    page !== 'home' &&
    page !== 'protocol' &&
    (isTruthyFocusFlag(hashParams.get('focus')) || isTruthyFocusFlag(searchParams.get('focus')));

  return { page, focused };
}

export function formatHashForPage(page: PageId, focused = false): string {
  if (page === 'home') return '#/';
  if (focused && page !== 'protocol') return `#/${page}?focus=1`;
  return `#/${page}`;
}

/**
 * Builds a clean, privacy-safe shareable URL targeting a single tool.
 */
export function buildToolShareUrl(page: PageId, focused = true, origin = ''): string {
  const hash = formatHashForPage(page, focused);
  const base = origin ? origin.replace(/\/+$/, '') : '';
  return `${base}/${hash}`;
}
