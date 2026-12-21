import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BootCurtain } from './components/BootCurtain.tsx';
import { BrandMark } from './components/BrandMark.tsx';
import { BuyCheckModule } from './components/BuyCheckModule.tsx';
import { CommandPalette } from './components/CommandPalette.tsx';
import { ExportCardModal } from './components/ExportCardModal.tsx';
import { HeroSection } from './components/HeroSection.tsx';
import { HotkeysModal } from './components/HotkeysModal.tsx';
import { JobCompareModule } from './components/JobCompareModule.tsx';
import { LedgerModule } from './components/LedgerModule.tsx';
import { MobileBottomBar } from './components/MobileBottomBar.tsx';
import { OfflineIndicator } from './components/OfflineIndicator.tsx';
import { OverviewGrid } from './components/OverviewGrid.tsx';
import { PageShell } from './components/PageShell.tsx';
import { PhoneModule } from './components/PhoneModule.tsx';
import { ProtocolPage } from './components/ProtocolPage.tsx';
import { QuickSetupModal } from './components/QuickSetupModal.tsx';
import { ReceiptModule } from './components/ReceiptModule.tsx';
import { ReclaimModule } from './components/ReclaimModule.tsx';
import { SubscriptionsModule } from './components/SubscriptionsModule.tsx';
import { TelemetryRail } from './components/TelemetryRail.tsx';
import { WageModule } from './components/WageModule.tsx';
import { usePWAInstall } from './hooks/usePWAInstall.ts';
import { playSynthCue } from './lib/audio.ts';
import { calculateBuyCheck } from './lib/calculators/buy.ts';
import { calculateJobCompare } from './lib/calculators/compare.ts';
import {
  CURRENCY_META,
  formatDistance,
  formatMoney,
  resolveDisplayCurrency,
} from './lib/calculators/format.ts';
import { calculatePhoneLifeCost } from './lib/calculators/phone.ts';
import { calculateDoomscrollReceipt } from './lib/calculators/receipt.ts';
import { calculateReclaimPlan } from './lib/calculators/reclaim.ts';
import { calculateSubscriptions } from './lib/calculators/subscriptions.ts';
import { calculateTrueHourlyWage } from './lib/calculators/wage.ts';
import type {
  BuyInputs,
  BuyWishlistStatus,
  CurrencyCode,
  FreedomGoals,
  JobCompareInputs,
  KeepMovingState,
  PageId,
  PhoneInputs,
  ReceiptInputs,
  ReclaimPlanState,
  SubscriptionsInputs,
  WageInputs,
} from './lib/calculators/types.ts';
import { buildHistoryCsv, buildSubscriptionsCsv, downloadCsv } from './lib/csvExporter.ts';
import type { ExportModuleKey } from './lib/pngExporter.ts';
import {
  formatHashForPage,
  PAGE_DOCUMENT_META,
  parseRouteFromLocation,
} from './lib/routing.ts';
import {
  clearAllPersistedData,
  createDefaultState,
  createDefaultSubscriptions,
  loadPersistedState,
  persistState,
  serializeBackup,
} from './lib/storage.ts';
import { applyTheme, loadSavedTheme, type ThemeId } from './lib/theme.ts';

