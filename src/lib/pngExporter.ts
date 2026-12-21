import { formatDistance, formatMoney } from './calculators/format.ts';
import type {
  BuyResult,
  CurrencyCode,
  DistanceUnit,
  ExportFormat,
  JobCompareResult,
  KeepMovingState,
  PhoneResult,
  ReceiptResult,
  ReclaimResult,
  SubscriptionsResult,
  WageResult,
} from './calculators/types.ts';

export type ExportModuleKey =
  | 'wage'
  | 'phone'
  | 'receipt'
  | 'buy'
  | 'compare'
  | 'subs'
  | 'reclaim'
  | 'report';

export interface ExportCardPayload {
  module: ExportModuleKey;
  format: ExportFormat;
  currency: CurrencyCode | string;
  unit: DistanceUnit;
  privacyOn: boolean;
  state: KeepMovingState;
  wageResult: WageResult;
  phoneResult: PhoneResult;
  receiptResult: ReceiptResult;
  buyResult?: BuyResult;
  compareResult?: JobCompareResult;
  subsResult?: SubscriptionsResult;
  reclaimResult?: ReclaimResult;
}

const FORMAT_DIMENSIONS: Record<ExportFormat, { width: number; height: number }> = {
  story: { width: 1080, height: 1920 },
  feed: { width: 1080, height: 1350 },
  thermal: { width: 900, height: 1260 },
};

export function getExportFilename(module: ExportModuleKey, privacyOn: boolean): string {
  const base =
    module === 'wage'
      ? 'keepmoving-true-wage'
      : module === 'phone'
        ? 'keepmoving-phone-life-cost'
        : module === 'buy'
          ? 'keepmoving-buy-check'
          : module === 'compare'
            ? 'keepmoving-job-compare'
            : module === 'subs'
              ? 'keepmoving-subscriptions'
              : module === 'reclaim'
                ? 'keepmoving-reclaim-plan'
                : module === 'report'
                  ? 'keepmoving-annual-report'
                  : 'keepmoving-doomscroll-receipt';
  return privacyOn ? `${base}-redacted.png` : `${base}.png`;
}

function drawAmberRedactedBlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  fontSize: number,
  lightPaper = false,
): void {
  ctx.save();
  ctx.fillStyle = lightPaper ? 'rgba(255, 184, 0, 0.22)' : 'rgba(255, 184, 0, 0.12)';
  ctx.fillRect(x, y, w, h);

  // Diagonal hatch lines
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = lightPaper ? 'rgba(180, 83, 9, 0.28)' : 'rgba(255, 184, 0, 0.24)';
  ctx.lineWidth = 2;
  for (let i = -h; i < w + h; i += 14) {
    ctx.beginPath();
    ctx.moveTo(x + i, y + h);
    ctx.lineTo(x + i + h, y);
    ctx.stroke();
  }
  ctx.restore();

  const cleanLabel = label.replace(/█+/g, 'REDACTED');
  ctx.save();
  ctx.strokeStyle = lightPaper ? '#B45309' : '#FFB800';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = lightPaper ? '#78350F' : '#FFB800';
  ctx.font = `700 ${Math.min(fontSize, 32)}px "JetBrains Mono", monospace`;
  ctx.textBaseline = 'middle';
  ctx.fillText(cleanLabel, x + 22, y + h / 2 + 1);
  ctx.restore();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
): number {
  const words = text.split(' ');
  let line = '';
  let currentY = y;

  for (let i = 0; i < words.length; i += 1) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = words[i];
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

function drawObsidianCard(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  payload: ExportCardPayload,
): void {
  const { module, currency, unit, privacyOn, state, wageResult, phoneResult, receiptResult } =
    payload;
  const pad = 68;
  const isStory = height > 1500;

  // Obsidian ground + architectural hairline frame
  ctx.fillStyle = '#060607';
  ctx.fillRect(0, 0, width, height);

  // Subtle top/bottom telemetry bands
  ctx.fillStyle = '#0A0A0C';
  ctx.fillRect(pad, pad, width - pad * 2, height - pad * 2);

  ctx.strokeStyle = 'rgba(242, 242, 238, 0.16)';
  ctx.lineWidth = 2;
  ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);

  // Header bar
  const innerX = pad + 44;
  const innerRight = width - pad - 44;
  const innerW = innerRight - innerX;
  let y = pad + 56;

  // Emerald square beacon + wordmark
  ctx.fillStyle = '#00E599';
  ctx.fillRect(innerX, y - 14, 14, 14);
  ctx.fillStyle = '#F2F2EE';
  ctx.font = '700 24px "JetBrains Mono", monospace';
  ctx.fillText('HOURS.KEEPMOVING.CO.IN', innerX + 28, y + 2);

  ctx.textAlign = 'right';
  ctx.fillStyle = privacyOn ? '#FFB800' : '#8C8C91';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText(
    privacyOn ? 'PRIVACY MODE: REDACTED' : `${state.tone} DIAGNOSTIC`,
    innerRight,
    y + 2,
  );
  ctx.textAlign = 'left';

  y += 38;
  ctx.strokeStyle = 'rgba(242, 242, 238, 0.14)';
  ctx.beginPath();
  ctx.moveTo(pad, y);
  ctx.lineTo(width - pad, y);
  ctx.stroke();

  y += isStory ? 84 : 58;

  if (module === 'wage') {
    ctx.fillStyle = '#00E599';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText('01 // TRUE HOURLY WAGE DIAGNOSTIC', innerX, y);

    y += 56;
    ctx.fillStyle = '#8C8C91';
    ctx.font = '500 24px "JetBrains Mono", monospace';
    ctx.fillText('REAL EFFECTIVE HOURLY RATE', innerX, y);

    y += 28;
    if (privacyOn) {
      drawAmberRedactedBlock(ctx, innerX, y, 470, 114, `${currency} // REDACTED`, 40);
      y += 146;
    } else {
      y += 96;
      ctx.fillStyle = '#00E599';
      ctx.font = '700 112px "Space Grotesk", sans-serif';
      ctx.fillText(formatMoney(wageResult.trueHourly, currency, { decimals: 2 }), innerX, y);
      y += 42;
    }

    // 3-column metrics box
    y += 26;
    const boxH = 158;
    ctx.fillStyle = '#060607';
    ctx.fillRect(innerX, y, innerW, boxH);
    ctx.strokeStyle = 'rgba(242, 242, 238, 0.14)';
    ctx.strokeRect(innerX, y, innerW, boxH);

    const colW = innerW / 3;
    for (let c = 1; c < 3; c += 1) {
      ctx.beginPath();
      ctx.moveTo(innerX + colW * c, y);
      ctx.lineTo(innerX + colW * c, y + boxH);
      ctx.stroke();
    }

    // Col 1
    ctx.fillStyle = '#525258';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText('NOMINAL / HR', innerX + 24, y + 42);
    if (privacyOn) {
      drawAmberRedactedBlock(ctx, innerX + 24, y + 66, colW - 48, 56, `${currency} // REDACTED`, 22);
    } else {
      ctx.fillStyle = '#F2F2EE';
      ctx.font = '700 36px "Space Grotesk", sans-serif';
      ctx.fillText(
        formatMoney(wageResult.nominalHourly, currency, { decimals: 2 }),
        innerX + 24,
        y + 106,
      );
    }

    // Col 2
    ctx.fillStyle = '#525258';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText('REAL PAY DROP', innerX + colW + 24, y + 42);
    ctx.fillStyle = '#FF3B1D';
    ctx.font = '700 40px "Space Grotesk", sans-serif';
    ctx.fillText(`-${wageResult.effectivePayDropPct.toFixed(1)}%`, innerX + colW + 24, y + 108);

    // Col 3
    ctx.fillStyle = '#525258';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText('COMMUTE / YR', innerX + colW * 2 + 24, y + 42);
    ctx.fillStyle = '#F2F2EE';
    ctx.font = '700 40px "Space Grotesk", sans-serif';
    ctx.fillText(`${wageResult.annualCommuteDays.toFixed(1)}d`, innerX + colW * 2 + 24, y + 108);

    y += boxH + 54;

    // Kept vs Erosion visual bar
    ctx.fillStyle = '#00E599';
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillText(`KEPT: ${wageResult.keptRatePct.toFixed(1)}%`, innerX, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#FF3B1D';
    ctx.fillText(`EROSION: ${wageResult.erosionPct.toFixed(1)}%`, innerRight, y);
    ctx.textAlign = 'left';

    y += 20;
    ctx.fillStyle = '#050506';
    ctx.fillRect(innerX, y, innerW, 28);
    const keptW = Math.max(0, Math.min(1, wageResult.keptRatePct / 100)) * innerW;
    ctx.fillStyle = '#00E599';
    ctx.fillRect(innerX, y, keptW, 28);
    ctx.fillStyle = '#FF3B1D';
    ctx.fillRect(innerX + keptW, y, innerW - keptW, 28);

    y += 88;
    ctx.fillStyle = '#F2F2EE';
    ctx.font = '700 32px "Space Grotesk", sans-serif';
    ctx.fillText(wageResult.verdictTitle.toUpperCase(), innerX, y);
    y += 44;
    ctx.fillStyle = '#8C8C91';
    ctx.font = '400 24px "Inter", sans-serif';
    wrapText(ctx, wageResult.verdictDetail, innerX, y, innerW, 36);
  } else if (module === 'phone') {
    ctx.fillStyle = '#FF3B1D';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText(`02 // PHONE LIFE-COST (${state.phone.basis} BASIS)`, innerX, y);

    y += 56;
    ctx.fillStyle = '#8C8C91';
    ctx.font = '500 24px "JetBrains Mono", monospace';
    ctx.fillText(
      phoneResult.usingTenYearProjection
        ? '10-YEAR FORWARD PROJECTION ON GLASS'
        : `${phoneResult.horizonYears}-YEAR HORIZON ALLOCATED TO GLASS`,
      innerX,
      y,
    );

    y += 108;
    ctx.fillStyle = '#FF3B1D';
    ctx.font = '700 116px "Space Grotesk", sans-serif';
    ctx.fillText(`${phoneResult.projectedYearsLost.toFixed(1)} YRS`, innerX, y);

    y += 48;
    ctx.fillStyle = '#8C8C91';
    ctx.font = '600 22px "JetBrains Mono", monospace';
    const ageLabel = privacyOn ? 'AGE REDACTED' : `AGE ${phoneResult.age}`;
    ctx.fillText(
      `${ageLabel} · ${state.phone.dailyTime}/DAY · ${Math.round(phoneResult.annualHours)} HRS/YR`,
      innerX,
      y,
    );

    // 10x10 Dot Matrix inside canvas
    y += 42;
    const gridSize = isStory ? 560 : 410;
    const gap = 8;
    const cell = (gridSize - gap * 9) / 10;
    const remainingLoss = Math.max(0, phoneResult.activeLossCells - phoneResult.reclaimedCells);

    for (let idx = 0; idx < 100; idx += 1) {
      const col = idx % 10;
      const row = Math.floor(idx / 10);
      const cx = innerX + col * (cell + gap);
      const cy = y + row * (cell + gap);
      if (idx < remainingLoss) {
        ctx.fillStyle = '#FF3B1D';
      } else if (idx < remainingLoss + phoneResult.reclaimedCells) {
        ctx.fillStyle = '#00E599';
      } else {
        ctx.fillStyle = '#141418';
      }
      ctx.fillRect(cx, cy, cell, cell);
    }

    // Side callouts next to grid
    const sideX = innerX + gridSize + 40;
    const sideW = innerRight - sideX;
    if (sideW > 180) {
      ctx.fillStyle = '#525258';
      ctx.font = '600 18px "JetBrains Mono", monospace';
      ctx.fillText('FULL 24H DAYS/YR', sideX, y + 36);
      ctx.fillStyle = '#F2F2EE';
      ctx.font = '700 44px "Space Grotesk", sans-serif';
      ctx.fillText(`${phoneResult.annualFullDays24h.toFixed(1)}d`, sideX, y + 90);

      ctx.fillStyle = '#525258';
      ctx.font = '600 18px "JetBrains Mono", monospace';
      ctx.fillText('CYCLE SHARE', sideX, y + 160);
      ctx.fillStyle = '#FF3B1D';
      ctx.font = '700 44px "Space Grotesk", sans-serif';
      ctx.fillText(`${phoneResult.projectedPctOfHorizon.toFixed(1)}%`, sideX, y + 214);

      if (phoneResult.reclaimedCells > 0) {
        ctx.fillStyle = '#00E599';
        ctx.font = '600 18px "JetBrains Mono", monospace';
        ctx.fillText('RECLAIMED / YR', sideX, y + 284);
        ctx.font = '700 40px "Space Grotesk", sans-serif';
        ctx.fillText(`+${Math.round(phoneResult.reclaimedHoursPerYear)}h`, sideX, y + 334);
      }
    }

    y += gridSize + 54;
    ctx.fillStyle = '#F2F2EE';
    ctx.font = '700 32px "Space Grotesk", sans-serif';
    ctx.fillText(phoneResult.verdictTitle.toUpperCase(), innerX, y);
    y += 42;
    ctx.fillStyle = '#8C8C91';
    ctx.font = '400 24px "Inter", sans-serif';
    wrapText(ctx, phoneResult.verdictDetail, innerX, y, innerW, 36);
  } else if (module === 'buy' && payload.buyResult) {
    const buy = payload.buyResult;
    ctx.fillStyle = '#00E599';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText('05 // PRICE-TO-LIFE CHECKER', innerX, y);

    y += 52;
    ctx.fillStyle = '#F2F2EE';
    ctx.font = '700 34px "Space Grotesk", sans-serif';
    ctx.fillText((state.buy.itemName || 'Purchase').toUpperCase().slice(0, 32), innerX, y);

    y += 52;
    ctx.fillStyle = '#8C8C91';
    ctx.font = '500 22px "JetBrains Mono", monospace';
    ctx.fillText('REAL WORKING HOURS REQUIRED', innerX, y);

    y += 108;
    ctx.fillStyle = buy.severity === 'extreme' ? '#FF3B1D' : buy.severity === 'high' ? '#FFB800' : '#00E599';
    ctx.font = '700 112px "Space Grotesk", sans-serif';
    ctx.fillText(`${buy.realWorkingHours.toFixed(1)} HRS`, innerX, y);

    y += 54;
    ctx.fillStyle = '#060607';
    ctx.fillRect(innerX, y, innerW, 170);
    ctx.strokeStyle = 'rgba(242, 242, 238, 0.14)';
    ctx.strokeRect(innerX, y, innerW, 170);

    const colW = innerW / 3;
    ctx.fillStyle = '#525258';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText('8H WORKDAYS', innerX + 24, y + 46);
    ctx.fillStyle = '#F2F2EE';
    ctx.font = '700 42px "Space Grotesk", sans-serif';
    ctx.fillText(`${buy.workdays8h.toFixed(1)}d`, innerX + 24, y + 114);

    ctx.fillStyle = '#525258';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText('ITEM PRICE', innerX + colW + 24, y + 46);
    if (privacyOn) {
      drawAmberRedactedBlock(ctx, innerX + colW + 24, y + 72, colW - 48, 56, `${currency} // REDACTED`, 20);
    } else {
      ctx.fillStyle = '#F2F2EE';
      ctx.font = '700 36px "Space Grotesk", sans-serif';
      ctx.fillText(formatMoney(state.buy.price, currency, { decimals: 0 }), innerX + colW + 24, y + 112);
    }

    ctx.fillStyle = '#525258';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText('NET MONTHLY %', innerX + colW * 2 + 24, y + 46);
    ctx.fillStyle = '#FFB800';
    ctx.font = '700 42px "Space Grotesk", sans-serif';
    ctx.fillText(`${buy.pctOfMonthlyNet.toFixed(1)}%`, innerX + colW * 2 + 24, y + 114);

    y += 230;
    ctx.fillStyle = '#F2F2EE';
    ctx.font = '700 34px "Space Grotesk", sans-serif';
    ctx.fillText(buy.verdictTitle.toUpperCase(), innerX, y);
    y += 44;
    ctx.fillStyle = '#8C8C91';
    ctx.font = '400 24px "Inter", sans-serif';
    wrapText(ctx, buy.verdictDetail, innerX, y, innerW, 36);
  } else if (module === 'compare' && payload.compareResult) {
    const cmp = payload.compareResult;
    const winnerLabel =
      cmp.winner === 'TIE'
        ? 'DEAD HEAT TIE'
        : cmp.winner === 'B'
          ? state.compare.offerB.label
          : state.compare.offerA.label;

    ctx.fillStyle = '#00E599';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText('06 // JOB OFFER COMPARATOR', innerX, y);

    y += 56;
    ctx.fillStyle = '#8C8C91';
    ctx.font = '500 22px "JetBrains Mono", monospace';
    ctx.fillText('EFFECTIVE RATE WINNER', innerX, y);

    y += 78;
    ctx.fillStyle = '#00E599';
    ctx.font = `700 ${isStory ? 62 : 52}px "Space Grotesk", sans-serif`;
    wrapText(ctx, winnerLabel.toUpperCase(), innerX, y, innerW, isStory ? 70 : 60);
    y += 38;

    const cardH = isStory ? 216 : 190;
    const halfW = (innerW - 22) / 2;
    const drawOfferBox = (bx: number, tag: string, name: string, res: JobCompareResult['a'], won: boolean) => {
      ctx.fillStyle = '#060607';
      ctx.fillRect(bx, y, halfW, cardH);
      ctx.strokeStyle = won ? '#00E599' : 'rgba(242, 242, 238, 0.14)';
      ctx.lineWidth = won ? 3 : 2;
      ctx.strokeRect(bx, y, halfW, cardH);
      ctx.lineWidth = 2;

      ctx.fillStyle = won ? '#00E599' : '#8C8C91';
      ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.fillText(`${tag}${won ? ' · WINNER' : ''}`, bx + 24, y + 36);

      ctx.fillStyle = '#F2F2EE';
      ctx.font = '700 24px "Space Grotesk", sans-serif';
      ctx.fillText(name.slice(0, 20), bx + 24, y + 70);

      if (privacyOn) {
        drawAmberRedactedBlock(ctx, bx + 24, y + 92, halfW - 48, 48, `${currency} // REDACTED`, 20);
      } else {
        ctx.fillStyle = won ? '#00E599' : '#F2F2EE';
        ctx.font = '700 38px "Space Grotesk", sans-serif';
        ctx.fillText(`${formatMoney(res.trueHourly, currency, { decimals: 2 })}/HR`, bx + 24, y + 128);
      }

      ctx.fillStyle = '#8C8C91';
      ctx.font = '500 17px "JetBrains Mono", monospace';
      ctx.fillText(
        `Kept ${res.keptRatePct.toFixed(0)}% · ${res.annualCommuteDays.toFixed(1)}d transit`,
        bx + 24,
        y + cardH - 22,
      );
    };

    drawOfferBox(innerX, 'OPTION A', state.compare.offerA.label, cmp.a, cmp.winner === 'A');
    drawOfferBox(innerX + halfW + 22, 'OPTION B', state.compare.offerB.label, cmp.b, cmp.winner === 'B');
    y += cardH + 34;

    const deltaH = 140;
    ctx.fillStyle = '#060607';
    ctx.fillRect(innerX, y, innerW, deltaH);
    ctx.strokeStyle = 'rgba(242, 242, 238, 0.14)';
    ctx.strokeRect(innerX, y, innerW, deltaH);

    ctx.fillStyle = '#8C8C91';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText('ANNUAL TIME DELTA (B VS A)', innerX + 28, y + 40);
    ctx.fillStyle = cmp.annualHoursSavedBoverA >= 0 ? '#00E599' : '#FF3B1D';
    ctx.font = '700 48px "Space Grotesk", sans-serif';
    ctx.fillText(
      `${cmp.annualHoursSavedBoverA >= 0 ? '+' : '-'}${Math.round(Math.abs(cmp.annualHoursSavedBoverA))} HRS/YR`,
      innerX + 28,
      y + 98,
    );
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8C8C91';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText(
      `${Math.abs(cmp.annualFullDaysSavedBoverA).toFixed(1)} full 24h days`,
      innerRight - 28,
      y + 94,
    );
    ctx.textAlign = 'left';

    y += deltaH + 46;
    ctx.fillStyle = '#F2F2EE';
    ctx.font = '700 30px "Space Grotesk", sans-serif';
    ctx.fillText(cmp.verdictTitle.toUpperCase(), innerX, y);
    y += 42;
    ctx.fillStyle = '#8C8C91';
    ctx.font = '400 24px "Inter", sans-serif';
    wrapText(ctx, cmp.verdictDetail, innerX, y, innerW, 36);
  } else if (module === 'subs' && payload.subsResult) {
    const subs = payload.subsResult;
    ctx.fillStyle = '#FF3B1D';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText('07 // SUBSCRIPTION BLEED AUDIT', innerX, y);

    y += 56;
    ctx.fillStyle = '#8C8C91';
    ctx.font = '500 22px "JetBrains Mono", monospace';
    ctx.fillText(`${subs.activeCount} ACTIVE RECURRING CHARGES`, innerX, y);

    y += 30;
    if (privacyOn) {
      drawAmberRedactedBlock(ctx, innerX, y, 520, 104, `${currency} // REDACTED / YR`, 32);
      y += 140;
    } else {
      y += 88;
      ctx.fillStyle = '#FF3B1D';
      ctx.font = '700 108px "Space Grotesk", sans-serif';
      ctx.fillText(`${formatMoney(subs.annualCost, currency, { decimals: 0 })} / YR`, innerX, y);
      y += 46;
    }

    const boxH = 160;
    ctx.fillStyle = '#060607';
    ctx.fillRect(innerX, y, innerW, boxH);
    ctx.strokeStyle = 'rgba(242, 242, 238, 0.14)';
    ctx.strokeRect(innerX, y, innerW, boxH);
    const colW = innerW / 2;

    ctx.fillStyle = '#525258';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText(`10-YR COMPOUNDED (${state.subs.annualReturnPct}%)`, innerX + 26, y + 44);
    if (privacyOn) {
      drawAmberRedactedBlock(ctx, innerX + 26, y + 68, colW - 52, 58, `${currency} // REDACTED`, 22);
    } else {
      ctx.fillStyle = '#F2F2EE';
      ctx.font = '700 44px "Space Grotesk", sans-serif';
      ctx.fillText(formatMoney(subs.tenYearCompoundedCost, currency, { decimals: 0 }), innerX + 26, y + 112);
    }

    ctx.fillStyle = '#525258';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText('WORK HOURS / YEAR', innerX + colW + 26, y + 44);
    ctx.fillStyle = '#FFB800';
    ctx.font = '700 44px "Space Grotesk", sans-serif';
    ctx.fillText(
      `${Math.round(subs.workHoursPerYear)} HRS (${subs.workdays8hPerYear.toFixed(1)}d)`,
      innerX + colW + 26,
      y + 112,
    );

    y += boxH + 46;
    ctx.fillStyle = '#8C8C91';
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillText('SPEND SHARE BY CATEGORY', innerX, y);
    y += 32;

    const topCats = subs.categoryTotals.slice(0, 5);
    for (const cat of topCats) {
      ctx.fillStyle = '#F2F2EE';
      ctx.font = '600 20px "JetBrains Mono", monospace';
      ctx.fillText(cat.category.toUpperCase(), innerX, y);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#8C8C91';
      ctx.fillText(`${cat.sharePct.toFixed(0)}%`, innerRight, y);
      ctx.textAlign = 'left';
      y += 14;
      ctx.fillStyle = '#18181B';
      ctx.fillRect(innerX, y, innerW, 14);
      ctx.fillStyle = '#00E599';
      ctx.fillRect(innerX, y, Math.max(8, (cat.sharePct / 100) * innerW), 14);
      y += 42;
    }

    y += 16;
    ctx.fillStyle = '#F2F2EE';
    ctx.font = '700 30px "Space Grotesk", sans-serif';
    ctx.fillText(subs.verdictTitle.toUpperCase(), innerX, y);
  } else if (module === 'report') {
    ctx.fillStyle = '#00E599';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText('ANNUAL LIFE & MONEY REPORT // COMBINED AUDIT', innerX, y);

    y += isStory ? 64 : 52;
    ctx.fillStyle = '#F2F2EE';
    ctx.font = `700 ${isStory ? 54 : 44}px "Space Grotesk", sans-serif`;
    ctx.fillText('Stop guessing. Start counting.', innerX, y);

    y += isStory ? 56 : 42;
    const drawBand = (label: string, val: string, sub: string, accent: string, redact = false) => {
      const h = isStory ? 228 : 150;
      ctx.fillStyle = '#060607';
      ctx.fillRect(innerX, y, innerW, h);
      ctx.strokeStyle = 'rgba(242, 242, 238, 0.14)';
      ctx.strokeRect(innerX, y, innerW, h);
      ctx.fillStyle = accent;
      ctx.fillRect(innerX, y, 8, h);

      ctx.fillStyle = '#8C8C91';
      ctx.font = `700 ${isStory ? 20 : 18}px "JetBrains Mono", monospace`;
      ctx.fillText(label, innerX + 34, y + (isStory ? 46 : 36));

      if (redact && privacyOn) {
        drawAmberRedactedBlock(
          ctx,
          innerX + 34,
          y + (isStory ? 72 : 54),
          isStory ? 430 : 360,
          isStory ? 68 : 54,
          `${currency} // REDACTED`,
          isStory ? 26 : 22,
        );
      } else {
        ctx.fillStyle = accent;
        ctx.font = `700 ${isStory ? 58 : 46}px "Space Grotesk", sans-serif`;
        ctx.fillText(val, innerX + 34, y + (isStory ? 124 : 96));
      }

      ctx.fillStyle = '#8C8C91';
      ctx.font = `500 ${isStory ? 22 : 19}px "JetBrains Mono", monospace`;
      ctx.fillText(sub, innerX + 34, y + (isStory ? 186 : 128));
      y += h + (isStory ? 30 : 18);
    };

    drawBand(
      '01 // TRUE HOURLY WAGE',
      `${formatMoney(wageResult.trueHourly, currency, { decimals: 2 })} / HR`,
      `Pay drop -${wageResult.effectivePayDropPct.toFixed(1)}% · Transit ${wageResult.annualCommuteDays.toFixed(1)}d/yr`,
      '#00E599',
      true,
    );
    drawBand(
      '02 // PHONE LIFE-COST HORIZON',
      `${phoneResult.projectedYearsLost.toFixed(1)} YEARS`,
      `${Math.round(phoneResult.annualHours).toLocaleString('en-US')} hrs/yr · ${phoneResult.annualFullDays24h.toFixed(1)} full days/yr (${state.phone.basis})`,
      '#FF3B1D',
    );
    drawBand(
      '03 // DOOMSCROLL RECEIPT (POTENTIAL VALUE)',
      `${formatMoney(receiptResult.potentialTimeValueAnnual, currency, { decimals: 0 })} / YR`,
      `${receiptResult.annualFullDays24h.toFixed(1)} days/yr · ~${receiptResult.booksEquivalent} books`,
      '#FFB800',
      true,
    );
    if (payload.subsResult) {
      drawBand(
        '07 // SUBSCRIPTION BLEED',
        `${formatMoney(payload.subsResult.annualCost, currency, { decimals: 0 })} / YR`,
        `${payload.subsResult.workdays8hPerYear.toFixed(1)} workdays/yr · 10-yr compounded: ${privacyOn ? `${currency} REDACTED` : formatMoney(payload.subsResult.tenYearCompoundedCost, currency, { decimals: 0 })}`,
        '#F2F2EE',
        true,
      );
    }

    if (isStory) {
      const totalReclaimableDays =
        wageResult.annualCommuteDays +
        phoneResult.annualFullDays24h +
        (payload.subsResult ? (payload.subsResult.workHoursPerYear / 24) : 0);

      const boxY = y + 8;
      const boxH = Math.max(190, height - pad - 110 - boxY);
      if (boxH >= 150) {
        ctx.fillStyle = '#0D1311';
        ctx.fillRect(innerX, boxY, innerW, boxH);
        ctx.strokeStyle = 'rgba(0, 229, 153, 0.32)';
        ctx.strokeRect(innerX, boxY, innerW, boxH);

        ctx.fillStyle = '#00E599';
        ctx.font = '700 20px "JetBrains Mono", monospace';
        ctx.fillText('COMBINED ANNUAL TIME FOOTPRINT', innerX + 34, boxY + 46);

        ctx.fillStyle = '#F2F2EE';
        ctx.font = '700 64px "Space Grotesk", sans-serif';
        ctx.fillText(`${totalReclaimableDays.toFixed(1)} DAYS / YR`, innerX + 34, boxY + 124);

        ctx.fillStyle = '#8C8C91';
        ctx.font = '500 20px "JetBrains Mono", monospace';
        ctx.fillText(
          `Transit (${wageResult.annualCommuteDays.toFixed(1)}d) + Phone (${phoneResult.annualFullDays24h.toFixed(1)}d)${payload.subsResult ? ` + Subs Work (${(payload.subsResult.workHoursPerYear / 24).toFixed(1)}d)` : ''}`,
          innerX + 34,
          boxY + 170,
        );

        if (payload.buyResult) {
          ctx.fillStyle = '#FFB800';
          ctx.font = '600 20px "JetBrains Mono", monospace';
          ctx.fillText(
            `05 BUY CHECK: ${(state.buy.itemName || 'Item').slice(0, 24)} = ${payload.buyResult.realWorkingHours.toFixed(1)} hrs (${payload.buyResult.workdays8h.toFixed(1)} shifts)`,
            innerX + 34,
            boxY + Math.min(boxH - 28, 214),
          );
        }
      }
    }
  } else if (module === 'reclaim' && payload.reclaimResult) {
    const rec = payload.reclaimResult;
    const checkedSet = new Set(state.reclaim.checkedDays);
    ctx.fillStyle = '#00E599';
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillText('08 // 30-DAY RECLAIM PLAN', innerX, y);

    y += 108;
    ctx.fillStyle = '#F2F2EE';
    ctx.font = '700 102px "Space Grotesk", sans-serif';
    ctx.fillText(`${rec.completedDaysCount} / 30`, innerX, y);

    y += 44;
    ctx.fillStyle = '#8C8C91';
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText(
      `STREAK ${rec.currentStreak}D · BEST ${rec.longestStreak}D · ${rec.totalHoursSaved.toFixed(1)} HRS RECLAIMED`,
      innerX,
      y,
    );

    y += 42;
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.fillRect(innerX, y, innerW, 138);
    ctx.strokeStyle = 'rgba(242,242,238,0.14)';
    ctx.strokeRect(innerX, y, innerW, 138);
    ctx.fillStyle = '#8C8C91';
    ctx.font = '600 19px "JetBrains Mono", monospace';
    ctx.fillText('MONEY RECLAIMED SO FAR', innerX + 28, y + 40);
    if (privacyOn) {
      drawAmberRedactedBlock(ctx, innerX + 28, y + 58, 360, 56, `${currency} // REDACTED`, 26);
    } else {
      ctx.fillStyle = '#00E599';
      ctx.font = '700 50px "Space Grotesk", sans-serif';
      ctx.fillText(
        formatMoney(rec.totalMoneySaved, currency, { decimals: 0 }),
        innerX + 28,
        y + 106,
      );
    }

    // 6x5 30-Day Progress Grid
    y += 176;
    const cols = 6;
    const rows = 5;
    const gap = 10;
    const cellW = (innerW - gap * (cols - 1)) / cols;
    const cellH = isStory ? 84 : 58;
    for (let d = 1; d <= 30; d += 1) {
      const idx = d - 1;
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = innerX + col * (cellW + gap);
      const cy = y + row * (cellH + gap);
      const done = checkedSet.has(d);
      ctx.fillStyle = done ? 'rgba(0, 229, 153, 0.22)' : 'rgba(255,255,255,0.04)';
      ctx.fillRect(cx, cy, cellW, cellH);
      ctx.strokeStyle = done ? '#00E599' : 'rgba(242,242,238,0.16)';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx, cy, cellW, cellH);
      ctx.fillStyle = done ? '#00E599' : '#8C8C91';
      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${String(d).padStart(2, '0')}${done ? ' ✓' : ''}`, cx + cellW / 2, cy + cellH / 2 + 7);
    }
    ctx.textAlign = 'left';

    if (state.reclaim.note) {
      y += rows * (cellH + gap) + 36;
      ctx.fillStyle = '#8C8C91';
      ctx.font = '500 22px "Inter", sans-serif';
      wrapText(ctx, state.reclaim.note, innerX, y, innerW, 32);
    }
  } else {
    // Receipt on dark card (Story / Feed format)
    ctx.fillStyle = '#FFB800';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText('03 // DOOMSCROLL RECEIPT AUDIT', innerX, y);

    y += 56;
    ctx.fillStyle = '#8C8C91';
    ctx.font = '500 24px "JetBrains Mono", monospace';
    ctx.fillText('ANNUAL NON-WORK SCROLL VOLUME', innerX, y);

    y += 108;
    ctx.fillStyle = '#F2F2EE';
    ctx.font = '700 112px "Space Grotesk", sans-serif';
    ctx.fillText(`${Math.round(receiptResult.annualHours)} HRS`, innerX, y);

    y += 48;
    ctx.fillStyle = '#FF3B1D';
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.fillText(
      `${receiptResult.annualFullDays24h.toFixed(1)} FULL 24H DAYS/YR · ${state.receipt.primaryLeak.toUpperCase()}`,
      innerX,
      y,
    );

    y += 54;
    ctx.fillStyle = '#060607';
    ctx.fillRect(innerX, y, innerW, 170);
    ctx.strokeStyle = 'rgba(242, 242, 238, 0.14)';
    ctx.strokeRect(innerX, y, innerW, 170);

    ctx.fillStyle = '#8C8C91';
    ctx.font = '600 19px "JetBrains Mono", monospace';
    ctx.fillText('POTENTIAL TIME VALUE (BENCHMARK)', innerX + 28, y + 46);
    if (privacyOn) {
      drawAmberRedactedBlock(ctx, innerX + 28, y + 72, 360, 68, `${currency} // REDACTED`, 28);
    } else {
      ctx.fillStyle = '#00E599';
      ctx.font = '700 54px "Space Grotesk", sans-serif';
      ctx.fillText(
        formatMoney(receiptResult.potentialTimeValueAnnual, currency, { decimals: 0 }),
        innerX + 28,
        y + 124,
      );
    }

    y += 224;
    ctx.fillStyle = '#F2F2EE';
    ctx.font = '700 32px "Space Grotesk", sans-serif';
    ctx.fillText(
      `~${receiptResult.booksEquivalent} BOOKS · ${
        state.receipt.enableThumbDistance
          ? formatDistance(receiptResult.thumbKmAnnual, unit)
          : 'THUMB OFF'
      }`,
      innerX,
      y,
    );

    y += 52;
    ctx.fillStyle = '#8C8C91';
    ctx.font = '400 24px "Inter", sans-serif';
    wrapText(ctx, receiptResult.verdictDetail, innerX, y, innerW, 36);
  }

  // Footer strip
  const footerY = height - pad - 44;
  ctx.strokeStyle = 'rgba(242, 242, 238, 0.14)';
  ctx.beginPath();
  ctx.moveTo(pad, footerY - 38);
  ctx.lineTo(width - pad, footerY - 38);
  ctx.stroke();

  ctx.fillStyle = '#8C8C96';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText('RUN YOUR OWN FREE · 100% LOCAL', innerX, footerY);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#00E599';
  ctx.fillText('HOURS.KEEPMOVING.CO.IN →', innerRight, footerY);
  ctx.textAlign = 'left';
}

