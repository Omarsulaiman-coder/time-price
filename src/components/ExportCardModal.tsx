import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, EyeOff, Share2, Smartphone, X } from 'lucide-react';
import { buildPlainTextSummary } from '../lib/calculators/shareText.ts';
import {
  getExportFilename,
  renderShareCardDataUrl,
  type ExportModuleKey,
} from '../lib/pngExporter.ts';
import type {
  BuyResult,
  CurrencyCode,
  DistanceUnit,
  ExportFormat,
  JobCompareResult,
  KeepMovingState,
  PhoneResult,
  ReceiptResult,
  ReclaimResult,
  SubscriptionsResult,
  WageResult,
} from '../lib/calculators/types.ts';
import { playSynthCue } from '../lib/audio.ts';

interface ExportCardModalProps {
  open: boolean;
  module: ExportModuleKey;
  state: KeepMovingState;
  wageResult: WageResult;
  phoneResult: PhoneResult;
  receiptResult: ReceiptResult;
  buyResult?: BuyResult;
  compareResult?: JobCompareResult;
  subsResult?: SubscriptionsResult;
  reclaimResult?: ReclaimResult;
  currency: CurrencyCode | string;
  unit: DistanceUnit;
  onTogglePrivacy: () => void;
  onClose: () => void;
}

const FORMAT_OPTIONS: Array<{ id: ExportFormat; label: string; dims: string }> = [
  { id: 'story', label: 'STORY', dims: '1080×1920' },
  { id: 'feed', label: 'FEED', dims: '1080×1350' },
  { id: 'thermal', label: 'THERMAL SLIP', dims: '900×1260' },
];

