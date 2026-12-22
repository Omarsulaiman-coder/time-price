import { ArrowUpRight, Heart, Mail, ShieldCheck, Sparkles } from 'lucide-react';
import type { PageId } from '../lib/calculators/types.ts';
import {
  CONTEXTUAL_OFFERS,
  PARTNER_DISCLOSURE,
  SPONSOR_SLOT,
  TIP_JAR,
} from '../lib/monetization.ts';

export function ContextualPartnerCard({ pageId }: { pageId: PageId }) {
  const offer = CONTEXTUAL_OFFERS[pageId];
  if (!offer || !offer.enabled) return null;

  return (
    <aside
      aria-label={offer.title}
      className="no-print mt-6 rounded-2xl border border-slate-200/90 bg-surface-2/60 p-4 transition-colors dark:border-white/10"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-surface px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:border-white/12 dark:text-neutral-400">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              {offer.badge}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400 dark:text-neutral-500">
              {'Plain Link \u00B7 Zero Trackers'}
            </span>
          </div>
          <p className="text-sm font-semibold text-slate-900 dark:text-white">{offer.title}</p>
          <p className="text-xs text-slate-600 dark:text-neutral-400">{offer.description}</p>
        </div>

        <a
          href={offer.url}
          target="_blank"
          rel={offer.sponsored ? 'noopener noreferrer sponsored' : 'noopener noreferrer'}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-brand px-3.5 py-2 font-mono text-xs font-semibold text-brand-fg transition-opacity hover:opacity-90"
        >
          <span>{offer.ctaLabel}</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>
    </aside>
  );
}

export function StaticSponsorSlot() {
  if (!SPONSOR_SLOT.enabled) return null;

  const isMailto = SPONSOR_SLOT.url.startsWith('mailto:');

  return (
    <aside
      aria-label="Static sponsor placement"
      className="no-print rounded-2xl border border-dashed border-slate-300/90 bg-surface-2/40 px-4 py-3 dark:border-white/15"
    >
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-2">
            <span className="rounded border border-slate-200 bg-surface px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-slate-500 dark:border-white/12 dark:text-neutral-400">
              {SPONSOR_SLOT.badge}
            </span>
            <span className="truncate text-xs font-semibold text-slate-900 dark:text-white">
              {SPONSOR_SLOT.headline}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-neutral-400">{SPONSOR_SLOT.tagline}</p>
        </div>

        <a
          href={SPONSOR_SLOT.url}
          target={isMailto ? undefined : '_blank'}
          rel={
            isMailto
              ? undefined
              : SPONSOR_SLOT.isPaidSponsor
                ? 'noopener noreferrer sponsored'
                : 'noopener noreferrer'
          }
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-surface px-3 py-1.5 font-mono text-[11px] font-semibold text-slate-800 transition-colors hover:border-brand hover:text-slate-950 dark:border-white/15 dark:text-neutral-200 dark:hover:text-white"
        >
          {isMailto ? (
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{SPONSOR_SLOT.ctaLabel}</span>
        </a>
      </div>
    </aside>
  );
}

export function SupporterTipCard() {
  if (!TIP_JAR.enabled) return null;

  return (
    <section
      aria-label="Support zero-cloud infrastructure"
      className="no-print rounded-2xl border border-slate-200 bg-surface p-5 dark:border-white/15"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-surface-2 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500 dark:border-white/12 dark:text-neutral-400">
            <Heart className="h-3 w-3" aria-hidden="true" />
            {TIP_JAR.badge}
          </span>
          <h3 className="text-base font-semibold text-slate-950 dark:text-white">
            {TIP_JAR.title}
          </h3>
          <p className="max-w-xl text-xs leading-relaxed text-slate-600 dark:text-neutral-400">
            {TIP_JAR.description}
          </p>
        </div>

        <a
          href={TIP_JAR.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-brand px-4 py-2.5 font-mono text-xs font-semibold text-brand-fg transition-opacity hover:opacity-90"
        >
          <span>{TIP_JAR.ctaLabel}</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>

      <p className="mt-4 flex items-start gap-2 border-t border-slate-200/80 pt-3 font-mono text-[10px] leading-relaxed text-slate-500 dark:border-white/10 dark:text-neutral-400">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{PARTNER_DISCLOSURE}</span>
      </p>
    </section>
  );
}