import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RateHistoryChart } from './RateHistoryChart';
import { translations } from '../translations';
import type { RateHistoryEntry } from '../types';

const history: RateHistoryEntry[] = [
  { date: '2026-12-01T12:00:00.000Z', rate: 1400 },
  { date: '2026-12-02T12:00:00.000Z', rate: 1600 },
  { date: '2026-12-03T12:00:00.000Z', rate: 1500 },
];

class MockResizeObserver {
  observe = vi.fn();
  disconnect = vi.fn();
  unobserve = vi.fn();

  constructor(_callback: ResizeObserverCallback) {}
}

class MockPath2D {
  moveTo = vi.fn();
  bezierCurveTo = vi.fn();
  lineTo = vi.fn();
  closePath = vi.fn();

  constructor(_path?: MockPath2D) {}
}

const formatDate = (date: string, language: string) =>
  new Intl.DateTimeFormat(language === 'ku' ? 'ckb-IQ-u-nu-latn' : language, {
    dateStyle: language === 'ku' ? 'long' : 'medium', timeZone: 'UTC',
  }).format(new Date(date));

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', MockResizeObserver);
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('RateHistoryChart accessible data', () => {
  it('updates the chart summary, range, stats and daily rows together', async () => {
    const user = userEvent.setup();
    const data = ['2025-12-04', '2026-06-04', '2026-11-04', '2026-12-02', '2026-12-03']
      .map((date, i) => ({ date, rate: 140000 + i * 1000 }));
    render(<RateHistoryChart history={data} t={translations.en} language="en" />);
    await user.click(screen.getByText('Daily rates'));
    for (const [label, count, low, average] of [
      ['Week', 2, '143,000', '143,500'], ['1 Month', 3, '142,000', '143,000'],
      ['6 Months', 4, '141,000', '142,500'], ['1 Year', 5, '140,000', '142,000'],
    ] as const) {
      const filter = screen.getByRole('button', { name: label });
      await user.click(filter);
      expect(filter).toHaveAttribute('aria-pressed', 'true');
      expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(count + 1);
      expect(screen.getByText('Low').parentElement).toHaveTextContent(low);
      expect(screen.getByText('Average').parentElement).toHaveTextContent(average);
      expect(screen.getByText(/Rate history from/)).toHaveTextContent(average);
    }
  });
  it('uses the selected language before the document language is updated', () => {
    document.documentElement.lang = 'en';
    const language = 'ar';
    const t = translations[language];

    render(<RateHistoryChart history={history} t={t} language={language} />);

    expect(
      screen.getByText(
        t.chartRangeSummary(
          formatDate(history[0].date, language),
          formatDate(history[2].date, language),
          (1500).toLocaleString(language),
        ),
      ),
    ).toBeInTheDocument();
  });

  it('labels chart points with their day of month instead of placeholder indexes', () => {
    const fillText = vi.fn();
    const canvasContext = {
      setTransform: vi.fn(),
      clearRect: vi.fn(),
      fillRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
      fillText,
      bezierCurveTo: vi.fn(),
      closePath: vi.fn(),
      createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
      fill: vi.fn(),
      arc: vi.fn(),
    } as unknown as CanvasRenderingContext2D;
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(canvasContext);
    vi.stubGlobal('Path2D', MockPath2D);

    render(<RateHistoryChart history={history} t={translations.en} language="en" />);

    const labels = fillText.mock.calls.map(([text]) => String(text));
    expect(labels).toEqual(expect.arrayContaining(['1', '2', '3']));
    expect(labels).not.toContain('D1');
  });

  it.each(['ku', 'ar', 'en'] as const)('shows localized summary, stats, and data table in %s', async (language) => {
    document.documentElement.lang = language;
    const t = translations[language];
    const user = userEvent.setup();
    render(<RateHistoryChart history={history} t={t} language={language} />);

    const numberLocale = language === 'ku' ? 'en-US' : language;
    const average = (1500).toLocaleString(numberLocale);
    expect(
      screen.getByText(
        t.chartRangeSummary(
          formatDate(history[0].date, language),
          formatDate(history[2].date, language),
          average,
        ),
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(t.highLabel)).toBeInTheDocument();
    expect(screen.getByText(t.lowLabel)).toBeInTheDocument();
    expect(screen.getByText(t.averageLabel)).toBeInTheDocument();

    await user.click(screen.getByText(t.dailyRatesDisclosure));

    const table = screen.getByRole('table');
    expect(within(table).getByRole('columnheader', { name: t.dateColumn })).toBeInTheDocument();
    expect(within(table).getByRole('columnheader', { name: t.rateColumn })).toBeInTheDocument();
    const rows = within(table).getAllByRole('row');
    expect(rows).toHaveLength(4);
    expect(rows[1]).toHaveTextContent(formatDate(history[0].date, language));
    expect(rows[1]).toHaveTextContent((1400).toLocaleString(numberLocale));
    expect(rows[3]).toHaveTextContent(formatDate(history[2].date, language));
    expect(rows[3]).toHaveTextContent((1500).toLocaleString(numberLocale));
  });

  it('shows no-data state without chart statistics for an empty history', () => {
    const t = translations.en;
    render(<RateHistoryChart history={[]} t={t} language="en" />);

    expect(screen.getByText(t.noHistoryData)).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.queryByText(t.highLabel)).not.toBeInTheDocument();
  });

  it('shows one entry without a multi-day summary and keeps its row available', async () => {
    document.documentElement.lang = 'en';
    const t = translations.en;
    const singleEntry = history.slice(0, 1);
    const user = userEvent.setup();
    render(<RateHistoryChart history={singleEntry} t={t} language="en" />);

    expect(
      screen.getByText(
        t.chartSingleEntrySummary(
          formatDate(singleEntry[0].date, 'en'),
          singleEntry[0].rate.toLocaleString('en'),
        ),
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(t.noHistoryData)).not.toBeInTheDocument();

    await user.click(screen.getByText(t.dailyRatesDisclosure));

    const rows = within(screen.getByRole('table')).getAllByRole('row');
    expect(rows).toHaveLength(2);
    expect(rows[1]).toHaveTextContent(formatDate(singleEntry[0].date, 'en'));
    expect(rows[1]).toHaveTextContent(singleEntry[0].rate.toLocaleString('en'));
  });

  it('keeps date-only market observations on their original calendar day', () => {
    const t = translations.en;
    const formatter = vi.spyOn(Date.prototype, 'toLocaleDateString');
    render(<RateHistoryChart history={[{ date: '2026-12-16', rate: 146000 }]} t={t} language="en" />);
    expect(formatter).toHaveBeenCalledWith('en', { dateStyle: 'medium', timeZone: 'UTC' });
    expect(screen.getByText(t.chartSingleEntrySummary('Dec 16, 2026', '146,000'))).toBeInTheDocument();
  });

  it('ignores malformed history dates', async () => {
    const historyWithInvalidDate = [
      ...history,
      { date: 'not-a-date', rate: 1700 },
    ];
    const t = translations.en;
    const user = userEvent.setup();
    document.documentElement.lang = 'en';

    render(<RateHistoryChart history={historyWithInvalidDate} t={t} language="en" />);

    await user.click(screen.getByText(t.dailyRatesDisclosure));

    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(4);
    expect(screen.queryByText('Invalid Date')).not.toBeInTheDocument();
  });
});
