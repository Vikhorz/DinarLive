import { useId, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, ChevronRight, Landmark } from 'lucide-react';
import type { ExchangeRateData, RateHistoryEntry, Translation } from '../types';
import { Flag } from './Flag';
import type { Language } from '../hooks/useLanguage';
import { formatMarketDate } from '../utils/marketDate';

interface RateProps {
  rate: ExchangeRateData;
  history: RateHistoryEntry[];
  t: Translation;
  language: Language;
  onHistory: () => void;
}

const format = (value: number) => value > 0 ? Math.floor(value).toLocaleString('en-US') : '—';

function Trend({ history, language, t }: Pick<RateProps, 'history' | 'language' | 't'>) {
  const id = useId();
  const [cursor, setCursor] = useState<number | null>(null);
  const rates = history.map(entry => entry.rate);
  const lo = Math.min(...rates);
  const hi = Math.max(...rates);
  const firstDay = Date.parse(history[0].date);
  const duration = Date.parse(history[history.length - 1].date) - firstDay;
  const points = history.map(({ date, rate }) => ({
    x: (Date.parse(date) - firstDay) * 600 / duration,
    y: hi === lo ? 62 : 106 - 88 * (rate - lo) / (hi - lo),
    day: formatMarketDate(new Date(date), language, true),
    rate,
  }));
  const path = points.reduce((line, p, i) => {
    if (!i) return 'M0 ' + p.y;
    const prev = points[i - 1];
    const dx = (p.x - prev.x) * 0.38;
    return line + ' C' + (prev.x + dx) + ' ' + prev.y + ' ' + (p.x - dx) + ' ' + p.y + ' ' + p.x + ' ' + p.y;
  }, '');
  const lastIndex = points.length - 1;
  const index = Math.min(cursor ?? lastIndex, lastIndex);
  const active = cursor === null ? undefined : points[index];
  const inspect = (rect: DOMRect, clientX: number) => {
    const x = (clientX - rect.left) * 600 / rect.width;
    setCursor(points.reduce((nearest, p, i) =>
      Math.abs(x - p.x) < Math.abs(x - points[nearest].x) ? i : nearest, 0));
  };
  const last = points[lastIndex];
  // Keep one interior date on compact charts when it clears both edge labels.
  const middle = points.reduce((best, p) => Math.abs(p.x - 300) < Math.abs(best.x - 300) ? p : best);
  const extremes = hi === lo ? [] : [
    { label: t.highLabel, point: points[rates.indexOf(hi)], side: 'high' },
    { label: t.lowLabel, point: points[rates.indexOf(lo)], side: 'low' },
  ];
  return (
    <div className="trend" dir="ltr" onPointerLeave={e => { if (e.pointerType !== 'touch') setCursor(null); }}
      onPointerCancel={() => setCursor(null)}
      onPointerDown={e => inspect(e.currentTarget.getBoundingClientRect(), e.clientX)}
      onPointerMove={e => {
        const rect = e.currentTarget.getBoundingClientRect();
        inspect(rect, e.clientX);
      }}>
      <div className="trend-control" role="slider" tabIndex={0} aria-label={t.rateHistoryTitle}
        aria-valuemin={1} aria-valuemax={points.length} aria-valuenow={index + 1}
        aria-valuetext={formatMarketDate(new Date(history[index].date), language) + ' · ' + format(points[index].rate) + ' IQD'}
        onBlur={() => setCursor(null)}
        onKeyDown={e => {
          switch (e.key) {
            case 'Home': setCursor(0); break;
            case 'End': setCursor(lastIndex); break;
            case 'ArrowUp': case 'ArrowRight': setCursor(Math.min(index + 1, lastIndex)); break;
            case 'ArrowDown': case 'ArrowLeft': setCursor(Math.max(index - 1, 0)); break;
            case 'Escape': setCursor(null); break;
            default: return;
          }
          e.preventDefault();
        }} />
      <svg viewBox="0 0 600 126" preserveAspectRatio="none" role="img" aria-label={t.rateHistoryTitle}>
        <defs>
          <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".24" />
            <stop offset="1" stopColor="currentColor" stopOpacity=".01" />
          </linearGradient>
        </defs>
        {[18, 62, 106].map(y => <path key={y} d={'M0 ' + y + 'h600'} stroke="var(--surface-border)" strokeDasharray="4 5" />)}
        <path d={path + ' L600 126 H0 Z'} fill={'url(#' + id + ')'} />
        <path d={path} fill="none" stroke="currentColor" strokeWidth="2.6" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
        {active && <path d={'M' + active.x + ' 0v126'} stroke="currentColor" strokeDasharray="3 4" />}
      </svg>
      {!active && extremes.map(({ label, point, side }) =>
        <span key={side} className={'extreme ' + side}
          style={{ insetInlineStart: 'clamp(69px, ' + point.x / 6 + '%, 100% - 69px)' }}>
          <bdi dir={language === 'en' ? 'ltr' : 'rtl'}>{label} <bdi dir="ltr">{format(point.rate)} IQD</bdi></bdi>
        </span>)}
      <span className="chart-spot" style={{ left: (active ?? last).x / 6 + '%', top: (active ?? last).y / 1.26 + '%' }} />
      {active && <span className="chart-hint" style={{ left: 'clamp(82px, ' + active.x / 6 + '%, 100% - 82px)', top: active.y < 63 ? '65%' : '5%' }}><bdi>{active.day}</bdi> · {format(active.rate)} IQD</span>}
      <div className="days">{points.map((p, i) =>
        <span key={p.x} style={i === lastIndex ? { insetInlineEnd: 0 } : { insetInlineStart: p.x / 6 + '%' }}
          className={i > 0 && i < lastIndex && (p !== middle || p.x < 165 || p.x > 435) ? 'dense' : ''}>
          {p.day}
        </span>)}</div>
    </div>
  );
}

