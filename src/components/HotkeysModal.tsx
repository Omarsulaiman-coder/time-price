import React, { useEffect } from 'react';
import { Keyboard, X } from 'lucide-react';

interface HotkeysModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUT_GROUPS: Array<{
  title: string;
  items: Array<{ keys: string[]; desc: string }>;
}> = [
  {
    title: 'Quick Controls',
    items: [
      { keys: ['P'], desc: 'Toggle Privacy Mode (REDACTED)' },
      { keys: ['⌘ / Ctrl', 'K'], desc: 'Command Palette' },
      { keys: ['⌘ / Ctrl', 'Z'], desc: 'Undo last change' },
      { keys: ['⌘ / Ctrl', '⇧Z'], desc: 'Redo last change' },
      { keys: ['?'], desc: 'Toggle this shortcuts guide' },
      { keys: ['Esc'], desc: 'Close open modal or palette' },
    ],
  },
  {
    title: 'Direct Page Jumps',
    items: [
      { keys: ['0'], desc: 'Overview Home' },
      { keys: ['1'], desc: '01 True Hourly Wage' },
      { keys: ['2'], desc: '02 Phone Life-Cost' },
      { keys: ['3'], desc: '03 Doomscroll Receipt' },
      { keys: ['4'], desc: '04 Device Ledger & Scenarios' },
      { keys: ['5'], desc: '05 Should I Buy This?' },
      { keys: ['6'], desc: '06 Job Offer Comparator' },
      { keys: ['7'], desc: '07 Subscription Bleed' },
      { keys: ['8'], desc: '08 30-Day Reclaim Plan' },
    ],
  },
];

export function HotkeysModal({ open, onClose }: HotkeysModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard shortcuts guide"
      onClick={onClose}
      className="no-print fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-surface shadow-2xl dark:border-white/15"
      >
        <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-4 dark:border-white/10">
          <div className="flex items-center gap-2">
            <Keyboard className="h-4 w-4 text-brand" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
              Keyboard Shortcuts
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close keyboard shortcuts"
            className="rounded-lg border border-slate-200 p-1 text-slate-500 hover:border-brand hover:text-slate-900 dark:border-white/12 dark:text-neutral-400 dark:hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title} className="space-y-2.5">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-brand">
                {group.title}
              </p>
              <ul className="space-y-2">
                {group.items.map((item) => (
                  <li
                    key={item.desc}
                    className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-neutral-300"
                  >
                    <span className="truncate">{item.desc}</span>
                    <span className="flex shrink-0 items-center gap-1">
                      {item.keys.map((k) => (
                        <kbd
                          key={k}
                          className="rounded border border-slate-300 bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-900 dark:border-white/15 dark:text-white"
                        >
                          {k}
                        </kbd>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t border-slate-200/80 bg-surface-2 px-5 py-2.5 font-mono text-[10px] text-slate-500 dark:border-white/10 dark:text-neutral-400">
          Hotkeys are automatically paused while typing in form inputs.
        </div>
      </div>
    </div>
  );
}
