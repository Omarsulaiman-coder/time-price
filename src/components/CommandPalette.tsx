import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  Keyboard,
  Palette,
  Redo2,
  Search,
  Smartphone,
  Sparkles,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { PageId } from '../lib/calculators/types.ts';
import { THEME_PRESETS, type ThemeId } from '../lib/theme.ts';

export interface CommandItem {
  id: string;
  group: 'Navigate' | 'Actions' | 'Themes';
  label: string;
  hint?: string;
  keywords?: string;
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
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const items = useMemo<CommandItem[]>(() => {
    const navItems: Array<{ id: PageId; label: string; hint: string; keywords: string }> = [
      { id: 'home', label: 'Overview Home', hint: '#/', keywords: 'home dashboard grid columns' },
      { id: 'wage', label: '01 True Hourly Wage', hint: '#/wage', keywords: 'salary pay commute overtime rate' },
      { id: 'phone', label: '02 Phone Life-Cost', hint: '#/phone', keywords: 'screen time horizon reclaim matrix' },
      { id: 'receipt', label: '03 Doomscroll Receipt', hint: '#/receipt', keywords: 'thermal slip scroll books thumb' },
      { id: 'buy', label: '05 Should I Buy This?', hint: '#/buy', keywords: 'price purchase shopping hours' },
      { id: 'compare', label: '06 Job Offer Comparator', hint: '#/compare', keywords: 'wfh remote office job compare' },
      { id: 'subs', label: '07 Subscription Bleed', hint: '#/subs', keywords: 'recurring streaming apps compounded' },
      { id: 'reclaim', label: '08 30-Day Reclaim Plan', hint: '#/reclaim', keywords: 'challenge habit streak 30 days' },
      { id: 'ledger', label: '04 Device Ledger & Backup', hint: '#/ledger', keywords: 'history trend json csv print pdf wipe' },
      { id: 'protocol', label: 'Protocol & Privacy', hint: '#/protocol', keywords: 'formulas rules zero cloud security' },
    ];

    const list: CommandItem[] = navItems.map((n) => ({
      id: `nav-${n.id}`,
      group: 'Navigate',
      label: n.label,
      hint: activePage === n.id ? 'Current' : n.hint,
      keywords: n.keywords,
      icon: <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />,
      run: () => onNavigate(n.id),
    }));

    list.push(
      {
        id: 'act-privacy',
        group: 'Actions',
        label: privacyOn ? 'Disable Privacy Mode' : 'Enable Privacy Mode',
        hint: 'Hotkey: P',
        keywords: 'hide redact mask blur salary secret',
        icon: privacyOn ? <Eye className="h-3.5 w-3.5" aria-hidden="true" /> : <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />,
        run: onTogglePrivacy,
      },
      {
        id: 'act-report',
        group: 'Actions',
        label: 'Export Combined Report PNG',
        hint: 'Report',
        keywords: 'share image card summary export download',
        icon: <FileText className="h-3.5 w-3.5" aria-hidden="true" />,
        run: onExportReport,
      },
      {
        id: 'act-json',
        group: 'Actions',
        label: 'Download JSON Backup',
        hint: '.json',
        keywords: 'backup save export restore file',
        icon: <Download className="h-3.5 w-3.5" aria-hidden="true" />,
        run: onExportJson,
      },
      {
        id: 'act-subs-csv',
        group: 'Actions',
        label: 'Export Subscriptions CSV',
        hint: '.csv',
        keywords: 'spreadsheet excel sheets subscriptions export',
        icon: <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />,
        run: onExportSubsCsv,
      },
      {
        id: 'act-hist-csv',
        group: 'Actions',
        label: 'Export Check-In History CSV',
        hint: '.csv',
        keywords: 'spreadsheet excel sheets history trend export',
        icon: <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />,
        run: onExportHistoryCsv,
      },
      {
        id: 'act-tone',
        group: 'Actions',
        label: `Switch Verdict Tone to ${tone === 'CLEAN' ? 'SPICY' : 'CLEAN'}`,
        hint: tone,
        keywords: 'brutal clean spicy voice mode',
        icon: <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />,
        run: onToggleTone,
      },
      {
        id: 'act-unit',
        group: 'Actions',
        label: `Switch Distance Unit to ${unit === 'KM' ? 'MI' : 'KM'}`,
        hint: unit,
        keywords: 'kilometers miles metric imperial',
        icon: <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />,
        run: onToggleUnit,
      },
      {
        id: 'act-sfx',
        group: 'Actions',
        label: sfxOn ? 'Mute Sound Effects (SFX)' : 'Enable Sound Effects (SFX)',
        hint: sfxOn ? 'ON' : 'OFF',
        keywords: 'audio synth sound mute click',
        icon: sfxOn ? <VolumeX className="h-3.5 w-3.5" aria-hidden="true" /> : <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />,
        run: onToggleSfx,
      },
      ...(onOpenQuickSetup
        ? [
            {
              id: 'act-quick-setup',
              group: 'Actions' as const,
              label: '60-Second Quick Setup Wizard',
              hint: 'Setup',
              keywords: 'onboarding wizard quick calibrate start tour',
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
              label: 'Undo Last Change',
              hint: '⌘Z',
              keywords: 'undo revert back previous state',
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
              label: 'Redo Last Change',
              hint: '⌘⇧Z',
              keywords: 'redo forward repeat change',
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
              label: 'Keyboard Shortcuts Guide',
              hint: 'Hotkey: ?',
              keywords: 'hotkeys shortcuts keys help guide',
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
              label: installLabel || 'Install KeepMoving App (Offline)',
              hint: 'PWA',
              keywords: 'install app offline pwa home screen desktop mobile',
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
        label: `Theme: ${t.name}`,
        hint: themeId === t.id ? 'Active' : t.mode,
        keywords: `theme color appearance ${t.id} ${t.mode}`,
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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (it) =>
        it.label.toLowerCase().includes(q) ||
        it.group.toLowerCase().includes(q) ||
        (it.keywords && it.keywords.toLowerCase().includes(q)) ||
        (it.hint && it.hint.toLowerCase().includes(q)),
    );
  }, [items, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  useEffect(() => {
    if (selectedIndex >= filtered.length) {
      setSelectedIndex(0);
    }
  }, [filtered.length, selectedIndex]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (filtered.length === 0 ? 0 : (prev + 1) % filtered.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          filtered.length === 0 ? 0 : (prev - 1 + filtered.length) % filtered.length,
        );
      } else if (e.key === 'Enter') {
        const picked = filtered[selectedIndex];
        if (picked) {
          e.preventDefault();
          picked.run();
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, filtered, selectedIndex, onClose]);

  if (!open) return null;

  const groups: Array<'Navigate' | 'Actions' | 'Themes'> = ['Navigate', 'Actions', 'Themes'];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick command palette"
      onClick={onClose}
      className="no-print fixed inset-0 z-[90] flex items-start justify-center bg-black/65 px-4 pt-[10vh] backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-surface shadow-2xl dark:border-white/15"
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
            placeholder="Jump to a page, action, or theme…"
            aria-label="Search commands"
            className="h-8 flex-1 bg-transparent text-sm text-slate-950 placeholder:text-slate-400 focus:outline-none dark:text-white"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="rounded-md border border-slate-200 p-1 text-slate-500 hover:border-brand hover:text-slate-900 dark:border-white/12 dark:text-neutral-400 dark:hover:text-white"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[58vh] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="px-3 py-8 text-center font-mono text-xs text-slate-500 dark:text-neutral-400">
              No matching commands for &ldquo;{query}&rdquo;.
            </p>
          ) : (
            groups.map((group) => {
              const groupItems = filtered
                .map((it, idx) => ({ it, idx }))
                .filter((entry) => entry.it.group === group);
              if (groupItems.length === 0) return null;
              return (
                <div key={group} className="mb-2 last:mb-0">
                  <p className="px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-neutral-500">
                    {group}
                  </p>
                  {groupItems.map(({ it, idx }) => {
                    const active = idx === selectedIndex;
                    return (
                      <button
                        key={it.id}
                        type="button"
                        onMouseEnter={() => setSelectedIndex(idx)}
                        onClick={() => {
                          it.run();
                          onClose();
                        }}
                        className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${
                          active
                            ? 'bg-brand text-brand-fg'
                            : 'text-slate-800 hover:bg-surface-2 dark:text-neutral-200'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span className="shrink-0 opacity-85">{it.icon}</span>
                          <span className="truncate font-medium">{it.label}</span>
                        </span>
                        {it.hint && (
                          <span
                            className={`shrink-0 font-mono text-[10px] uppercase tracking-wider ${
                              active ? 'opacity-85' : 'text-slate-400 dark:text-neutral-500'
                            }`}
                          >
                            {it.hint}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>

        {/* Footer Hints */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 bg-surface-2 px-4 py-2 font-mono text-[10px] text-slate-500 dark:border-white/10 dark:text-neutral-400">
          <span>↑↓ Navigate · ↵ Select · Esc Close</span>
          <span>100% Local · Zero Network</span>
        </div>
      </div>
    </div>
  );
}