export function RateDisplay({ rate, history, language, t, onHistory }: RateProps) {
  const valid = history.filter(p => Number.isFinite(Date.parse(p.date)) && p.rate > 0);
  const value = rate.iqd * 100;
  const previous = valid.length > 1 ? valid[valid.length - 2].rate : null;
  const change = previous ? (value - previous) * 100 / previous : null;
  const cities = [[t.sulyName, rate.cities?.sulaymaniyah], [t.erbilName, rate.cities?.erbil], [t.duhokName, rate.cities?.duhok]] as const;
  return (
    <section className="panel market">
      <div className="market-top">
        <div>
          <div className="pair"><Flag code="USD" /><bdi dir="ltr">100 USD</bdi><span>{t.marketRateLabel}</span></div>
          <div className="quote">
            <bdi key={value} dir="ltr">{format(value)} <small>IQD</small></bdi>
            {change !== null && <div className="quote-delta">
              <span dir="ltr" className={'change ' + (change < 0 ? 'loss' : '')}>
                {change < 0 ? <ArrowDownRight size={15} /> : change > 0 ? <ArrowUpRight size={15} /> : null}
                {change > 0 ? '+' : ''}{change.toFixed(2)}%
              </span>
              <small>{t.comparedWith(formatMarketDate(new Date(valid[valid.length - 2].date), language, true))}</small>
            </div>}
          </div>
        </div>
        <div className="official">
          <span><Landmark size={16} />{t.centralBankRateLabel}</span>
          <bdi dir="ltr">{format(rate.centralBankRate * 100)} IQD</bdi>
        </div>
      </div>
      <div className="history-row">
        <button onClick={onHistory}>{t.rateHistoryTitle}<ChevronRight size={15} className="forward" /></button>
      </div>
      {valid.length > 1 ? <Trend history={valid} language={language} t={t} /> :
        <div className="no-preview">{valid.length ? t.chartSingleEntrySummary(formatMarketDate(new Date(valid[0].date), language), format(valid[0].rate)) : t.noHistoryData}</div>}
      <div className="cities" role="group" aria-label={t.regionalRatesTitle}>
        {cities.map(([name, price]) => <div key={name}>
          <span>{name}</span><bdi>{format(price)}</bdi>
        </div>)}
      </div>
    </section>
  );
}
