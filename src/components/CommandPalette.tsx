import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Compass,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  Keyboard,
  Palette,
  Redo2,
  Search,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { PageId } from '../lib/calculators/types.ts';
import { THEME_PRESETS, type ThemeId, type ThemePreset } from '../lib/theme.ts';

export type PaletteTab = 'Navigate' | 'Actions' | 'Themes';

export interface CommandItem {
  id: string;
  group: PaletteTab;
  kind: 'nav' | 'toggle' | 'choice' | 'action' | 'theme';
  label: string;
  code?: string;
  subtitle?: string;
  hint?: string;
  keywords?: string;
  active?: boolean;
  checked?: boolean;
  options?: [string, string];
  selectedOption?: string;
  theme?: ThemePreset;
  closeOnRun?: boolean;
  icon: React.ReactNode;
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  activePage: PageId;
  privacyOn: boolean;
  tone: 'CLEAN' | 'SPICY';
  unit: 'KM' | 'MI';
  sfxOn: boolean;
  themeId: ThemeId;
  onNavigate: (page: PageId) => void;
  onSelectTheme: (id: ThemeId) => void;
  onTogglePrivacy: () => void;
  onToggleTone: () => void;
  onToggleUnit: () => void;
  onToggleSfx: () => void;
  onExportReport: () => void;
  onExportJson: () => void;
  onExportSubsCsv: () => void;
  onExportHistoryCsv: () => void;
  onOpenHotkeys?: () => void;
  onOpenQuickSetup?: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onInstallApp?: () => void;
  installLabel?: string;
}

