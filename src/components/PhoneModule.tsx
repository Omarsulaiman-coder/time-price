import React, { useEffect, useState } from 'react';
import { Download, Lock, Minus, Plus } from 'lucide-react';
import { PHONE_DRAINS } from '../lib/calculators/phone.ts';
import { formatMinutesToHHMM, parseTimeToMinutes, stepTimeString } from '../lib/calculators/format.ts';
import type { PhoneBasis, PhoneInputs, PhoneResult, VerdictTone } from '../lib/calculators/types.ts';
import { HardwareFader } from './HardwareFader.tsx';
import { playSynthCue } from '../lib/audio.ts';

interface PhoneModuleProps {
  inputs: PhoneInputs;
  result: PhoneResult;
  privacyOn: boolean;
  tone: VerdictTone;
  sfxOn: boolean;
  onChange: (patch: Partial<PhoneInputs>) => void;
  onOpenExport: () => void;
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

export function PhoneModule({
  inputs,
  result,
  privacyOn,
  tone,
  sfxOn,
  onChange,
  onOpenExport,
}: PhoneModuleProps) {
  const [timeDraft, setTimeDraft] = useState(inputs.dailyTime);

  useEffect(() => {
    setTimeDraft(inputs.dailyTime);
  }, [inputs.dailyTime]);

  const handleStepMinutes = (delta: number) => {
    playSynthCue('click', sfxOn);
    const next = stepTimeString(inputs.dailyTime, delta);
    setTimeDraft(next);
    onChange({ dailyTime: next });
  };

  const commitTimeDraft = (raw: string) => {
    const normalized = formatMinutesToHHMM(parseTimeToMinutes(raw));
    setTimeDraft(normalized);
    onChange({ dailyTime: normalized });
  };

  const remainingLossCells = Math.max(0, result.activeLossCells - result.reclaimedCells);

  return (
    <div className="km-stage-enter grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left Workspace Card */}
      <div
        onMouseMove={handleSpotlightMove}
        onMouseLeave={handleSpotlightLeave}
        className="km-grad-card km-spotlight-surface rounded-2xl bg-surface p-6 sm:p-8 lg:col-span-5"
      >
        <div className="relative z-10 border-b border-slate-200/80 pb-4 dark:border-white/10">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-rose-600 dark:text-rose-400">
            02 · Time Diagnostic
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
            Phone Life-Cost
          </h2>
        </div>

        <div className="relative z-10 mt-6 space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="phone-age"
                className="block font-mono text-[11px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400"
              >
                Current Age (5–110)
              </label>
              {privacyOn ? (
                <div
                  aria-label="Age redacted"
                  className="mt-2 flex h-11 items-center rounded-lg border border-amber-500/50 bg-surface-2 px-3"
                >
                  <span className="km-redacted text-sm">AGE REDACTED</span>
                </div>
              ) : (
                <input
                  id="phone-age"
                  type="number"
                  min={5}
                  max={110}
                  step={1}
                  value={inputs.age}
                  onWheel={(e) => (e.target as HTMLInputElement).blur()}
                  onChange={(e) => {
                    const parsed = Number.parseInt(e.target.value, 10);
                    if (!Number.isNaN(parsed)) {
                      onChange({ age: Math.max(5, Math.min(110, parsed)) });
                    }
                  }}
                  onBlur={() =>
                    onChange({ age: Math.max(5, Math.min(110, Math.round(inputs.age || 25))) })
                  }
                  className="mt-2 h-11 w-full rounded-lg border border-slate-200/90 bg-surface-2 px-3 font-mono text-sm font-semibold tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
                />
              )}
            </div>

            <div>
              <label
                htmlFor="phone-drain"
                className="block font-mono text-[11px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400"
              >
                Primary Attention Drain
              </label>
              <select
                id="phone-drain"
                value={inputs.primaryDrain}
                onChange={(e) => {
                  playSynthCue('click', sfxOn);
                  onChange({ primaryDrain: e.target.value });
                }}
                className="mt-2 h-11 w-full rounded-lg border border-slate-200/90 bg-surface-2 px-3 font-mono text-xs text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
              >
                {PHONE_DRAINS.map((drain) => (
                  <option key={drain} value={drain}>
                    {drain}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {privacyOn && (
            <div className="flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 font-mono text-[11px] text-amber-600 dark:text-amber-400">
              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Exact age masked — press [P] to edit</span>
            </div>
          )}

          <div>
            <label
              htmlFor="phone-daily-time"
              className="block font-mono text-[11px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400"
            >
              Daily Screen Time (HH:MM, Max 24:00)
            </label>
            <div className="mt-2 flex w-full min-w-0 items-stretch gap-2">
              <button
                type="button"
                onClick={() => handleStepMinutes(-15)}
                aria-label="Subtract 15 minutes"
                className="inline-flex min-w-[64px] shrink-0 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-surface-2 px-3 font-mono text-xs font-semibold text-slate-900 hover:border-brand dark:border-white/12 dark:text-white"
              >
                <Minus className="h-3 w-3" aria-hidden="true" />
                <span>15M</span>
              </button>

              <input
                id="phone-daily-time"
                type="text"
                size={5}
                value={timeDraft}
                onChange={(e) => setTimeDraft(e.target.value)}
                onBlur={() => commitTimeDraft(timeDraft)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitTimeDraft(timeDraft);
                }}
                placeholder="05:30"
                className="h-11 min-w-0 flex-1 rounded-lg border border-slate-200/90 bg-surface-2 px-3 text-center font-mono text-base font-bold tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
              />

              <button
                type="button"
                onClick={() => handleStepMinutes(15)}
                aria-label="Add 15 minutes"
                className="inline-flex min-w-[64px] shrink-0 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-surface-2 px-3 font-mono text-xs font-semibold text-slate-900 hover:border-rose-500 dark:border-white/12 dark:text-white"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
                <span>15M</span>
              </button>
            </div>
          </div>

          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400">
              Cycle Basis
            </p>
            <div className="mt-2 grid grid-cols-2 rounded-xl border border-slate-200/90 bg-surface-2 p-1 dark:border-white/12">
              {(['24H', '16H'] as PhoneBasis[]).map((basis) => {
                const active = inputs.basis === basis;
                return (
                  <button
                    key={basis}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      playSynthCue('click', sfxOn);
                      onChange({ basis });
                    }}
                    className={`rounded-lg py-2 font-mono text-[11px] font-bold uppercase tracking-[0.1em] transition-colors ${
                      active
                        ? 'bg-brand text-brand-fg'
                        : 'text-slate-600 hover:text-slate-950 dark:text-neutral-400 dark:hover:text-white'
                    }`}
                  >
                    {basis === '24H' ? '24H CALENDAR' : '16H WAKING LIFE'}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
            <HardwareFader
              id="phone-reclaim-fader"
              label="What-If Daily Reclaim"
              min={0}
              max={180}
              step={15}
              value={inputs.whatIfReclaimMins}
              displayValue={`Reclaim ${result.reclaimMinutes} min / day`}
              onChange={(val) => onChange({ whatIfReclaimMins: val })}
              tone="emerald"
              sfxOn={sfxOn}
              caption="Watch red cells in the 10×10 horizon matrix flip to emerald"
            />
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-surface-2 p-3.5 font-mono text-[11px] leading-relaxed text-slate-600 dark:border-white/10 dark:text-neutral-400">
            {result.usingTenYearProjection ? (
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                10-YEAR FORWARD PROJECTION: Because age is 80+, this instrument switches to an explicit 10-year window rather than a fixed endpoint.
              </span>
            ) : (
              <span>
                ILLUSTRATIVE HORIZON: Age {result.horizonEndpointAge} is used strictly as a standardized comparison benchmark ({result.horizonYears} yrs), never a lifespan prediction.
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Right Workspace Card */}
      <div
        onMouseMove={handleSpotlightMove}
        onMouseLeave={handleSpotlightLeave}
        className="km-grad-card km-spotlight-surface rounded-2xl bg-surface p-6 sm:p-8 lg:col-span-7"
      >
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4 dark:border-white/10">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-500 dark:text-neutral-400">
            {result.usingTenYearProjection
              ? '10-YEAR FORWARD PROJECTION'
              : `${result.horizonYears}-YEAR HORIZON MATRIX`}{' '}
            · {inputs.basis} BASIS
          </p>
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-rose-600 dark:text-rose-400">
            {tone} · {result.verdictTitle}
          </span>
        </div>

        <div className="relative z-10 mt-6 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200/80 pb-6 dark:border-white/10">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-500 dark:text-neutral-400">
              Projected Horizon Time on Glass
            </p>
            <div className="mt-2 flex items-baseline gap-3">
              <span className="font-display text-[clamp(2.9rem,5.2vw,4.7rem)] font-bold leading-none tracking-[-0.04em] tabular-nums text-rose-600 dark:text-rose-400">
                {result.projectedYearsLost.toFixed(1)}
              </span>
              <span className="font-mono text-xs uppercase tracking-[0.14em] text-slate-500 dark:text-neutral-400">
                years ({result.projectedPctOfHorizon.toFixed(1)}% of cycle)
              </span>
            </div>
            <p className="mt-3 text-sm text-slate-600 dark:text-neutral-300">{result.verdictDetail}</p>
          </div>

          {result.reclaimMinutes > 0 && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-right">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-emerald-600 dark:text-emerald-400">
                Reclaimed Per Year
              </p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                +{Math.round(result.reclaimedHoursPerYear)} HRS
              </p>
              <p className="font-mono text-[10px] tabular-nums text-slate-500 dark:text-neutral-400">
                +{result.reclaimedDaysPerYear.toFixed(1)} full 24h days
              </p>
            </div>
          )}
        </div>

        {/* Constrained 240px Precision Matrix Inside Architectural Bezel */}
        <div className="relative z-10 mt-6">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.12em]">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-rose-500" />
                Remaining Loss ({remainingLossCells}%)
              </span>
              <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-emerald-500" />
                Reclaimed ({result.reclaimedCells}%)
              </span>
            </div>
            <span className="text-slate-500 dark:text-neutral-400">
              1 Cell = 1% of {result.basisHoursPerDay}h window
            </span>
          </div>

          <div className="km-grad-card-dark km-hatch-surface relative grid grid-cols-1 items-center gap-6 overflow-hidden rounded-2xl bg-neutral-950 p-5 text-white sm:grid-cols-[240px_1fr] sm:p-6">
            <span aria-hidden="true" className="pointer-events-none absolute top-2.5 left-2.5 font-mono text-[10px] leading-none text-white/30">+</span>
            <span aria-hidden="true" className="pointer-events-none absolute top-2.5 right-2.5 font-mono text-[10px] leading-none text-white/30">+</span>
            <span aria-hidden="true" className="pointer-events-none absolute bottom-2.5 left-2.5 font-mono text-[10px] leading-none text-white/30">+</span>
            <span aria-hidden="true" className="pointer-events-none absolute bottom-2.5 right-2.5 font-mono text-[10px] leading-none text-white/30">+</span>

            <div
              role="img"
              aria-label={`10 by 10 grid: ${remainingLossCells} red loss cells and ${result.reclaimedCells} emerald reclaimed cells`}
              className="mx-auto grid w-full max-w-[240px] grid-cols-10 gap-1 rounded-xl border border-white/12 bg-black/80 p-3 sm:mx-0"
            >
              {Array.from({ length: 100 }).map((_, idx) => {
                const isRemainingLoss = idx < remainingLossCells;
                const isReclaimed =
                  idx >= remainingLossCells && idx < remainingLossCells + result.reclaimedCells;
                return (
                  <div
                    key={idx}
                    className={`aspect-square rounded-[2px] transition-colors duration-150 ${
                      isRemainingLoss
                        ? 'bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.35)]'
                        : isReclaimed
                          ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.4)]'
                          : 'bg-white/[0.07]'
                    }`}
                  />
                );
              })}
            </div>

            <div className="space-y-4 font-mono text-xs">
              <div className="border-b border-white/10 pb-3">
                <p className="text-[10px] uppercase tracking-[0.14em] text-neutral-400">
                  Primary Drain
                </p>
                <p className="mt-1 font-semibold text-white">
                  {inputs.primaryDrain}
                </p>
              </div>
              <div className="border-b border-white/10 pb-3">
                <p className="text-[10px] uppercase tracking-[0.14em] text-neutral-400">
                  Benchmark Window
                </p>
                <p className="mt-1 font-semibold tabular-nums text-white">
                  {result.usingTenYearProjection
                    ? `10-year forward (${result.horizonEndpointAge})`
                    : `Age ${result.age} → ${result.horizonEndpointAge} (${result.horizonYears} yrs)`}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.14em] text-neutral-400">
                  Reclaim Delta
                </p>
                <p className="mt-1 font-semibold tabular-nums text-emerald-400">
                  {result.reclaimMinutes > 0
                    ? `-${result.reclaimMinutes} min/day (+${result.reclaimedCells}% reclaimed)`
                    : 'Adjust What-If fader to reclaim horizon cells'}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 mt-6 grid grid-cols-1 gap-5 border-t border-slate-200/80 pt-5 sm:grid-cols-3 dark:border-white/10">
          <div className="border-l-2 border-slate-200 pl-4 dark:border-white/15">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400">
              Annual Screen Hours
            </p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-950 dark:text-white">
              {Math.round(result.annualHours).toLocaleString('en-US')}
              <span className="ml-1 font-mono text-xs font-normal text-slate-500 dark:text-neutral-400">
                hrs
              </span>
            </p>
          </div>
          <div className="border-l-2 border-rose-500/50 pl-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400">
              Full 24h Days / Yr
            </p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-950 dark:text-white">
              {result.annualFullDays24h.toFixed(1)}
              <span className="ml-1 font-mono text-xs font-normal text-slate-500 dark:text-neutral-400">
                days
              </span>
            </p>
          </div>
          <div className="border-l-2 border-emerald-500/50 pl-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400">
              Post-Reclaim Loss
            </p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {result.postReclaimYearsLost.toFixed(1)}
              <span className="ml-1 font-mono text-xs font-normal text-slate-500 dark:text-neutral-400">
                yrs
              </span>
            </p>
          </div>
        </div>

        <div className="relative z-10 mt-6 flex justify-end">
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
      </div>
    </div>
  );
}