export default function App() {
  const [state, setState] = useState<KeepMovingState>(() => loadPersistedState());
  const initialRoute = useMemo(
    () =>
      typeof window !== 'undefined'
        ? parseRouteFromLocation(window.location.hash, window.location.search)
        : { page: 'home' as PageId, focused: false },
    [],
  );
  const [activePage, setActivePage] = useState<PageId>(initialRoute.page);
  const [focusedMode, setFocusedMode] = useState<boolean>(initialRoute.focused);
  const [themeId, setThemeId] = useState<ThemeId>(() => loadSavedTheme());
  const [booted, setBooted] = useState(false);
  const [exportTarget, setExportTarget] = useState<ExportModuleKey | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [hotkeysOpen, setHotkeysOpen] = useState(false);
  const [quickSetupOpen, setQuickSetupOpen] = useState(false);
  const [installGuideOpen, setInstallGuideOpen] = useState(false);
  const [undoCount, setUndoCount] = useState(0);
  const [redoCount, setRedoCount] = useState(0);
  const stateRef = useRef<KeepMovingState>(state);
  stateRef.current = state;
  const undoStackRef = useRef<KeepMovingState[]>([]);
  const redoStackRef = useRef<KeepMovingState[]>([]);
  const lastPushAtRef = useRef<number>(0);
  const pwa = usePWAInstall();

  const applyUndoable = useCallback(
    (updater: (prev: KeepMovingState) => KeepMovingState, forceNewStep = false) => {
      const prev = stateRef.current;
      const next = updater(prev);
      if (next === prev) return;
      const now = Date.now();
      if (forceNewStep || now - lastPushAtRef.current > 600 || undoStackRef.current.length === 0) {
        undoStackRef.current = [...undoStackRef.current.slice(-24), prev];
        lastPushAtRef.current = now;
      }
      redoStackRef.current = [];
      stateRef.current = next;
      setState(next);
      setUndoCount(undoStackRef.current.length);
      setRedoCount(0);
    },
    [],
  );

  const handleUndo = useCallback(() => {
    if (undoStackRef.current.length === 0) return;
    const current = stateRef.current;
    const previous = undoStackRef.current[undoStackRef.current.length - 1];
    undoStackRef.current = undoStackRef.current.slice(0, -1);
    redoStackRef.current = [...redoStackRef.current.slice(-24), current];
    stateRef.current = previous;
    setState(previous);
    setUndoCount(undoStackRef.current.length);
    setRedoCount(redoStackRef.current.length);
  }, []);

  const handleRedo = useCallback(() => {
    if (redoStackRef.current.length === 0) return;
    const current = stateRef.current;
    const next = redoStackRef.current[redoStackRef.current.length - 1];
    redoStackRef.current = redoStackRef.current.slice(0, -1);
    undoStackRef.current = [...undoStackRef.current.slice(-24), current];
    stateRef.current = next;
    setState(next);
    setUndoCount(undoStackRef.current.length);
    setRedoCount(redoStackRef.current.length);
  }, []);

  const handleBootComplete = useCallback(() => {
    setBooted(true);
  }, []);

  useEffect(() => {
    applyTheme(themeId);
  }, [themeId]);

  useEffect(() => {
    persistState(state);
  }, [state]);

  // Sync static page-only routes (and optional single-tool focus flag) with browser Back/Forward
  useEffect(() => {
    const syncFromHash = () => {
      const next = parseRouteFromLocation(window.location.hash, window.location.search);
      setActivePage(next.page);
      setFocusedMode(next.focused);
      const targetPage = next.page;
      if (
        targetPage === 'wage' ||
        targetPage === 'phone' ||
        targetPage === 'receipt' ||
        targetPage === 'buy' ||
        targetPage === 'compare' ||
        targetPage === 'subs' ||
        targetPage === 'reclaim' ||
        targetPage === 'ledger'
      ) {
        setState((prev) =>
          prev.activeModule === targetPage ? prev : { ...prev, activeModule: targetPage },
        );
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', syncFromHash);
    window.addEventListener('popstate', syncFromHash);
    return () => {
      window.removeEventListener('hashchange', syncFromHash);
      window.removeEventListener('popstate', syncFromHash);
    };
  }, []);

  // Update browser tab title & meta description per active tool
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const meta = PAGE_DOCUMENT_META[activePage] ?? PAGE_DOCUMENT_META.home;
    document.title = meta.title;
    const descEl = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (descEl) descEl.content = meta.description;
  }, [activePage]);

  // Global desktop hotkeys: [Cmd/Ctrl + K] Palette, [P] Privacy, [?] Shortcuts, [0-8] Page Jumps
  useEffect(() => {
    const DIGIT_ROUTES: Record<string, PageId> = {
      '0': 'home',
      '1': 'wage',
      '2': 'phone',
      '3': 'receipt',
      '4': 'ledger',
      '5': 'buy',
      '6': 'compare',
      '7': 'subs',
      '8': 'reclaim',
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        const activeTag = (e.target as HTMLElement | null)?.tagName;
        if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          target.isContentEditable
        ) {
          return;
        }
      }
      if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        setState((prev) => {
          playSynthCue('click', prev.sfxOn);
          return { ...prev, privacyOn: !prev.privacyOn };
        });
        return;
      }
      if (e.key === '?') {
        e.preventDefault();
        setHotkeysOpen((prev) => !prev);
        return;
      }
      const route = DIGIT_ROUTES[e.key];
      if (route) {
        e.preventDefault();
        setActivePage(route);
        setFocusedMode(false);
        if (route !== 'home') {
          setState((prev) => ({ ...prev, activeModule: route as Exclude<PageId, 'home' | 'protocol'> }));
        }
        if (typeof window !== 'undefined') {
          window.history.pushState(null, '', formatHashForPage(route, false));
        }
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  const wageResult = useMemo(
    () => calculateTrueHourlyWage(state.wage, state.currency, state.tone),
    [state.wage, state.currency, state.tone],
  );

  const phoneResult = useMemo(
    () => calculatePhoneLifeCost(state.phone, state.tone),
    [state.phone, state.tone],
  );

  const receiptResult = useMemo(
    () =>
      calculateDoomscrollReceipt(
        state.receipt,
        wageResult.trueHourly,
        state.tone,
      ),
    [state.receipt, wageResult.trueHourly, state.tone],
  );

  const netMonthlySalary = Math.max(0, state.wage.salary - state.wage.commuteCost);

  const buyResult = useMemo(
    () =>
      calculateBuyCheck(
        state.buy,
        wageResult.trueHourly,
        netMonthlySalary,
        phoneResult.dailyHours,
        state.tone,
      ),
    [state.buy, wageResult.trueHourly, netMonthlySalary, phoneResult.dailyHours, state.tone],
  );

  const compareResult = useMemo(
    () => calculateJobCompare(state.compare, state.currency, state.tone),
    [state.compare, state.currency, state.tone],
  );

  const subsResult = useMemo(
    () => calculateSubscriptions(state.subs, wageResult.trueHourly, state.tone),
    [state.subs, wageResult.trueHourly, state.tone],
  );

  const reclaimResult = useMemo(
    () => calculateReclaimPlan(state.reclaim, state.wage, wageResult.trueHourly),
    [state.reclaim, state.wage, wageResult.trueHourly],
  );

  const projectedMonthlyFreeHours =
    reclaimResult.projected30DayHours + wageResult.whatIfReclaimedHoursPerYear / 12;

  const displayCurrency = resolveDisplayCurrency(state.currency, state.customCurrency);

  const navigateToPage = useCallback((page: PageId, options?: { focused?: boolean }) => {
    const nextFocused = Boolean(options?.focused && page !== 'home' && page !== 'protocol');
    setActivePage(page);
    setFocusedMode(nextFocused);
    if (
      page === 'wage' ||
      page === 'phone' ||
      page === 'receipt' ||
      page === 'buy' ||
      page === 'compare' ||
      page === 'subs' ||
      page === 'reclaim' ||
      page === 'ledger'
    ) {
      setState((prev) =>
        prev.activeModule === page ? prev : { ...prev, activeModule: page },
      );
    }
    if (typeof window !== 'undefined') {
      const targetHash = formatHashForPage(page, nextFocused);
      const nextUrl = `${window.location.pathname}${targetHash}`;
      if (window.location.hash !== targetHash || window.location.search) {
        window.history.pushState(null, '', nextUrl);
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const exitFocusMode = useCallback(() => {
    navigateToPage('home', { focused: false });
  }, [navigateToPage]);

  const handleCurrencyChange = (currency: CurrencyCode) => {
    setState((prev) => {
      const prevMeta = CURRENCY_META[prev.currency];
      const nextMeta = CURRENCY_META[currency];
      const usingDefaultSample =
        prev.wage.salary === prevMeta.sampleSalary &&
        prev.wage.commuteCost === prevMeta.sampleCommuteCost;
      const usingDefaultFallbackRate =
        prev.receipt.hourlyRate === prevMeta.defaultHourlyFallback;
      const usingDefaultBuy = prev.buy.price === prevMeta.phonePrice;
      const usingDefaultSubs = !prev.completedModules.subs;

      return {
        ...prev,
        currency,
        wage: usingDefaultSample
          ? {
              ...prev.wage,
              salary: nextMeta.sampleSalary,
              commuteCost: nextMeta.sampleCommuteCost,
            }
          : prev.wage,
        receipt: usingDefaultFallbackRate
          ? { ...prev.receipt, hourlyRate: nextMeta.defaultHourlyFallback }
          : prev.receipt,
        buy: usingDefaultBuy
          ? { ...prev.buy, price: nextMeta.phonePrice, customHourlyRate: nextMeta.defaultHourlyFallback }
          : prev.buy,
        compare: !prev.completedModules.compare
          ? {
              offerA: { ...prev.compare.offerA, salary: nextMeta.sampleSalary, commuteCost: nextMeta.sampleCommuteCost },
              offerB: {
                ...prev.compare.offerB,
                salary: Math.round(nextMeta.sampleSalary * 0.96),
                commuteCost: Math.round(nextMeta.sampleCommuteCost * 0.35),
              },
            }
          : prev.compare,
        subs: usingDefaultSubs
          ? { ...prev.subs, items: createDefaultSubscriptions(currency), customHourlyRate: nextMeta.defaultHourlyFallback }
          : prev.subs,
      };
    });
  };

  const toggleUnit = () => {
    setState((prev) => ({
      ...prev,
      unit: prev.unit === 'KM' ? 'MI' : 'KM',
    }));
  };

  const toggleTone = () => {
    setState((prev) => ({
      ...prev,
      tone: prev.tone === 'CLEAN' ? 'SPICY' : 'CLEAN',
    }));
  };

  const toggleSfx = () => {
    setState((prev) => {
      const next = !prev.sfxOn;
      if (next) playSynthCue('click', true);
      return { ...prev, sfxOn: next };
    });
  };

  const updateWage = (patch: Partial<WageInputs>) => {
    applyUndoable((prev) => ({
      ...prev,
      completedModules: { ...prev.completedModules, wage: true },
      wage: { ...prev.wage, ...patch },
    }));
  };

  const updatePhone = (patch: Partial<PhoneInputs>) => {
    applyUndoable((prev) => ({
      ...prev,
      completedModules: { ...prev.completedModules, phone: true },
      phone: { ...prev.phone, ...patch },
    }));
  };

  const updateReceipt = (patch: Partial<ReceiptInputs>) => {
    applyUndoable((prev) => ({
      ...prev,
      completedModules: { ...prev.completedModules, receipt: true },
      receipt: { ...prev.receipt, ...patch },
    }));
  };

  const updateBuy = (patch: Partial<BuyInputs>) => {
    applyUndoable((prev) => ({
      ...prev,
      completedModules: { ...prev.completedModules, buy: true },
      buy: { ...prev.buy, ...patch },
    }));
  };

  const addWishlistItem = () => {
    applyUndoable(
      (prev) => ({
        ...prev,
        completedModules: { ...prev.completedModules, buy: true },
        wishlist: [
          ...prev.wishlist.slice(-49),
          {
            id: `wish-${Date.now()}`,
            name: prev.buy.itemName.trim() || 'Saved Item',
            price: prev.buy.price,
            expectedUses: Math.max(1, prev.buy.expectedUses),
            addedAtISO: new Date().toISOString(),
            cooldownHours: 72,
            status: 'waiting',
          },
        ],
      }),
      true,
    );
  };

  const updateWishlistStatus = (id: string, status: BuyWishlistStatus) => {
    applyUndoable(
      (prev) => ({
        ...prev,
        wishlist: prev.wishlist.map((it) => (it.id === id ? { ...it, status } : it)),
      }),
      true,
    );
  };

  const deleteWishlistItem = (id: string) => {
    applyUndoable(
      (prev) => ({
        ...prev,
        wishlist: prev.wishlist.filter((it) => it.id !== id),
      }),
      true,
    );
  };

  const updateCompare = (next: JobCompareInputs) => {
    applyUndoable((prev) => ({
      ...prev,
      completedModules: { ...prev.completedModules, compare: true },
      compare: next,
    }));
  };

  const updateSubs = (patch: Partial<SubscriptionsInputs>) => {
    applyUndoable((prev) => ({
      ...prev,
      completedModules: { ...prev.completedModules, subs: true },
      subs: { ...prev.subs, ...patch },
    }));
  };

  const updateReclaim = (patch: Partial<ReclaimPlanState>) => {
    applyUndoable((prev) => ({
      ...prev,
      completedModules: { ...prev.completedModules, reclaim: true },
      reclaim: { ...prev.reclaim, ...patch },
    }));
  };

  const updateGoals = (patch: Partial<FreedomGoals>) => {
    applyUndoable((prev) => ({
      ...prev,
      goals: { ...prev.goals, ...patch },
    }));
  };

  const handleResetCurrentTool = () => {
    applyUndoable((prev) => {
      const fresh = createDefaultState(prev.currency);
      if (activePage === 'wage') return { ...prev, wage: fresh.wage };
      if (activePage === 'phone') return { ...prev, phone: fresh.phone };
      if (activePage === 'receipt') return { ...prev, receipt: fresh.receipt };
      if (activePage === 'buy') return { ...prev, buy: fresh.buy };
      if (activePage === 'compare') return { ...prev, compare: fresh.compare };
      if (activePage === 'subs') return { ...prev, subs: fresh.subs };
      if (activePage === 'reclaim') return { ...prev, reclaim: fresh.reclaim };
      return prev;
    }, true);
  };

  const handleApplyQuickSetup = (payload: {
    currency: CurrencyCode;
    customCurrency: string;
    salary: number;
    commuteCost: number;
    commuteMinutes: number;
    unpaidOvertime: number;
    age: number;
    phoneDailyTime: string;
    receiptDailyTime: string;
    subsItems: KeepMovingState['subs']['items'];
  }) => {
    applyUndoable(
      (prev) => ({
        ...prev,
        currency: payload.currency,
        customCurrency: payload.customCurrency,
        completedModules: {
          ...prev.completedModules,
          wage: true,
          phone: true,
          receipt: true,
          subs: true,
        },
        wage: {
          ...prev.wage,
          salary: payload.salary,
          commuteCost: payload.commuteCost,
          commuteMinutes: payload.commuteMinutes,
          unpaidOvertime: payload.unpaidOvertime,
        },
        phone: {
          ...prev.phone,
          age: payload.age,
          dailyTime: payload.phoneDailyTime,
        },
        receipt: {
          ...prev.receipt,
          dailyTime: payload.receiptDailyTime,
        },
        subs: {
          ...prev.subs,
          items: payload.subsItems,
        },
      }),
      true,
    );
  };

  const saveScenario = (name: string) => {
    setState((prev) => ({
      ...prev,
      scenarios: [
        ...prev.scenarios.slice(-19),
        {
          id: `sc-${Date.now()}`,
          name,
          savedAtISO: new Date().toISOString(),
          currency: prev.currency,
          customCurrency: prev.customCurrency,
          wage: { ...prev.wage },
          phone: { ...prev.phone },
          receipt: { ...prev.receipt },
          subs: { ...prev.subs, items: prev.subs.items.map((it) => ({ ...it })) },
          reclaim: { ...prev.reclaim, checkedDays: [...prev.reclaim.checkedDays] },
          summary: {
            trueHourly: wageResult.trueHourly,
            phoneDailyHours: phoneResult.dailyHours,
            subsMonthly: subsResult.activeMonthly,
          },
        },
      ],
    }));
  };

  const loadScenario = (id: string) => {
    setState((prev) => {
      const target = prev.scenarios.find((s) => s.id === id);
      if (!target) return prev;
      return {
        ...prev,
        currency: target.currency,
        customCurrency: target.customCurrency || '',
        wage: { ...target.wage },
        phone: { ...target.phone },
        receipt: { ...target.receipt },
        subs: { ...target.subs, items: target.subs.items.map((it) => ({ ...it })) },
        reclaim: { ...target.reclaim, checkedDays: [...target.reclaim.checkedDays] },
      };
    });
  };

  const deleteScenario = (id: string) => {
    setState((prev) => ({
      ...prev,
      scenarios: prev.scenarios.filter((s) => s.id !== id),
    }));
  };

  const handleInstallAction = () => {
    if (pwa.isInstallable) {
      void pwa.install();
    } else {
      setInstallGuideOpen(true);
    }
  };

  const exportJsonNow = () => {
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
  };

  const exportSubsCsvNow = () => {
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadCsv(`keepmoving-subscriptions-${dateStamp}.csv`, buildSubscriptionsCsv(state.subs.items, displayCurrency));
  };

  const exportHistoryCsvNow = () => {
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadCsv(`keepmoving-checkins-${dateStamp}.csv`, buildHistoryCsv(state.history));
  };

  const saveSnapshot = (label: string) => {
    setState((prev) => ({
      ...prev,
      history: [
        ...prev.history.slice(-59),
        {
          id: `snap-${Date.now()}`,
          dateISO: new Date().toISOString(),
          label,
          currency: prev.currency,
          trueHourly: wageResult.trueHourly,
          phoneDailyHours: phoneResult.dailyHours,
          receiptDailyHours: receiptResult.dailyHours,
          subsMonthly: subsResult.activeMonthly,
        },
      ],
    }));
  };

  const deleteSnapshot = (id: string) => {
    setState((prev) => ({
      ...prev,
      history: prev.history.filter((h) => h.id !== id),
    }));
  };

  const loadCommuterSample = () => {
    const meta = CURRENCY_META[state.currency];
    setState((prev) => ({
      ...prev,
      completedModules: { ...prev.completedModules, wage: true },
      wage: {
        salary: meta.sampleSalary,
        commuteCost: meta.sampleCommuteCost,
        contractedHours: 40,
        unpaidOvertime: 8,
        workingDays: 5,
        commuteMinutes: 110,
        stressLevel: 7,
        whatIfCutOtHours: 0,
        whatIfTrimCommuteMins: 0,
      },
    }));
  };

  const openModuleExport = (mod: ExportModuleKey) => {
    if (
      mod === 'wage' ||
      mod === 'phone' ||
      mod === 'receipt' ||
      mod === 'buy' ||
      mod === 'compare' ||
      mod === 'subs' ||
      mod === 'reclaim'
    ) {
      setState((prev) => ({
        ...prev,
        completedModules: { ...prev.completedModules, [mod]: true },
      }));
    }
    setExportTarget(mod);
  };

  const openContextualExport = () => {
    if (activePage === 'phone' || (activePage === 'home' && state.activeModule === 'phone')) {
      openModuleExport('phone');
    } else if (
      activePage === 'receipt' ||
      (activePage === 'home' && state.activeModule === 'receipt')
    ) {
      openModuleExport('receipt');
    } else if (activePage === 'buy' || (activePage === 'home' && state.activeModule === 'buy')) {
      openModuleExport('buy');
    } else if (
      activePage === 'compare' ||
      (activePage === 'home' && state.activeModule === 'compare')
    ) {
      openModuleExport('compare');
    } else if (
      activePage === 'subs' ||
      (activePage === 'home' && state.activeModule === 'subs')
    ) {
      openModuleExport('subs');
    } else if (
      activePage === 'reclaim' ||
      (activePage === 'home' && state.activeModule === 'reclaim')
    ) {
      openModuleExport('reclaim');
    } else if (activePage === 'ledger') {
      openModuleExport('report');
    } else {
      openModuleExport('wage');
    }
  };

  const completedCount = (['wage', 'phone', 'receipt', 'buy', 'compare', 'subs', 'reclaim'] as const).filter(
    (k) => state.completedModules[k],
  ).length;

  const pageMeta = useMemo(() => {
    const redactedMoney = `${displayCurrency} REDACTED`;
    const trueRateText = state.privacyOn
      ? redactedMoney
      : formatMoney(wageResult.trueHourly, displayCurrency, { decimals: 2 });
    const nominalRateText = state.privacyOn
      ? redactedMoney
      : formatMoney(wageResult.nominalHourly, displayCurrency, { decimals: 2 });
    const receiptValueText = state.privacyOn
      ? redactedMoney
      : formatMoney(receiptResult.potentialTimeValueAnnual, displayCurrency, { decimals: 0 });
    const buyPriceText = state.privacyOn
      ? redactedMoney
      : formatMoney(state.buy.price, displayCurrency, { decimals: 0 });
    const subsAnnualText = state.privacyOn
      ? redactedMoney
      : formatMoney(subsResult.annualCost, displayCurrency, { decimals: 0 });
    const subsCompText = state.privacyOn
      ? redactedMoney
      : formatMoney(subsResult.tenYearCompoundedCost, displayCurrency, { decimals: 0 });
    const ageText = state.privacyOn ? 'AGE REDACTED' : `age ${state.phone.age}`;

    return {
      wage: {
        code: '01',
        title: 'True Hourly Wage',
        purpose:
          'Audits what you actually keep per hour once monthly commute expenses, transit time, and unpaid overtime are factored in.',
        summaryText: `Against a nominal ${nominalRateText}/hr, your effective rate is ${trueRateText}/hr (${wageResult.effectivePayDropPct.toFixed(1)}% pay drop). Unpaid work and transit consume ${wageResult.annualCommuteDays.toFixed(1)} full 24h transit days per year.`,
        prevPage: { id: 'home' as PageId, label: 'Overview' },
        nextPage: { id: 'phone' as PageId, label: '02 Phone' },
      },
      phone: {
        code: '02',
        title: 'Phone Life-Cost',
        purpose:
          'Projects how many full years and 24-hour days your daily phone usage consumes over an illustrative horizon, plus daily reclaim scenarios.',
        summaryText: `At ${state.phone.dailyTime}/day from ${ageText}, your ${state.phone.basis} projection totals ${phoneResult.projectedYearsLost.toFixed(1)} years (${phoneResult.annualFullDays24h.toFixed(1)} full days/yr, ${phoneResult.projectedPctOfHorizon.toFixed(0)}% of your window). Reclaiming ${state.phone.whatIfReclaimMins} min/day saves ${(phoneResult.projectedYearsLost - phoneResult.postReclaimYearsLost).toFixed(1)} years.`,
        prevPage: { id: 'wage' as PageId, label: '01 Wage' },
        nextPage: { id: 'receipt' as PageId, label: '03 Receipt' },
      },
      receipt: {
        code: '03',
        title: 'Doomscroll Receipt',
        purpose:
          'Prints an itemized thermal habit slip converting daily non-work scrolling into annual hours, Potential Time Value, thumb distance, and books equivalent.',
        summaryText: `Scrolling ${state.receipt.dailyTime}/day (${state.receipt.primaryLeak}) equals ${Math.round(receiptResult.annualHours).toLocaleString('en-US')} hrs/yr (${receiptResult.annualFullDays24h.toFixed(1)} full days) — a Potential Time Value of ${receiptValueText}, ${state.receipt.enableThumbDistance ? formatDistance(receiptResult.thumbKmAnnual, state.unit) : 'thumb tracking off'}, and ~${receiptResult.booksEquivalent} books.`,
        prevPage: { id: 'phone' as PageId, label: '02 Phone' },
        nextPage: { id: 'buy' as PageId, label: '05 Buy Check' },
      },
      buy: {
        code: '05',
        title: 'Should I Buy This?',
        purpose:
          'Converts any purchase price into real working hours, 8-hour workdays, percentage of monthly net pay, and equivalent days of phone scrolling.',
        summaryText: `${state.buy.itemName || 'This purchase'} (${buyPriceText}) equals ${buyResult.realWorkingHours.toFixed(1)} real working hours (${buyResult.workdays8h.toFixed(1)} full 8h shifts, ${buyResult.pctOfMonthlyNet.toFixed(1)}% of monthly net pay). Verdict: ${buyResult.verdictTitle}.`,
        prevPage: { id: 'receipt' as PageId, label: '03 Receipt' },
        nextPage: { id: 'compare' as PageId, label: '06 Compare' },
      },
      compare: {
        code: '06',
        title: 'Job Offer Comparator',
        purpose:
          'Compares two roles (such as Office vs. WFH/Hybrid) side-by-side after commute expenses, office days, and unpaid overtime.',
        summaryText: `${compareResult.verdictTitle}. Time difference: ${compareResult.annualHoursSavedBoverA >= 0 ? '+' : ''}${Math.round(compareResult.annualHoursSavedBoverA).toLocaleString('en-US')} hrs/yr (${compareResult.annualFullDaysSavedBoverA >= 0 ? 'reclaimed' : 'extra'} by Option B vs. Option A).`,
        prevPage: { id: 'buy' as PageId, label: '05 Buy Check' },
        nextPage: { id: 'subs' as PageId, label: '07 Subs' },
      },
      subs: {
        code: '07',
        title: 'Subscription Bleed',
        purpose:
          'Audits recurring monthly and yearly subscriptions to show annual totals, 10-year compounded opportunity cost, and work hours spent funding them.',
        summaryText: `${subsResult.activeCount} active subscriptions total ${subsAnnualText}/yr (${subsResult.workHoursPerYear.toFixed(0)} work hours, ${subsResult.workdays8hPerYear.toFixed(1)} shifts/yr) — or ${subsCompText} over 10 years at ${state.subs.annualReturnPct}% annual return.`,
        prevPage: { id: 'compare' as PageId, label: '06 Compare' },
        nextPage: { id: 'reclaim' as PageId, label: '08 Reclaim' },
      },
      reclaim: {
        code: '08',
        title: '30-Day Reclaim Plan',
        purpose:
          'Turns your diagnostics into action: select concrete daily targets, log completed days across a 30-day grid, and track real hours and money reclaimed.',
        summaryText: `${reclaimResult.completedDaysCount} of 30 days complete (${reclaimResult.currentStreak}d current streak). Total reclaimed so far: ${reclaimResult.totalHoursSaved.toFixed(1)} hrs and ${state.privacyOn ? `${displayCurrency} REDACTED` : formatMoney(reclaimResult.totalMoneySaved, displayCurrency, { decimals: 0 })}.`,
        prevPage: { id: 'subs' as PageId, label: '07 Subs' },
        nextPage: { id: 'ledger' as PageId, label: '04 Ledger' },
      },
      ledger: {
        code: '04',
        title: 'Device Ledger',
        purpose:
          'Unifies all seven diagnostics, logs private dated check-in snapshots with a live trend line, exports CSV/JSON backups, and prints an Annual Report.',
        summaryText: `${completedCount} of 7 tools updated · ${state.scenarios.length} scenario${state.scenarios.length === 1 ? '' : 's'} · ${state.history.length} check-in${state.history.length === 1 ? '' : 's'}. Highlights: ${trueRateText}/hr wage, ${phoneResult.projectedYearsLost.toFixed(1)} yrs phone, ${subsAnnualText}/yr subs. Storage: ${state.saveToDevice ? 'Saved Locally' : 'Memory Only'}.`,
        prevPage: { id: 'reclaim' as PageId, label: '08 Reclaim' },
        nextPage: { id: 'protocol' as PageId, label: 'Protocol' },
      },
      protocol: {
        code: '09',
        title: 'Protocol & Privacy',
        purpose:
          'Explains KeepMoving.co.in formulas, benchmark assumptions, zero-cloud browser execution, hash routing, and true zero-blur [P] redaction scope.',
        summaryText: `100% client-side execution with zero server calls, zero user accounts, and static hash routes only (zero personal inputs in URLs). Privacy Mode: ${state.privacyOn ? 'ON (DOM & PNG outputs redacted)' : 'OFF (press [P] anytime to redact sensitive values)'}.`,
        prevPage: { id: 'ledger' as PageId, label: '04 Ledger' },
        nextPage: { id: 'home' as PageId, label: 'Overview' },
      },
    };
  }, [
    state,
    wageResult,
    phoneResult,
    receiptResult,
    buyResult,
    compareResult,
    subsResult,
    reclaimResult,
    displayCurrency,
    completedCount,
  ]);

  const mobileBarModule =
    activePage === 'wage' ||
    activePage === 'phone' ||
    activePage === 'receipt' ||
    activePage === 'buy' ||
    activePage === 'compare' ||
    activePage === 'subs' ||
    activePage === 'reclaim' ||
    activePage === 'ledger'
      ? activePage
      : state.activeModule;

  return (
    <div className="min-h-screen overflow-x-clip bg-canvas pb-16 text-slate-900 dark:text-slate-100 md:pb-0">
      {!booted && <BootCurtain onComplete={handleBootComplete} />}

      <TelemetryRail
        activePage={activePage}
        onSelectPage={navigateToPage}
        privacyOn={state.privacyOn}
        onTogglePrivacy={() =>
          setState((prev) => ({ ...prev, privacyOn: !prev.privacyOn }))
        }
        onOpenPalette={() => setPaletteOpen(true)}
        onOpenHotkeys={() => setHotkeysOpen(true)}
        sfxOn={state.sfxOn}
        themeId={themeId}
        onSelectTheme={(id) => {
          playSynthCue('click', state.sfxOn);
          setThemeId(id);
        }}
        focused={focusedMode && activePage !== 'home'}
        onExitFocus={exitFocusMode}
      />

      <main>
        {activePage === 'home' ? (
          <>
            <HeroSection
              onEnterInstrument={() => navigateToPage('wage')}
              onOpenReceipt={() => navigateToPage('receipt')}
              onOpenProtocol={() => navigateToPage('protocol')}
              sfxOn={state.sfxOn}
            />

            <OverviewGrid
              state={state}
              wageResult={wageResult}
              phoneResult={phoneResult}
              receiptResult={receiptResult}
              buyResult={buyResult}
              compareResult={compareResult}
              subsResult={subsResult}
              reclaimResult={reclaimResult}
              displayCurrency={displayCurrency}
              onCurrencyChange={handleCurrencyChange}
              onCustomCurrencyChange={(code) =>
                setState((prev) => ({ ...prev, customCurrency: code }))
              }
              onToggleUnit={toggleUnit}
              onToggleTone={toggleTone}
              onToggleSfx={toggleSfx}
              onOpenPage={(page) => navigateToPage(page)}
              onOpenExport={openModuleExport}
              onOpenQuickSetup={() => setQuickSetupOpen(true)}
              onOpenProtocol={() => navigateToPage('protocol')}
            />
          </>
        ) : (
          <PageShell
            pageId={activePage}
            code={pageMeta[activePage].code}
            title={pageMeta[activePage].title}
            purpose={pageMeta[activePage].purpose}
            summaryText={pageMeta[activePage].summaryText}
            currency={state.currency}
            customCurrency={state.customCurrency}
            unit={state.unit}
            tone={state.tone}
            sfxOn={state.sfxOn}
            showInstrumentBar={activePage !== 'protocol'}
            prevPage={pageMeta[activePage].prevPage}
            nextPage={pageMeta[activePage].nextPage}
            onNavigate={navigateToPage}
            onCurrencyChange={handleCurrencyChange}
            onCustomCurrencyChange={(code) =>
              setState((prev) => ({ ...prev, customCurrency: code }))
            }
            onToggleUnit={toggleUnit}
            onToggleTone={toggleTone}
            onToggleSfx={toggleSfx}
            canUndo={undoCount > 0}
            canRedo={redoCount > 0}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onResetTool={
              activePage !== 'ledger' && activePage !== 'protocol'
                ? handleResetCurrentTool
                : undefined
            }
            focused={focusedMode && activePage !== 'protocol'}
            onExitFocus={exitFocusMode}
          >
            {activePage === 'wage' && (
              <WageModule
                inputs={state.wage}
                result={wageResult}
                currency={state.currency}
                displayCurrency={displayCurrency}
                privacyOn={state.privacyOn}
                tone={state.tone}
                sfxOn={state.sfxOn}
                onChange={updateWage}
                onLoadSample={loadCommuterSample}
                onScanComplete={() =>
                  setState((prev) => ({
                    ...prev,
                    activeModule: 'wage',
                    completedModules: { ...prev.completedModules, wage: true },
                  }))
                }
                onOpenExport={() => openModuleExport('wage')}
                phoneResult={phoneResult}
                reclaimResult={reclaimResult}
              />
            )}

            {activePage === 'phone' && (
              <PhoneModule
                inputs={state.phone}
                result={phoneResult}
                privacyOn={state.privacyOn}
                tone={state.tone}
                sfxOn={state.sfxOn}
                onChange={updatePhone}
                onOpenExport={() => openModuleExport('phone')}
              />
            )}

            {activePage === 'receipt' && (
              <ReceiptModule
                inputs={state.receipt}
                result={receiptResult}
                importedTrueWage={wageResult.trueHourly}
                currency={state.currency}
                displayCurrency={displayCurrency}
                unit={state.unit}
                privacyOn={state.privacyOn}
                tone={state.tone}
                sfxOn={state.sfxOn}
                onChange={updateReceipt}
                onOpenExport={() => openModuleExport('receipt')}
              />
            )}

            {activePage === 'buy' && (
              <BuyCheckModule
                inputs={state.buy}
                result={buyResult}
                importedTrueWage={wageResult.trueHourly}
                currency={state.currency}
                displayCurrency={displayCurrency}
                privacyOn={state.privacyOn}
                tone={state.tone}
                sfxOn={state.sfxOn}
                onChange={updateBuy}
                onOpenExport={() => openModuleExport('buy')}
                wishlist={state.wishlist}
                onAddToWishlist={addWishlistItem}
                onUpdateWishlistStatus={updateWishlistStatus}
                onDeleteWishlistItem={deleteWishlistItem}
              />
            )}

            {activePage === 'compare' && (
              <JobCompareModule
                inputs={state.compare}
                result={compareResult}
                currentWage={state.wage}
                currency={state.currency}
                displayCurrency={displayCurrency}
                privacyOn={state.privacyOn}
                tone={state.tone}
                sfxOn={state.sfxOn}
                onChange={updateCompare}
                onOpenExport={() => openModuleExport('compare')}
              />
            )}

            {activePage === 'subs' && (
              <SubscriptionsModule
                inputs={state.subs}
                result={subsResult}
                importedTrueWage={wageResult.trueHourly}
                currency={state.currency}
                displayCurrency={displayCurrency}
                privacyOn={state.privacyOn}
                tone={state.tone}
                sfxOn={state.sfxOn}
                onChange={updateSubs}
                onOpenExport={() => openModuleExport('subs')}
              />
            )}

            {activePage === 'reclaim' && (
              <ReclaimModule
                plan={state.reclaim}
                result={reclaimResult}
                wage={state.wage}
                pausedMonthlySubs={subsResult.pausedMonthly}
                displayCurrency={displayCurrency}
                privacyOn={state.privacyOn}
                sfxOn={state.sfxOn}
                onChange={updateReclaim}
                onResetDays={() => updateReclaim({ checkedDays: [] })}
                onOpenExport={() => openModuleExport('reclaim')}
                goals={state.goals}
                projectedMonthlyFreeHours={projectedMonthlyFreeHours}
                activeMonthlySubs={subsResult.activeMonthly}
                onGoalsChange={updateGoals}
              />
            )}

            {activePage === 'ledger' && (
              <LedgerModule
                state={state}
                wageResult={wageResult}
                phoneResult={phoneResult}
                receiptResult={receiptResult}
                buyResult={buyResult}
                compareResult={compareResult}
                subsResult={subsResult}
                reclaimResult={reclaimResult}
                pausedMonthlySubs={subsResult.pausedMonthly}
                projectedMonthlyFreeHours={projectedMonthlyFreeHours}
                currency={state.currency}
                displayCurrency={displayCurrency}
                unit={state.unit}
                onJumpModule={(mod) => navigateToPage(mod)}
                onOpenExport={(mod) => openModuleExport(mod)}
                onSaveSnapshot={saveSnapshot}
                onDeleteSnapshot={deleteSnapshot}
                onSaveScenario={saveScenario}
                onLoadScenario={loadScenario}
                onDeleteScenario={deleteScenario}
                onGoalsChange={updateGoals}
                onInstallApp={!pwa.isInstalled ? handleInstallAction : undefined}
                onToggleSaveToDevice={() =>
                  setState((prev) => ({
                    ...prev,
                    saveToDevice: !prev.saveToDevice,
                  }))
                }
                onImportState={(next) => setState(next)}
                onClearAllData={() => {
                  const fresh = clearAllPersistedData(state.currency);
                  setState({ ...fresh, activeModule: 'ledger' });
                }}
              />
            )}

            {activePage === 'protocol' && (
              <ProtocolPage
                onOpenFocusedTool={(page) => navigateToPage(page, { focused: true })}
              />
            )}
          </PageShell>
        )}
      </main>

      {/* Architectural Footer (compact single-line footer in single-tool focus mode) */}
      {focusedMode && activePage !== 'home' ? (
        <footer className="no-print border-t border-slate-200/80 bg-surface/50 dark:border-white/10">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-6 text-xs text-slate-600 sm:px-6 lg:px-8 dark:text-neutral-400">
            <span className="font-mono text-[11px]">
              © {new Date().getFullYear()} KeepMoving.co.in · 100% client-side · Zero tracking
            </span>
            <button
              type="button"
              onClick={() => {
                playSynthCue('click', state.sfxOn);
                exitFocusMode();
              }}
              className="font-semibold text-brand hover:underline underline-offset-4"
            >
              Explore all 8 tools →
            </button>
          </div>
        </footer>
      ) : (
        <footer className="no-print border-t border-slate-200/80 bg-surface/50 dark:border-white/10">
          <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
            <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
              {/* Brand Identity */}
              <div className="lg:col-span-4">
                <button
                  type="button"
                  onClick={() => {
                    playSynthCue('click', state.sfxOn);
                    navigateToPage('home');
                  }}
                  className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-slate-950 transition-colors hover:text-brand dark:text-white"
                >
                  <BrandMark className="h-5 w-5" />
                  <span>KeepMoving.co.in</span>
                </button>
                <p className="mt-3 max-w-[36ch] text-xs leading-relaxed text-slate-600 dark:text-neutral-400">
                  A zero-cloud, browser-local money and time diagnostic instrument. Audit your real hourly rate, screen horizon cost, and recurring spend without creating an account.
                </p>
                <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400">
                  100% Client-Side · Zero Tracking · Zero URL State
                </p>
              </div>

              {/* Core Diagnostics */}
              <div className="lg:col-span-3">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-neutral-400">
                  Core Diagnostics
                </p>
                <ul className="mt-4 space-y-2.5 text-xs font-medium text-slate-700 dark:text-neutral-300">
                  {(
                    [
                      { id: 'wage', label: '01 · True Hourly Wage' },
                      { id: 'phone', label: '02 · Phone Life-Cost' },
                      { id: 'receipt', label: '03 · Doomscroll Receipt' },
                      { id: 'ledger', label: '04 · Device Ledger' },
                    ] as const
                  ).map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          playSynthCue('click', state.sfxOn);
                          navigateToPage(item.id);
                        }}
                        className="transition-colors hover:text-brand hover:underline underline-offset-4"
                      >
                        {item.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Decision Tools */}
              <div className="lg:col-span-3">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-neutral-400">
                  Decisions &amp; Habits
                </p>
                <ul className="mt-4 space-y-2.5 text-xs font-medium text-slate-700 dark:text-neutral-300">
                  {(
                    [
                      { id: 'buy', label: '05 · Should I Buy This?' },
                      { id: 'compare', label: '06 · Job Offer Comparator' },
                      { id: 'subs', label: '07 · Subscription Bleed' },
                      { id: 'reclaim', label: '08 · 30-Day Reclaim Plan' },
                    ] as const
                  ).map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          playSynthCue('click', state.sfxOn);
                          navigateToPage(item.id);
                        }}
                        className="transition-colors hover:text-brand hover:underline underline-offset-4"
                      >
                        {item.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Handbook & Shortcuts */}
              <div className="lg:col-span-2">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-neutral-400">
                  Manual &amp; Keys
                </p>
                <ul className="mt-4 space-y-2.5 text-xs font-medium text-slate-700 dark:text-neutral-300">
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        playSynthCue('click', state.sfxOn);
                        navigateToPage('protocol');
                      }}
                      className="transition-colors hover:text-brand hover:underline underline-offset-4"
                    >
                      4-Page Field Guide
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        playSynthCue('click', state.sfxOn);
                        setHotkeysOpen(true);
                      }}
                      className="transition-colors hover:text-brand hover:underline underline-offset-4"
                    >
                      Keyboard Shortcuts [?]
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        playSynthCue('click', state.sfxOn);
                        setPaletteOpen(true);
                      }}
                      className="transition-colors hover:text-brand hover:underline underline-offset-4"
                    >
                      Command Palette [⌘K]
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        playSynthCue('click', state.sfxOn);
                        setState((prev) => ({ ...prev, privacyOn: !prev.privacyOn }));
                      }}
                      className="transition-colors hover:text-amber-600 dark:hover:text-amber-400"
                    >
                      Privacy Mode [P]
                    </button>
                  </li>
                </ul>
              </div>
            </div>

            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200/80 pt-6 font-mono text-[11px] text-slate-500 dark:border-white/10 dark:text-neutral-400">
              <span>© {new Date().getFullYear()} KeepMoving.co.in · Illustrative local diagnostics only</span>
              <span>Press [0–8] to jump tools · [P] to redact sensitive values</span>
            </div>
          </div>
        </footer>
      )}

      {!focusedMode && (
        <MobileBottomBar
          activeModule={mobileBarModule}
          currency={displayCurrency}
          privacyOn={state.privacyOn}
          wageResult={wageResult}
          phoneResult={phoneResult}
          receiptResult={receiptResult}
          buyResult={buyResult}
          compareResult={compareResult}
          subsResult={subsResult}
          reclaimResult={reclaimResult}
          completedCount={completedCount}
          onTogglePrivacy={() =>
            setState((prev) => {
              playSynthCue('click', prev.sfxOn);
              return { ...prev, privacyOn: !prev.privacyOn };
            })
          }
          onOpenExport={openContextualExport}
        />
      )}

      <ExportCardModal
        open={exportTarget !== null}
        module={exportTarget ?? 'wage'}
        state={state}
        wageResult={wageResult}
        phoneResult={phoneResult}
        receiptResult={receiptResult}
        buyResult={buyResult}
        compareResult={compareResult}
        subsResult={subsResult}
        reclaimResult={reclaimResult}
        currency={displayCurrency}
        unit={state.unit}
        onTogglePrivacy={() =>
          setState((prev) => ({ ...prev, privacyOn: !prev.privacyOn }))
        }
        onClose={() => setExportTarget(null)}
      />

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        activePage={activePage}
        privacyOn={state.privacyOn}
        tone={state.tone}
        unit={state.unit}
        sfxOn={state.sfxOn}
        themeId={themeId}
        onNavigate={navigateToPage}
        onSelectTheme={(id) => {
          playSynthCue('click', state.sfxOn);
          setThemeId(id);
        }}
        onTogglePrivacy={() =>
          setState((prev) => {
            playSynthCue('click', prev.sfxOn);
            return { ...prev, privacyOn: !prev.privacyOn };
          })
        }
        onToggleTone={toggleTone}
        onToggleUnit={toggleUnit}
        onToggleSfx={toggleSfx}
        onExportReport={() => openModuleExport('report')}
        onExportJson={exportJsonNow}
        onExportSubsCsv={exportSubsCsvNow}
        onExportHistoryCsv={exportHistoryCsvNow}
        onOpenHotkeys={() => setHotkeysOpen(true)}
        onOpenQuickSetup={() => setQuickSetupOpen(true)}
        onUndo={handleUndo}
        onRedo={handleRedo}
        canUndo={undoCount > 0}
        canRedo={redoCount > 0}
        onInstallApp={!pwa.isInstalled ? handleInstallAction : undefined}
        installLabel={
          pwa.isInstallable
            ? 'Install KeepMoving App'
            : pwa.isIOS
              ? 'How to Install on iPhone / iPad'
              : 'Install KeepMoving (Offline PWA)'
        }
      />

      <HotkeysModal open={hotkeysOpen} onClose={() => setHotkeysOpen(false)} />

      <QuickSetupModal
        open={quickSetupOpen}
        initialState={state}
        onApply={handleApplyQuickSetup}
        onClose={() => setQuickSetupOpen(false)}
      />

      {installGuideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Install KeepMoving offline app"
          onClick={() => setInstallGuideOpen(false)}
          className="no-print fixed inset-0 z-[130] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-surface p-6 shadow-2xl dark:border-white/15"
          >
            <h3 className="font-display text-lg font-bold text-slate-950 dark:text-white">
              Install KeepMoving Offline
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-neutral-300">
              {pwa.isIOS
                ? 'Tap the Share icon in Safari, then select "Add to Home Screen" to launch KeepMoving offline anytime.'
                : 'Open your browser menu (Chrome, Edge, or Brave) and choose "Install KeepMoving" or "Add to Home Screen" for full offline access.'}
            </p>
            <button
              type="button"
              onClick={() => setInstallGuideOpen(false)}
              className="mt-5 w-full rounded-lg bg-brand py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-brand-fg hover:bg-brand-hover"
            >
              Got It
            </button>
          </div>
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
