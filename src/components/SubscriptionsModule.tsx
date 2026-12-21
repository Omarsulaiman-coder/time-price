import React, { useState } from 'react';
import { Download, FileSpreadsheet, Lock, Plus, Trash2 } from 'lucide-react';
import {
  CURRENCY_META,
  formatMoney,
  getCurrencySymbol,
  scrubDecimalInput,
} from '../lib/calculators/format.ts';
import { SUBSCRIPTION_CATEGORIES } from '../lib/calculators/subscriptions.ts';
import { buildSubscriptionsCsv, downloadCsv } from '../lib/csvExporter.ts';
import type {
  CurrencyCode,
  SubscriptionCategory,
  SubscriptionCycle,
  SubscriptionsInputs,
  SubscriptionsResult,
  VerdictTone,
} from '../lib/calculators/types.ts';
import { HardwareFader } from './HardwareFader.tsx';
import { playSynthCue } from '../lib/audio.ts';

interface SubscriptionsModuleProps {
  inputs: SubscriptionsInputs;
  result: SubscriptionsResult;
  importedTrueWage: number;
  currency: CurrencyCode;
  displayCurrency?: string;
  privacyOn: boolean;
  tone: VerdictTone;
  sfxOn: boolean;
  onChange: (patch: Partial<SubscriptionsInputs>) => void;
  onOpenExport: () => void;
}