export function ExportCardModal({
  open,
  module,
  state,
  wageResult,
  phoneResult,
  receiptResult,
  buyResult,
  compareResult,
  subsResult,
  reclaimResult,
  currency,
  unit,
  onTogglePrivacy,
  onClose,
}: ExportCardModalProps) {
  const [format, setFormat] = useState<ExportFormat>(
    module === 'receipt' ? 'thermal' : module === 'report' ? 'story' : 'feed',
  );
  const [dataUrl, setDataUrl] = useState<string>('');
  const [rendering, setRendering] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  useEffect(() => {
    setFormat(module === 'receipt' ? 'thermal' : module === 'report' ? 'story' : 'feed');
  }, [module, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setRendering(true);

    void renderShareCardDataUrl({
      module,
      format,
      currency,
      unit,
      privacyOn: state.privacyOn,
      state,
      wageResult,
      phoneResult,
      receiptResult,
      buyResult,
      compareResult,
      subsResult,
      reclaimResult,
    })
      .then((url) => {
        if (!cancelled) {
          setDataUrl(url);
          setRendering(false);
        }
      })
      .catch(() => {
        if (!cancelled) setRendering(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    open,
    module,
    format,
    currency,
    unit,
    state,
    wageResult,
    phoneResult,
    receiptResult,
    buyResult,
    compareResult,
    subsResult,
    reclaimResult,
  ]);

  if (!open) return null;

  const filename = getExportFilename(module, state.privacyOn);

  const handleDownload = () => {
    if (!dataUrl) return;
    playSynthCue('click', state.sfxOn);
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const summaryText = buildPlainTextSummary({
    module,
    currency: String(currency),
    unit,
    privacyOn: state.privacyOn,
    state,
    wageResult,
    phoneResult,
    receiptResult,
    buyResult,
    compareResult,
    subsResult,
    reclaimResult,
  });

  const handleCopySummary = async () => {
    playSynthCue('click', state.sfxOn);
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopiedText(true);
      window.setTimeout(() => setCopiedText(false), 1800);
    } catch {
      setShareNote('Clipboard blocked — press Ctrl/Cmd+C after selecting.');
    }
  };

  const handleShareNative = async () => {
    if (!dataUrl) return;
    playSynthCue('click', state.sfxOn);
    setShareNote(null);
    try {
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], filename, { type: 'image/png' });
      const nav = navigator as Navigator & {
        canShare?: (data: ShareData) => boolean;
      };
      if (nav.share && (!nav.canShare || nav.canShare({ files: [file] }))) {
        await nav.share({
          title: 'KeepMoving.co.in Diagnostic',
          text: summaryText,
          files: [file],
        });
      } else if (nav.share) {
        await nav.share({
          title: 'KeepMoving.co.in Diagnostic',
          text: summaryText,
        });
      } else {
        await handleCopySummary();
        setShareNote('Native Share unavailable on this browser — summary copied instead.');
      }
    } catch (err) {
      if ((err as { name?: string })?.name !== 'AbortError') {
        setShareNote('Could not open share sheet — use Download PNG or Copy Summary.');
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 p-3 sm:p-6 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-[920px] flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-surface shadow-2xl dark:border-white/15">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-3.5 dark:border-white/10">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-brand">
              Offscreen 2D PNG Studio
            </p>
            <h2
              id="export-modal-title"
              className="font-mono text-xs font-bold uppercase tracking-[0.12em] text-slate-950 dark:text-white"
            >
              Export Share Card // {filename}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="rounded-lg border border-slate-200 bg-surface-2 p-1.5 text-slate-600 hover:text-slate-950 dark:border-white/12 dark:text-neutral-400 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 grid-cols-1 overflow-y-auto md:grid-cols-12">
          <div className="flex flex-col justify-between border-b border-slate-200/80 p-5 md:col-span-5 md:border-r md:border-b-0 dark:border-white/10">
            <div className="space-y-5">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400">
                  Output Format
                </p>
                <div className="mt-2 space-y-2">
                  {FORMAT_OPTIONS.map((opt) => {
                    const active = format === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          playSynthCue('click', state.sfxOn);
                          setFormat(opt.id);
                        }}
                        className={`flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 font-mono text-xs transition-colors ${
                          active
                            ? 'border-brand bg-brand-soft text-slate-950 dark:text-white'
                            : 'border-slate-200/90 bg-surface-2 text-slate-700 hover:border-slate-400 dark:border-white/12 dark:text-neutral-300'
                        }`}
                      >
                        <span className="font-bold">{opt.label}</span>
                        <span className="text-[10px] opacity-80">{opt.dims}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400">
                  Export Redaction Guard
                </p>
                <button
                  type="button"
                  aria-pressed={state.privacyOn}
                  onClick={() => {
                    playSynthCue('click', state.sfxOn);
                    onTogglePrivacy();
                  }}
                  className={`mt-2.5 flex w-full items-center justify-center gap-2 rounded-lg border px-3 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.1em] ${
                    state.privacyOn
                      ? 'border-amber-500/60 bg-amber-500/15 text-amber-600 dark:text-amber-400'
                      : 'border-slate-200 bg-surface text-slate-900 dark:border-white/15 dark:text-white'
                  }`}
                >
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Privacy Mode: {state.privacyOn ? 'ON (Redacted)' : 'OFF'}</span>
                </button>
                <p className="mt-2 font-mono text-[10px] leading-relaxed text-slate-500 dark:text-neutral-400">
                  Sensitive salary, rate, age, and value figures are drawn directly as amber-hatched{' '}
                  <code className="font-semibold text-amber-600 dark:text-amber-400">REDACTED</code>{' '}
                  blocks onto the PNG pixels when active.
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                disabled={!dataUrl || rendering}
                onClick={handleDownload}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-brand px-4 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-brand-fg hover:bg-brand-hover disabled:opacity-50"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>{rendering ? 'Rendering PNG...' : 'Download PNG'}</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!dataUrl || rendering}
                  onClick={() => void handleShareNative()}
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-surface-2 px-3 py-2 font-mono text-[11px] font-semibold text-slate-800 hover:border-brand disabled:opacity-50 dark:border-white/12 dark:text-neutral-200"
                >
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Share</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopySummary()}
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-surface-2 px-3 py-2 font-mono text-[11px] font-semibold text-slate-800 hover:border-brand dark:border-white/12 dark:text-neutral-200"
                >
                  {copiedText ? (
                    <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{copiedText ? 'Copied!' : 'Copy Text'}</span>
                </button>
              </div>

              {shareNote && (
                <p className="font-mono text-[10px] leading-relaxed text-amber-600 dark:text-amber-400">
                  {shareNote}
                </p>
              )}

              <p className="flex items-start gap-2 font-mono text-[10px] leading-relaxed text-slate-500 dark:text-neutral-400">
                <Smartphone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
                <span>
                  Inside WhatsApp or Instagram, press and hold the card preview to save directly to Photos.
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center justify-center bg-surface-2 p-5 md:col-span-7">
            {dataUrl ? (
              <img
                src={dataUrl}
                alt={`Rendered ${format} PNG share card preview`}
                className="max-h-[62vh] w-auto rounded-lg border border-slate-200/80 object-contain shadow-xl dark:border-white/15"
              />
            ) : (
              <div className="flex h-64 w-48 items-center justify-center rounded-lg border border-slate-200 font-mono text-xs text-slate-500 dark:border-white/10">
                RENDERING CANVAS...
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
