import React, { useState } from 'react';
import { ArrowDown, ArrowRight, Play, ShieldCheck } from 'lucide-react';
import { HardwareFader } from './HardwareFader.tsx';
import { playSynthCue } from '../lib/audio.ts';

interface HeroSectionProps {
  onEnterInstrument: () => void;
  onOpenReceipt: () => void;
  onOpenProtocol: () => void;
  sfxOn: boolean;
}

function handleHeroSpotlightMove(e: React.MouseEvent<HTMLElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--hx', `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty('--hy', `${e.clientY - rect.top}px`);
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

function handleTiltSpotlightMove(e: React.MouseEvent<HTMLElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  e.currentTarget.style.setProperty('--mx', `${x}px`);
  e.currentTarget.style.setProperty('--my', `${y}px`);
  const nx = x / rect.width - 0.5;
  const ny = y / rect.height - 0.5;
  e.currentTarget.style.setProperty('--rx', `${(-ny * 4).toFixed(2)}deg`);
  e.currentTarget.style.setProperty('--ry', `${(nx * 4).toFixed(2)}deg`);
}

function handleTiltReset(e: React.MouseEvent<HTMLElement>) {
  e.currentTarget.style.setProperty('--rx', '0deg');
  e.currentTarget.style.setProperty('--ry', '0deg');
  e.currentTarget.style.setProperty('--mx', '-400px');
  e.currentTarget.style.setProperty('--my', '-400px');
}

function KineticText({ text }: { text: string }) {
  return (
    <span className="km-kinetic-label">
      <span>{text}</span>
      <span aria-hidden="true">{text}</span>
    </span>
  );
}

export function HeroSection({
  onEnterInstrument,
  onOpenReceipt,
  onOpenProtocol,
  sfxOn,
}: HeroSectionProps) {
  const [heroHours, setHeroHours] = useState(5.5);

  const horizonYears = 55;
  const pctOfDay = Math.max(0, Math.min(100, (heroHours / 24) * 100));
  const activeCells = Math.round(pctOfDay);
  const annualHours = Math.round(heroHours * 365);
  const fullDaysYear = ((heroHours * 365) / 24).toFixed(1);
  const yearsOfHorizon = ((heroHours / 24) * horizonYears).toFixed(1);

  return (
    <section
      id="top"
      onMouseMove={handleHeroSpotlightMove}
      className="relative overflow-hidden border-b border-slate-200/80 dark:border-white/10"
    >
      {/* Mouse-Illuminated Architectural Grid, Aurora & Spotlights */}
      <div className="pointer-events-none absolute inset-0 km-hero-aurora" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 km-arch-grid" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 km-hero-grid-glow" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 km-hero-grid-nodes" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 km-hero-spotlight" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 km-hero-spotlight-core" aria-hidden="true" />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-slate-400/45 to-transparent dark:via-white/35"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-[1440px] px-4 pt-12 pb-12 sm:px-6 lg:px-8 sm:pt-16 lg:pt-20">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch lg:gap-12">
          {/* Left Editorial Proposition */}
          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              <p className="inline-flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-neutral-400">
                <span className="h-px w-7 bg-current opacity-60" aria-hidden="true" />
                <span>00 · Money &amp; Time Diagnostic</span>
              </p>

              <h1 className="mt-6 font-display text-[clamp(2.9rem,5.1vw,4.7rem)] font-bold leading-[0.97] tracking-[-0.045em] text-slate-950 dark:text-white">
                <span className="km-line-mask">
                  <span className="km-line-rise-1">Stop guessing</span>
                </span>
                <span className="km-line-mask">
                  <span className="km-line-rise-2">
                    what your <em className="font-editorial km-editorial-shimmer text-[1.14em] font-normal">time</em>
                  </span>
                </span>
                <span className="km-line-mask">
                  <span className="km-line-rise-3 text-slate-700 dark:text-neutral-400">
                    actually <em className="font-editorial km-editorial-shimmer text-[1.14em] font-normal">pays.</em>
                  </span>
                </span>
              </h1>

              <p className="mt-6 max-w-[46ch] text-[15px] sm:text-base leading-[1.68] text-slate-600 dark:text-neutral-300">
                Audit your real hourly rate after transit and unpaid overtime, project phone horizon cost, and print a thermal scroll receipt—100% locally inside your browser.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => {
                    playSynthCue('click', sfxOn);
                    onEnterInstrument();
                  }}
                  className="group inline-flex items-center gap-2.5 rounded-lg bg-brand px-6 py-3.5 text-sm font-semibold text-brand-fg transition-all duration-200 km-ease hover:bg-brand-hover active:scale-[0.98] whitespace-nowrap shrink-0"
                >
                  <Play className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                  <KineticText text="True Hourly Wage" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playSynthCue('click', sfxOn);
                    onOpenReceipt();
                  }}
                  className="group inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-surface px-5 py-3.5 text-sm font-semibold text-slate-900 transition-all duration-200 hover:border-slate-950 dark:border-white/20 dark:bg-black/60 dark:text-white dark:hover:border-white whitespace-nowrap shrink-0"
                >
                  <KineticText text="Doomscroll Receipt" />
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                </button>

                <a
                  href="#stage-dock"
                  className="group inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 transition-colors duration-150 hover:text-brand dark:text-neutral-300 dark:hover:text-white whitespace-nowrap shrink-0"
                >
                  <span>Or browse all 8 tools</span>
                  <ArrowDown className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-y-0.5" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/90 pt-5 text-xs text-slate-600 dark:border-white/10 dark:text-neutral-400">
              <span>Zero cloud · Zero accounts · Press [P] anytime to redact sensitive numbers</span>
              <button
                type="button"
                onClick={() => {
                  playSynthCue('click', sfxOn);
                  onOpenProtocol();
                }}
                className="font-semibold text-brand hover:underline underline-offset-4 whitespace-nowrap"
              >
                Field Guide (PDF) &amp; Privacy →
              </button>
            </div>
          </div>

          {/* Right Framed 3D-Tilt Interactive Architectural Diagnostic Showcase */}
          <div className="lg:col-span-6">
            <div
              onMouseMove={handleTiltSpotlightMove}
              onMouseLeave={handleTiltReset}
              className="km-grad-card km-grad-card-dark km-spotlight-surface km-tilt-frame relative flex h-full flex-col justify-between overflow-hidden rounded-2xl bg-neutral-950 p-6 text-white sm:p-7"
            >
              <div className="km-hairline-sweep" aria-hidden="true" />
              <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 z-20 font-mono text-[10px] leading-none text-white/35">+</span>
              <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 z-20 font-mono text-[10px] leading-none text-white/35">+</span>
              <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 z-20 font-mono text-[10px] leading-none text-white/35">+</span>
              <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 z-20 font-mono text-[10px] leading-none text-white/35">+</span>

              {/* Architectural subtle background grid inside card */}
              <div
                className="pointer-events-none absolute inset-0 opacity-[0.06]"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
                  backgroundSize: '48px 48px',
                }}
                aria-hidden="true"
              />

              {/* Subtle radial instrument glow inside dark showcase */}
              <div
                className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full opacity-25 blur-3xl"
                style={{ background: 'radial-gradient(circle, rgba(244,63,94,0.65) 0%, transparent 70%)' }}
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full opacity-20 blur-3xl"
                style={{ background: 'radial-gradient(circle, rgba(16,185,129,0.6) 0%, transparent 70%)' }}
                aria-hidden="true"
              />

              <div className="relative z-10 flex items-center justify-between gap-3 border-b border-white/10 pb-3.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-white">
                  <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span className="font-mono uppercase tracking-[0.12em]">
                    Live Horizon Matrix
                  </span>
                </div>
                <span className="font-mono text-[11px] font-semibold tabular-nums text-rose-400 shrink-0">
                  {activeCells}% of 24h
                </span>
              </div>

              <div className="relative z-10 my-5">
                <HardwareFader
                  id="hero-time-fader"
                  label="Daily Screen Allocation"
                  min={0}
                  max={16}
                  step={0.5}
                  value={heroHours}
                  displayValue={`${heroHours.toFixed(1)} hrs / day`}
                  onChange={setHeroHours}
                  tone="red"
                  sfxOn={sfxOn}
                  darkSurface
                  caption="Each cell represents 1% of your 24-hour daily cycle"
                />
              </div>

              <div className="relative z-10 grid grid-cols-1 items-center gap-5 sm:grid-cols-[224px_1fr]">
                {/* Compact Precision 10x10 Matrix */}
                <div className="mx-auto w-full max-w-[224px] rounded-xl border border-white/12 bg-black/75 p-3 sm:mx-0">
                  <div
                    role="img"
                    aria-label={`10 by 10 grid showing ${activeCells} percent of daily hours lost`}
                    className="grid grid-cols-10 gap-1"
                  >
                    {Array.from({ length: 100 }).map((_, idx) => {
                      const isActive = idx < activeCells;
                      return (
                        <div
                          key={idx}
                          className={`aspect-square rounded-[2px] transition-colors duration-150 ${
                            isActive
                              ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.35)]'
                              : 'bg-white/[0.06]'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Inner Glass Telemetry Readout */}
                <div className="rounded-xl border border-white/10 bg-black/60 p-4 backdrop-blur-md space-y-3">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                      25→80 Horizon
                    </span>
                    <span className="font-display text-2xl font-bold tabular-nums text-rose-400">
                      {yearsOfHorizon} <span className="text-xs font-normal text-neutral-400">yrs</span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                      Annual Hours
                    </span>
                    <span className="font-display text-2xl font-bold tabular-nums text-white">
                      {annualHours.toLocaleString('en-US')} <span className="text-xs font-normal text-neutral-400">h</span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                      Full 24h Days / Yr
                    </span>
                    <span className="font-display text-2xl font-bold tabular-nums text-white">
                      {fullDaysYear} <span className="text-xs font-normal text-neutral-400">d</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Compact proportional 24h cycle strip */}
              <div className="relative z-10 mt-5">
                <div className="mb-1.5 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.14em] text-neutral-500">
                  <span>0h</span>
                  <span className="text-rose-400">{heroHours.toFixed(1)}h screen · {(24 - heroHours).toFixed(1)}h other</span>
                  <span>24h</span>
                </div>
                <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full bg-gradient-to-r from-rose-500 to-rose-400 transition-all duration-200"
                    style={{ width: `${pctOfDay}%` }}
                  />
                  <div
                    className="h-full bg-emerald-500/45 transition-all duration-200"
                    style={{ width: `${Math.max(0, 100 - pctOfDay)}%` }}
                  />
                </div>
              </div>

              <div className="relative z-10 mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3.5 text-[11px] font-mono text-neutral-400">
                <span>hours.keepmoving.co.in · Local Diagnostics</span>
                <span className="text-emerald-400">Zero Server Calls</span>
              </div>
            </div>
          </div>
        </div>

        {/* 4-Column Architectural Proof Strip (KeepMoving Signature) */}
        <div className="relative mt-14 grid grid-cols-1 border-t border-slate-200/80 sm:grid-cols-2 lg:grid-cols-4 dark:border-white/10">
          <div
            className="pointer-events-none absolute inset-x-0 -top-px h-px bg-gradient-to-r from-transparent via-slate-400/50 to-transparent dark:via-white/25"
            aria-hidden="true"
          />
          {[
            {
              index: '01.',
              title: 'True Hourly Wage',
              detail: 'Real net pay per hour after transit expenses, commute minutes, and unpaid overtime.',
            },
            {
              index: '02.',
              title: 'Horizon Life-Cost',
              detail: 'Visualize 24h calendar vs. 16h waking hours across an interactive 10×10 matrix.',
            },
            {
              index: '03.',
              title: 'Thermal Scroll Slip',
              detail: 'Audited annual feed volume, Potential Time Value, and serrated receipt PNG exports.',
            },
            {
              index: '04.',
              title: 'Zero-Blur Privacy [P]',
              detail: 'True DOM and canvas amber redaction—no CSS blur leaks, no accounts, no URL state.',
            },
          ].map((item, idx) => (
            <div
              key={item.index}
              onMouseMove={handleSpotlightMove}
              onMouseLeave={handleSpotlightLeave}
              className={`km-spotlight-surface py-6 sm:px-5 first:sm:pl-0 last:sm:pr-0 ${
                idx > 0 ? 'border-t border-slate-200/80 sm:border-t-0 lg:border-l dark:border-white/10' : ''
              }`}
            >
              <p className="relative z-10 font-mono text-[11px] font-semibold tracking-wider text-brand tabular-nums">
                {item.index}
              </p>
              <h2 className="relative z-10 mt-2 text-base font-semibold tracking-tight text-slate-950 dark:text-white">
                {item.title}
              </h2>
              <p className="relative z-10 mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-neutral-400">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
