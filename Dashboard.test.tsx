import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { useExchangeRate } from './hooks/useExchangeRate';
import { translations } from './translations';

vi.mock('./hooks/useExchangeRate', () => ({ useExchangeRate: vi.fn() }));
const t = translations.en;
const snapshot = {
  rate: {
    iqd: 1460, centralBankRate: 1310, cities: { sulaymaniyah: 146000, erbil: 146100, duhok: 146200 },
    eurPerUsd: 0.9, tryPerUsd: 34, gbpPerUsd: 0.78, irtPerUsd: 42000, updated: '2026-12-16',
  },
  sources: [], loading: false, error: null, refetch: vi.fn(), cooldownSeconds: 0,
  snapshotFetchedAt: null,
  rateHistory: [{ date: '2026-12-15', rate: 145000 }, { date: '2026-12-16', rate: 146000 }],
};

beforeEach(() => {
  vi.setSystemTime(new Date('2026-12-16T12:00:00Z'));
  localStorage.clear();
  localStorage.setItem('language', 'en');
  vi.stubGlobal('scrollTo', vi.fn());
  vi.mocked(useExchangeRate).mockReturnValue(snapshot);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('market dashboard', () => {
  it.each([
    ['en', 'Made by'], ['ku', 'دروستکراوە لەلایەن'], ['ar', 'من تطوير'],
  ] as const)('links the footer credit to Aran’s GitHub profile in %s', (language, credit) => {
    localStorage.setItem('language', language);
    render(<App />);
    const link = screen.getByRole('link', { name: /Aran Sirwan.*GitHub/ });
    expect(link.closest('footer')).toHaveTextContent(credit);
    expect(link).toHaveAttribute('href', 'https://github.com/Vikhorz');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link.querySelector('bdi')).toHaveTextContent('Aran Sirwan');
    expect(link).toContainElement(screen.getByRole('img', { name: 'GitHub' }));
    expect(screen.getByRole('button', { name: translations[language].aboutButton })).toBeInTheDocument();
  });

  it.each(['ku', 'ar', 'en'] as const)('keeps the gold quote separate from its illustration in %s', language => {
    localStorage.setItem('language', language);
    const copy = translations[language];
    const goldPrices = {
      date: null, karat21: 1350000, karat22: null, karat18: null,
      karat14: null, karat12: null, karat9: null, ounceUsd: null,
    };
    vi.mocked(useExchangeRate).mockReturnValue({ ...snapshot, rate: { ...snapshot.rate, goldPrices } });
    render(<App />);
    const button = screen.getByRole('button', { name: /1,350,000 IQD/ });
    expect(button.querySelector('.gold-copy')).toHaveTextContent(copy.goldTitle);
    expect(button.querySelector('.gold-copy')).toHaveTextContent('1,350,000 IQD');
    expect(button.querySelector('.gold-copy')).toHaveTextContent(copy.goldPerMithqal);
    expect(button.querySelector(':scope > svg.bullion')).toHaveAttribute('width', '64');
    fireEvent.click(button);
    expect(screen.getByRole('dialog', { name: copy.goldTitle })).toBeInTheDocument();
  });

  it('shows Sorani dates and comma-separated rates on both Kurdish history views', () => {
    localStorage.setItem('language', 'ku');
    vi.mocked(useExchangeRate).mockReturnValue({
      ...snapshot, rateHistory: [{ date: '2026-12-16', rate: 168250 }],
    });
    render(<App />);
    const summary = 'نرخی تۆمارکراو لە 16ی کانونی یەکەمی 2026: 168,250 دینار.';
    expect(screen.getByText(summary)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: translations.ku.chartNavLabel }));
    expect(screen.getByText(summary)).toBeInTheDocument();
    expect(screen.getByText('16ی کانونی یەکەمی 2026')).toBeInTheDocument();
  });

  it('keeps Kurdish preview dates compact across month boundaries', () => {
    vi.setSystemTime(new Date('2026-12-01T12:00:00Z'));
    localStorage.setItem('language', 'ku');
    vi.mocked(useExchangeRate).mockReturnValue({
      ...snapshot, rateHistory: [{ date: '2026-11-30', rate: 145000 }, { date: '2026-12-01', rate: 146000 }],
    });
    render(<App />);
    expect(screen.getByText('30/11')).toBeInTheDocument();
    expect(screen.getByText('01/12')).toBeInTheDocument();
  });

  it('shares the converter across tabs and accepts local digits', () => {
    render(<App />);
    const amount = screen.getByRole('textbox', { name: t.amount });
    expect(amount).toHaveValue('100');
    expect(screen.getByRole('status', { name: t.result })).toHaveTextContent('146,000');
    fireEvent.change(amount, { target: { value: '٢٥٠' } });
    expect(screen.getByRole('status', { name: t.result })).toHaveTextContent('365,000');
    fireEvent.click(screen.getByRole('button', { name: t.swapCurrencies }));
    fireEvent.click(screen.getByRole('button', { name: t.calculatorNavLabel }));
    expect(screen.getByRole('textbox')).toHaveValue('250');
    expect(screen.getByLabelText(t.from)).toHaveValue('IQD');
    expect(screen.getByLabelText(t.to)).toHaveValue('USD');
  });

  it('normalizes pasted local decimals and exposes the selected currency in the result', () => {
    render(<App />);
    const input = screen.getByRole('textbox');
    fireEvent.paste(input, { clipboardData: { getData: () => '١٬٢٣٤٫٥' } });
    expect(input).toHaveValue('1234.5');
    expect(screen.getByRole('status', { name: t.result })).toHaveTextContent('1,802,370 IQD');
  });

  it.each(['ku', 'ar', 'en'] as const)('retains working controls and theme in %s', language => {
    localStorage.setItem('language', language);
    const copy = translations[language];
    render(<App />);
    expect(document.documentElement.dir).toBe(language === 'en' ? 'ltr' : 'rtl');
    fireEvent.click(screen.getByRole('button', { name: copy.switchToDarkMode }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    fireEvent.click(screen.getByRole('button', { name: /1 EUR/ }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '500' }));
    expect(screen.getByRole('textbox')).toHaveValue('500');
  });

  it('identifies the comparison day and lets keyboard users inspect each quote', () => {
    render(<App />);
    expect(screen.getByText(/vs Dec 15/)).toBeVisible();
    const trend = screen.getByRole('slider', { name: t.rateHistoryTitle });
    expect(trend).toHaveAttribute('aria-valuetext', 'Dec 16, 2026 · 146,000 IQD');
    fireEvent.keyDown(trend, { key: 'ArrowLeft' });
    expect(trend).toHaveAttribute('aria-valuetext', 'Dec 15, 2026 · 145,000 IQD');
    fireEvent.keyDown(trend, { key: 'Escape' });
    expect(trend).toHaveAttribute('aria-valuenow', '2');
  });

  it('places recorded quotes by calendar day and selects the nearest date across a gap', () => {
    vi.mocked(useExchangeRate).mockReturnValue({
      ...snapshot, rateHistory: [{ date: '2026-12-10', rate: 144000 }, ...snapshot.rateHistory],
    });
    render(<App />);
    const plot = screen.getByRole('slider').parentElement!;
    expect(screen.getByText('Dec 15').style.insetInlineStart).toMatch(/^83\.3/);
    vi.spyOn(plot, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 600, 120));
    fireEvent.pointerMove(plot, { clientX: 190 });
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuenow', '1');
    fireEvent.pointerMove(plot, { clientX: 500 });
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuenow', '2');
  });

  it('draws the preview only with enough observations', () => {
    const view = render(<App />);
    expect(screen.getByRole('img', { name: t.rateHistoryTitle })).toBeInTheDocument();
    vi.mocked(useExchangeRate).mockReturnValue({ ...snapshot, rateHistory: snapshot.rateHistory.slice(1) });
    view.rerender(<App />);
    expect(screen.queryByRole('img', { name: t.rateHistoryTitle })).toBeNull();
  });

  it('shows loading on pages missing rates while retaining cached history', () => {
    vi.mocked(useExchangeRate).mockReturnValue({ ...snapshot, rate: null, loading: true,
      rateHistory: snapshot.rateHistory.slice(1) });
    render(<App />);
    expect(screen.getByRole('status', { name: t.loadingTitle })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: t.calculatorNavLabel }));
    expect(screen.getByRole('status', { name: t.loadingTitle })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: t.chartNavLabel }));
    expect(screen.getByText(t.dailyRatesDisclosure)).toBeInTheDocument();
    expect(screen.queryByRole('status', { name: t.loadingTitle })).toBeNull();
  });

  it('keeps prices and a retry action with a cached snapshot', () => {
    vi.mocked(useExchangeRate).mockReturnValue({ ...snapshot, error: 'FAILED_AFTER_RETRIES' });
    render(<App />);
    expect(screen.getByRole('alert')).toHaveTextContent(t.errorAfterRetriesTitle);
    expect(screen.getByText('146,200')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: t.retryButton }));
    expect(snapshot.refetch).toHaveBeenCalled();
  });

  it('puts a pausable ticker above the overview with one accessible set of quotes', () => {
    render(<App />);
    const strip = screen.getByRole('region', { name: t.liveMarketPrices });
    expect(strip).toHaveAttribute('tabindex', '0');
    expect(strip.compareDocumentPosition(screen.getByRole('heading', { name: t.overview })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(strip.querySelectorAll('.price-group')).toHaveLength(2);
    expect(strip.querySelectorAll('.price-group[aria-hidden="true"]')).toHaveLength(1);
    expect(strip.querySelector('.price-group')?.textContent?.split(t.tickerEuroAmount)).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'Pause prices' }));
    expect(screen.getByRole('button', { name: 'Resume prices' })).toBeInTheDocument();
  });

  it('keeps the market preview on this week when the archive has older days', () => {
    vi.mocked(useExchangeRate).mockReturnValue({
      ...snapshot, rateHistory: [{ date: '2026-08-10', rate: 133333 }, ...snapshot.rateHistory],
    });
    render(<App />);
    expect(screen.queryByText('133,333')).not.toBeInTheDocument();
  });
});
