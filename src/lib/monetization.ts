import type { PageId } from './calculators/types.ts';

export interface TipJarConfig {
  enabled: boolean;
  badge: string;
  title: string;
  description: string;
  ctaLabel: string;
  url: string;
}

export interface SponsorSlotConfig {
  enabled: boolean;
  badge: 'SPONSOR' | 'OPEN SLOT';
  headline: string;
  tagline: string;
  ctaLabel: string;
  url: string;
  isPaidSponsor: boolean;
}

export interface ContextualOffer {
  enabled: boolean;
  badge: 'GUIDE' | 'PARTNER' | 'AFFILIATE';
  title: string;
  description: string;
  ctaLabel: string;
  url: string;
  sponsored: boolean;
}

export const TIP_JAR: TipJarConfig = {
  enabled: true,
  badge: 'ZERO-CLOUD SUPPORT',
  title: 'Keep KeepMoving Free & Tracker-Free',
  description:
    'No logins, no ad networks, no analytics scripts. If these calculators saved you hours or exposed a leak, you can support ongoing development with a one-time tip.',
  ctaLabel: 'Leave a Tip',
  url: 'https://sulaiman124.gumroad.com/',
};

export const SPONSOR_SLOT: SponsorSlotConfig = {
  enabled: true,
  badge: 'OPEN SLOT',
  headline: 'Static Sponsor Slot \u00B7 Zero Tracking Pixels',
  tagline:
    'One monochrome plain-link placement for privacy tools, indie dev utilities, or focus apps. Flat monthly rate, zero third-party scripts.',
  ctaLabel: 'Inquire',
  url: 'mailto:myworkstation330@gmail.com?subject=KeepMoving%20Static%20Sponsor%20Slot',
  isPaidSponsor: false,
};

export const CONTEXTUAL_OFFERS: Partial<Record<PageId, ContextualOffer>> = {
  wage: {
    enabled: true,
    badge: 'GUIDE',
    title: 'Money & Debt Command System',
    description:
      'Turn your real hourly wage into a concrete cash-flow and debt-elimination playbook.',
    ctaLabel: 'View Guide',
    url: 'https://sulaiman124.gumroad.com/l/money-debt-command',
    sponsored: false,
  },
  buy: {
    enabled: true,
    badge: 'GUIDE',
    title: 'Money & Debt Command System',
    description:
      'A structured spending and debt-reset framework for stopping impulse leaks before they compound.',
    ctaLabel: 'View Guide',
    url: 'https://sulaiman124.gumroad.com/l/money-debt-command',
    sponsored: false,
  },
  subs: {
    enabled: true,
    badge: 'GUIDE',
    title: 'Money & Debt Command System',
    description:
      'Audit recurring bleed and redirect reclaimed cash flow with a repeatable monthly system.',
    ctaLabel: 'View Guide',
    url: 'https://sulaiman124.gumroad.com/l/money-debt-command',
    sponsored: false,
  },
  phone: {
    enabled: true,
    badge: 'GUIDE',
    title: '50 Handbook System',
    description:
      'Actionable daily protocols to cut frictionless screen time and reclaim deep-focus blocks.',
    ctaLabel: 'View Handbook',
    url: 'https://sulaiman124.gumroad.com/l/50-handbook-system',
    sponsored: false,
  },
  receipt: {
    enabled: true,
    badge: 'GUIDE',
    title: '50 Handbook System',
    description:
      'Replace passive doomscrolling with structured habits you can actually sustain offline.',
    ctaLabel: 'View Handbook',
    url: 'https://sulaiman124.gumroad.com/l/50-handbook-system',
    sponsored: false,
  },
  reclaim: {
    enabled: true,
    badge: 'GUIDE',
    title: '50 Handbook System',
    description:
      'Pair your 30-day reclaim streak with concise, distraction-free execution playbooks.',
    ctaLabel: 'View Handbook',
    url: 'https://sulaiman124.gumroad.com/l/50-handbook-system',
    sponsored: false,
  },
  compare: {
    enabled: false,
    badge: 'AFFILIATE',
    title: 'Partner Career / Focus Tool',
    description: 'Replace with a relevant job-search or focus partner using a plain referral URL.',
    ctaLabel: 'Explore',
    url: 'https://example.com/?via=keepmoving',
    sponsored: true,
  },
  protocol: {
    enabled: false,
    badge: 'AFFILIATE',
    title: 'Zero-Log Privacy Stack Partner',
    description: 'Replace with a privacy VPN, encrypted email, or password manager referral URL.',
    ctaLabel: 'Explore',
    url: 'https://example.com/?via=keepmoving',
    sponsored: true,
  },
};

export const PARTNER_DISCLOSURE =
  'Zero-tracker policy: every guide, tip, and partner link on this site is a plain HTML URL with no tracking pixels, cookies, or third-party scripts. Outbound partner links use URL referral codes and may earn a small commission at no extra cost to you.';