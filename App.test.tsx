import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { LanguageSelector } from './components/LanguageSelector';
import { MarketTicker } from './components/MarketTicker';
import { ThemeToggle } from './components/ThemeToggle';
import { useExchangeRate } from './hooks/useExchangeRate';
import { translations } from './translations';

vi.mock('./hooks/useExchangeRate', () => ({
  useExchangeRate: vi.fn(),
}));

beforeEach(() => {
  localStorage.clear();
  vi.mocked(useExchangeRate).mockReturnValue({
    rate: null,
    sources: [],
    loading: false,
    error: null,
    refetch: vi.fn(),
    rateHistory: [],
    cooldownSeconds: 0,
    snapshotFetchedAt: null,
  });
});

describe('localized app controls', () => {
  it('starts a fresh browser in Kurdish and remembers an explicit language choice', async () => {
    const user = userEvent.setup();
    const firstVisit = render(<App />);
    expect(document.documentElement.lang).toBe('ku');
    expect(document.documentElement.dir).toBe('rtl');
    expect(screen.getByRole('heading', { name: translations.ku.overview })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: translations.ku.selectLanguage }));
    await user.click(screen.getByRole('menuitem', { name: 'English' }));
    firstVisit.unmount();
    render(<App />);
    expect(document.documentElement.lang).toBe('en');
    expect(document.documentElement.dir).toBe('ltr');
    expect(screen.getByRole('heading', { name: translations.en.overview })).toBeInTheDocument();
  });

  it('falls back to Kurdish when a saved language is unsupported', () => {
    localStorage.setItem('language', 'fr');
    render(<App />);
    expect(document.documentElement.lang).toBe('ku');
    expect(document.documentElement.dir).toBe('rtl');
  });

  it.each(['ku', 'ar', 'en'] as const)('names navigation and refresh in %s', (language) => {
    localStorage.setItem('language', language);
    const t = translations[language];

    render(<App />);

    expect(t.mainNavigation).toBeTruthy();
    expect(screen.getByRole('navigation', { name: t.mainNavigation })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: t.refreshRates })).toBeInTheDocument();
  });

  it.each(['ku', 'ar', 'en'] as const)('names theme and language controls in %s', (language) => {
    const t = translations[language];
    render(
      <>
        <ThemeToggle t={t} />
        <LanguageSelector currentLang={language} onChangeLang={() => {}} t={t} />
      </>,
    );

    expect(screen.getByRole('button', { name: t.switchToDarkMode })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: t.selectLanguage })).toBeInTheDocument();
  });

  it('moves through the language menu with arrow keys and restores focus on Escape', async () => {
    const user = userEvent.setup();
    const t = translations.en;
    render(<LanguageSelector currentLang="ku" onChangeLang={() => {}} t={t} />);

    const trigger = screen.getByRole('button', { name: t.selectLanguage });
    await user.click(trigger);
    const languageItems = screen.getAllByRole('menuitem');

    expect(languageItems[0]).toHaveFocus();

    await user.keyboard('{ArrowDown}');
    expect(languageItems[1]).toHaveFocus();

    await user.keyboard('{ArrowUp}');
    expect(languageItems[0]).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('restores focus to the language selector after choosing a language', async () => {
    const user = userEvent.setup();
    const t = translations.en;
    render(<LanguageSelector currentLang="ku" onChangeLang={() => {}} t={t} />);

    const trigger = screen.getByRole('button', { name: t.selectLanguage });
    await user.click(trigger);
    await user.click(screen.getByRole('menuitem', { name: 'English' }));

    expect(trigger).toHaveFocus();
  });

  it.each(['ku', 'ar', 'en'] as const)('names the live ticker region in %s', (language) => {
    const t = translations[language];
    render(<MarketTicker items={['USD: 1,460 IQD']} t={t} />);

    expect(screen.getByRole('region', { name: t.liveMarketPrices })).toBeInTheDocument();
  });

  it.each(['ku', 'ar', 'en'] as const)('names the scroll-to-top control in %s', (language) => {
    localStorage.setItem('language', language);
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 400 });
    const t = translations[language];

    render(<App />);
    fireEvent.scroll(window);

    expect(screen.getByRole('button', { name: t.scrollToTop })).toBeInTheDocument();
  });
});
