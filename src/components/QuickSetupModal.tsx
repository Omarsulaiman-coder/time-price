import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Sparkles, X } from 'lucide-react';
import {
  CURRENCY_META,
  SUPPORTED_CURRENCIES,
  formatMoney,
  resolveDisplayCurrency,
  sanitizeCurrencyCode,
} from '../lib/calculators/format.ts';
import type {
  CurrencyCode,
  KeepMovingState,
  SubscriptionItem,
} from '../lib/calculators/types.ts';
import { createDefaultSubscriptions } from '../lib/storage.ts';

interface QuickSetupModalProps {
  open: boolean;
  initialState: KeepMovingState;
  onApply: (patch: {
    currency: CurrencyCode;
    customCurrency: string;
    salary: number;
    commuteCost: number;
    commuteMinutes: number;
    unpaidOvertime: number;
    age: number;
    phoneDailyTime: string;
    receiptDailyTime: string;
    subsItems: SubscriptionItem[];
  }) => void;
  onClose: () => void;
}

const STEPS = [
  { id: 1, label: 'Income & Commute' },
  { id: 2, label: 'Screen Habits' },
  { id: 3, label: 'Subscriptions' },
] as const;

export function QuickSetupModal({
  open,
  initialState,
  onApply,
  onClose,
}: QuickSetupModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [currency, setCurrency] = useState<CurrencyCode>(initialState.currency);
  const [customCurrency, setCustomCurrency] = useState<string>(initialState.customCurrency || '');
  const [editingCustom, setEditingCustom] = useState<boolean>(Boolean(initialState.customCurrency));
  const [salary, setSalary] = useState<string>(String(initialState.wage.salary));
  const [commuteCost, setCommuteCost] = useState<string>(String(initialState.wage.commuteCost));
  const [commuteMinutes, setCommuteMinutes] = useState<string>(String(initialState.wage.commuteMinutes));
  const [unpaidOvertime, setUnpaidOvertime] = useState<string>(String(initialState.wage.unpaidOvertime));
  const [age, setAge] = useState<string>(String(initialState.phone.age));
  const [phoneDailyTime, setPhoneDailyTime] = useState<string>(initialState.phone.dailyTime);
  const [receiptDailyTime, setReceiptDailyTime] = useState<string>(initialState.receipt.dailyTime);
  const [subsItems, setSubsItems] = useState<SubscriptionItem[]>(
    () => initialState.subs.items.map((it) => ({ ...it })),
  );

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setCurrency(initialState.currency);
    setCustomCurrency(initialState.customCurrency || '');
    setEditingCustom(Boolean(initialState.customCurrency));
    setSalary(String(initialState.wage.salary));
    setCommuteCost(String(initialState.wage.commuteCost));
    setCommuteMinutes(String(initialState.wage.commuteMinutes));
    setUnpaidOvertime(String(initialState.wage.unpaidOvertime));
    setAge(String(initialState.phone.age));
    setPhoneDailyTime(initialState.phone.dailyTime);
    setReceiptDailyTime(initialState.receipt.dailyTime);
    setSubsItems(initialState.subs.items.map((it) => ({ ...it })));
  }, [open, initialState]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const activeCurrency = resolveDisplayCurrency(currency, customCurrency);
  const activeSubsMonthly = subsItems
    .filter((it) => it.active)
    .reduce((sum, it) => sum + (it.cycle === 'yearly' ? it.amount / 12 : it.amount), 0);

  const handleCurrencySelect = (val: string) => {
    if (val === '__CUSTOM__') {
      setEditingCustom(true);
      return;
    }
    const nextCode = val as CurrencyCode;
    const nextMeta = CURRENCY_META[nextCode];
    setEditingCustom(false);
    setCustomCurrency('');
    setCurrency(nextCode);
    setSalary(String(nextMeta.sampleSalary));
    setCommuteCost(String(nextMeta.sampleCommuteCost));
    setSubsItems(createDefaultSubscriptions(nextCode));
  };

  const handleFinish = () => {
    const num = (raw: string, fallback: number, min = 0, max = 10_000_000) => {
      const parsed = Number(raw);
      return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
    };
    onApply({
      currency,
      customCurrency: sanitizeCurrencyCode(customCurrency),
      salary: num(salary, initialState.wage.salary, 0),
      commuteCost: num(commuteCost, initialState.wage.commuteCost, 0),
      commuteMinutes: Math.round(num(commuteMinutes, initialState.wage.commuteMinutes, 0, 600)),
      unpaidOvertime: num(unpaidOvertime, initialState.wage.unpaidOvertime, 0, 80),
      age: Math.round(num(age, initialState.phone.age, 10, 100)),
      phoneDailyTime: /^\d{2}:\d{2}$/.test(phoneDailyTime) ? phoneDailyTime : initialState.phone.dailyTime,
      receiptDailyTime: /^\d{2}:\d{2}$/.test(receiptDailyTime) ? receiptDailyTime : initialState.receipt.dailyTime,
      subsItems,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="60-second quick setup wizard"
      onClick={onClose}
      className="no-print fixed inset-0 z-[125] flex items-center justify-center bg-black/80 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-surface shadow-2xl dark:border-white/15"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-4 dark:border-white/10">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-brand" aria-hidden="true" />
            <div>
              <h2 className="font-display text-lg font-bold leading-tight text-slate-950 dark:text-white">
                60-Second Quick Setup
              </h2>
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-neutral-400">
                Calibrate all 8 tools locally · Undo anytime
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick setup"
            className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-brand hover:text-slate-950 dark:border-white/12 dark:text-neutral-400 dark:hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Stepper */}
        <div className="grid grid-cols-3 border-b border-slate-200/80 bg-surface-2 px-5 py-2.5 dark:border-white/10">
          {STEPS.map((s) => {
            const active = step === s.id;
            const done = step > s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className={`flex items-center gap-1.5 text-left font-mono text-[10px] font-bold uppercase tracking-wider ${
                  active
                    ? 'text-brand'
                    : done
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-400 dark:text-neutral-500'
                }`}
              >
                {done ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <span className="shrink-0">0{s.id}.</span>
                )}
                <span className="truncate">{s.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {step === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                    Currency
                  </span>
                  <select
                    aria-label="Setup currency"
                    value={editingCustom ? '__CUSTOM__' : currency}
                    onChange={(e) => handleCurrencySelect(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-surface-2 px-3 font-mono text-xs font-semibold text-slate-900 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
                  >
                    {SUPPORTED_CURRENCIES.map((code) => (
                      <option key={code} value={code}>
                        {code} ({CURRENCY_META[code].symbol})
                      </option>
                    ))}
                    <option value="__CUSTOM__">Custom…</option>
                  </select>
                </label>

                {editingCustom && (
                  <label className="block">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                      Custom Code (e.g. GBP)
                    </span>
                    <input
                      type="text"
                      maxLength={5}
                      value={customCurrency}
                      placeholder="GBP"
                      onChange={(e) =>
                        setCustomCurrency(e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5))
                      }
                      className="mt-1 h-10 w-full rounded-lg border border-brand/60 bg-surface-2 px-3 font-mono text-xs font-bold uppercase text-slate-950 focus:outline-none dark:text-white"
                    />
                  </label>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                    Monthly Take-Home ({activeCurrency})
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={salary}
                    onChange={(e) => setSalary(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-surface-2 px-3 font-mono text-sm font-semibold tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
                  />
                </label>

                <label className="block">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                    Monthly Commute Cost ({activeCurrency})
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={commuteCost}
                    onChange={(e) => setCommuteCost(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-surface-2 px-3 font-mono text-sm font-semibold tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
                  />
                </label>

                <label className="block">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                    Daily Commute (min round-trip)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={600}
                    value={commuteMinutes}
                    onChange={(e) => setCommuteMinutes(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-surface-2 px-3 font-mono text-sm font-semibold tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
                  />
                </label>

                <label className="block">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                    Unpaid Overtime (hrs / week)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={80}
                    step={0.5}
                    value={unpaidOvertime}
                    onChange={(e) => setUnpaidOvertime(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-surface-2 px-3 font-mono text-sm font-semibold tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
                  />
                </label>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <p className="text-xs leading-relaxed text-slate-600 dark:text-neutral-400">
                Rough estimates work great—check your phone&apos;s Screen Time / Digital Wellbeing summary if handy.
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="block">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                    Your Age
                  </span>
                  <input
                    type="number"
                    min={10}
                    max={100}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-surface-2 px-3 font-mono text-sm font-semibold tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
                  />
                </label>

                <label className="block">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                    Daily Phone (HH:MM)
                  </span>
                  <input
                    type="time"
                    value={phoneDailyTime}
                    onChange={(e) => setPhoneDailyTime(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-surface-2 px-3 font-mono text-sm font-semibold tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
                  />
                </label>

                <label className="block">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                    Non-Work Scroll (HH:MM)
                  </span>
                  <input
                    type="time"
                    value={receiptDailyTime}
                    onChange={(e) => setReceiptDailyTime(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-surface-2 px-3 font-mono text-sm font-semibold tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
                  />
                </label>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs text-slate-600 dark:text-neutral-400">
                  Toggle the subscriptions you actually pay for:
                </p>
                <span className="font-mono text-xs font-bold tabular-nums text-rose-600 dark:text-rose-400">
                  {formatMoney(activeSubsMonthly, activeCurrency, { decimals: 0 })}/mo
                </span>
              </div>

              <div className="space-y-2">
                {subsItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-surface-2 px-3 py-2 dark:border-white/10"
                  >
                    <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={item.active}
                        onChange={() =>
                          setSubsItems((prev) =>
                            prev.map((it) => (it.id === item.id ? { ...it, active: !it.active } : it)),
                          )
                        }
                        className="h-4 w-4 accent-brand"
                      />
                      <span className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {item.name}
                      </span>
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        aria-label={`${item.name} amount`}
                        value={item.amount}
                        onChange={(e) => {
                          const nextVal = Math.max(0, Number(e.target.value) || 0);
                          setSubsItems((prev) =>
                            prev.map((it) => (it.id === item.id ? { ...it, amount: nextVal } : it)),
                          );
                        }}
                        className="h-8 w-20 rounded-md border border-slate-200 bg-surface px-2 text-right font-mono text-xs font-semibold tabular-nums text-slate-950 focus:border-brand focus:outline-none dark:border-white/12 dark:text-white"
                      />
                      <span className="font-mono text-[10px] text-slate-500">
                        /{item.cycle === 'yearly' ? 'yr' : 'mo'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-200/80 bg-surface-2 px-5 py-3.5 dark:border-white/10">
          <button
            type="button"
            onClick={() => (step === 1 ? onClose() : setStep((step - 1) as 1 | 2))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-surface px-3.5 py-2 font-mono text-xs font-semibold text-slate-700 hover:border-brand dark:border-white/12 dark:text-neutral-200"
          >
            {step > 1 && <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />}
            <span>{step === 1 ? 'Cancel' : 'Back'}</span>
          </button>

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((step + 1) as 2 | 3)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 font-mono text-xs font-semibold text-brand-fg hover:bg-brand-hover"
            >
              <span>Next Step</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 font-mono text-xs font-semibold text-white hover:bg-emerald-500"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Apply Calibration</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