function drawThermalSlipCard(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  payload: ExportCardPayload,
): void {
  const { module, currency, unit, privacyOn, state, wageResult, phoneResult, receiptResult } =
    payload;

  // Obsidian backdrop behind thermal paper
  ctx.fillStyle = '#060607';
  ctx.fillRect(0, 0, width, height);

  const paperX = 76;
  const paperY = 72;
  const paperW = width - paperX * 2;
  const paperH = height - paperY * 2;
  const tooth = 16;

  // Thermal off-white paper with serrated top and bottom edges
  ctx.fillStyle = '#ECECE6';
  ctx.beginPath();
  ctx.moveTo(paperX, paperY + tooth);
  for (let x = paperX; x < paperX + paperW; x += tooth * 2) {
    ctx.lineTo(x + tooth, paperY);
    ctx.lineTo(Math.min(paperX + paperW, x + tooth * 2), paperY + tooth);
  }
  ctx.lineTo(paperX + paperW, paperY + paperH - tooth);
  for (let x = paperX + paperW; x > paperX; x -= tooth * 2) {
    ctx.lineTo(x - tooth, paperY + paperH);
    ctx.lineTo(Math.max(paperX, x - tooth * 2), paperY + paperH - tooth);
  }
  ctx.closePath();
  ctx.fill();

  const innerX = paperX + 54;
  const innerRight = paperX + paperW - 54;
  const innerW = innerRight - innerX;
  let y = paperY + 86;

  ctx.fillStyle = '#111113';
  ctx.textAlign = 'center';
  ctx.font = '700 28px "JetBrains Mono", monospace';
  ctx.fillText('HOURS.KEEPMOVING.CO.IN', width / 2, y);
  y += 34;
  ctx.fillStyle = '#525258';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText(
    module === 'wage'
      ? 'THERMAL SLIP 01 // TRUE HOURLY WAGE'
      : module === 'phone'
        ? 'THERMAL SLIP 02 // PHONE LIFE-COST'
        : module === 'buy'
          ? 'THERMAL SLIP 05 // BUY CHECK'
          : module === 'compare'
            ? 'THERMAL SLIP 06 // JOB COMPARE'
            : module === 'subs'
              ? 'THERMAL SLIP 07 // SUBSCRIPTIONS'
              : module === 'reclaim'
                ? 'THERMAL SLIP 08 // 30-DAY RECLAIM'
                : module === 'report'
                  ? 'THERMAL SUMMARY // COMBINED REPORT'
                  : 'THERMAL SLIP 03 // DOOMSCROLL RECEIPT',
    width / 2,
    y,
  );
  ctx.textAlign = 'left';

  const drawDashed = (lineY: number) => {
    ctx.save();
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = 'rgba(17, 17, 19, 0.32)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(innerX, lineY);
    ctx.lineTo(innerRight, lineY);
    ctx.stroke();
    ctx.restore();
  };

  y += 32;
  drawDashed(y);
  y += 48;

  const drawRow = (label: string, val: string) => {
    ctx.fillStyle = '#525258';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText(label, innerX, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#111113';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText(val, innerRight, y);
    ctx.textAlign = 'left';
    y += 44;
  };

  if (module === 'wage') {
    drawRow('NOMINAL / HR', privacyOn ? `${currency} REDACTED` : formatMoney(wageResult.nominalHourly, currency, { decimals: 2 }));
    drawRow('REAL PAY DROP', `-${wageResult.effectivePayDropPct.toFixed(1)}%`);
    drawRow('KEPT RATE', `${wageResult.keptRatePct.toFixed(1)}%`);
    drawRow('COMMUTE DAYS / YR', `${wageResult.annualCommuteDays.toFixed(1)} DAYS`);
    drawRow('UNPAID OT / YR', `${Math.round(wageResult.annualUnpaidOvertimeHours)} HRS`);
  } else if (module === 'phone') {
    drawRow('AGE', privacyOn ? 'REDACTED' : `${phoneResult.age} YRS`);
    drawRow('DAILY SCREEN', `${state.phone.dailyTime} / DAY`);
    drawRow('CYCLE BASIS', state.phone.basis);
    drawRow('ANNUAL HOURS', `${Math.round(phoneResult.annualHours)} HRS/YR`);
    drawRow('24H DAYS / YR', `${phoneResult.annualFullDays24h.toFixed(1)} DAYS`);
  } else if (module === 'buy' && payload.buyResult) {
    drawRow('ITEM', (state.buy.itemName || 'Purchase').toUpperCase().slice(0, 22));
    drawRow('PRICE', privacyOn ? `${currency} REDACTED` : formatMoney(state.buy.price, currency, { decimals: 0 }));
    drawRow('8H WORKDAYS', `${payload.buyResult.workdays8h.toFixed(1)} DAYS`);
    drawRow('NET MONTHLY %', `${payload.buyResult.pctOfMonthlyNet.toFixed(1)}%`);
  } else if (module === 'compare' && payload.compareResult) {
    const cmp = payload.compareResult;
    drawRow('OPTION A', state.compare.offerA.label.slice(0, 18).toUpperCase());
    drawRow('RATE A', privacyOn ? `${currency} REDACTED` : `${formatMoney(cmp.a.trueHourly, currency, { decimals: 2 })}/HR`);
    drawRow('OPTION B', state.compare.offerB.label.slice(0, 18).toUpperCase());
    drawRow('RATE B', privacyOn ? `${currency} REDACTED` : `${formatMoney(cmp.b.trueHourly, currency, { decimals: 2 })}/HR`);
    drawRow('TIME DELTA', `${cmp.annualHoursSavedBoverA >= 0 ? '+' : ''}${Math.round(cmp.annualHoursSavedBoverA)} HRS/YR`);
  } else if (module === 'subs' && payload.subsResult) {
    const subs = payload.subsResult;
    drawRow('ACTIVE CHARGES', `${subs.activeCount}`);
    drawRow('PAUSED CHARGES', `${subs.pausedCount}`);
    drawRow('10-YR COMPOUND', privacyOn ? `${currency} REDACTED` : formatMoney(subs.tenYearCompoundedCost, currency, { decimals: 0 }));
    drawRow('WORK HRS / YR', `${Math.round(subs.workHoursPerYear)} HRS`);
  } else if (module === 'reclaim' && payload.reclaimResult) {
    const rec = payload.reclaimResult;
    drawRow('DAYS CHECKED', `${rec.completedDaysCount} / 30`);
    drawRow('CURRENT STREAK', `${rec.currentStreak} DAYS`);
    drawRow('BEST STREAK', `${rec.longestStreak} DAYS`);
    drawRow('HOURS RECLAIMED', `${rec.totalHoursSaved.toFixed(1)} HRS`);
    drawRow('30-DAY TARGET', `${rec.projected30DayHours.toFixed(1)} HRS`);
  } else if (module === 'report') {
    drawRow('TRUE WAGE / HR', privacyOn ? `${currency} REDACTED` : formatMoney(wageResult.trueHourly, currency, { decimals: 2 }));
    drawRow('PHONE HORIZON', `${phoneResult.projectedYearsLost.toFixed(1)} YRS`);
    drawRow('SCROLL / YR', `${Math.round(receiptResult.annualHours)} HRS`);
    if (payload.subsResult) {
      drawRow('SUBS / YR', privacyOn ? `${currency} REDACTED` : formatMoney(payload.subsResult.annualCost, currency, { decimals: 0 }));
    }
  } else {
    drawRow('PRIMARY LEAK', state.receipt.primaryLeak.toUpperCase());
    drawRow('DAILY SCROLL', `${state.receipt.dailyTime} / DAY`);
    drawRow('ANNUAL HOURS', `${Math.round(receiptResult.annualHours)} HRS/YR`);
    drawRow('FULL 24H DAYS', `${receiptResult.annualFullDays24h.toFixed(1)} DAYS/YR`);
    if (state.receipt.enableThumbDistance) {
      drawRow('THUMB TRAVEL', `${formatDistance(receiptResult.thumbKmAnnual, unit)}/YR`);
    }
  }

  y += 10;
  drawDashed(y);
  y += 58;

  // Headline Total
  ctx.fillStyle = '#111113';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  const totalTitle =
    module === 'wage'
      ? 'TRUE EFFECTIVE RATE'
      : module === 'phone'
        ? 'PROJECTED HORIZON COST'
        : module === 'buy'
          ? 'WORK HOURS REQUIRED'
          : module === 'compare'
            ? 'WINNER'
              : module === 'subs'
                ? 'ANNUAL SUBSCRIPTION BLEED'
                : module === 'reclaim'
                  ? 'MONEY RECLAIMED SO FAR'
                  : module === 'report'
                    ? 'POTENTIAL TIME VALUE / YR'
                    : 'POTENTIAL TIME VALUE';
  ctx.fillText(totalTitle, innerX, y);

  y += 26;
  if ((module === 'wage' || module === 'receipt' || module === 'subs' || module === 'reclaim' || module === 'report') && privacyOn) {
    drawAmberRedactedBlock(ctx, innerX, y, innerW, 88, `${currency} // REDACTED`, 32, true);
    y += 126;
  } else {
    y += 66;
    ctx.fillStyle = '#111113';
    ctx.font = `700 ${module === 'compare' ? 48 : 72}px "Space Grotesk", sans-serif`;
    const bigVal =
      module === 'wage'
        ? `${formatMoney(wageResult.trueHourly, currency, { decimals: 2 })}/HR`
        : module === 'phone'
          ? `${phoneResult.projectedYearsLost.toFixed(1)} YEARS`
          : module === 'buy' && payload.buyResult
            ? `${payload.buyResult.realWorkingHours.toFixed(1)} HRS`
            : module === 'compare' && payload.compareResult
              ? payload.compareResult.winner === 'TIE'
                ? 'TIE OFFER'
                : (payload.compareResult.winner === 'B'
                    ? state.compare.offerB.label
                    : state.compare.offerA.label
                  ).slice(0, 22)
              : module === 'subs' && payload.subsResult
                ? `${formatMoney(payload.subsResult.annualCost, currency, { decimals: 0 })}/YR`
                : module === 'reclaim' && payload.reclaimResult
                  ? formatMoney(payload.reclaimResult.totalMoneySaved, currency, { decimals: 0 })
                  : formatMoney(receiptResult.potentialTimeValueAnnual, currency, { decimals: 0 });
    ctx.fillText(bigVal, innerX, y);
    y += 42;
  }

  drawDashed(y);
  y += 56;

  // Stamp box
  const stampText =
    module === 'wage'
      ? `${state.tone} // ${wageResult.verdictTitle}`
      : module === 'phone'
        ? `${state.tone} // ${phoneResult.verdictTitle}`
        : module === 'buy' && payload.buyResult
          ? `${state.tone} // ${payload.buyResult.verdictTitle}`
          : module === 'compare' && payload.compareResult
            ? `${state.tone} // ${payload.compareResult.winner === 'TIE' ? 'EVEN MATCH' : 'OFFER ADVANTAGE'}`
            : module === 'subs' && payload.subsResult
              ? `${state.tone} // ${payload.subsResult.verdictTitle}`
              : module === 'reclaim' && payload.reclaimResult
                ? `${payload.reclaimResult.completedDaysCount}/30 DAYS COMPLETE`
                : module === 'report'
                  ? 'COMBINED ANNUAL AUDIT'
                  : `${state.tone} // ${receiptResult.verdictTitle}`;
  ctx.strokeStyle = '#FF3B1D';
  ctx.lineWidth = 4;
  ctx.strokeRect(innerX, y, innerW, 74);
  ctx.fillStyle = '#FF3B1D';
  ctx.textAlign = 'center';
  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.fillText(stampText.toUpperCase(), width / 2, y + 46);
  ctx.textAlign = 'left';

  // Barcode at bottom of thermal slip
  const barY = paperY + paperH - 135;
  const widths = [4, 2, 6, 2, 4, 4, 2, 2, 6, 4, 2, 4, 2, 6, 2, 4, 2, 2, 4, 6, 2, 4, 2, 4, 2, 6, 4];
  const totalBarW = widths.reduce((acc, w) => acc + w * 2 + 4, 0);
  let bx = (width - totalBarW) / 2;
  ctx.fillStyle = '#111113';
  for (const w of widths) {
    ctx.fillRect(bx, barY, w * 2, 54);
    bx += w * 2 + 4;
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#111113';
  ctx.font = '700 17px "JetBrains Mono", monospace';
  ctx.fillText('TRY YOUR OWN NUMBERS → HOURS.KEEPMOVING.CO.IN', width / 2, barY + 80);
  ctx.fillStyle = '#525258';
  ctx.font = '500 13px "JetBrains Mono", monospace';
  ctx.fillText('100% LOCAL · NO ACCOUNTS · ZERO CLOUD', width / 2, barY + 104);
  ctx.textAlign = 'left';
}

export async function renderShareCardDataUrl(payload: ExportCardPayload): Promise<string> {
  if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
    await document.fonts.ready.catch(() => {});
  }

  const { width, height } = FORMAT_DIMENSIONS[payload.format];
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D rendering context');
  }

  if (payload.format === 'thermal') {
    drawThermalSlipCard(ctx, width, height, payload);
  } else {
    drawObsidianCard(ctx, width, height, payload);
  }

  return canvas.toDataURL('image/png');
}
