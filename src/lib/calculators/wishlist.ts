import type { BuyWishlistItem } from './types.ts';

export interface WishlistSummary {
  waitingCount: number;
  waitingMoney: number;
  waitingHours: number;
  waitingWorkdays8h: number;
  skippedCount: number;
  skippedMoneySaved: number;
  skippedWorkdaysSaved: number;
  boughtCount: number;
}

export interface WishlistCooldownInfo {
  elapsedHours: number;
  remainingHours: number;
  progressPct: number;
  ready: boolean;
}

export function getCooldownInfo(item: BuyWishlistItem, nowMs = Date.now()): WishlistCooldownInfo {
  const addedMs = Date.parse(item.addedAtISO);
  const safeCooldown = Math.max(1, item.cooldownHours || 72);
  if (!Number.isFinite(addedMs)) {
    return {
      elapsedHours: 0,
      remainingHours: safeCooldown,
      progressPct: 0,
      ready: false,
    };
  }
  const elapsedHours = Math.max(0, (nowMs - addedMs) / (1000 * 60 * 60));
  const remainingHours = Math.max(0, safeCooldown - elapsedHours);
  const progressPct = Math.min(100, (elapsedHours / safeCooldown) * 100);
  return {
    elapsedHours,
    remainingHours,
    progressPct,
    ready: remainingHours <= 0,
  };
}

export function summarizeWishlist(
  items: BuyWishlistItem[],
  hourlyRate: number,
): WishlistSummary {
  const safeRate = hourlyRate > 0 ? hourlyRate : 0;
  let waitingCount = 0;
  let waitingMoney = 0;
  let skippedCount = 0;
  let skippedMoneySaved = 0;
  let boughtCount = 0;

  for (const item of items) {
    if (item.status === 'waiting') {
      waitingCount += 1;
      waitingMoney += Math.max(0, item.price);
    } else if (item.status === 'skipped') {
      skippedCount += 1;
      skippedMoneySaved += Math.max(0, item.price);
    } else if (item.status === 'bought') {
      boughtCount += 1;
    }
  }

  const waitingHours = safeRate > 0 ? waitingMoney / safeRate : 0;
  const skippedHours = safeRate > 0 ? skippedMoneySaved / safeRate : 0;

  return {
    waitingCount,
    waitingMoney,
    waitingHours,
    waitingWorkdays8h: waitingHours / 8,
    skippedCount,
    skippedMoneySaved,
    skippedWorkdaysSaved: skippedHours / 8,
    boughtCount,
  };
}
