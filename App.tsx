import React, { useMemo, useState, useEffect } from 'react';
import { useExchangeRate } from './hooks/useExchangeRate';
import { RateDisplay } from './components/RateDisplay';
import { LastUpdated } from './components/LastUpdated';
import { Calculator, defaultConversion } from './components/Calculator';
import { translations } from './translations';
import { ThemeToggle } from './components/ThemeToggle';
import { ComparisonRates } from './components/ComparisonRates';
import { useLanguage } from './hooks/useLanguage';
import { LanguageSelector } from './components/LanguageSelector';
import { Dialog } from './components/Dialog';
import { ChatDialog } from './components/ChatDialog';
import { GroundingSources } from './components/GroundingSources';
import { RateHistoryChart } from './components/RateHistoryChart';
import { CurrencyInfoModal } from './components/CurrencyInfoModal';
import { BuyCurrencyModal } from './components/BuyCurrencyModal';
import { MetalsCard } from './components/MetalsCard';
import { GoldModal } from './components/GoldModal';
import { marketDay, historyForRange } from './utils/history';
import { CreatorCredit } from './components/CreatorCredit';
import { MarketTicker } from './components/MarketTicker';

import { ArrowUp, ChartNoAxesCombined, ChartSpline, Calculator as CalculatorIcon, RefreshCw, Share2, CircleAlert, Check, BookOpen, Info } from 'lucide-react';

type AppPage = 'home' | 'calculator' | 'chart';

const CHAT_ENABLED = false;

