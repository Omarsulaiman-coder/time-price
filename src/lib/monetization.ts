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
  enabled: false,
  badge: 'ZERO-CLOUD SUPPORT',
  title: 'Keep KeepMoving Free & Tracker-Free',
  description:
    'No logins, no ad networks, no analytics scripts. Support ongoing development with a one-time tip.',
  ctaLabel: 'Leave a Tip',
  url: '',
};

export const SPONSOR_SLOT: SponsorSlotConfig = {
  enabled: false,
  badge: 'OPEN SLOT',
  headline: 'Static Sponsor Slot \u00B7 Zero Tracking Pixels',
  tagline:
    'One monochrome plain-link placement for privacy tools, indie dev utilities, or focus apps. Flat monthly rate, zero third-party scripts.',
  ctaLabel: 'Inquire',
  url: '',
  isPaidSponsor: false,
};

export const CONTEXTUAL_OFFERS: Partial<Record<PageId, ContextualOffer>> = {
  wage: {
    enabled: false,
    badge: 'AFFILIATE',
    title: 'Partner Tool',
    description: 'Add a relevant finance or productivity partner URL and flip enabled to true.',
    ctaLabel: 'Explore',
    url: '',
    sponsored: true,
  },
  phone: {
    enabled: false,
    badge: 'AFFILIATE',
    title: 'Focus & Screen-Time Partner',
    description: 'Add a focus or app-blocker referral URL and flip enabled to true.',
    ctaLabel: 'Explore',
    url: '',
    sponsored: true,
  },
  receipt: {
    enabled: false,
    badge: 'AFFILIATE',
    title: 'Focus & Screen-Time Partner',
    description: 'Add a focus or app-blocker referral URL and flip enabled to true.',
    ctaLabel: 'Explore',
    url: '',
    sponsored: true,
  },
  compare: {
    enabled: false,
    badge: 'AFFILIATE',
    title: 'Career Partner Tool',
    description: 'Add a career or remote-work partner referral URL and flip enabled to true.',
    ctaLabel: 'Explore',
    url: '',
    sponsored: true,
  },
  protocol: {
    enabled: false,
    badge: 'AFFILIATE',
    title: 'Zero-Log Privacy Stack Partner',
    description: 'Add a privacy VPN, encrypted email, or password manager referral URL and flip enabled to true.',
    ctaLabel: 'Explore',
    url: '',
    sponsored: true,
  },
};

export const PARTNER_DISCLOSURE =
  'Zero-tracker policy: every guide, tip, and partner link on this site is a plain HTML URL with no tracking pixels, cookies, or third-party scripts. Outbound partner links use URL referral codes and may earn a small commission at no extra cost to you.';