const TABS: Array<{ id: PaletteTab; label: string; icon: React.ReactNode }> = [
  { id: 'Navigate', label: 'Navigate', icon: <Compass className="h-3.5 w-3.5" aria-hidden="true" /> },
  { id: 'Actions', label: 'Actions', icon: <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" /> },
  { id: 'Themes', label: 'Themes', icon: <Palette className="h-3.5 w-3.5" aria-hidden="true" /> },
];

export function CommandPalette({
  open,
  onClose,
  activePage,
  privacyOn,
  tone,
  unit,
  sfxOn,
  themeId,
  onNavigate,
  onSelectTheme,
  onTogglePrivacy,
  onToggleTone,
  onToggleUnit,
  onToggleSfx,
  onExportReport,
  onExportJson,
  onExportSubsCsv,
  onExportHistoryCsv,
  onOpenHotkeys,
  onOpenQuickSetup,
  onUndo,
  onRedo,
  canUndo = false,
  canRedo = false,
  onInstallApp,
  installLabel,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<PaletteTab>('Navigate');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const items = useMemo<CommandItem[]>(() => {
    const navItems: Array<{ id: PageId; code: string; label: string; hint: string; keywords: string }> = [
      { id: 'home', code: '00', label: 'Overview Home', hint: '#/', keywords: 'home dashboard grid columns' },
      { id: 'wage', code: '01', label: 'True Hourly Wage', hint: '#/wage', keywords: 'salary pay commute overtime rate' },
      { id: 'phone', code: '02', label: 'Phone Life-Cost', hint: '#/phone', keywords: 'screen time horizon reclaim matrix' },
      { id: 'receipt', code: '03', label: 'Doomscroll Receipt', hint: '#/receipt', keywords: 'thermal slip scroll books thumb' },
      { id: 'ledger', code: '04', label: 'Device Ledger & Backup', hint: '#/ledger', keywords: 'history trend json csv print pdf wipe' },
      { id: 'buy', code: '05', label: 'Should I Buy This?', hint: '#/buy', keywords: 'price purchase shopping hours' },
      { id: 'compare', code: '06', label: 'Job Offer Comparator', hint: '#/compare', keywords: 'wfh remote office job compare' },
      { id: 'subs', code: '07', label: 'Subscription Bleed', hint: '#/subs', keywords: 'recurring streaming apps compounded' },
      { id: 'reclaim', code: '08', label: '30-Day Reclaim Plan', hint: '#/reclaim', keywords: 'challenge habit streak 30 days' },
      { id: 'protocol', code: 'PR', label: 'Protocol & Privacy', hint: '#/protocol', keywords: 'formulas rules zero cloud security' },
    ];

    const list: CommandItem[] = navItems.map((n) => ({
      id: `nav-${n.id}`,
      group: 'Navigate',
      kind: 'nav',
      code: n.code,
      label: n.label,
      hint: n.hint,
      active: activePage === n.id,
      keywords: `${n.code} ${n.keywords}`,
      closeOnRun: true,
      icon: <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />,
      run: () => onNavigate(n.id),
    }));

    list.push(
      {
        id: 'act-privacy',
        group: 'Actions',
        kind: 'toggle',
        label: 'Privacy Mode',
        subtitle: 'Zero-blur redacted overlays',
        hint: 'P',
        checked: privacyOn,
        keywords: 'hide redact mask blur salary secret privacy',
        closeOnRun: false,
        icon: privacyOn ? <EyeOff className="h-3.5 w-3.5" aria-hidden="true" /> : <Eye className="h-3.5 w-3.5" aria-hidden="true" />,
        run: onTogglePrivacy,
      },
      {
        id: 'act-sfx',
        group: 'Actions',
        kind: 'toggle',
        label: 'Sound Effects',
        subtitle: 'Tactile UI audio feedback',
        hint: 'SFX',
        checked: sfxOn,
        keywords: 'audio synth sound mute click sfx',
        closeOnRun: false,
        icon: sfxOn ? <Volume2 className="h-3.5 w-3.5" aria-hidden="true" /> : <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />,
        run: onToggleSfx,
      },
      {
        id: 'act-tone',
        group: 'Actions',
        kind: 'choice',
        label: 'Verdict Tone',
        subtitle: 'Diagnostic commentary style',
        options: ['CLEAN', 'SPICY'],
        selectedOption: tone,
        hint: tone,
        keywords: 'brutal clean spicy voice mode tone',
        closeOnRun: false,
        icon: <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />,
        run: onToggleTone,
      },
      {
        id: 'act-unit',
        group: 'Actions',
        kind: 'choice',
        label: 'Distance Unit',
        subtitle: 'Commute & thumb scroll units',
        options: ['KM', 'MI'],
        selectedOption: unit,
        hint: unit,
        keywords: 'kilometers miles metric imperial distance unit',
        closeOnRun: false,
        icon: <Compass className="h-3.5 w-3.5" aria-hidden="true" />,
        run: onToggleUnit,
      },
      {
        id: 'act-report',
        group: 'Actions',
        kind: 'action',
        label: 'Combined Report PNG',
        subtitle: 'Shareable diagnostic card',
        hint: '.PNG',
        keywords: 'share image card summary export download report',
        closeOnRun: true,
        icon: <FileText className="h-3.5 w-3.5" aria-hidden="true" />,
        run: onExportReport,
      },
      {
        id: 'act-json',
        group: 'Actions',
        kind: 'action',
        label: 'JSON Backup',
        subtitle: 'Full local device snapshot',
        hint: '.JSON',
        keywords: 'backup save export restore file json',
        closeOnRun: true,
        icon: <Download className="h-3.5 w-3.5" aria-hidden="true" />,
        run: onExportJson,
      },
      {
        id: 'act-subs-csv',
        group: 'Actions',
        kind: 'action',
        label: 'Subscriptions CSV',
        subtitle: 'Spreadsheet ledger export',
        hint: '.CSV',
        keywords: 'spreadsheet excel sheets subscriptions export csv',
        closeOnRun: true,
        icon: <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />,
        run: onExportSubsCsv,
      },
      {
        id: 'act-hist-csv',
        group: 'Actions',
        kind: 'action',
        label: 'Check-In History CSV',
        subtitle: 'Trend & streak archive',
        hint: '.CSV',
        keywords: 'spreadsheet excel sheets history trend export csv',
        closeOnRun: true,
        icon: <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />,
        run: onExportHistoryCsv,
      },
      ...(onOpenQuickSetup
        ? [
            {
              id: 'act-quick-setup',
              group: 'Actions' as const,
              kind: 'action' as const,
              label: 'Quick Setup Wizard',
              subtitle: '60-second baseline calibration',
              hint: 'SETUP',
              keywords: 'onboarding wizard quick calibrate start tour',
              closeOnRun: true,
              icon: <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />,
              run: onOpenQuickSetup,
            },
          ]
        : []),
      ...(onUndo && canUndo
        ? [
            {
              id: 'act-undo',
              group: 'Actions' as const,
              kind: 'action' as const,
              label: 'Undo Last Change',
              subtitle: 'Revert previous edit',
              hint: '\u2318Z',
              keywords: 'undo revert back previous state',
              closeOnRun: false,
              icon: <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />,
              run: onUndo,
            },
          ]
        : []),
      ...(onRedo && canRedo
        ? [
            {
              id: 'act-redo',
              group: 'Actions' as const,
              kind: 'action' as const,
              label: 'Redo Last Change',
              subtitle: 'Reapply reverted edit',
              hint: '\u2318\u21E7Z',
              keywords: 'redo forward repeat change',
              closeOnRun: false,
              icon: <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />,
              run: onRedo,
            },
          ]
        : []),
      ...(onOpenHotkeys
        ? [
            {
              id: 'act-hotkeys',
              group: 'Actions' as const,
              kind: 'action' as const,
              label: 'Keyboard Shortcuts',
              subtitle: 'View all hotkeys',
              hint: '?',
              keywords: 'hotkeys shortcuts keys help guide',
              closeOnRun: true,
              icon: <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />,
              run: onOpenHotkeys,
            },
          ]
        : []),
      ...(onInstallApp
        ? [
            {
              id: 'act-install',
              group: 'Actions' as const,
              kind: 'action' as const,
              label: installLabel || 'Install Offline PWA',
              subtitle: 'Add to home screen or desktop',
              hint: 'PWA',
              keywords: 'install app offline pwa home screen desktop mobile',
              closeOnRun: true,
              icon: <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />,
              run: onInstallApp,
            },
          ]
        : []),
    );

    THEME_PRESETS.forEach((t) => {
      list.push({
        id: `theme-${t.id}`,
        group: 'Themes',
        kind: 'theme',
        label: t.name,
        subtitle: t.description,
        hint: t.mode.toUpperCase(),
        active: themeId === t.id,
        theme: t,
        keywords: `theme color appearance ${t.id} ${t.mode} ${t.name}`,
        closeOnRun: false,
        icon: <Palette className="h-3.5 w-3.5" aria-hidden="true" />,
        run: () => onSelectTheme(t.id),
      });
    });

    return list;
  }, [
    activePage,
    privacyOn,
    tone,
    unit,
    sfxOn,
    themeId,
    onNavigate,
    onSelectTheme,
    onTogglePrivacy,
    onToggleTone,
    onToggleUnit,
    onToggleSfx,
    onExportReport,
    onExportJson,
    onExportSubsCsv,
    onExportHistoryCsv,
    onOpenHotkeys,
    onOpenQuickSetup,
    onUndo,
    onRedo,
    canUndo,
    canRedo,
    onInstallApp,
    installLabel,
  ]);

  const trimmedQuery = query.trim().toLowerCase();
  const isSearching = trimmedQuery.length > 0;

  const matchedAll = useMemo(() => {
    if (!isSearching) return items;
    return items.filter(
      (it) =>
        it.label.toLowerCase().includes(trimmedQuery) ||
        it.group.toLowerCase().includes(trimmedQuery) ||
        (it.subtitle && it.subtitle.toLowerCase().includes(trimmedQuery)) ||
        (it.keywords && it.keywords.toLowerCase().includes(trimmedQuery)) ||
        (it.hint && it.hint.toLowerCase().includes(trimmedQuery)),
    );
  }, [items, isSearching, trimmedQuery]);

  const tabCounts = useMemo(() => {
    const counts: Record<PaletteTab, number> = { Navigate: 0, Actions: 0, Themes: 0 };
    matchedAll.forEach((it) => {
      counts[it.group] += 1;
    });
    return counts;
  }, [matchedAll]);

  const visibleItems = useMemo(() => {
    if (isSearching) return matchedAll;
    return items.filter((it) => it.group === activeTab);
  }, [items, matchedAll, isSearching, activeTab]);

  const triggerItem = (item: CommandItem) => {
    item.run();
    if (item.closeOnRun) {
      onClose();
    }
  };

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  useEffect(() => {
    if (selectedIndex >= visibleItems.length) {
      setSelectedIndex(0);
    }
  }, [visibleItems.length, selectedIndex]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        const tabOrder: PaletteTab[] = ['Navigate', 'Actions', 'Themes'];
        const cur = tabOrder.indexOf(activeTab);
        const next = e.shiftKey
          ? tabOrder[(cur - 1 + tabOrder.length) % tabOrder.length]
          : tabOrder[(cur + 1) % tabOrder.length];
        setQuery('');
        setActiveTab(next);
        setSelectedIndex(0);
      } else if (e.key === 'ArrowDown' || (e.key === 'ArrowRight' && document.activeElement !== inputRef.current)) {
        e.preventDefault();
        setSelectedIndex((prev) => (visibleItems.length === 0 ? 0 : (prev + 1) % visibleItems.length));
      } else if (e.key === 'ArrowUp' || (e.key === 'ArrowLeft' && document.activeElement !== inputRef.current)) {
        e.preventDefault();
        setSelectedIndex((prev) =>
          visibleItems.length === 0 ? 0 : (prev - 1 + visibleItems.length) % visibleItems.length,
        );
      } else if (e.key === 'Enter') {
        const picked = visibleItems[selectedIndex];
        if (picked) {
          e.preventDefault();
          triggerItem(picked);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, visibleItems, selectedIndex, activeTab, onClose]);

  if (!open) return null;

  const indexMap = new Map<string, number>();
  visibleItems.forEach((it, idx) => indexMap.set(it.id, idx));

  const navVisible = visibleItems.filter((it) => it.group === 'Navigate');
  const toggleVisible = visibleItems.filter((it) => it.group === 'Actions' && (it.kind === 'toggle' || it.kind === 'choice'));
  const actionVisible = visibleItems.filter((it) => it.group === 'Actions' && it.kind === 'action');
  const themeVisible = visibleItems.filter((it) => it.group === 'Themes');

  const cardClass = (focused: boolean, isActive?: boolean) =>
    `group relative flex text-left transition-all duration-150 rounded-xl border ${
      focused
        ? 'border-brand bg-surface-2 ring-1 ring-brand/40 shadow-sm dark:border-brand dark:bg-white/[0.08]'
        : isActive
          ? 'border-slate-300 bg-surface-2/80 dark:border-white/25 dark:bg-white/[0.05]'
          : 'border-slate-200/80 bg-surface-2/40 hover:border-slate-300 hover:bg-surface-2 dark:border-white/10 dark:bg-white/[0.02] dark:hover:border-white/25 dark:hover:bg-white/[0.05]'
    }`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick command palette"
      onClick={onClose}
      className="no-print fixed inset-0 z-[90] flex items-start justify-center bg-black/70 px-4 pt-[8vh] backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-surface shadow-2xl dark:border-white/15"
      >
        {/* Search Header */}
        <div className="flex items-center gap-3 border-b border-slate-200/80 px-4 py-3 dark:border-white/10">
          <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder={'Search pages, toggles, exports, or themes\u2026'}
            aria-label="Search commands"
            className="h-8 flex-1 bg-transparent text-sm text-slate-950 placeholder:text-slate-400 focus:outline-none dark:text-white"
          />
          {isSearching && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedIndex(0);
                inputRef.current?.focus();
              }}
              className="rounded-md px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-slate-400 hover:bg-surface-2 hover:text-slate-700 dark:hover:text-white"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="rounded-md border border-slate-200 p-1 text-slate-500 hover:border-brand hover:text-slate-900 dark:border-white/12 dark:text-neutral-400 dark:hover:text-white"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Segmented Filter Tabs */}
        <div className="border-b border-slate-200/80 bg-surface-2/60 px-3 py-2 dark:border-white/10">
          <div
            role="tablist"
            aria-label="Command categories"
            className="grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200/80 bg-surface p-1 dark:border-white/10"
          >
            {TABS.map((tab) => {
              const selected = !isSearching && activeTab === tab.id;
              const count = tabCounts[tab.id];
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setQuery('');
                    setActiveTab(tab.id);
                    setSelectedIndex(0);
                  }}
                  className={`flex items-center justify-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                    selected
                      ? 'bg-brand text-brand-fg shadow-sm'
                      : 'text-slate-600 hover:bg-surface-2 hover:text-slate-950 dark:text-neutral-400 dark:hover:text-white'
                  }`}
                >
                  <span className="shrink-0 opacity-90">{tab.icon}</span>
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none ${
                      selected
                        ? 'bg-black/15 text-current dark:bg-black/20'
                        : 'bg-slate-200/80 text-slate-500 dark:bg-white/10 dark:text-neutral-400'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Content / Search Results */}
        <div className="max-h-[58vh] overflow-y-auto p-3.5">
          {visibleItems.length === 0 ? (
            <p className="px-3 py-10 text-center font-mono text-xs text-slate-500 dark:text-neutral-400">
              {'No matching commands for \u201C'}
              {query}
              {'\u201D.'}
            </p>
          ) : (
            <div className="space-y-4">
              {/* NAVIGATE: 2-Column Architectural Tile Grid */}
              {navVisible.length > 0 && (
                <div>
                  {isSearching && (
                    <p className="mb-2 px-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-neutral-500">
                      Navigate
                    </p>
                  )}
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {navVisible.map((it) => {
                      const idx = indexMap.get(it.id) ?? 0;
                      const focused = idx === selectedIndex;
                      return (
                        <button
                          key={it.id}
                          type="button"
                          onMouseEnter={() => setSelectedIndex(idx)}
                          onClick={() => triggerItem(it)}
                          className={`${cardClass(focused, it.active)} flex-col justify-between gap-2.5 p-3`}
                        >
                          <div className="flex w-full items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider ${
                                it.active
                                  ? 'border-brand/40 bg-brand text-brand-fg'
                                  : 'border-slate-200 bg-surface text-slate-500 dark:border-white/12 dark:text-neutral-400'
                              }`}
                            >
                              {it.code}
                            </span>
                            {it.active ? (
                              <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                                Current
                              </span>
                            ) : (
                              <span className="text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 dark:text-neutral-500">
                                {it.icon}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                              {it.label}
                            </p>
                            <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-slate-400 dark:text-neutral-500">
                              {it.hint}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ACTIONS: Toggle Switches + Export / Tool Buttons */}
              {(toggleVisible.length > 0 || actionVisible.length > 0) && (
                <div className="space-y-4">
                  {toggleVisible.length > 0 && (
                    <div>
                      <p className="mb-2 px-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-neutral-500">
                        Quick Controls
                      </p>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {toggleVisible.map((it) => {
                          const idx = indexMap.get(it.id) ?? 0;
                          const focused = idx === selectedIndex;
                          return (
                            <button
                              key={it.id}
                              type="button"
                              role={it.kind === 'toggle' ? 'switch' : undefined}
                              aria-checked={it.kind === 'toggle' ? Boolean(it.checked) : undefined}
                              onMouseEnter={() => setSelectedIndex(idx)}
                              onClick={() => triggerItem(it)}
                              className={`${cardClass(focused, it.checked)} items-center justify-between gap-3 p-3`}
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <span
                                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                                    it.checked
                                      ? 'border-brand/40 bg-brand text-brand-fg'
                                      : 'border-slate-200 bg-surface text-slate-600 dark:border-white/12 dark:text-neutral-300'
                                  }`}
                                >
                                  {it.icon}
                                </span>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                                      {it.label}
                                    </span>
                                    {it.kind === 'toggle' && it.hint && (
                                      <span className="rounded border border-slate-200 px-1 py-0.5 font-mono text-[9px] uppercase text-slate-400 dark:border-white/12 dark:text-neutral-500">
                                        {it.hint}
                                      </span>
                                    )}
                                  </div>
                                  {it.subtitle && (
                                    <p className="truncate text-[11px] text-slate-500 dark:text-neutral-400">
                                      {it.subtitle}
                                    </p>
                                  )}
                                </div>
                              </div>

                              {it.kind === 'toggle' ? (
                                <span
                                  aria-hidden="true"
                                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
                                    it.checked
                                      ? 'border-brand bg-brand'
                                      : 'border-slate-300 bg-slate-200 dark:border-white/15 dark:bg-white/10'
                                  }`}
                                >
                                  <span
                                    className={`inline-block h-3.5 w-3.5 transform rounded-full transition-transform ${
                                      it.checked
                                        ? 'translate-x-4 bg-brand-fg'
                                        : 'translate-x-0.5 bg-slate-500 dark:bg-neutral-400'
                                    }`}
                                  />
                                </span>
                              ) : (
                                <span
                                  aria-hidden="true"
                                  className="inline-flex shrink-0 items-center rounded-lg border border-slate-200 bg-surface p-0.5 font-mono text-[10px] font-semibold dark:border-white/12"
                                >
                                  {it.options?.map((opt) => {
                                    const activeOpt = it.selectedOption === opt;
                                    return (
                                      <span
                                        key={opt}
                                        className={`rounded-md px-1.5 py-0.5 transition-colors ${
                                          activeOpt
                                            ? 'bg-brand text-brand-fg'
                                            : 'text-slate-400 dark:text-neutral-500'
                                        }`}
                                      >
                                        {opt}
                                      </span>
                                    );
                                  })}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {actionVisible.length > 0 && (
                    <div>
                      <p className="mb-2 px-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-neutral-500">
                        Exports &amp; Utilities
                      </p>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {actionVisible.map((it) => {
                          const idx = indexMap.get(it.id) ?? 0;
                          const focused = idx === selectedIndex;
                          return (
                            <button
                              key={it.id}
                              type="button"
                              onMouseEnter={() => setSelectedIndex(idx)}
                              onClick={() => triggerItem(it)}
                              className={`${cardClass(focused)} items-center justify-between gap-2.5 px-3 py-2.5`}
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-surface text-slate-600 dark:border-white/12 dark:text-neutral-300">
                                  {it.icon}
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                                    {it.label}
                                  </p>
                                  {it.subtitle && (
                                    <p className="truncate text-[11px] text-slate-500 dark:text-neutral-400">
                                      {it.subtitle}
                                    </p>
                                  )}
                                </div>
                              </div>
                              {it.hint && (
                                <span className="shrink-0 rounded-md border border-slate-200 bg-surface px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:border-white/12 dark:text-neutral-400">
                                  {it.hint}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* THEMES: 2-Column Visual Swatch Cards */}
              {themeVisible.length > 0 && (
                <div>
                  {isSearching && (
                    <p className="mb-2 px-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-neutral-500">
                      Themes
                    </p>
                  )}
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {themeVisible.map((it) => {
                      const idx = indexMap.get(it.id) ?? 0;
                      const focused = idx === selectedIndex;
                      const swatches = it.theme?.swatches ?? ['#000000', '#121212', '#ffffff'];
                      return (
                        <button
                          key={it.id}
                          type="button"
                          aria-pressed={Boolean(it.active)}
                          onMouseEnter={() => setSelectedIndex(idx)}
                          onClick={() => triggerItem(it)}
                          className={`${cardClass(focused, it.active)} items-center justify-between gap-3 p-3`}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            {/* 3-Color Swatch Chip */}
                            <span
                              aria-hidden="true"
                              className="flex h-9 w-11 shrink-0 overflow-hidden rounded-lg border border-slate-300/80 shadow-inner dark:border-white/20"
                            >
                              <span className="h-full flex-1" style={{ backgroundColor: swatches[0] }} />
                              <span className="h-full flex-1" style={{ backgroundColor: swatches[1] }} />
                              <span className="h-full w-3" style={{ backgroundColor: swatches[2] }} />
                            </span>

                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                                  {it.label}
                                </span>
                                <span className="rounded border border-slate-200 px-1 py-0.5 font-mono text-[9px] uppercase text-slate-400 dark:border-white/12 dark:text-neutral-500">
                                  {it.hint}
                                </span>
                              </div>
                              {it.subtitle && (
                                <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-neutral-400">
                                  {it.subtitle}
                                </p>
                              )}
                            </div>
                          </div>

                          {it.active && (
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand text-brand-fg">
                              <Check className="h-3 w-3" aria-hidden="true" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Hints */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 bg-surface-2 px-4 py-2 font-mono text-[10px] text-slate-500 dark:border-white/10 dark:text-neutral-400">
          <span>{'Tab Switch \u00B7 \u2191\u2193 Move \u00B7 \u21B5 Select \u00B7 Esc Close'}</span>
          <span>{'100% Local \u00B7 Zero Network'}</span>
        </div>
      </div>
    </div>
  );
}