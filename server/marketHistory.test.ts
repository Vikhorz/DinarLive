import { describe, expect, it } from 'vitest';
import { marketDay, historyForRange } from '../utils/history';
import { collectQuotes, mergeQuotes, parseArchive } from './marketHistory';

const post = (date: string, text: string, id = '15') => ({
  source: { title: 'Iraq Borsa', url: 'https://t.me/s/iraqborsa' }, text, date, id,
});
const first = post('2026-12-15T21:10:00Z', '*100$=167,000 هەولێر*\n*100$=168,250 سلێمانی سوور*\n*100$=168,500 دهۆک*');
const later = post('2026-12-16T15:00:00Z', 'سلێمانی\n١٦٨.٣٠٠ ع\n168.200 ط', '16');

describe('daily archive', () => {
  it('rolls at Baghdad midnight and records one latest Sulaymaniyah quote per date', () => {
    expect(marketDay('2026-12-15T20:59:59Z')).toBe('2026-12-15');
    expect(marketDay(first.date)).toBe('2026-12-16');
    const quotes = collectQuotes([later, first]);
    expect(quotes).toMatchObject([{ date: '2026-12-16', rate: 168300, source: 'https://t.me/iraqborsa/16' }]);
    expect(collectQuotes([first])[0].rate).toBe(168250);
    expect(mergeQuotes(quotes, collectQuotes([first]), '2026-12-16')).toEqual(quotes);
    expect(mergeQuotes(collectQuotes([first]), quotes, '2026-12-16')).toEqual(quotes);
    expect(parseArchive(JSON.parse(JSON.stringify(quotes)))).toEqual(quotes);
  });

  it('keeps the preceding line separate from a city heading', () => {
    expect(collectQuotes([post(first.date, '100$=150,000\nسلێمانی\n168,250 ع')])[0].rate).toBe(168250);
    expect(collectQuotes([post(first.date, '100$=150,000\nسلێمانی')])).toEqual([]);
  });

  it('ignores unrelated prices, ads, missing timestamps and invalid archive data', () => {
    expect(collectQuotes([post(first.date, 'سلێمانی - 07501234567'), post(first.date, '100$=152,000 بغداد'),
      post(first.date, 'سلێمانی\n100$=152,000 دینار'), post('invalid', later.text)])).toEqual([]);
    expect(() => parseArchive([{ date: '2026-12-16', rate: 153250 }])).toThrow();
    expect(() => parseArchive({})).toThrow();
  });

  it('drops expired dates without dropping a valid older quote on an empty update', () => {
    const old = collectQuotes([post('2025-12-16T10:00:00Z', later.text), post('2025-12-17T10:00:00Z', later.text)]);
    expect(mergeQuotes(old, [], '2026-12-16').map(q => q.date)).toEqual(['2025-12-17']);
  });
});

describe('calendar filters', () => {
  const entries = ['2025-12-16','2025-12-17','2026-06-16','2026-06-17','2026-11-16','2026-11-17',
    '2026-12-09','2026-12-10','2026-12-16','2026-12-17'].map(date => ({date, rate: 148000}));
  it.each([['week', 2], ['month', 4], ['sixMonths', 6], ['year', 8]] as const)('applies %s to calendar dates with gaps', (range, count) => {
    expect(historyForRange(entries, range, '2026-12-16')).toEqual(entries.slice(-1-count, -1));
  });
  it('clamps the prior calendar month and supports leap years', () => {
    const days = ['2024-02-29', '2024-03-01'].map(date => ({date, rate: 148000}));
    expect(historyForRange(days, 'month', '2024-03-31')).toEqual(days.slice(1));
    expect(historyForRange(days, 'year', '2025-02-28')).toEqual(days);
  });
});
