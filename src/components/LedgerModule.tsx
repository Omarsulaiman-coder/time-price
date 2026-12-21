import React, { useState } from 'react';
import {
  ArrowUpRight,
  BookmarkPlus,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  HardDrive,
  Layers,
  Lock,
  Play,
  Printer,
  Scale,
  Smartphone,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import { formatDistance, formatMoney } from '../lib/calculators/format.ts';
import { buildHistoryCsv, buildSubscriptionsCsv, downloadCsv } from '../lib/csvExporter.ts';
import type {
  BuyResult,
  CurrencyCode,
  DistanceUnit,
  FreedomGoals,
  JobCompareResult,
  KeepMovingState,
  ModuleId,
  PhoneResult,
  ReceiptResult,
  ReclaimResult,
  SubscriptionsResult,
  WageResult,
} from '../lib/calculators/types.ts';
import type { ExportModuleKey } from '../lib/pngExporter.ts';
import { playSynthCue } from '../lib/audio.ts';
import { diffScenarios } from '../lib/calculators/scenarioDiff.ts';
import { decryptBackup, encryptBackup, isEncryptedBackup } from '../lib/encryptedBackup.ts';
import { parseBackup, serializeBackup } from '../lib/storage.ts';
import { FreedomGoalBar } from './FreedomGoalBar.tsx';
import { FreedomRunwayCard } from './FreedomRunwayCard.tsx';

interface LedgerModuleProps {
  state: KeepMovingState;
  wageResult: WageResult;
  phoneResult: PhoneResult;
  receiptResult: ReceiptResult;
  buyResult: BuyResult;
  compareResult: JobCompareResult;
  subsResult: SubscriptionsResult;
  reclaimResult?: ReclaimResult;
  pausedMonthlySubs?: number;
  projectedMonthlyFreeHours?: number;
  currency: CurrencyCode;
  displayCurrency?: string;
  unit: DistanceUnit;
  onJumpModule: (mod: ModuleId) => void;
  onOpenExport: (mod: ExportModuleKey) => void;
  onSaveSnapshot: (label: string) => void;
  onDeleteSnapshot: (id: string) => void;
  onSaveScenario?: (name: string) => void;
  onLoadScenario?: (id: string) => void;
  onDeleteScenario?: (id: string) => void;
  onGoalsChange?: (patch: Partial<FreedomGoals>) => void;
  onInstallApp?: () => void;
  onToggleSaveToDevice: () => void;
  onImportState: (next: KeepMovingState) => void;
  onClearAllData: () => void;
}

function handleSpotlightMove(e: React.MouseEvent<HTMLElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
}

function handleSpotlightLeave(e: React.MouseEvent<HTMLElement>) {
  e.currentTarget.style.setProperty('--mx', '-400px');
  e.currentTarget.style.setProperty('--my', '-400px');
}

export function LedgerModule({
  state,
  wageResult,
  phoneResult,
  receiptResult,
  buyResult,
  compareResult,
  subsResult,
  reclaimResult,
  pausedMonthlySubs = 0,
  projectedMonthlyFreeHours = 0,
  currency,
  displayCurrency,
  unit,
  onJumpModule,
  onOpenExport,
  onSaveSnapshot,
  onDeleteSnapshot,
  onSaveScenario,
  onLoadScenario,
  onDeleteScenario,
  onGoalsChange,
  onInstallApp,
  onToggleSaveToDevice,
  onImportState,
  onClearAllData,
}: LedgerModuleProps) {
  const activeCurrency = displayCurrency || currency;
  const [wipedNotice, setWipedNotice] = useState(false);
  const [backupNotice, setBackupNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [snapLabel, setSnapLabel] = useState('');
  const [scenarioName, setScenarioName] = useState('');
  const [diffIdA, setDiffIdA] = useState('');
  const [diffIdB, setDiffIdB] = useState('');
  const [ledgerTab, setLedgerTab] = useState<'overview' | 'scenarios' | 'data'>('overview');
  const [chartMetric, setChartMetric] = useState<'wage' | 'screen'>('wage');
  const [cryptoModal, setCryptoModal] = useState<'lock' | 'unlock' | null>(null);
  const [passphrase, setPassphrase] = useState('');
  const [cryptoError, setCryptoError] = useState<string | null>(null);
  const [cryptoBusy, setCryptoBusy] = useState(false);
  const [pendingEncryptedRaw, setPendingEncryptedRaw] = useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const handleExportJson = () => {
    playSynthCue('click', state.sfxOn);
    const json = serializeBackup(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const dateStamp = new Date().toISOString().slice(0, 10);
    const link = document.createElement('a');
    link.href = url;
    link.download = `keepmoving-backup-${dateStamp}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setBackupNotice({
      kind: 'ok',
      text: `BACKUP DOWNLOADED — keepmoving-backup-${dateStamp}.json (${state.history.length} check-in${state.history.length === 1 ? '' : 's'}).`,
    });
    window.setTimeout(() => setBackupNotice(null), 4000);
  };

  const handleExportSubsCsv = () => {
    playSynthCue('click', state.sfxOn);
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadCsv(`keepmoving-subscriptions-${dateStamp}.csv`, buildSubscriptionsCsv(state.subs.items, activeCurrency));
    setBackupNotice({
      kind: 'ok',
      text: `SUBS CSV EXPORTED — keepmoving-subscriptions-${dateStamp}.csv (${state.subs.items.length} row${state.subs.items.length === 1 ? '' : 's'}).`,
    });
    window.setTimeout(() => setBackupNotice(null), 4000);
  };

  const handleExportHistoryCsv = () => {
    playSynthCue('click', state.sfxOn);
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadCsv(`keepmoving-checkins-${dateStamp}.csv`, buildHistoryCsv(state.history));
    setBackupNotice({
      kind: 'ok',
      text: `CHECK-INS CSV EXPORTED — keepmoving-checkins-${dateStamp}.csv (${state.history.length} row${state.history.length === 1 ? '' : 's'}).`,
    });
    window.setTimeout(() => setBackupNotice(null), 4000);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      if (isEncryptedBackup(text)) {
        setPendingEncryptedRaw(text);
        setPassphrase('');
        setCryptoError(null);
        setCryptoModal('unlock');
        return;
      }
      const parsed = parseBackup(text);
      if (!parsed.ok) {
        setBackupNotice({ kind: 'err', text: `IMPORT REJECTED — ${parsed.error}` });
        return;
      }
      playSynthCue('click', state.sfxOn);
      onImportState({ ...parsed.state, activeModule: 'ledger' });
      setBackupNotice({
        kind: 'ok',
        text: `BACKUP RESTORED — ${parsed.state.history.length} check-in${parsed.state.history.length === 1 ? '' : 's'} & ${parsed.state.subs.items.length} subscriptions loaded locally.`,
      });
      window.setTimeout(() => setBackupNotice(null), 4000);
    } catch {
      setBackupNotice({ kind: 'err', text: 'IMPORT FAILED — Could not read the selected file.' });
    }
  };

  const handleConfirmLockExport = async (e: React.FormEvent) => {
    e.preventDefault();
    setCryptoError(null);
    setCryptoBusy(true);
    try {
      const res = await encryptBackup(serializeBackup(state), passphrase);
      if (!res.ok) {
        setCryptoError(res.error);
        return;
      }
      const blob = new Blob([res.data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const dateStamp = new Date().toISOString().slice(0, 10);
      const link = document.createElement('a');
      link.href = url;
      link.download = `keepmoving-backup-locked-${dateStamp}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      playSynthCue('click', state.sfxOn);
      setCryptoModal(null);
      setPassphrase('');
      setBackupNotice({
        kind: 'ok',
        text: `ENCRYPTED BACKUP DOWNLOADED — keepmoving-backup-locked-${dateStamp}.json (AES-GCM 256-bit).`,
      });
      window.setTimeout(() => setBackupNotice(null), 4500);
    } finally {
      setCryptoBusy(false);
    }
  };

  const handleConfirmUnlockImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingEncryptedRaw) return;
    setCryptoError(null);
    setCryptoBusy(true);
    try {
      const dec = await decryptBackup(pendingEncryptedRaw, passphrase);
      if (!dec.ok) {
        setCryptoError(dec.error);
        return;
      }
      const parsed = parseBackup(dec.plainJson);
      if (!parsed.ok) {
        setCryptoError(parsed.error);
        return;
      }
      playSynthCue('click', state.sfxOn);
      onImportState({ ...parsed.state, activeModule: 'ledger' });
      setCryptoModal(null);
      setPendingEncryptedRaw(null);
      setPassphrase('');
      setBackupNotice({
        kind: 'ok',
        text: `ENCRYPTED BACKUP UNLOCKED — ${parsed.state.history.length} check-in${parsed.state.history.length === 1 ? '' : 's'} & ${parsed.state.subs.items.length} subscriptions restored locally.`,
      });
      window.setTimeout(() => setBackupNotice(null), 4500);
    } finally {
      setCryptoBusy(false);
    }
  };

  const completedKeys = ['wage', 'phone', 'receipt', 'buy', 'compare', 'subs', 'reclaim'] as const;
  const completedCount = completedKeys.filter((k) => state.completedModules[k]).length;

  const history = state.history;
  const values = history.map((h) => (chartMetric === 'wage' ? h.trueHourly : h.phoneDailyHours));
  const minVal = values.length ? Math.min(...values) * 0.9 : 0;
  const maxVal = values.length ? Math.max(...values) * 1.1 || 10 : 10;
  const range = Math.max(0.1, maxVal - minVal);

  const svgW = 640;
  const svgH = 168;
  const padX = 28;
  const padY = 20;
  const points = history.map((snap, i) => {
    const x =
      history.length === 1
        ? svgW / 2
        : padX + (i / (history.length - 1)) * (svgW - padX * 2);
    const val = chartMetric === 'wage' ? snap.trueHourly : snap.phoneDailyHours;
    const y = svgH - padY - ((val - minVal) / range) * (svgH - padY * 2);
    return { x, y, val, snap };
  });
  const polyline = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const deltaPct =
    history.length >= 2 && values[0] > 0
      ? ((values[values.length - 1] - values[0]) / values[0]) * 100
      : null;

  return (
    <div className="km-stage-enter space-y-6">
      {/* Signature Dark Architectural Command Center Banner */}
      <div className="km-grad-card km-grad-card-dark km-hatch-surface relative overflow-hidden rounded-2xl bg-neutral-950 p-6 text-white sm:p-8">
        <div className="km-hairline-sweep" aria-hidden="true" />
        <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 z-20 font-mono text-[10px] leading-none text-white/30">+</span>
        <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 z-20 font-mono text-[10px] leading-none text-white/30">+</span>
        <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 z-20 font-mono text-[10px] leading-none text-white/30">+</span>
        <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 z-20 font-mono text-[10px] leading-none text-white/30">+</span>

        <div className="relative z-10 flex flex-wrap items-end justify-between gap-6">
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-emerald-400">
              04 · Local Device Ledger
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white">
              Unified Diagnostic Summary
            </h2>
            <div className="mt-4 max-w-sm">
              <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-neutral-400">
                <span>Calibration Progress</span>
                <span className="text-emerald-400 tabular-nums">{completedCount} / 7 tools</span>
              </div>
              <div className="flex h-2 w-full gap-1.5">
                {completedKeys.map((k) => (
                  <div
                    key={k}
                    className={`h-full flex-1 rounded-sm transition-colors ${
                      state.completedModules[k] ? 'bg-emerald-500' : 'bg-white/12'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                playSynthCue('click', state.sfxOn);
                onOpenExport('report');
              }}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-white px-4 py-2 font-mono text-xs font-semibold uppercase tracking-[0.08em] text-neutral-950 transition-colors hover:bg-neutral-200"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>Combined Report PNG</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playSynthCue('click', state.sfxOn);
                window.print();
              }}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-white/25 bg-white/5 px-4 py-2 font-mono text-xs font-semibold uppercase tracking-[0.08em] text-white transition-colors hover:border-white/60"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>Print / PDF</span>
            </button>
          </div>
        </div>
      </div>

      {/* Section Tabs (hidden during print so Print/PDF includes full annual report) */}
      <div
        role="tablist"
        aria-label="Device Ledger sections"
        className="no-print grid grid-cols-1 gap-2 rounded-2xl border border-slate-200/80 bg-surface p-2 sm:grid-cols-3 dark:border-white/10"
      >
        {(
          [
            {
              id: 'overview',
              label: 'Overview',
              meta: `${completedCount}/7 calibrated`,
            },
            {
              id: 'scenarios',
              label: 'Scenarios & Growth',
              meta: `${state.scenarios.length} saved · 10y curve`,
            },
            {
              id: 'data',
              label: 'History & Backups',
              meta: `${history.length} ${history.length === 1 ? 'check-in' : 'check-ins'} · AES-GCM`,
            },
          ] as const
        ).map((tab) => {
          const active = ledgerTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                playSynthCue('click', state.sfxOn);
                setLedgerTab(tab.id);
              }}
              className={`flex items-center justify-between gap-2 rounded-xl px-4 py-3 text-left transition-colors ${
                active
                  ? 'bg-brand text-brand-fg shadow-sm'
                  : 'text-slate-700 hover:bg-surface-2 hover:text-slate-950 dark:text-neutral-300 dark:hover:text-white'
              }`}
            >
              <span className="font-mono text-xs font-bold uppercase tracking-[0.08em]">
                {tab.label}
              </span>
              <span
                className={`font-mono text-[10px] tabular-nums ${
                  active ? 'opacity-85' : 'text-slate-500 dark:text-neutral-400'
                }`}
              >
                {tab.meta}
              </span>
            </button>
          );
        })}
      </div>

      {backupNotice && (
        <div
          role="status"
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 font-mono text-xs ${
            backupNotice.kind === 'ok'
              ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
              : 'border-rose-500/50 bg-rose-500/10 text-rose-700 dark:text-rose-400'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{backupNotice.text}</span>
        </div>
      )}

      {wipedNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/50 bg-emerald-500/10 px-4 py-3 font-mono text-xs text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>LOCAL STORAGE WIPED — ALL DIAGNOSTIC INPUTS &amp; HISTORY RESET.</span>
        </div>
      )}

      {/* TAB 1: OVERVIEW */}
      <div className={ledgerTab === 'overview' ? 'space-y-6' : 'hidden print:block print:space-y-6'}>
      {/* Monthly Freedom Goals */}
      <FreedomGoalBar
        goals={state.goals}
        projectedMonthlyFreeHours={projectedMonthlyFreeHours}
        activeMonthlySubs={subsResult.activeMonthly}
        displayCurrency={activeCurrency}
        privacyOn={state.privacyOn}
        editable={Boolean(onGoalsChange)}
        onChange={onGoalsChange}
      />

      {/* 6-Card Bento Summary Grid + Full-Width 08 Reclaim Bar */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {/* Card 01 */}
        <div
          onMouseMove={handleSpotlightMove}
          onMouseLeave={handleSpotlightLeave}
          className="km-grad-card km-spotlight-surface flex flex-col justify-between rounded-2xl bg-surface p-6"
        >
          <div className="relative z-10">
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em]">
              <span className="text-emerald-600 dark:text-emerald-400">01 · True Hourly Wage</span>
              <span className={state.completedModules.wage ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}>
                {state.completedModules.wage ? 'Calibrated' : 'Default'}
              </span>
            </div>
            <div className="mt-3">
              {state.privacyOn ? (
                <span className="km-redacted text-2xl">{activeCurrency} REDACTED / HR</span>
              ) : (
                <p className="font-display text-3xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {formatMoney(wageResult.trueHourly, activeCurrency, { decimals: 2 })}
                  <span className="ml-1 font-mono text-xs font-normal text-slate-500">/hr</span>
                </p>
              )}
              <p className="mt-1.5 font-mono text-xs tabular-nums text-slate-600 dark:text-neutral-400">
                Pay drop -{wageResult.effectivePayDropPct.toFixed(1)}% · Transit {wageResult.annualCommuteDays.toFixed(1)}d/yr
              </p>
            </div>
          </div>
          <div className="no-print relative z-10 mt-5 flex gap-2 border-t border-slate-200/80 pt-3.5 dark:border-white/10">
            <button type="button" onClick={() => onJumpModule('wage')} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-surface-2 px-3 py-1.5 font-mono text-[10px] font-semibold uppercase text-slate-900 hover:border-brand dark:border-white/12 dark:text-white">
              <span>Open</span><ArrowUpRight className="h-3 w-3" />
            </button>
            <button type="button" onClick={() => onOpenExport('wage')} className="inline-flex items-center gap-1 rounded-lg bg-brand px-3 py-1.5 font-mono text-[10px] font-semibold uppercase text-brand-fg">
              <Download className="h-3 w-3" /><span>PNG</span>
            </button>
          </div>
        </div>

        {/* Card 02 */}
        <div
          onMouseMove={handleSpotlightMove}
          onMouseLeave={handleSpotlightLeave}
          className="km-grad-card km-spotlight-surface flex flex-col justify-between rounded-2xl bg-surface p-6"
        >
          <div className="relative z-10">
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em]">
              <span className="text-rose-600 dark:text-rose-400">02 · Phone Life-Cost</span>
              <span className={state.completedModules.phone ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}>
                {state.completedModules.phone ? 'Calibrated' : 'Default'}
              </span>
            </div>
            <div className="mt-3">
              <p className="font-display text-3xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
                {phoneResult.projectedYearsLost.toFixed(1)}
                <span className="ml-1 font-mono text-xs font-normal text-slate-500">yrs</span>
              </p>
              <p className="mt-1.5 font-mono text-xs tabular-nums text-slate-600 dark:text-neutral-400">
                {Math.round(phoneResult.annualHours).toLocaleString('en-US')} hrs/yr · {phoneResult.projectedPctOfHorizon.toFixed(0)}% ({state.phone.basis})
              </p>
            </div>
          </div>
          <div className="no-print relative z-10 mt-5 flex gap-2 border-t border-slate-200/80 pt-3.5 dark:border-white/10">
            <button type="button" onClick={() => onJumpModule('phone')} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-surface-2 px-3 py-1.5 font-mono text-[10px] font-semibold uppercase text-slate-900 hover:border-brand dark:border-white/12 dark:text-white">
              <span>Open</span><ArrowUpRight className="h-3 w-3" />
            </button>
            <button type="button" onClick={() => onOpenExport('phone')} className="inline-flex items-center gap-1 rounded-lg bg-brand px-3 py-1.5 font-mono text-[10px] font-semibold uppercase text-brand-fg">
              <Download className="h-3 w-3" /><span>PNG</span>
            </button>
          </div>
        </div>

        {/* Card 03 */}
        <div
          onMouseMove={handleSpotlightMove}
          onMouseLeave={handleSpotlightLeave}
          className="km-grad-card km-spotlight-surface flex flex-col justify-between rounded-2xl bg-surface p-6"
        >
          <div className="relative z-10">
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em]">
              <span className="text-amber-600 dark:text-amber-400">03 · Doomscroll Receipt</span>
              <span className={state.completedModules.receipt ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}>
                {state.completedModules.receipt ? 'Calibrated' : 'Default'}
              </span>
            </div>
            <div className="mt-3">
              {state.privacyOn ? (
                <span className="km-redacted text-2xl">{activeCurrency} REDACTED</span>
              ) : (
                <p className="font-display text-3xl font-bold tabular-nums text-slate-950 dark:text-white">
                  {formatMoney(receiptResult.potentialTimeValueAnnual, activeCurrency, { decimals: 0 })}
                </p>
              )}
              <p className="mt-1.5 font-mono text-xs tabular-nums text-slate-600 dark:text-neutral-400">
                {receiptResult.annualFullDays24h.toFixed(1)}d/yr · {state.receipt.enableThumbDistance ? formatDistance(receiptResult.thumbKmAnnual, unit) : 'Thumb off'}
              </p>
            </div>
          </div>
          <div className="no-print relative z-10 mt-5 flex gap-2 border-t border-slate-200/80 pt-3.5 dark:border-white/10">
            <button type="button" onClick={() => onJumpModule('receipt')} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-surface-2 px-3 py-1.5 font-mono text-[10px] font-semibold uppercase text-slate-900 hover:border-brand dark:border-white/12 dark:text-white">
              <span>Open</span><ArrowUpRight className="h-3 w-3" />
            </button>
            <button type="button" onClick={() => onOpenExport('receipt')} className="inline-flex items-center gap-1 rounded-lg bg-brand px-3 py-1.5 font-mono text-[10px] font-semibold uppercase text-brand-fg">
              <Download className="h-3 w-3" /><span>PNG</span>
            </button>
          </div>
        </div>

        {/* Card 05 Buy Check */}
        <div className="km-grad-card flex flex-col justify-between rounded-2xl bg-surface p-6">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-brand">05 · Buy Check</p>
            <p className="mt-3 font-display text-3xl font-bold tabular-nums text-slate-950 dark:text-white">
              {buyResult.realWorkingHours.toFixed(1)}
              <span className="ml-1 font-mono text-xs font-normal text-slate-500">hrs</span>
            </p>
            <p className="mt-1.5 font-mono text-xs text-slate-600 dark:text-neutral-400">
              {state.buy.itemName} · {buyResult.workdays8h.toFixed(1)} shifts
            </p>
          </div>
          <div className="no-print mt-5 flex gap-2 border-t border-slate-200/80 pt-3.5 dark:border-white/10">
            <button type="button" onClick={() => onJumpModule('buy')} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-surface-2 px-3 py-1.5 font-mono text-[10px] font-semibold uppercase text-slate-900 hover:border-brand dark:border-white/12 dark:text-white">
              <span>Open</span><ArrowUpRight className="h-3 w-3" />
            </button>
            <button type="button" onClick={() => onOpenExport('buy')} className="inline-flex items-center gap-1 rounded-lg bg-brand px-3 py-1.5 font-mono text-[10px] font-semibold uppercase text-brand-fg">
              <Download className="h-3 w-3" /><span>PNG</span>
            </button>
          </div>
        </div>

        {/* Card 06 Job Compare */}
        <div className="km-grad-card flex flex-col justify-between rounded-2xl bg-surface p-6">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-brand">06 · Job Compare</p>
            <p className="mt-3 font-display text-2xl font-bold text-slate-950 dark:text-white">
              Winner: {compareResult.winner === 'TIE' ? 'Tie' : compareResult.winner === 'B' ? state.compare.offerB.label : state.compare.offerA.label}
            </p>
            <p className="mt-1.5 font-mono text-xs tabular-nums text-slate-600 dark:text-neutral-400">
              Time diff: {compareResult.annualHoursSavedBoverA >= 0 ? '+' : ''}{Math.round(compareResult.annualHoursSavedBoverA)} hrs/yr (B vs A)
            </p>
          </div>
          <div className="no-print mt-5 flex gap-2 border-t border-slate-200/80 pt-3.5 dark:border-white/10">
            <button type="button" onClick={() => onJumpModule('compare')} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-surface-2 px-3 py-1.5 font-mono text-[10px] font-semibold uppercase text-slate-900 hover:border-brand dark:border-white/12 dark:text-white">
              <span>Open</span><ArrowUpRight className="h-3 w-3" />
            </button>
            <button type="button" onClick={() => onOpenExport('compare')} className="inline-flex items-center gap-1 rounded-lg bg-brand px-3 py-1.5 font-mono text-[10px] font-semibold uppercase text-brand-fg">
              <Download className="h-3 w-3" /><span>PNG</span>
            </button>
          </div>
        </div>

        {/* Card 07 Subscriptions */}
        <div className="km-grad-card flex flex-col justify-between rounded-2xl bg-surface p-6">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-rose-600 dark:text-rose-400">07 · Subscriptions</p>
            <div className="mt-3">
              {state.privacyOn ? (
                <span className="km-redacted text-2xl">{activeCurrency} REDACTED</span>
              ) : (
                <p className="font-display text-3xl font-bold tabular-nums text-slate-950 dark:text-white">
                  {formatMoney(subsResult.annualCost, activeCurrency, { decimals: 0 })}
                  <span className="ml-1 font-mono text-xs font-normal text-slate-500">/yr</span>
                </p>
              )}
            </div>
            <p className="mt-1.5 font-mono text-xs tabular-nums text-slate-600 dark:text-neutral-400">
              {subsResult.activeCount} active · {subsResult.workdays8hPerYear.toFixed(1)} workdays/yr
            </p>
          </div>
          <div className="no-print mt-5 flex gap-2 border-t border-slate-200/80 pt-3.5 dark:border-white/10">
            <button type="button" onClick={() => onJumpModule('subs')} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-surface-2 px-3 py-1.5 font-mono text-[10px] font-semibold uppercase text-slate-900 hover:border-brand dark:border-white/12 dark:text-white">
              <span>Open</span><ArrowUpRight className="h-3 w-3" />
            </button>
            <button type="button" onClick={() => onOpenExport('subs')} className="inline-flex items-center gap-1 rounded-lg bg-brand px-3 py-1.5 font-mono text-[10px] font-semibold uppercase text-brand-fg">
              <Download className="h-3 w-3" /><span>PNG</span>
            </button>
          </div>
        </div>

        {/* Full-Width Card 08: 30-Day Reclaim Plan */}
        {reclaimResult && (
          <div className="km-grad-card flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-surface p-6 md:col-span-2 lg:col-span-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400">
                08 · 30-Day Reclaim Plan
              </p>
              <div className="mt-2 flex flex-wrap items-baseline gap-4">
                <p className="font-display text-3xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {reclaimResult.completedDaysCount} / 30
                  <span className="ml-1.5 font-mono text-xs font-normal text-slate-500">days</span>
                </p>
                <p className="font-mono text-xs tabular-nums text-slate-600 dark:text-neutral-300">
                  {reclaimResult.currentStreak}d streak · {reclaimResult.totalHoursSaved.toFixed(1)}h reclaimed ·{' '}
                  {state.privacyOn
                    ? `${activeCurrency} REDACTED`
                    : formatMoney(reclaimResult.totalMoneySaved, activeCurrency, { decimals: 0 })}
                </p>
              </div>
            </div>
            <div className="no-print flex items-center gap-2">
              <button
                type="button"
                onClick={() => onJumpModule('reclaim')}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-surface-2 px-3.5 py-2 font-mono text-[10px] font-semibold uppercase text-slate-900 hover:border-brand dark:border-white/12 dark:text-white"
              >
                <span>Open</span>
                <ArrowUpRight className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => onOpenExport('reclaim')}
                className="inline-flex items-center gap-1 rounded-lg bg-brand px-3.5 py-2 font-mono text-[10px] font-semibold uppercase text-brand-fg"
              >
                <Download className="h-3 w-3" />
                <span>PNG</span>
              </button>
            </div>
          </div>
        )}
      </div>
      </div>

      {/* TAB 2: SCENARIOS & GROWTH */}
      <div className={ledgerTab === 'scenarios' ? 'space-y-6' : 'hidden print:block print:space-y-6'}>
      {/* Saved What-If Scenarios & Profiles */}
      {onSaveScenario && onLoadScenario && onDeleteScenario && (
        <section className="rounded-2xl border border-slate-200/80 bg-surface p-6 dark:border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4 dark:border-white/10">
            <div>
              <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-brand">
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Saved Scenarios / Profiles ({state.scenarios.length})</span>
              </p>
              <h3 className="mt-1 font-display text-xl font-bold text-slate-950 dark:text-white">
                Switch Setups in One Click
              </h3>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const clean = scenarioName.trim() || `Scenario ${state.scenarios.length + 1}`;
              playSynthCue('click', state.sfxOn);
              onSaveScenario(clean);
              setScenarioName('');
              setBackupNotice({
                kind: 'ok',
                text: `SCENARIO SAVED — "${clean}" stored locally in this browser.`,
              });
              window.setTimeout(() => setBackupNotice(null), 4000);
            }}
            className="no-print mt-4 flex flex-wrap items-center gap-3"
          >
            <input
              type="text"
              aria-label="Scenario profile name"
              maxLength={60}
              value={scenarioName}
              onChange={(e) => setScenarioName(e.target.value)}
              placeholder="e.g. Current Job, Remote Move, Side Hustle"
              className="h-10 min-w-[220px] flex-1 rounded-lg border border-slate-200/90 bg-surface-2 px-3 text-sm text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
            />
            <button
              type="submit"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand px-4 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-brand-fg hover:bg-brand-hover"
            >
              <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
              <span>Save Current Setup</span>
            </button>
          </form>

          {state.scenarios.length === 0 ? (
            <p className="mt-4 font-mono text-xs text-slate-500 dark:text-neutral-400">
              No saved scenarios yet. Save your current Wage, Phone, Receipt, Subs, and Reclaim setup above to compare alternate lifestyles locally.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {state.scenarios.slice().reverse().map((sc) => {
                const scCurrency = sc.customCurrency || sc.currency;
                return (
                  <div
                    key={sc.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-display text-base font-bold text-slate-950 dark:text-white">
                          {sc.name}
                        </p>
                        <span className="font-mono text-[10px] text-slate-500 dark:text-neutral-400">
                          {sc.savedAtISO.slice(0, 10)}
                        </span>
                      </div>
                      <p className="mt-2 font-mono text-[11px] tabular-nums text-slate-600 dark:text-neutral-300">
                        {state.privacyOn
                          ? `${scCurrency} REDACTED`
                          : `${formatMoney(sc.summary.trueHourly, scCurrency, { decimals: 2 })}/hr`}{' '}
                        · {sc.summary.phoneDailyHours.toFixed(1)}h phone ·{' '}
                        {state.privacyOn
                          ? 'subs REDACTED'
                          : `${formatMoney(sc.summary.subsMonthly, scCurrency, { decimals: 0 })}/mo`}
                      </p>
                    </div>
                    <div className="no-print mt-3 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-3 dark:border-white/10">
                      <button
                        type="button"
                        onClick={() => {
                          playSynthCue('click', state.sfxOn);
                          onLoadScenario(sc.id);
                          setBackupNotice({
                            kind: 'ok',
                            text: `SCENARIO LOADED — "${sc.name}" is now active across all modules.`,
                          });
                          window.setTimeout(() => setBackupNotice(null), 4000);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 font-mono text-[10px] font-semibold uppercase text-brand-fg hover:bg-brand-hover"
                      >
                        <Play className="h-3 w-3" aria-hidden="true" />
                        <span>Load</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete scenario ${sc.name}`}
                        onClick={() => onDeleteScenario(sc.id)}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-rose-500/60 hover:text-rose-600 dark:border-white/10 dark:text-neutral-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {state.scenarios.length >= 2 && (() => {
            const scList = state.scenarios;
            const scA = scList.find((s) => s.id === diffIdA) ?? scList[0];
            const scB = scList.find((s) => s.id === diffIdB) ?? scList[scList.length - 1];
            const diff = diffScenarios(scA, scB);
            const currA = scA.customCurrency || scA.currency;
            const currB = scB.customCurrency || scB.currency;
            const winnerLabel = (w: 'A' | 'B' | 'TIE') =>
              w === 'TIE' ? 'Tie' : w === 'A' ? scA.name : scB.name;

            return (
              <div className="mt-6 rounded-xl border border-slate-200/80 bg-surface-2 p-5 dark:border-white/10">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 pb-3 dark:border-white/10">
                  <div>
                    <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-brand">
                      <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Side-by-Side Scenario Diff</span>
                    </p>
                    <h4 className="mt-0.5 font-display text-lg font-bold text-slate-950 dark:text-white">
                      Compare Two Scenarios Head-to-Head
                    </h4>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                    <select
                      aria-label="Scenario A"
                      value={scA.id}
                      onChange={(e) => setDiffIdA(e.target.value)}
                      className="h-9 rounded-lg border border-slate-200 bg-surface px-2.5 text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
                    >
                      {scList.map((sc) => (
                        <option key={sc.id} value={sc.id}>
                          A: {sc.name}
                        </option>
                      ))}
                    </select>
                    <span className="text-slate-400">vs</span>
                    <select
                      aria-label="Scenario B"
                      value={scB.id}
                      onChange={(e) => setDiffIdB(e.target.value)}
                      className="h-9 rounded-lg border border-slate-200 bg-surface px-2.5 text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
                    >
                      {scList.map((sc) => (
                        <option key={sc.id} value={sc.id}>
                          B: {sc.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {diff.mixedCurrencies && (
                  <p className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 font-mono text-[11px] text-amber-700 dark:text-amber-400">
                    Mixed currencies ({currA} vs {currB}) — monetary deltas and winners are paused to avoid apples-to-oranges math.
                  </p>
                )}

                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
                  <div className="rounded-xl border border-slate-200/80 bg-surface p-4 dark:border-white/10">
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider">
                      <span className="text-slate-500 dark:text-neutral-400">True Hourly Rate</span>
                      <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 font-bold text-emerald-700 dark:text-emerald-400">
                        {diff.mixedCurrencies ? 'Mixed' : winnerLabel(diff.rateWinner)}
                      </span>
                    </div>
                    {state.privacyOn ? (
                      <span className="km-redacted mt-2 inline-block text-xs">
                        {currB} REDACTED
                      </span>
                    ) : (
                      <>
                        <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-950 dark:text-white">
                          {diff.mixedCurrencies
                            ? '—'
                            : `${diff.trueHourlyDeltaBminusA >= 0 ? '+' : '−'}${formatMoney(Math.abs(diff.trueHourlyDeltaBminusA), currB, { decimals: 2 })}/hr`}
                        </p>
                        <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500 dark:text-neutral-400">
                          A: {formatMoney(scA.summary.trueHourly, currA, { decimals: 2 })} · B:{' '}
                          {formatMoney(scB.summary.trueHourly, currB, { decimals: 2 })}
                        </p>
                      </>
                    )}
                  </div>

                  <div className="rounded-xl border border-slate-200/80 bg-surface p-4 dark:border-white/10">
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider">
                      <span className="text-slate-500 dark:text-neutral-400">Phone hrs / day</span>
                      <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 font-bold text-emerald-700 dark:text-emerald-400">
                        {winnerLabel(diff.phoneWinner)}
                      </span>
                    </div>
                    <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-950 dark:text-white">
                      {diff.phoneDailyDeltaBminusA >= 0 ? '+' : ''}
                      {diff.phoneDailyDeltaBminusA.toFixed(1)} hrs/day
                    </p>
                    <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500 dark:text-neutral-400">
                      A: {scA.summary.phoneDailyHours.toFixed(1)}h · B: {scB.summary.phoneDailyHours.toFixed(1)}h
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200/80 bg-surface p-4 dark:border-white/10">
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider">
                      <span className="text-slate-500 dark:text-neutral-400">Subs / month</span>
                      <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 font-bold text-emerald-700 dark:text-emerald-400">
                        {diff.mixedCurrencies ? 'Mixed' : winnerLabel(diff.subsWinner)}
                      </span>
                    </div>
                    {state.privacyOn ? (
                      <span className="km-redacted mt-2 inline-block text-xs">
                        {currB} REDACTED
                      </span>
                    ) : (
                      <>
                        <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-950 dark:text-white">
                          {diff.mixedCurrencies
                            ? '—'
                            : `${diff.subsMonthlyDeltaBminusA >= 0 ? '+' : '−'}${formatMoney(Math.abs(diff.subsMonthlyDeltaBminusA), currB, { decimals: 0 })}/mo`}
                        </p>
                        <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500 dark:text-neutral-400">
                          A: {formatMoney(scA.summary.subsMonthly, currA, { decimals: 0 })} · B:{' '}
                          {formatMoney(scB.summary.subsMonthly, currB, { decimals: 0 })}
                        </p>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}
        </section>
      )}

      {/* Freedom Runway & Compounding Projector */}
      <FreedomRunwayCard
        monthlyFreedCash={(reclaimResult?.projected30DayMoney ?? 0) + pausedMonthlySubs}
        defaultMonthlyExpenses={Math.max(100, Math.round(state.wage.salary * 0.65))}
        displayCurrency={activeCurrency}
        privacyOn={state.privacyOn}
      />
      </div>

      {/* TAB 3: HISTORY & BACKUPS */}
      <div className={ledgerTab === 'data' ? 'space-y-6' : 'hidden print:block print:space-y-6'}>
      {/* Local Check-In History & SVG Trend Line */}
      <section className="rounded-2xl border border-slate-200/80 bg-surface p-6 dark:border-white/10">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 pb-4 dark:border-white/10">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-brand">
              Local Check-In History ({history.length} saved)
            </p>
            <h3 className="mt-1 font-display text-xl font-bold text-slate-950 dark:text-white">
              Progress Trend Line
            </h3>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setChartMetric('wage')}
              className={`rounded-lg border px-3 py-1.5 font-mono text-[11px] font-semibold ${
                chartMetric === 'wage'
                  ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                  : 'border-slate-200 bg-surface-2 text-slate-600 dark:border-white/12 dark:text-neutral-400'
              }`}
            >
              True Wage
            </button>
            <button
              type="button"
              onClick={() => setChartMetric('screen')}
              className={`rounded-lg border px-3 py-1.5 font-mono text-[11px] font-semibold ${
                chartMetric === 'screen'
                  ? 'border-rose-500/60 bg-rose-500/15 text-rose-700 dark:text-rose-400'
                  : 'border-slate-200 bg-surface-2 text-slate-600 dark:border-white/12 dark:text-neutral-400'
              }`}
            >
              Screen Hrs/Day
            </button>
          </div>
        </div>

        {/* Save Snapshot Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            playSynthCue('click', state.sfxOn);
            onSaveSnapshot(snapLabel.trim());
            setSnapLabel('');
          }}
          className="no-print mt-4 flex flex-wrap items-center gap-3"
        >
          <input
            type="text"
            aria-label="Snapshot note"
            maxLength={60}
            value={snapLabel}
            onChange={(e) => setSnapLabel(e.target.value)}
            placeholder="Optional note (e.g. Started hybrid schedule)"
            className="h-10 min-w-[220px] flex-1 rounded-lg border border-slate-200/90 bg-surface-2 px-3 text-sm text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
          />
          <button
            type="submit"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand px-4 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-brand-fg hover:bg-brand-hover"
          >
            <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
            <span>Save Today&apos;s Snapshot</span>
          </button>
        </form>

        {/* Chart Area */}
        {history.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-slate-300/80 bg-surface-2 p-8 text-center dark:border-white/15">
            <p className="text-sm font-medium text-slate-700 dark:text-neutral-200">
              No check-ins saved yet.
            </p>
            <p className="mt-1 font-mono text-xs text-slate-500 dark:text-neutral-400">
              Click &ldquo;Save Today&apos;s Snapshot&rdquo; to log a dated baseline and build your private trend chart locally.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
              <div className="mb-2 flex items-center justify-between font-mono text-[11px]">
                <span className="text-slate-500 dark:text-neutral-400">
                  {chartMetric === 'wage' ? 'True Hourly Wage Trend' : 'Daily Phone Screen Hours Trend'}
                </span>
                {deltaPct !== null && (
                  <span
                    className={`font-bold tabular-nums ${
                      (chartMetric === 'wage' ? deltaPct >= 0 : deltaPct <= 0)
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {deltaPct >= 0 ? '▲' : '▼'} {Math.abs(deltaPct).toFixed(1)}% vs first check-in
                  </span>
                )}
              </div>

              {chartMetric === 'wage' && state.privacyOn ? (
                <div className="flex h-32 items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/5">
                  <span className="km-redacted text-sm">WAGE TREND REDACTED ([P] ON)</span>
                </div>
              ) : (
                <svg
                  viewBox={`0 0 ${svgW} ${svgH}`}
                  role="img"
                  aria-label={`${chartMetric === 'wage' ? 'True hourly wage' : 'Daily screen hours'} trend line with ${history.length} points`}
                  className="h-44 w-full overflow-visible"
                >
                  {/* Baseline grid */}
                  <line x1={padX} y1={padY} x2={svgW - padX} y2={padY} stroke="currentColor" strokeOpacity="0.1" />
                  <line x1={padX} y1={svgH / 2} x2={svgW - padX} y2={svgH / 2} stroke="currentColor" strokeOpacity="0.1" />
                  <line x1={padX} y1={svgH - padY} x2={svgW - padX} y2={svgH - padY} stroke="currentColor" strokeOpacity="0.16" />
                  {points.length > 1 && (
                    <polyline
                      fill="none"
                      stroke={chartMetric === 'wage' ? '#10b981' : '#f43f5e'}
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={polyline}
                    />
                  )}
                  {points.map((pt) => (
                    <g key={pt.snap.id}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r="5"
                        fill={chartMetric === 'wage' ? '#10b981' : '#f43f5e'}
                      >
                        <title>
                          {pt.snap.dateISO.slice(0, 10)} —{' '}
                          {chartMetric === 'wage'
                            ? `${formatMoney(pt.val, pt.snap.currency, { decimals: 2 })}/hr`
                            : `${pt.val.toFixed(1)}h/day`}
                        </title>
                      </circle>
                    </g>
                  ))}
                </svg>
              )}
            </div>

            {/* Table of Saved Check-Ins */}
            <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-white/10">
              <table className="w-full text-left font-mono text-xs">
                <thead className="border-b border-slate-200/80 bg-surface-2 text-[10px] uppercase tracking-wider text-slate-500 dark:border-white/10 dark:text-neutral-400">
                  <tr>
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-4 py-2.5">Note</th>
                    <th className="px-4 py-2.5">True Wage</th>
                    <th className="px-4 py-2.5">Phone / Day</th>
                    <th className="px-4 py-2.5">Subs / Mo</th>
                    <th className="no-print px-4 py-2.5 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-white/10">
                  {history.slice().reverse().map((snap) => (
                    <tr key={snap.id}>
                      <td className="whitespace-nowrap px-4 py-2.5 tabular-nums text-slate-600 dark:text-neutral-300">
                        {snap.dateISO.slice(0, 10)}
                      </td>
                      <td className="px-4 py-2.5 text-slate-900 dark:text-white">
                        {snap.label || 'Check-in'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 tabular-nums">
                        {state.privacyOn ? (
                          <span className="km-redacted text-[11px]">{snap.currency} REDACTED</span>
                        ) : (
                          `${formatMoney(snap.trueHourly, snap.currency, { decimals: 2 })}/hr`
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 tabular-nums text-rose-600 dark:text-rose-400">
                        {snap.phoneDailyHours.toFixed(1)}h
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 tabular-nums">
                        {state.privacyOn ? (
                          <span className="km-redacted text-[11px]">{snap.currency} REDACTED</span>
                        ) : (
                          formatMoney(snap.subsMonthly, snap.currency, { decimals: 0 })
                        )}
                      </td>
                      <td className="no-print px-4 py-2.5 text-right">
                        <button
                          type="button"
                          aria-label={`Delete snapshot ${snap.label || snap.dateISO.slice(0, 10)}`}
                          onClick={() => onDeleteSnapshot(snap.id)}
                          className="rounded p-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Persistence & Wipe Controls */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-surface p-5 dark:border-white/10">
        <div className="flex items-start gap-3">
          <HardDrive className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-[0.1em] text-slate-950 dark:text-white">
              Save to This Device (localStorage: keepmoving_state_v1)
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-neutral-400">
              All figures and check-in history remain inside your browser only. Toggle off to operate in volatile memory-only mode.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onInstallApp && (
            <button
              type="button"
              onClick={() => {
                playSynthCue('click', state.sfxOn);
                onInstallApp();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/50 bg-emerald-500/10 px-3.5 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.1em] text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-400"
            >
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Install App</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleExportSubsCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-surface-2 px-3.5 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.1em] text-slate-900 hover:border-brand dark:border-white/15 dark:text-white"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Subs CSV</span>
          </button>

          <button
            type="button"
            onClick={handleExportHistoryCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-surface-2 px-3.5 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.1em] text-slate-900 hover:border-brand dark:border-white/15 dark:text-white"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Check-Ins CSV</span>
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-surface-2 px-3.5 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.1em] text-slate-900 hover:border-brand dark:border-white/15 dark:text-white"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playSynthCue('click', state.sfxOn);
              setPassphrase('');
              setCryptoError(null);
              setCryptoModal('lock');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/50 bg-amber-500/10 px-3.5 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.1em] text-amber-700 hover:bg-amber-500/20 dark:text-amber-400"
          >
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Lock JSON</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            aria-label="Import backup JSON file"
            className="sr-only"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-surface-2 px-3.5 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.1em] text-slate-900 hover:border-brand dark:border-white/15 dark:text-white"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Import JSON</span>
          </button>

          <button
            type="button"
            aria-pressed={state.saveToDevice}
            onClick={() => {
              playSynthCue('click', state.sfxOn);
              onToggleSaveToDevice();
            }}
            className={`rounded-lg border px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.1em] ${
              state.saveToDevice
                ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : 'border-slate-200 bg-surface-2 text-slate-600 dark:border-white/15 dark:text-neutral-400'
            }`}
          >
            Save to Device: {state.saveToDevice ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={() => {
              playSynthCue('reset', state.sfxOn);
              onClearAllData();
              setWipedNotice(true);
              window.setTimeout(() => setWipedNotice(false), 3000);
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-rose-500/50 bg-rose-500/10 px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.1em] text-rose-600 hover:bg-rose-500 hover:text-white dark:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear All My Data</span>
          </button>
        </div>
      </div>
      </div>

      {cryptoModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={cryptoModal === 'lock' ? 'Export encrypted JSON backup' : 'Unlock encrypted JSON backup'}
          onClick={() => {
            if (!cryptoBusy) {
              setCryptoModal(null);
              setPendingEncryptedRaw(null);
              setPassphrase('');
              setCryptoError(null);
            }
          }}
          className="no-print fixed inset-0 z-[130] flex items-center justify-center bg-black/80 p-4"
        >
          <form
            onSubmit={cryptoModal === 'lock' ? handleConfirmLockExport : handleConfirmUnlockImport}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-surface p-6 shadow-2xl dark:border-white/15"
          >
            <div className="flex items-center gap-2.5">
              {cryptoModal === 'lock' ? (
                <Lock className="h-5 w-5 text-amber-500" aria-hidden="true" />
              ) : (
                <Unlock className="h-5 w-5 text-emerald-500" aria-hidden="true" />
              )}
              <h3 className="font-display text-xl font-bold text-slate-950 dark:text-white">
                {cryptoModal === 'lock' ? 'Lock Backup (AES-GCM)' : 'Unlock Encrypted Backup'}
              </h3>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-neutral-300">
              {cryptoModal === 'lock'
                ? 'Encrypts your local backup in-browser using PBKDF2-SHA256 and AES-GCM 256-bit. Store the passphrase safely — it cannot be recovered.'
                : 'This JSON backup is encrypted with AES-GCM. Enter the passphrase used when it was exported to restore it locally.'}
            </p>

            <label
              htmlFor="ledger-crypto-passphrase"
              className="mt-4 block font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400"
            >
              Passphrase {cryptoModal === 'lock' ? '(min 6 characters)' : ''}
            </label>
            <input
              id="ledger-crypto-passphrase"
              type="password"
              autoFocus
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              placeholder={cryptoModal === 'lock' ? 'Choose a strong passphrase' : 'Enter backup passphrase'}
              className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-surface-2 px-3 font-mono text-sm text-slate-950 focus:border-brand focus:outline-none dark:border-white/15 dark:text-white"
            />

            {cryptoError && (
              <p className="mt-2 font-mono text-xs text-rose-600 dark:text-rose-400">
                {cryptoError}
              </p>
            )}

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={cryptoBusy}
                onClick={() => {
                  setCryptoModal(null);
                  setPendingEncryptedRaw(null);
                  setPassphrase('');
                  setCryptoError(null);
                }}
                className="rounded-lg border border-slate-200 bg-surface-2 px-4 py-2 font-mono text-xs font-semibold uppercase text-slate-700 hover:border-brand dark:border-white/15 dark:text-neutral-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={cryptoBusy || (cryptoModal === 'lock' ? passphrase.length < 6 : !passphrase)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 font-mono text-xs font-semibold uppercase text-brand-fg hover:bg-brand-hover disabled:opacity-45"
              >
                {cryptoModal === 'lock' ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                <span>
                  {cryptoBusy
                    ? 'Processing...'
                    : cryptoModal === 'lock'
                      ? 'Encrypt & Download'
                      : 'Decrypt & Restore'}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
