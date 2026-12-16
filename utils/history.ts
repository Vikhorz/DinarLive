import type { RateHistoryEntry } from '../types';

export const historyRanges = ['week', 'month', 'sixMonths', 'year'] as const;
export type HistoryRange = typeof historyRanges[number];

const baghdad = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Baghdad', year: 'numeric', month: '2-digit', day: '2-digit',
});

export const marketDay = (instant: Date | string = new Date()) => baghdad.format(new Date(instant));

export function isMarketDay(date: unknown): date is string {
  return typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
    && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date;
}

// The lower bound is exclusive. Clamp month ends before moving forward one day.
export function rangeStart(range: HistoryRange, end: string) {
  const date = new Date(end);
  if (range === 'week') {
    date.setUTCDate(date.getUTCDate() - 6);
  } else {
    const months = { month: 1, sixMonths: 6, year: 12 }[range];
    const day = date.getUTCDate();
    date.setUTCMonth(date.getUTCMonth() - months + 1, 0);
    date.setUTCDate(Math.min(day, date.getUTCDate()) + 1);
  }
  return date.toISOString().slice(0, 10);
}

export function historyForRange<T extends RateHistoryEntry>(entries: T[], range: HistoryRange, end: string): T[] {
  const start = rangeStart(range, end);
  return entries.filter(({ date }) => date >= start && date <= end);
}

export function mergeHistory(previous: RateHistoryEntry[], incoming: RateHistoryEntry[], end: string) {
  const byDate = new Map<string, RateHistoryEntry>();
  for (const item of [...previous, ...incoming]) {
    if (isMarketDay(item?.date) && Number.isFinite(item.rate) && item.rate > 0) {
      byDate.set(item.date, { date: item.date, rate: item.rate });
    }
  }
  return historyForRange([...byDate.values()], 'year', end).sort((a, b) => a.date.localeCompare(b.date));
}
