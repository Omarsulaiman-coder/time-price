import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Download, Lock, ScanLine, Sparkles } from 'lucide-react';
import {
  CURRENCY_META,
  formatMoney,
  formatNumber,
  getCurrencySymbol,
  scrubDecimalInput,
} from '../lib/calculators/format.ts';
import {
  PAY_PERIOD_LABELS,
  convertMonthlyToPay,
  convertPayToMonthly,
} from '../lib/calculators/wage.ts';
import type {
  CurrencyCode,
  PayPeriod,
  PhoneResult,
  ReclaimResult,
  VerdictTone,
  WageInputs,
  WageResult,
} from '../lib/calculators/types.ts';
import { HardwareFader } from './HardwareFader.tsx';
import { WeekBudgetBar } from './WeekBudgetBar.tsx';
import { playSynthCue } from '../lib/audio.ts';

interface WageModuleProps {
  inputs: WageInputs;
  result: WageResult;
  currency: CurrencyCode;
  displayCurrency?: string;
  privacyOn: boolean;
  tone: VerdictTone;
  sfxOn: boolean;
  onChange: (patch: Partial<WageInputs>) => void;
  onLoadSample: () => void;
  onScanComplete: () => void;
  onOpenExport: () => void;
  phoneResult?: PhoneResult;
  reclaimResult?: ReclaimResult;
}

const PAY_PERIODS: PayPeriod[] = ['MONTHLY', 'ANNUAL', 'BIWEEKLY', 'HOURLY'];

function handleSpotlightMove(e: React.MouseEvent<HTMLElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
}

function handleSpotlightLeave(e: React.MouseEvent<HTMLElement>) {
  e.currentTarget.style.setProperty('--mx', '-400px');
  e.currentTarget.style.setProperty('--my', '-400px');
}

