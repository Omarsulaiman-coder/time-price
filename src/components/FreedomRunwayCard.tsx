import React, { useEffect, useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { formatMoney, getCurrencySymbol, scrubDecimalInput } from '../lib/calculators/format.ts';
import { calculateRunwayProjection } from '../lib/calculators/runway.ts';

interface FreedomRunwayCardProps {
  monthlyFreedCash: number;
  defaultMonthlyExpenses: number;
  displayCurrency: string;
  privacyOn: boolean;
  title?: string;
  subtitle?: string;
}

export function FreedomRunwayCard({
  monthlyFreedCash,
  defaultMonthlyExpenses,
  displayCurrency,
  privacyOn,
  title = 'Freedom Runway & Compounding Projector',
  subtitle = 'Projects how monthly cash freed from Reclaim targets and paused subscriptions compounds over 1, 5, and 10 years.',
}: FreedomRunwayCardProps) {
  const currencySymbol = getCurrencySymbol(displayCurrency);
  const [returnPct, setReturnPct] = useState(7);
  const [monthlyExpenses, setMonthlyExpenses] = useState(() =>
    Math.max(100, Math.round(defaultMonthlyExpenses)),
  );
  const [expensesRaw, setExpensesRaw] = useState(() =>
    String(Math.max(100, Math.round(defaultMonthlyExpenses))),
  );

  useEffect(() => {
    const clean = Math.max(100, Math.round(defaultMonthlyExpenses));
    setMonthlyExpenses(clean);
    setExpensesRaw(String(clean));
  }, [defaultMonthlyExpenses]);

  const projection = calculateRunwayProjection({
    monthlyContribution: Math.max(0, monthlyFreedCash),
    monthlyExpenses: Math.max(1, monthlyExpenses),
    annualReturnPct: returnPct,
  });

  const svgW = 640;
  const svgH = 180;
  const padL = 24;
  const padR = 20;
  const padT = 18;
  const padB = 28;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const maxY = Math.max(1, projection.year10 * 1.1);

  const toX = (year: number) => padL + (year / 10) * plotW;
  const toY = (val: number) => padT + plotH - (val / maxY) * plotH;

  const compoundedLine = projection.curve
    .map((pt) => `${toX(pt.year).toFixed(1)},${toY(pt.compounded).toFixed(1)}`)
    .join(' ');
  const contributedLine = projection.curve
    .map((pt) => `${toX(pt.year).toFixed(1)},${toY(pt.contributed).toFixed(1)}`)
    .join(' ');
  const areaPath = [
    `M ${toX(0).toFixed(1)} ${(padT + plotH).toFixed(1)}`,
    ...projection.curve.map((pt) => `L ${toX(pt.year).toFixed(1)} ${toY(pt.compounded).toFixed(1)}`),
    `L ${toX(10).toFixed(1)} ${(padT + plotH).toFixed(1)}`,
    'Z',
  ].join(' ');

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-surface p-6 dark:border-white/10">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200/80 pb-4 dark:border-white/10">
        <div>
          <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400">
            <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Compounding &amp; Runway // Local Simulation</span>
          </p>
          <h3 className="mt-1 font-display text-xl font-bold tracking-tight text-slate-950 dark:text-white">
            {title}
          </h3>
          <p className="mt-1 text-xs text-slate-600 dark:text-neutral-400">{subtitle}</p>
        </div>

        <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2 text-right font-mono">
          <p className="text-[10px] uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            Monthly Freed Cash
          </p>
          {privacyOn ? (
            <span className="km-redacted mt-0.5 inline-block text-xs">{displayCurrency} REDACTED</span>
          ) : (
            <p className="mt-0.5 text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
              {formatMoney(monthlyFreedCash, displayCurrency, { decimals: 0 })} / mo
            </p>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
          <div className="flex items-center justify-between font-mono text-[11px]">
            <label
              htmlFor="runway-return-range"
              className="uppercase tracking-[0.1em] text-slate-600 dark:text-neutral-300"
            >
              Assumed Annual Return
            </label>
            <span className="font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {returnPct}% / yr
            </span>
          </div>
          <input
            id="runway-return-range"
            type="range"
            min={0}
            max={18}
            step={1}
            value={returnPct}
            onChange={(e) => setReturnPct(Number(e.target.value))}
            className="mt-3 w-full accent-emerald-500"
          />
          <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500 dark:text-neutral-500">
            <span>0% (Cash)</span>
            <span>7%</span>
            <span>12%</span>
            <span>18%</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
          <label
            htmlFor="runway-expenses"
            className="block font-mono text-[11px] uppercase tracking-[0.1em] text-slate-600 dark:text-neutral-300"
          >
            Monthly Living Expenses ({currencySymbol})
          </label>
          {privacyOn ? (
            <div className="mt-2 flex h-10 items-center rounded-lg border border-amber-500/45 bg-surface px-3">
              <span className="km-redacted text-xs">{displayCurrency} REDACTED</span>
            </div>
          ) : (
            <input
              id="runway-expenses"
              type="text"
              inputMode="decimal"
              value={expensesRaw}
              onChange={(e) => {
                setExpensesRaw(e.target.value);
                const clean = scrubDecimalInput(e.target.value);
                if (clean > 0) setMonthlyExpenses(clean);
              }}
              onBlur={() => {
                const clean = Math.max(1, Math.round(scrubDecimalInput(expensesRaw) || defaultMonthlyExpenses));
                setMonthlyExpenses(clean);
                setExpensesRaw(String(clean));
              }}
              className="mt-2 h-10 w-full rounded-lg border border-slate-200/90 bg-surface px-3 font-mono text-sm font-semibold tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
            />
          )}
          <p className="mt-1 font-mono text-[10px] text-slate-500 dark:text-neutral-400">
            Used to estimate months of living runway bought
          </p>
        </div>
      </div>

      {/* Summary Metric Cards */}
      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
          <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
            Year 1 Total
          </p>
          {privacyOn ? (
            <span className="km-redacted mt-1.5 inline-block text-xs">{displayCurrency} REDACTED</span>
          ) : (
            <p className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-950 dark:text-white">
              {formatMoney(projection.year1, displayCurrency, { decimals: 0 })}
            </p>
          )}
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
          <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
            Year 5 Compounded
          </p>
          {privacyOn ? (
            <span className="km-redacted mt-1.5 inline-block text-xs">{displayCurrency} REDACTED</span>
          ) : (
            <p className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-950 dark:text-white">
              {formatMoney(projection.year5, displayCurrency, { decimals: 0 })}
            </p>
          )}
          <p className="mt-0.5 font-mono text-[10px] tabular-nums text-slate-500 dark:text-neutral-400">
            {projection.runwayMonthsAtYear5.toFixed(1)} mo runway
          </p>
        </div>

        <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            Year 10 Compounded
          </p>
          {privacyOn ? (
            <span className="km-redacted mt-1.5 inline-block text-xs">{displayCurrency} REDACTED</span>
          ) : (
            <p className="mt-1 font-display text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
              {formatMoney(projection.year10, displayCurrency, { decimals: 0 })}
            </p>
          )}
          <p className="mt-0.5 font-mono text-[10px] tabular-nums text-emerald-700/80 dark:text-emerald-400/90">
            {privacyOn
              ? 'Growth REDACTED'
              : `+${formatMoney(projection.year10Growth, displayCurrency, { decimals: 0 })} growth`}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
          <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
            Runway Bought (Yr 10)
          </p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
            {projection.runwayMonthsAtYear10.toFixed(1)} mo
          </p>
          <p className="mt-0.5 font-mono text-[10px] text-slate-500 dark:text-neutral-400">
            {(projection.runwayMonthsAtYear10 / 12).toFixed(2)} yrs expenses covered
          </p>
        </div>
      </div>

      {/* Inline SVG Growth Curve */}
      <div className="mt-5 rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
          <span>10-Year Growth Curve (Contributed vs Compounded)</span>
          <span className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Compounded ({returnPct}%)
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-neutral-400">
              <span className="h-0.5 w-3 bg-slate-400" />
              Principal Only
            </span>
          </span>
        </div>

        {privacyOn ? (
          <div className="flex h-36 items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/5">
            <span className="km-redacted text-sm">RUNWAY CHART REDACTED ([P] ON)</span>
          </div>
        ) : (
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            role="img"
            aria-label={`10-year compounding projection chart at ${returnPct} percent annual return`}
            className="h-44 w-full"
          >
            <line
              x1={padL}
              y1={padT}
              x2={svgW - padR}
              y2={padT}
              stroke="currentColor"
              strokeOpacity="0.08"
            />
            <line
              x1={padL}
              y1={padT + plotH / 2}
              x2={svgW - padR}
              y2={padT + plotH / 2}
              stroke="currentColor"
              strokeOpacity="0.08"
            />
            <line
              x1={padL}
              y1={padT + plotH}
              x2={svgW - padR}
              y2={padT + plotH}
              stroke="currentColor"
              strokeOpacity="0.2"
            />

            <path d={areaPath} fill="#10b981" fillOpacity="0.14" />
            <polyline
              fill="none"
              stroke="#94a3b8"
              strokeWidth="2"
              strokeDasharray="5 5"
              points={contributedLine}
            />
            <polyline
              fill="none"
              stroke="#10b981"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={compoundedLine}
            />

            {[0, 1, 5, 10].map((yr) => {
              const pt = projection.curve[yr];
              return (
                <g key={yr}>
                  <circle cx={toX(yr)} cy={toY(pt.compounded)} r="4" fill="#10b981">
                    <title>
                      Year {yr}: {formatMoney(pt.compounded, displayCurrency, { decimals: 0 })}
                    </title>
                  </circle>
                  <text
                    x={toX(yr)}
                    y={svgH - 8}
                    textAnchor={yr === 0 ? 'start' : yr === 10 ? 'end' : 'middle'}
                    fill="currentColor"
                    fillOpacity="0.6"
                    fontSize="10"
                    fontFamily="ui-monospace, SFMono-Regular, monospace"
                  >
                    Y{yr}
                  </text>
                </g>
              );
            })}
          </svg>
        )}
      </div>
    </section>
  );
}