export function SubscriptionsModule({
  inputs,
  result,
  importedTrueWage,
  currency,
  displayCurrency,
  privacyOn,
  tone,
  sfxOn,
  onChange,
  onOpenExport,
}: SubscriptionsModuleProps) {
  const [name, setName] = useState('');
  const [amountRaw, setAmountRaw] = useState('');
  const [cycle, setCycle] = useState<SubscriptionCycle>('monthly');
  const [category, setCategory] = useState<SubscriptionCategory>('Streaming');
  const [error, setError] = useState('');

  const activeCurrency = displayCurrency || currency;
  const meta = CURRENCY_META[currency];
  const symbol = getCurrencySymbol(activeCurrency);

  const handleExportCsv = () => {
    playSynthCue('click', sfxOn);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsv(
      `keepmoving-subscriptions-${stamp}.csv`,
      buildSubscriptionsCsv(inputs.items, activeCurrency),
    );
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const amount = scrubDecimalInput(amountRaw);
    if (!cleanName) {
      setError('Enter a subscription name.');
      return;
    }
    if (amount <= 0) {
      setError('Enter a positive charge amount.');
      return;
    }
    setError('');
    playSynthCue('click', sfxOn);
    onChange({
      items: [
        ...inputs.items,
        {
          id: `sub-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          name: cleanName.slice(0, 48),
          amount,
          cycle,
          category,
          active: true,
        },
      ],
    });
    setName('');
    setAmountRaw('');
  };

  const toggleItem = (id: string) => {
    playSynthCue('click', sfxOn);
    onChange({
      items: inputs.items.map((it) => (it.id === id ? { ...it, active: !it.active } : it)),
    });
  };

  const deleteItem = (id: string) => {
    playSynthCue('reset', sfxOn);
    onChange({
      items: inputs.items.filter((it) => it.id !== id),
    });
  };

  return (
    <div className="km-stage-enter grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Add & Manage List */}
      <div className="km-grad-card rounded-2xl bg-surface p-6 sm:p-8 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-4 dark:border-white/10">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-brand">
              07 // Recurring Charges
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
              Subscription Bleed
            </h2>
          </div>
          <span className="font-mono text-xs text-slate-500 dark:text-neutral-400">
            {result.activeCount} active · {result.pausedCount} paused
          </span>
        </div>

        {/* Add Form */}
        <form onSubmit={handleAdd} className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-slate-200/80 bg-surface-2 p-4 sm:grid-cols-12 dark:border-white/10">
          <div className="sm:col-span-4">
            <label htmlFor="sub-name" className="block font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
              Name
            </label>
            <input
              id="sub-name"
              type="text"
              value={name}
              maxLength={48}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Cloud Backup"
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-surface px-3 text-sm text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
            />
          </div>

          <div className="sm:col-span-3">
            <label htmlFor="sub-amount" className="block font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
              Cost ({symbol || meta.symbol})
            </label>
            <input
              id="sub-amount"
              type="text"
              inputMode="decimal"
              value={amountRaw}
              onChange={(e) => setAmountRaw(e.target.value)}
              placeholder="15"
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-surface px-3 font-mono text-sm tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="sub-cycle" className="block font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
              Cycle
            </label>
            <select
              id="sub-cycle"
              value={cycle}
              onChange={(e) => setCycle(e.target.value as SubscriptionCycle)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-surface px-2 font-mono text-xs text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
            >
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>

          <div className="sm:col-span-3">
            <label htmlFor="sub-category" className="block font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
              Category
            </label>
            <select
              id="sub-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as SubscriptionCategory)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-surface px-2 font-mono text-xs text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
            >
              {SUBSCRIPTION_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-12">
            {error ? (
              <p className="font-mono text-xs text-rose-600 dark:text-rose-400">{error}</p>
            ) : (
              <p className="font-mono text-[10px] text-slate-500 dark:text-neutral-400">
                Toggle any item off below to preview instant annual &amp; 10-year savings.
              </p>
            )}
            <button
              type="submit"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand px-4 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-brand-fg hover:bg-brand-hover"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Charge</span>
            </button>
          </div>
        </form>

        {/* Active Items List */}
        <div className="mt-5 divide-y divide-slate-200/80 rounded-xl border border-slate-200/80 dark:divide-white/10 dark:border-white/10">
          {inputs.items.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-500 dark:text-neutral-400">
              No recurring charges tracked yet. Add one above to see its 10-year compounded impact.
            </p>
          ) : (
            inputs.items.map((item) => {
              const monthly = item.cycle === 'yearly' ? item.amount / 12 : item.amount;
              return (
                <div
                  key={item.id}
                  className={`flex flex-wrap items-center justify-between gap-3 p-3.5 transition-opacity ${
                    item.active ? 'opacity-100' : 'opacity-55'
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <input
                      type="checkbox"
                      checked={item.active}
                      aria-label={`Toggle ${item.name}`}
                      onChange={() => toggleItem(item.id)}
                      className="h-4 w-4 shrink-0 rounded accent-emerald-500"
                    />
                    <div className="min-w-0">
                      <p className={`truncate text-sm font-semibold ${item.active ? 'text-slate-950 dark:text-white' : 'line-through text-slate-500'}`}>
                        {item.name}
                      </p>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                        {item.category} · {item.cycle}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      {privacyOn ? (
                        <span className="km-redacted text-xs">{activeCurrency} REDACTED</span>
                      ) : (
                        <>
                          <p className="font-mono text-sm font-bold tabular-nums text-slate-950 dark:text-white">
                            {formatMoney(monthly, activeCurrency, { decimals: monthly >= 100 ? 0 : 2 })}
                            <span className="text-[10px] font-normal text-slate-500">/mo</span>
                          </p>
                          <p className="font-mono text-[10px] tabular-nums text-slate-500 dark:text-neutral-400">
                            {formatMoney(monthly * 12, activeCurrency, { decimals: 0 })}/yr
                          </p>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      aria-label={`Delete ${item.name}`}
                      onClick={() => deleteItem(item.id)}
                      className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-rose-500/60 hover:text-rose-600 dark:border-white/10 dark:text-neutral-400 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Right: Summary Telemetry & Compounding */}
      <div className="km-grad-card flex flex-col justify-between rounded-2xl bg-surface p-6 sm:p-8 lg:col-span-5">
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-4 dark:border-white/10">
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-500 dark:text-neutral-400">
              Compounded Audit
            </span>
            <span className="rounded-full border border-rose-500/40 bg-rose-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-rose-600 dark:text-rose-400">
              {tone} // {result.verdictTitle}
            </span>
          </div>

          {privacyOn && (
            <div className="flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 font-mono text-[11px] text-amber-600 dark:text-amber-400">
              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Privacy Mode active — charges redacted</span>
            </div>
          )}

          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
              Active Annual Spend
            </p>
            {privacyOn ? (
              <span className="km-redacted mt-2 inline-block text-3xl">{activeCurrency} REDACTED</span>
            ) : (
              <p className="mt-1 font-display text-5xl font-bold tracking-tight tabular-nums text-rose-600 dark:text-rose-400">
                {formatMoney(result.annualCost, activeCurrency, { decimals: 0 })}
                <span className="ml-1.5 font-mono text-xs font-normal text-slate-500 dark:text-neutral-400">
                  / yr
                </span>
              </p>
            )}
            <p className="mt-2 text-sm text-slate-600 dark:text-neutral-300">
              {result.verdictDetail}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                10-Yr Compounded ({inputs.annualReturnPct}%)
              </p>
              {privacyOn ? (
                <span className="km-redacted mt-1.5 inline-block text-sm">{activeCurrency} REDACTED</span>
              ) : (
                <p className="mt-1 font-display text-xl font-bold tabular-nums text-slate-950 dark:text-white">
                  {formatMoney(result.tenYearCompoundedCost, activeCurrency, { decimals: 0 })}
                </p>
              )}
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-surface-2 p-4 dark:border-white/10">
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                Work Hours / Yr
              </p>
              <p className="mt-1 font-display text-xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
                {result.workHoursPerYear.toFixed(0)} hrs
              </p>
              <p className="font-mono text-[10px] text-slate-500 dark:text-neutral-400">
                {result.workdays8hPerYear.toFixed(1)} shifts/yr
              </p>
            </div>
          </div>

          <HardwareFader
            id="subs-return-fader"
            label="10-Year Return Assumption"
            min={0}
            max={15}
            step={0.5}
            value={inputs.annualReturnPct}
            displayValue={`${inputs.annualReturnPct.toFixed(1)}% / yr`}
            onChange={(val) => onChange({ annualReturnPct: val })}
            tone="emerald"
            sfxOn={sfxOn}
            caption="Opportunity cost if invested monthly instead of auto-renewing"
          />

          {result.pausedAnnualSavings > 0 && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4">
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Savings From Paused Charges ({result.pausedCount})
              </p>
              {privacyOn ? (
                <span className="km-redacted mt-1 inline-block text-sm">{activeCurrency} REDACTED</span>
              ) : (
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                  +{formatMoney(result.pausedAnnualSavings, activeCurrency, { decimals: 0 })} / yr
                </p>
              )}
            </div>
          )}

          {result.categoryTotals.length > 0 && (
            <div className="space-y-2 border-t border-slate-200/80 pt-4 dark:border-white/10">
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                Share by Category
              </p>
              {result.categoryTotals.map((cat) => (
                <div key={cat.category} className="space-y-1">
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="text-slate-700 dark:text-neutral-300">{cat.category}</span>
                    <span className="tabular-nums text-slate-500 dark:text-neutral-400">
                      {cat.sharePct.toFixed(0)}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
                    <div
                      className="h-full bg-brand"
                      style={{ width: `${Math.max(2, Math.min(100, cat.sharePct))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-4 dark:border-white/10">
          <p className="font-mono text-[10px] text-slate-500 dark:text-neutral-400">
            Synced to Module 01 ({privacyOn ? `${activeCurrency} REDACTED` : `${formatMoney(importedTrueWage, activeCurrency, { decimals: 2 })}/hr`}) · Local only.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-surface-2 px-3.5 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-900 hover:border-brand dark:border-white/15 dark:text-white"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playSynthCue('click', sfxOn);
                onOpenExport();
              }}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-brand px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-brand-fg hover:bg-brand-hover"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export Subs PNG</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