export function WageModule({
  inputs,
  result,
  currency,
  displayCurrency,
  privacyOn,
  tone,
  sfxOn,
  onChange,
  onLoadSample,
  onScanComplete,
  onOpenExport,
  phoneResult,
  reclaimResult,
}: WageModuleProps) {
  const activeCurrency = displayCurrency || currency;
  const activePeriod: PayPeriod = inputs.payPeriod ?? 'MONTHLY';
  const formatPeriodInput = (monthlySalary: number, period: PayPeriod) => {
    const val = convertMonthlyToPay(monthlySalary, period, inputs.contractedHours);
    if (period === 'HOURLY') return String(Math.round(val * 100) / 100);
    return String(Math.round(val));
  };

  const [salaryRaw, setSalaryRaw] = useState(() => formatPeriodInput(inputs.salary, activePeriod));
  const [commuteCostRaw, setCommuteCostRaw] = useState(String(inputs.commuteCost));
  const [scanning, setScanning] = useState(false);
  const [showMath, setShowMath] = useState(false);

  useEffect(() => {
    setSalaryRaw(formatPeriodInput(inputs.salary, activePeriod));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inputs.salary, activePeriod]);

  useEffect(() => {
    setCommuteCostRaw(String(inputs.commuteCost));
  }, [inputs.commuteCost]);

  const handleScan = () => {
    playSynthCue('scan', sfxOn);
    setScanning(true);
    onScanComplete();
    window.setTimeout(() => {
      setScanning(false);
    }, 720);
  };

  const currencyMeta = CURRENCY_META[currency];
  const activeSymbol = getCurrencySymbol(activeCurrency);

  return (
    <div className="km-stage-enter grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left Workspace Card: Hardware Inputs */}
      <div
        onMouseMove={handleSpotlightMove}
        onMouseLeave={handleSpotlightLeave}
        className="km-grad-card km-spotlight-surface rounded-2xl bg-surface p-6 sm:p-8 lg:col-span-5"
      >
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4 dark:border-white/10">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-brand">
              01 · Money Diagnostic
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
              True Hourly Wage
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              playSynthCue('click', sfxOn);
              onLoadSample();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-surface-2 px-3 py-2 font-mono text-[11px] font-semibold text-slate-900 transition-colors hover:border-brand dark:border-white/12 dark:text-white dark:hover:border-white/35"
          >
            <Sparkles className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
            <span>Load Sample</span>
          </button>
        </div>

        {privacyOn && (
          <div className="relative z-10 mt-4 flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 font-mono text-[11px] text-amber-600 dark:text-amber-400">
            <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Privacy Mode active — press [P] to unlock salary inputs</span>
          </div>
        )}

        <div className="relative z-10 mt-6 space-y-5">
          {/* Pay Period Switcher */}
          <div>
            <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400">
              Take-Home Pay Period
            </span>
            <div
              role="group"
              aria-label="Pay period selector"
              className="mt-1.5 grid grid-cols-4 gap-1 rounded-lg border border-slate-200/90 bg-surface-2 p-1 dark:border-white/12"
            >
              {PAY_PERIODS.map((period) => {
                const selected = activePeriod === period;
                return (
                  <button
                    key={period}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      playSynthCue('click', sfxOn);
                      onChange({ payPeriod: period });
                    }}
                    className={`rounded-md px-2 py-1.5 font-mono text-[10px] font-semibold transition-colors ${
                      selected
                        ? 'bg-brand text-brand-fg'
                        : 'text-slate-600 hover:text-slate-950 dark:text-neutral-400 dark:hover:text-white'
                    }`}
                  >
                    {PAY_PERIOD_LABELS[period]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="wage-salary"
                className="block font-mono text-[11px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400"
              >
                {PAY_PERIOD_LABELS[activePeriod]} Net ({activeSymbol})
              </label>
              {privacyOn ? (
                <div
                  aria-label="Salary redacted"
                  className="mt-2 flex h-11 items-center rounded-lg border border-amber-500/50 bg-surface-2 px-3"
                >
                  <span className="km-redacted text-sm">{activeCurrency} REDACTED</span>
                </div>
              ) : (
                <>
                  <input
                    id="wage-salary"
                    type="text"
                    inputMode="decimal"
                    value={salaryRaw}
                    onChange={(e) => {
                      const nextRaw = e.target.value;
                      setSalaryRaw(nextRaw);
                      const parsed = scrubDecimalInput(nextRaw);
                      onChange({
                        salary: convertPayToMonthly(parsed, activePeriod, inputs.contractedHours),
                      });
                    }}
                    onBlur={() => {
                      const parsed = scrubDecimalInput(salaryRaw);
                      const monthly = convertPayToMonthly(parsed, activePeriod, inputs.contractedHours);
                      setSalaryRaw(formatPeriodInput(monthly, activePeriod));
                      onChange({ salary: monthly });
                    }}
                    placeholder={String(currencyMeta.sampleSalary)}
                    className="mt-2 h-11 w-full rounded-lg border border-slate-200/90 bg-surface-2 px-3 font-mono text-sm font-semibold tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
                  />
                  {activePeriod !== 'MONTHLY' && (
                    <p className="mt-1 font-mono text-[10px] tabular-nums text-slate-500 dark:text-neutral-400">
                      ≈ {formatMoney(inputs.salary, activeCurrency, { decimals: 0 })}/mo net
                    </p>
                  )}
                </>
              )}
            </div>

            <div>
              <label
                htmlFor="wage-commute-cost"
                className="block font-mono text-[11px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400"
              >
                Monthly Commute ({activeSymbol})
              </label>
              {privacyOn ? (
                <div
                  aria-label="Commute cost redacted"
                  className="mt-2 flex h-11 items-center rounded-lg border border-amber-500/50 bg-surface-2 px-3"
                >
                  <span className="km-redacted text-sm">{activeCurrency} REDACTED</span>
                </div>
              ) : (
                <input
                  id="wage-commute-cost"
                  type="text"
                  inputMode="decimal"
                  value={commuteCostRaw}
                  onChange={(e) => {
                    const nextRaw = e.target.value;
                    setCommuteCostRaw(nextRaw);
                    onChange({ commuteCost: scrubDecimalInput(nextRaw) });
                  }}
                  onBlur={() => {
                    const clean = scrubDecimalInput(commuteCostRaw);
                    setCommuteCostRaw(String(clean));
                    onChange({ commuteCost: clean });
                  }}
                  placeholder={String(currencyMeta.sampleCommuteCost)}
                  className="mt-2 h-11 w-full rounded-lg border border-slate-200/90 bg-surface-2 px-3 font-mono text-sm font-semibold tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
                />
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="wage-contracted"
                className="block font-mono text-[11px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400"
              >
                Contracted Hrs / Wk
              </label>
              <input
                id="wage-contracted"
                type="number"
                min={0}
                max={168}
                step={1}
                value={inputs.contractedHours}
                onWheel={(e) => (e.target as HTMLInputElement).blur()}
                onChange={(e) =>
                  onChange({ contractedHours: Math.max(0, Math.min(168, Number(e.target.value) || 0)) })
                }
                className="mt-2 h-11 w-full rounded-lg border border-slate-200/90 bg-surface-2 px-3 font-mono text-sm font-semibold tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="wage-overtime"
                className="block font-mono text-[11px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400"
              >
                Unpaid OT Hrs / Wk
              </label>
              <input
                id="wage-overtime"
                type="number"
                min={0}
                max={100}
                step={0.5}
                value={inputs.unpaidOvertime}
                onWheel={(e) => (e.target as HTMLInputElement).blur()}
                onChange={(e) =>
                  onChange({
                    unpaidOvertime: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                    whatIfCutOtHours: 0,
                  })
                }
                className="mt-2 h-11 w-full rounded-lg border border-slate-200/90 bg-surface-2 px-3 font-mono text-sm font-semibold tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="wage-days"
                className="block font-mono text-[11px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400"
              >
                Working Days / Wk
              </label>
              <input
                id="wage-days"
                type="number"
                min={0}
                max={7}
                step={1}
                value={inputs.workingDays}
                onWheel={(e) => (e.target as HTMLInputElement).blur()}
                onChange={(e) =>
                  onChange({ workingDays: Math.max(0, Math.min(7, Number(e.target.value) || 0)) })
                }
                className="mt-2 h-11 w-full rounded-lg border border-slate-200/90 bg-surface-2 px-3 font-mono text-sm font-semibold tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="wage-commute-mins"
                className="block font-mono text-[11px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400"
              >
                Commute (Min / Day)
              </label>
              <input
                id="wage-commute-mins"
                type="number"
                min={0}
                max={600}
                step={5}
                value={inputs.commuteMinutes}
                onWheel={(e) => (e.target as HTMLInputElement).blur()}
                onChange={(e) =>
                  onChange({
                    commuteMinutes: Math.max(0, Math.min(600, Number(e.target.value) || 0)),
                    whatIfTrimCommuteMins: 0,
                  })
                }
                className="mt-2 h-11 w-full rounded-lg border border-slate-200/90 bg-surface-2 px-3 font-mono text-sm font-semibold tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
              />
            </div>
          </div>

          <HardwareFader
            id="wage-stress-fader"
            label="Work Stress Load"
            min={1}
            max={10}
            step={1}
            value={inputs.stressLevel}
            displayValue={`${inputs.stressLevel} / 10`}
            onChange={(val) => onChange({ stressLevel: val })}
            tone={inputs.stressLevel >= 8 ? 'red' : inputs.stressLevel >= 5 ? 'amber' : 'emerald'}
            sfxOn={sfxOn}
          />

          <button
            type="button"
            onClick={handleScan}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-brand px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-brand-fg transition-colors hover:bg-brand-hover"
          >
            <ScanLine className="h-4 w-4" aria-hidden="true" />
            <span>Scan True Rate</span>
          </button>
        </div>
      </div>

      {/* Right Workspace Card: Diagnostic Telemetry */}
      <div
        onMouseMove={handleSpotlightMove}
        onMouseLeave={handleSpotlightLeave}
        className="km-grad-card km-spotlight-surface relative overflow-hidden rounded-2xl bg-surface p-6 sm:p-8 lg:col-span-7"
      >
        {scanning && <div className="km-scanline" aria-hidden="true" />}

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4 dark:border-white/10">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-500 dark:text-neutral-400">
            Diagnostic Telemetry · 4.33 wks/mo baseline
          </p>
          <span
            className={`font-mono text-[10px] font-bold uppercase tracking-[0.12em] ${
              result.commuteExceedsSalary || result.effectivePayDropPct >= 30
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {tone} · {result.verdictTitle}
          </span>
        </div>

        {result.zeroHoursGuard && (
          <div className="relative z-10 mt-4 rounded-lg border border-amber-500/45 bg-amber-500/10 px-4 py-2.5 font-mono text-xs text-amber-600 dark:text-amber-400">
            Zero-Hour Guard: Contracted hours is 0. Increase weekly hours to calculate hourly pay.
          </div>
        )}
        {result.commuteExceedsSalary && !result.zeroHoursGuard && (
          <div className="relative z-10 mt-4 rounded-lg border border-rose-500/45 bg-rose-500/10 px-4 py-2.5 font-mono text-xs text-rose-600 dark:text-rose-400">
            Net-Zero Clamp: Monthly commute expense equals or exceeds take-home salary.
          </div>
        )}

        {/* Monumental Readout + Live Semicircle Gauge */}
        <div className="relative z-10 mt-6 flex flex-col gap-6 border-b border-slate-200/80 pb-6 sm:flex-row sm:items-center sm:justify-between dark:border-white/10">
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-500 dark:text-neutral-400">
              Real Effective Hourly Rate
            </p>
            <div className="mt-2 flex flex-wrap items-baseline gap-3">
              {privacyOn ? (
                <span className="km-redacted font-display text-[clamp(2.2rem,4.2vw,3.4rem)] font-bold leading-none">
                  {activeCurrency} REDACTED
                </span>
              ) : (
                <span className="font-display text-[clamp(2.9rem,5.2vw,4.7rem)] font-bold leading-none tracking-[-0.04em] tabular-nums text-emerald-600 dark:text-emerald-400">
                  {formatMoney(result.trueHourly, activeCurrency, { decimals: 2 })}
                </span>
              )}
              <span className="font-mono text-xs uppercase tracking-[0.14em] text-slate-500 dark:text-neutral-400">
                / actual hr
              </span>
            </div>
            <p className="mt-3 max-w-[46ch] text-sm text-slate-600 dark:text-neutral-300">{result.verdictDetail}</p>
          </div>

          <div className="mx-auto shrink-0 sm:mx-0">
            <svg
              viewBox="0 0 176 102"
              className="h-[102px] w-[176px]"
              role="img"
              aria-label={`Wage retention gauge: ${result.keptRatePct.toFixed(0)} percent kept`}
            >
              <line x1="12" y1="84" x2="4" y2="84" stroke="currentColor" strokeWidth="1.25" className="text-slate-300 dark:text-white/25" />
              <line x1="88" y1="10" x2="88" y2="2" stroke="currentColor" strokeWidth="1.25" className="text-slate-300 dark:text-white/25" />
              <line x1="164" y1="84" x2="172" y2="84" stroke="currentColor" strokeWidth="1.25" className="text-slate-300 dark:text-white/25" />
              <path
                d="M 26 84 A 62 62 0 0 1 150 84"
                fill="none"
                stroke="currentColor"
                strokeWidth="13"
                strokeLinecap="round"
                className="text-rose-500/25 dark:text-rose-500/30"
              />
              <path
                d="M 26 84 A 62 62 0 0 1 150 84"
                fill="none"
                stroke="#10b981"
                strokeWidth="13"
                strokeLinecap="round"
                strokeDasharray={`${(Math.max(0, Math.min(100, result.keptRatePct)) / 100) * Math.PI * 62} ${Math.PI * 62}`}
              />
              <text
                x="88"
                y="70"
                textAnchor="middle"
                className="fill-slate-950 font-display text-[26px] font-bold tabular-nums dark:fill-white"
              >
                {result.keptRatePct.toFixed(0)}%
              </text>
              <text
                x="88"
                y="88"
                textAnchor="middle"
                className="fill-slate-500 font-mono text-[9px] uppercase tracking-[0.14em] dark:fill-neutral-400"
              >
                Kept Rate
              </text>
            </svg>
          </div>
        </div>

        {/* Open Hairline 3-Cell Telemetry Strip */}
        <div className="relative z-10 mt-6 grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div className="border-l-2 border-slate-200 pl-4 dark:border-white/15">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400">
              Nominal / Hr
            </p>
            <div className="mt-1.5 font-display text-2xl font-bold tabular-nums text-slate-950 dark:text-white">
              {privacyOn ? (
                <span className="km-redacted text-base">{activeCurrency} REDACTED</span>
              ) : (
                formatMoney(result.nominalHourly, activeCurrency, { decimals: 2 })
              )}
            </div>
          </div>

          <div className="border-l-2 border-rose-500/50 pl-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400">
              Real Pay Drop
            </p>
            <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
              -{result.effectivePayDropPct.toFixed(1)}%
            </p>
          </div>

          <div className="border-l-2 border-slate-200 pl-4 dark:border-white/15">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400">
              Commute Days / Yr
            </p>
            <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-slate-950 dark:text-white">
              {result.annualCommuteDays.toFixed(1)}
              <span className="ml-1 font-mono text-xs font-normal text-slate-500 dark:text-neutral-400">
                24h d
              </span>
            </p>
          </div>
        </div>

        {/* Kept Rate vs Erosion Bar */}
        <div className="relative z-10 mt-6">
          <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.12em]">
            <span className="text-emerald-600 dark:text-emerald-400">Kept: {result.keptRatePct.toFixed(1)}%</span>
            <span className="text-rose-600 dark:text-rose-400">Erosion: {result.erosionPct.toFixed(1)}%</span>
          </div>
          <div className="mt-2 flex h-2.5 w-full overflow-hidden rounded-full bg-surface-2">
            <div
              className="h-full bg-emerald-500 transition-[width] duration-200"
              style={{ width: `${Math.max(0, Math.min(100, result.keptRatePct))}%` }}
            />
            <div
              className="h-full bg-rose-500 transition-[width] duration-200"
              style={{ width: `${Math.max(0, Math.min(100, result.erosionPct))}%` }}
            />
          </div>
        </div>

        {/* Price-to-Life-Hours */}
        <div className="relative z-10 mt-6 border-t border-slate-200/80 pt-5 dark:border-white/10">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400">
            Price-to-Life-Hours ({activeCurrency} Benchmarks)
          </p>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {result.priceToLifeHours.map((item) => (
              <div key={item.label} className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-slate-500 dark:text-neutral-400">
                  {item.label} ({formatMoney(item.price, activeCurrency, { decimals: 0 })})
                </p>
                <p className="mt-1 font-display text-xl font-bold tabular-nums text-slate-950 dark:text-white">
                  {result.trueHourly > 0 ? `${item.hoursNeeded.toFixed(1)} hrs` : 'N/A'}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* What-If Reclaim Simulator */}
        <div className="relative z-10 mt-6 border-t-2 border-emerald-500/60 bg-surface-2/60 p-4 rounded-b-xl">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-3 dark:border-white/10">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-600 dark:text-emerald-400">
              What-If Reclaim Simulator
            </p>
            <div className="font-mono text-xs font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {privacyOn ? (
                <span>REDACTED / hr · +{Math.round(result.whatIfReclaimedHoursPerYear)} hrs/yr</span>
              ) : (
                <span>
                  +{formatMoney(result.whatIfGainPerHour, activeCurrency, { decimals: 2 })} / hr · +
                  {Math.round(result.whatIfReclaimedHoursPerYear)} hrs/yr
                </span>
              )}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <HardwareFader
              id="wage-reclaim-ot"
              label="Cut Unpaid Overtime"
              min={0}
              max={Math.max(1, inputs.unpaidOvertime)}
              step={0.5}
              value={Math.min(inputs.whatIfCutOtHours, inputs.unpaidOvertime)}
              displayValue={`-${Math.min(inputs.whatIfCutOtHours, inputs.unpaidOvertime).toFixed(1)} hrs/wk`}
              onChange={(val) => onChange({ whatIfCutOtHours: val })}
              tone="emerald"
              sfxOn={sfxOn}
            />
            <HardwareFader
              id="wage-reclaim-commute"
              label="Trim Daily Commute"
              min={0}
              max={Math.max(15, inputs.commuteMinutes)}
              step={5}
              value={Math.min(inputs.whatIfTrimCommuteMins, inputs.commuteMinutes)}
              displayValue={`-${Math.min(inputs.whatIfTrimCommuteMins, inputs.commuteMinutes)} min/day`}
              onChange={(val) => onChange({ whatIfTrimCommuteMins: val })}
              tone="emerald"
              sfxOn={sfxOn}
            />
          </div>
        </div>

        {/* Actions */}
        <div className="relative z-10 mt-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              playSynthCue('click', sfxOn);
              setShowMath((prev) => !prev);
            }}
            aria-expanded={showMath}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-surface-2 px-4 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-700 hover:border-slate-400 dark:border-white/15 dark:text-neutral-300 dark:hover:text-white"
          >
            <span>Show the Math</span>
            {showMath ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => {
              playSynthCue('click', sfxOn);
              onOpenExport();
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-brand-fg transition-colors hover:bg-brand-hover"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export Share Card PNG</span>
          </button>
        </div>

        {showMath && (
          <div className="relative z-10 mt-4 rounded-xl border border-slate-200/80 bg-surface-2 p-4 font-mono text-xs leading-relaxed text-slate-600 dark:border-white/10 dark:text-neutral-300">
            <p className="font-semibold text-slate-950 dark:text-white">
              EQUATION AUDIT (4.33 WEEKS / MONTH):
            </p>
            <p className="mt-2 tabular-nums">
              weeklyCommuteHours = ({inputs.commuteMinutes} min × {inputs.workingDays} days) / 60 ={' '}
              <span className="font-semibold text-slate-950 dark:text-white">
                {result.weeklyCommuteHours.toFixed(2)} hrs/wk
              </span>
            </p>
            <p className="mt-1 tabular-nums">
              totalWeeklyHours = {inputs.contractedHours} + {inputs.unpaidOvertime} +{' '}
              {result.weeklyCommuteHours.toFixed(2)} ={' '}
              <span className="font-semibold text-slate-950 dark:text-white">
                {result.totalWeeklyHours.toFixed(2)} hrs/wk
              </span>
            </p>
            <p className="mt-1 tabular-nums">
              nominalHourly ={' '}
              {privacyOn
                ? `${activeCurrency} REDACTED`
                : formatMoney(inputs.salary, activeCurrency, { decimals: 0 })}{' '}
              / ({inputs.contractedHours} × 4.33) ={' '}
              <span className="font-semibold text-slate-950 dark:text-white">
                {formatMoney(result.nominalHourly, activeCurrency, { decimals: 2, privacyOn })}
              </span>
            </p>
            <p className="mt-1 tabular-nums">
              trueHourly = max(0,{' '}
              {privacyOn
                ? 'REDACTED - REDACTED'
                : `${formatNumber(inputs.salary, activeCurrency, 0)} - ${formatNumber(inputs.commuteCost, activeCurrency, 0)}`}
              ) / ({result.totalWeeklyHours.toFixed(2)} × 4.33) ={' '}
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                {formatMoney(result.trueHourly, activeCurrency, { decimals: 2, privacyOn })}
              </span>
            </p>
          </div>
        )}
      </div>

      {phoneResult && (
        <div className="lg:col-span-12">
          <WeekBudgetBar
            wage={inputs}
            wageResult={result}
            phoneResult={phoneResult}
            reclaimResult={reclaimResult}
          />
        </div>
      )}
    </div>
  );
}
