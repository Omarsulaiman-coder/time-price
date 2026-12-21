import type { HistorySnapshot, SubscriptionItem } from './calculators/types.ts';

/**
 * RFC 4180 CSV cell escaping with formula-injection neutralization
 * so exported spreadsheets are safe to open in Excel / Google Sheets.
 */
export function csvCell(raw: string | number | boolean): string {
  let str = String(raw ?? '');
  if (typeof raw === 'string' && /^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildSubscriptionsCsv(
  items: SubscriptionItem[],
  displayCurrency: string,
): string {
  const header = [
    'Name',
    'Category',
    'Cycle',
    'Status',
    `Entered Amount (${displayCurrency})`,
    `Monthly Equivalent (${displayCurrency})`,
    `Annual Equivalent (${displayCurrency})`,
  ];
  const rows = items.map((item) => {
    const monthly = item.cycle === 'yearly' ? item.amount / 12 : item.amount;
    const annual = monthly * 12;
    return [
      csvCell(item.name),
      csvCell(item.category),
      csvCell(item.cycle),
      csvCell(item.active ? 'Active' : 'Paused'),
      csvCell(item.amount.toFixed(2)),
      csvCell(monthly.toFixed(2)),
      csvCell(annual.toFixed(2)),
    ].join(',');
  });
  return [header.map(csvCell).join(','), ...rows].join('\r\n');
}

export function buildHistoryCsv(history: HistorySnapshot[]): string {
  const header = [
    'Date',
    'Note',
    'Currency',
    'True Hourly Rate',
    'Phone Hours / Day',
    'Scroll Hours / Day',
    'Active Subs / Month',
  ];
  const rows = history.map((snap) =>
    [
      csvCell(snap.dateISO.slice(0, 10)),
      csvCell(snap.label || 'Check-in'),
      csvCell(snap.currency),
      csvCell(snap.trueHourly.toFixed(2)),
      csvCell(snap.phoneDailyHours.toFixed(2)),
      csvCell(snap.receiptDailyHours.toFixed(2)),
      csvCell(snap.subsMonthly.toFixed(2)),
    ].join(','),
  );
  return [header.map(csvCell).join(','), ...rows].join('\r\n');
}

export function downloadCsv(filename: string, csvContent: string): void {
  const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