export default function App(): React.ReactElement {
  const { rate, sources, loading, error, refetch, rateHistory, cooldownSeconds, snapshotFetchedAt } = useExchangeRate();

  const [activePage, setActivePage] = useState<AppPage>('home');
  const [language, setLanguage] = useLanguage();
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [isSourcesOpen, setIsSourcesOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [shareFeedback, setShareFeedback] = useState('');
  const [modalState, setModalState] = useState<{ currency: string | null; view: 'info' | 'buy' }>({ currency: null, view: 'info' });
  const [isGoldModalOpen, setIsGoldModalOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const t = translations[language];
  const today = marketDay();
  const preview = useMemo(() => historyForRange(rateHistory, 'week', today), [rateHistory, today]);

  const iqdRateValue = useMemo(() => rate?.iqd ?? 0, [rate]);
  const officialRateValue = useMemo(() => rate?.centralBankRate ?? 1520, [rate]);
  const eurPerUsdValue = useMemo(() => rate?.eurPerUsd ?? 0, [rate]);
  const tryPerUsdValue = useMemo(() => rate?.tryPerUsd ?? 0, [rate]);
  const gbpPerUsdValue = useMemo(() => rate?.gbpPerUsd ?? 0, [rate]);
  const irtPerUsdValue = useMemo(() => rate?.irtPerUsd ?? 0, [rate]);
  const rateForDisplay = iqdRateValue * 100;
  const centralBankRateForDisplay = officialRateValue * 100;

  const tickerItems = useMemo(() => {
    if (!rate) return [];
    const items: string[] = [];

    items.push(`${t.tickerUsdAmount} - ${t.marketRateLabel}: ${Math.floor(rateForDisplay).toLocaleString()} ${t.iqdCurrency}`);
    items.push(`${t.tickerUsdAmount} - ${t.centralBankRateLabel}: ${Math.floor(centralBankRateForDisplay).toLocaleString()} ${t.iqdCurrency}`);

    if (eurPerUsdValue > 0) items.push(`${t.tickerEuroAmount}: ${((iqdRateValue / eurPerUsdValue) * 100).toLocaleString('en-US', { maximumFractionDigits: 0 })} ${t.iqdCurrency}`);
    if (gbpPerUsdValue > 0) items.push(`${t.tickerPoundAmount}: ${((iqdRateValue / gbpPerUsdValue) * 100).toLocaleString('en-US', { maximumFractionDigits: 0 })} ${t.iqdCurrency}`);
    if (tryPerUsdValue > 0) items.push(`${t.tickerLiraAmount}: ${((iqdRateValue / tryPerUsdValue) * 100).toLocaleString('en-US', { maximumFractionDigits: 0 })} ${t.iqdCurrency}`);
    if (irtPerUsdValue > 0) items.push(`${t.tickerTomanAmount}: ${((iqdRateValue / irtPerUsdValue) * 100).toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 4 })} ${t.iqdCurrency}`);

    if (rate.metals?.dubaiLira) items.push(`${t.dubaiLiraLabel}: $${rate.metals.dubaiLira.toLocaleString('en-US')}`);
    if (rate.metals?.palmSilver) items.push(`${t.palmSilverLabel}: $${rate.metals.palmSilver.toLocaleString('en-US')}`);
    if (rate.metals?.copper9999) items.push(`${t.copper9999Label}: $${rate.metals.copper9999.toLocaleString('en-US')}`);

    if (rate.goldPrices?.karat21) items.push(`${t.goldTitle} ${t.goldKaratWord} 21: ${rate.goldPrices.karat21.toLocaleString()} ${t.iqdCurrency}`);
    if (rate.goldPrices?.karat22) items.push(`${t.goldTitle} ${t.goldKaratWord} 22: ${rate.goldPrices.karat22.toLocaleString()} ${t.iqdCurrency}`);

    return items;
  }, [rate, t, rateForDisplay, centralBankRateForDisplay, iqdRateValue, eurPerUsdValue, gbpPerUsdValue, tryPerUsdValue, irtPerUsdValue]);

  useEffect(() => {
    const handleScroll = () => {
      const shouldShow = window.scrollY > 360;
      setShowScrollTop((prev) => (prev === shouldShow ? prev : shouldShow));
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const validSources = useMemo(
    () => sources.filter((source) => source.web?.uri && source.web?.title),
    [sources],
  );

  const allRates = useMemo(
    () => ({
      IQD: iqdRateValue,
      USD: 1,
      EUR: eurPerUsdValue,
      TRY: tryPerUsdValue,
      GBP: gbpPerUsdValue,
      IRT: irtPerUsdValue,
    }),
    [iqdRateValue, eurPerUsdValue, tryPerUsdValue, gbpPerUsdValue, irtPerUsdValue],
  );

  const showPlaceholders = loading && !error && (activePage === 'chart' ? rateHistory.length === 0 : !rate);

  const handleManualRefresh = async () => {
    if (loading) return;

    if (cooldownSeconds > 0) return;

    await refetch();
  };

  const refreshCountdown = `${Math.floor(cooldownSeconds / 60)
    .toString()
    .padStart(2, '0')}:${(cooldownSeconds % 60).toString().padStart(2, '0')}`;

  const handleShare = async () => {
    if (!rate) return;

    const shareText = t.shareMessage(Math.floor(rateForDisplay).toLocaleString(), centralBankRateForDisplay.toLocaleString());
    const shareData: ShareData = { title: t.headerTitle, text: shareText };
    const isShareableUrl = window.location.protocol.startsWith('http');

    if (isShareableUrl) shareData.url = window.location.href;

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') console.error('Error sharing:', err);
      }
    } else {
      try {
        const clipboardText = isShareableUrl ? `${shareText}\n\n${window.location.href}` : shareText;
        await navigator.clipboard.writeText(clipboardText);
        setShareFeedback(t.copiedToClipboard);
        setTimeout(() => setShareFeedback(''), 2000);
      } catch (err) {
        console.error('Error copying to clipboard:', err);
      }
    }
  };

  const handleCurrencySelect = (currencyCode: string) => {
    setModalState({ currency: currencyCode, view: 'info' });
  };

  const handleBuyClick = () => setModalState((prev) => ({ ...prev, view: 'buy' }));
  const handleCloseModals = () => setModalState({ currency: null, view: 'info' });

  const [conversion, setConversion] = useState(defaultConversion);
  const pages = [
    { id: 'home', label: t.homeNavLabel, Icon: ChartNoAxesCombined },
    { id: 'calculator', label: t.calculatorNavLabel, Icon: CalculatorIcon },
    { id: 'chart', label: t.chartNavLabel, Icon: ChartSpline },
  ] as const;
  const navigate = (id: AppPage) => {
    setActivePage(id);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  const calculator = <Calculator t={t} rates={allRates} onCurrencySelect={handleCurrencySelect}
    value={conversion} onChange={setConversion} />;

  return (
    <>
      <header className="masthead">
        <div className="wrap mast-inner">
          <button className="brand" onClick={() => navigate('home')}>
            <span dir="rtl">د.ع</span>{t.appName}
          </button>
          <nav aria-label={t.mainNavigation}>
            {pages.map(({ id, label, Icon }) =>
              <button key={id} onClick={() => navigate(id)} aria-current={activePage === id ? 'page' : undefined}>
                <Icon size={18} /><span>{label}</span>
              </button>
            )}
          </nav>
          <div className="settings">
            <LanguageSelector currentLang={language} onChangeLang={setLanguage} t={t} />
            <ThemeToggle t={t} />
          </div>
        </div>
      </header>
      <main className="wrap">
        {activePage === 'home' && rate && <MarketTicker items={tickerItems} t={t} />}
        <div className="page-heading">
          <h1>{activePage === 'home' ? t.overview : activePage === 'chart' ? t.chartNavLabel : t.calculatorNavLabel}</h1>
          <div className="tools">
            <LastUpdated snapshotFetchedAt={snapshotFetchedAt} loading={loading} t={t} />
            <button className="action" onClick={handleManualRefresh} disabled={loading || cooldownSeconds > 0}
              aria-label={t.refreshRates} title={cooldownSeconds > 0 ? t.refreshCooldown(refreshCountdown) : t.refreshRates}>
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
              {cooldownSeconds > 0 && <span dir="ltr">{refreshCountdown}</span>}
            </button>
            {rate && <button className="action share" onClick={handleShare} aria-label={t.shareButton}>
              {shareFeedback ? <Check size={16} /> : <Share2 size={16} />}<span>{shareFeedback || t.shareButton}</span>
            </button>}
          </div>
        </div>

        {error && <div className="notice" role="alert">
          <CircleAlert /><div><strong>{t.errorAfterRetriesTitle}</strong><p>{t.errorAfterRetriesMessage}</p></div>
          <button onClick={handleManualRefresh} disabled={loading || cooldownSeconds > 0}>{t.retryButton}</button>
        </div>}

        <div className="view" key={activePage}>
          {showPlaceholders && <div className="dashboard placeholders" role="status" aria-label={t.loadingTitle}>
            <div className="panel" /><div className="panel" />
          </div>}
          {activePage === 'home' && rate && <>
            <div className="dashboard">
              <RateDisplay rate={rate} history={preview} t={t} language={language} onHistory={() => navigate('chart')} />
              {calculator}
              <ComparisonRates iqdRate={iqdRateValue} eurRate={eurPerUsdValue} tryRate={tryPerUsdValue}
                gbpRate={gbpPerUsdValue} irtRate={irtPerUsdValue} t={t} onCurrencySelect={handleCurrencySelect} />
              {(rate.metals || rate.goldPrices) && <MetalsCard
                metals={rate.metals ?? { dubaiLira: null, dubaiLiraDate: null, palmSilver: null, palmSilverDate: null, copper9999: null, copper9999Date: null }}
                iqdPerUsd={iqdRateValue} t={t} gold={rate.goldPrices} onOpenGold={() => setIsGoldModalOpen(true)} />}
            </div>
          </>}
          {activePage === 'calculator' && rate && <div className="solo">{calculator}</div>}
          {activePage === 'chart' && !showPlaceholders &&
            <div className="history-detail"><RateHistoryChart asOf={today} history={rateHistory} language={language} t={t} /></div>}
        </div>
        <footer className="site-footer">
          <div className="footer-links">
            <button onClick={() => setIsAboutOpen(true)}><Info size={16} />{t.aboutButton}</button>
            {validSources.length > 0 && <button onClick={() => setIsSourcesOpen(true)}><BookOpen size={16} />{t.sourcesButton}</button>}
          </div>
          <CreatorCredit madeBy={t.madeBy} />
        </footer>
      </main>
      {showScrollTop && <button className="to-top" onClick={scrollToTop} aria-label={t.scrollToTop}><ArrowUp size={19} /></button>}
      {CHAT_ENABLED && rate && <button onClick={() => setIsChatOpen(true)}>{t.chatTitle}</button>}
      <Dialog isOpen={isAboutOpen} onClose={() => setIsAboutOpen(false)} title={t.aboutDialogTitle} t={t} size="md">
        <p className="theme-text-primary text-sm leading-7">{t.aboutDialogContent}</p>
      </Dialog>

      <Dialog isOpen={isSourcesOpen} onClose={() => setIsSourcesOpen(false)} title={t.sourcesTitle} t={t} size="lg">
        <div className="space-y-4">
          <GroundingSources sources={validSources} t={t} />
        </div>
      </Dialog>

      {modalState.currency && (
        <>
          <CurrencyInfoModal isOpen={modalState.view === 'info'} onClose={handleCloseModals} onBuy={handleBuyClick} currencyCode={modalState.currency} t={t} />
          <BuyCurrencyModal isOpen={modalState.view === 'buy'} onClose={handleCloseModals} currencyCode={modalState.currency} rates={allRates} t={t} />
        </>
      )}
      {rate?.goldPrices && <GoldModal gold={rate.goldPrices} isOpen={isGoldModalOpen} onClose={() => setIsGoldModalOpen(false)} t={t} />}

      {CHAT_ENABLED && !showPlaceholders && (
        <ChatDialog isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} rate={rate} t={t} />
      )}

    </>
  );
}
