import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight, Check, Copy, Eye, FileDown, FileText, Link2, Lock, ShieldCheck, X } from 'lucide-react';
import type { PageId } from '../lib/calculators/types.ts';
import { buildToolShareUrl, LEAD_CAMPAIGN_LINKS } from '../lib/routing.ts';
import { SupporterTipCard } from './MonetizationBlocks.tsx';

const GUIDE_PAGES = [
  { page: 1, label: 'Cover & Controls', src: '/guide-pages/page-1.png?v=2' },
  { page: 2, label: 'Tools 01–04', src: '/guide-pages/page-2.png?v=2' },
  { page: 3, label: 'Tools 05–08', src: '/guide-pages/page-3.png?v=2' },
  { page: 4, label: 'Backups & Shortcuts', src: '/guide-pages/page-4.png?v=2' },
] as const;

interface ProtocolPageProps {
  onOpenFocusedTool?: (page: PageId) => void;
}

export function ProtocolPage({ onOpenFocusedTool }: ProtocolPageProps = {}) {
  const [downloadState, setDownloadState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [activeView, setActiveView] = useState<'all' | 1 | 2 | 3 | 4>('all');
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  const handleCopyCampaignLink = async (page: PageId) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const url = buildToolShareUrl(page, true, origin);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedSlug(page);
      window.setTimeout(() => setCopiedSlug((prev) => (prev === page ? null : prev)), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  useEffect(() => {
    if (!previewOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPreviewOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [previewOpen]);

  const handleDownloadPdf = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (downloadState === 'loading') return;
    setDownloadState('loading');
    try {
      const response = await fetch('/keepmoving-user-guide.pdf', { cache: 'no-store' });
      if (!response.ok) throw new Error('PDF not available');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'keepmoving-user-guide.pdf';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      setDownloadState('done');
      window.setTimeout(() => setDownloadState('idle'), 2500);
    } catch {
      setDownloadState('error');
      window.setTimeout(() => setDownloadState('idle'), 3000);
    }
  };

  const openPreviewAt = (view: 'all' | 1 | 2 | 3 | 4) => {
    setActiveView(view);
    setPreviewOpen(true);
  };

  const visiblePages =
    activeView === 'all' ? GUIDE_PAGES : GUIDE_PAGES.filter((item) => item.page === activeView);

  return (
    <div className="space-y-6">
      {/* Featured Dark Architectural Field Guide Showcase with Real Fanned Page Previews */}
      <section className="km-grad-card km-grad-card-dark km-hatch-surface relative overflow-hidden rounded-2xl bg-neutral-950 p-6 text-white sm:p-8 lg:p-10">
        <div className="km-hairline-sweep" aria-hidden="true" />
        <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 z-20 font-mono text-[10px] leading-none text-white/30">+</span>
        <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 z-20 font-mono text-[10px] leading-none text-white/30">+</span>
        <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 z-20 font-mono text-[10px] leading-none text-white/30">+</span>
        <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 z-20 font-mono text-[10px] leading-none text-white/30">+</span>

        <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-400">
              <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>05 · Printable Field Guide (PDF)</span>
            </div>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              The complete 4-page handbook
            </h2>
            <p className="mt-3 max-w-[48ch] text-sm leading-relaxed text-neutral-300">
              Visual diagrams for all eight calculators, AES-GCM 256-bit encrypted backups, offline PWA install steps, and every keyboard shortcut—formatted cleanly for A4 printing.
            </p>

            {downloadState === 'error' && (
              <p className="mt-2 font-mono text-xs text-rose-400">
                Could not fetch the PDF file. Please try again after reloading.
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => openPreviewAt('all')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-white px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.08em] text-neutral-950 transition-colors hover:bg-neutral-200"
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
                <span>Preview Guide</span>
              </button>
              <a
                href="/keepmoving-user-guide.pdf"
                download="keepmoving-user-guide.pdf"
                onClick={handleDownloadPdf}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/25 bg-white/5 px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.08em] text-white transition-colors hover:border-white/60"
              >
                {downloadState === 'done' ? (
                  <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                ) : (
                  <FileDown className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {downloadState === 'loading'
                    ? 'Downloading…'
                    : downloadState === 'done'
                      ? 'Downloaded'
                      : 'Download PDF'}
                </span>
              </a>
            </div>
          </div>

          {/* Fanned Real PDF Page Spread */}
          <div className="flex items-center justify-center lg:col-span-6 lg:justify-end">
            <div className="group relative flex h-[220px] w-full max-w-[380px] items-center justify-center sm:h-[240px]">
              {[
                {
                  page: 3 as const,
                  src: '/guide-pages/page-3.png?v=2',
                  cls: 'z-10 -translate-x-24 rotate-[-9deg] group-hover:-translate-x-28 group-hover:rotate-[-11deg]',
                },
                {
                  page: 2 as const,
                  src: '/guide-pages/page-2.png?v=2',
                  cls: 'z-20 translate-x-24 rotate-[9deg] group-hover:translate-x-28 group-hover:rotate-[11deg]',
                },
                {
                  page: 1 as const,
                  src: '/guide-pages/page-1.png?v=2',
                  cls: 'z-30 -translate-y-1 shadow-[0_20px_50px_rgba(0,0,0,0.65)] group-hover:-translate-y-2.5',
                },
              ].map((sheet) => (
                <button
                  key={sheet.page}
                  type="button"
                  onClick={() => openPreviewAt(sheet.page)}
                  aria-label={`Preview PDF guide page ${sheet.page}`}
                  className={`absolute w-[142px] overflow-hidden rounded-lg border border-white/20 bg-white shadow-2xl transition-transform duration-300 km-ease sm:w-[158px] ${sheet.cls}`}
                >
                  <img
                    src={sheet.src}
                    alt={`KeepMoving handbook page ${sheet.page}`}
                    className="block aspect-[210/297] w-full object-cover object-top"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Architectural 2x2 Specification Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="km-grad-card rounded-2xl bg-surface p-6 sm:p-7">
          <div className="flex items-center gap-2 border-b border-slate-200/80 pb-3.5 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-600 dark:border-white/10 dark:text-emerald-400">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <h2>01 · 100% Client-Side Execution</h2>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-neutral-300">
            KeepMoving.co.in runs entirely inside your browser with zero backend servers, zero analytics beacons, zero user accounts, and zero personal inputs serialized into URLs (hash routes store static page slugs only).
            When &ldquo;Save to Device&rdquo; is enabled, all diagnostics, saved scenarios, freedom goals, and check-in history persist locally under <code className="font-semibold text-slate-950 dark:text-white">keepmoving_state_v1</code> with automatic in-memory fallback for private browsing sessions.
          </p>
        </section>

        <section className="km-grad-card rounded-2xl bg-surface p-6 sm:p-7">
          <div className="flex items-center gap-2 border-b border-slate-200/80 pb-3.5 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-amber-600 dark:border-white/10 dark:text-amber-400">
            <Lock className="h-4 w-4" aria-hidden="true" />
            <h2>02 · True Privacy Mode &amp; Honest Caveat</h2>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-neutral-300">
            Activating <strong className="text-slate-950 dark:text-white">Privacy: ON</strong> (or pressing <strong className="text-slate-950 dark:text-white">[P]</strong> on desktop) replaces sensitive DOM text nodes and offscreen PNG canvas outputs with amber-hatched <code className="text-amber-600 dark:text-amber-400">REDACTED</code> labels—never CSS <code className="text-slate-950 dark:text-white">filter: blur()</code>.
            Honest scope note: Privacy Mode protects screen sharing, shoulders, and exported PNG share cards; it does not encrypt active memory against local browser DevTools inspection on your own machine.
          </p>
        </section>

        <section className="km-grad-card rounded-2xl bg-surface p-6 sm:p-7">
          <h2 className="border-b border-slate-200/80 pb-3.5 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-slate-950 dark:border-white/10 dark:text-white">
            03 · Open Formulas Across All 8 Tools
          </h2>
          <ul className="mt-4 space-y-2.5 font-mono text-xs leading-relaxed text-slate-600 dark:text-neutral-300">
            <li className="border-l-2 border-emerald-500/60 pl-3">
              01 Wage converts Monthly, Annual, Bi-weekly, or Hourly inputs to a 4.33 wks/mo baseline and divides net pay (clamped at 0) by contracted + unpaid OT + commute hours.
            </li>
            <li className="border-l-2 border-rose-500/60 pl-3">
              02 Phone uses age 80 as an illustrative benchmark (switching to a 10-year window for ages 80+) with selectable 24H or 16H waking-day denominators.
            </li>
            <li className="border-l-2 border-amber-500/60 pl-3">
              03 Receipt labels financial estimates as &ldquo;Potential Time Value&rdquo; and marks thumb travel (default 90 m/hr) as an optional illustrative benchmark.
            </li>
            <li className="border-l-2 border-brand/60 pl-3">
              05 Buy Check, 06 Compare, 07 Subs, and 08 Reclaim sync directly to your 01 Wage effective hourly rate, with optional CSV/JSON exports that neutralize spreadsheet formulas.
            </li>
          </ul>
        </section>

        <section className="km-grad-card rounded-2xl bg-surface p-6 sm:p-7">
          <h2 className="border-b border-slate-200/80 pb-3.5 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-rose-600 dark:border-white/10 dark:text-rose-400">
            04 · Offline Use &amp; Non-Advice Disclaimer
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-neutral-300">
            Install KeepMoving as a local app via your browser menu (or the Install button when prompted) to launch offline anytime.
            All calculations, verdicts, and exported cards are illustrative personal diagnostics for reflection and planning only—not financial, tax, medical, or legal advice.
          </p>
        </section>
      </div>

      <SupporterTipCard />

      {/* Section 06 · Single-Tool Direct Share Links (Lead With One Tool) */}
      <section className="km-grad-card rounded-2xl bg-surface p-6 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200/80 pb-4 dark:border-white/10">
          <div>
            <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-brand">
              <Link2 className="h-4 w-4" aria-hidden="true" />
              <h2>06 · Single-Tool Share Links (Lead With One)</h2>
            </div>
            <p className="mt-2 max-w-[66ch] text-sm text-slate-600 dark:text-neutral-300">
              Send visitors straight into <strong className="text-slate-950 dark:text-white">one focused calculator</strong> per post instead of the whole 8-tool hub. Focused links hide navigation clutter until the visitor clicks &ldquo;See all 8 tools&rdquo;—and never put personal numbers in URLs.
            </p>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400">
            Format: /#/&lt;tool&gt;?focus=1
          </span>
        </div>

        <div className="mt-5 divide-y divide-slate-200/80 dark:divide-white/10">
          {LEAD_CAMPAIGN_LINKS.map((item) => {
            const relativeUrl = `/#/${item.page}?focus=1`;
            const isCopied = copiedSlug === item.page;
            return (
              <div
                key={item.page}
                className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-[11px] font-bold text-slate-400 tabular-nums">
                      {item.code}
                    </span>
                    <span className="font-display text-sm font-bold text-slate-950 dark:text-white">
                      {item.label}
                    </span>
                    {item.flagship && (
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-600 dark:text-emerald-400">
                        Top Lead
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-neutral-400">
                    {item.angle}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <code className="hidden rounded-md bg-slate-100 px-2.5 py-1 font-mono text-[11px] text-slate-700 md:inline dark:bg-white/[0.06] dark:text-neutral-300">
                    {relativeUrl}
                  </code>
                  <button
                    type="button"
                    onClick={() => void handleCopyCampaignLink(item.page)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-surface px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-800 transition-colors hover:border-brand hover:text-brand dark:border-white/15 dark:text-neutral-200"
                  >
                    {isCopied ? (
                      <Check className="h-3 w-3 text-emerald-500" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3 w-3" aria-hidden="true" />
                    )}
                    <span>{isCopied ? 'Copied' : 'Copy link'}</span>
                  </button>
                  {onOpenFocusedTool && (
                    <button
                      type="button"
                      onClick={() => onOpenFocusedTool(item.page)}
                      className="inline-flex items-center gap-1 rounded-lg bg-brand px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-brand-fg transition-colors hover:bg-brand-hover"
                    >
                      <span>Open</span>
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {previewOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="no-print fixed inset-0 z-[130] flex flex-col bg-black/85 p-3 sm:p-5"
            role="dialog"
            aria-modal="true"
            aria-label="User Guide Preview"
            onClick={() => setPreviewOpen(false)}
          >
            <div
              className="mx-auto flex h-full w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-950 text-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex shrink-0 flex-col gap-2.5 border-b border-neutral-800 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5">
                    <FileText className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                    <span className="font-mono text-xs font-bold uppercase tracking-[0.12em]">
                      User Guide Preview · 4 Pages (A4)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewOpen(false)}
                    aria-label="Close user guide preview"
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-neutral-700 text-neutral-300 transition-colors hover:bg-neutral-900 hover:text-white sm:hidden"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveView('all')}
                    className={`rounded-lg px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.06em] transition-colors ${
                      activeView === 'all'
                        ? 'bg-white text-black'
                        : 'border border-neutral-700 text-neutral-300 hover:bg-neutral-900'
                    }`}
                  >
                    All
                  </button>
                  {GUIDE_PAGES.map((item) => (
                    <button
                      key={item.page}
                      type="button"
                      onClick={() => setActiveView(item.page)}
                      className={`rounded-lg px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.06em] transition-colors ${
                        activeView === item.page
                          ? 'bg-white text-black'
                          : 'border border-neutral-700 text-neutral-300 hover:bg-neutral-900'
                      }`}
                    >
                      P{item.page}
                    </button>
                  ))}
                  <a
                    href="/keepmoving-user-guide.pdf"
                    download="keepmoving-user-guide.pdf"
                    onClick={handleDownloadPdf}
                    className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-black transition-colors hover:bg-emerald-400 sm:ml-1"
                  >
                    {downloadState === 'done' ? (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {downloadState === 'loading'
                      ? 'Saving…'
                      : downloadState === 'done'
                        ? 'Saved'
                        : 'PDF'}
                  </a>
                  <button
                    type="button"
                    onClick={() => setPreviewOpen(false)}
                    aria-label="Close user guide preview"
                    className="ml-1 hidden h-8 w-8 items-center justify-center rounded-lg border border-neutral-700 text-neutral-300 transition-colors hover:bg-neutral-900 hover:text-white sm:inline-flex"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto bg-neutral-900 p-4 sm:p-6">
                <div className="mx-auto flex max-w-3xl flex-col gap-6">
                  {visiblePages.map((item) => (
                    <figure key={item.page} className="overflow-hidden rounded-xl border border-neutral-700 bg-white shadow-xl">
                      <figcaption className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-slate-600">
                        <span>Page {item.page} of 4</span>
                        <span>{item.label}</span>
                      </figcaption>
                      <img
                        src={item.src}
                        alt={`KeepMoving User Guide page ${item.page}: ${item.label}`}
                        className="block h-auto w-full"
                      />
                    </figure>
                  ))}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
