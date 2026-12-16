import { useId, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, ChevronRight, Landmark, MapPin } from 'lucide-react';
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
  const points = history.map(({ date, rate }, i) => ({
    x: i * 600 / (history.length - 1),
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
  const active = cursor === null ? undefined : points[cursor];
  const last = points[points.length - 1];
  return (
    <div className="trend" dir="ltr" onPointerLeave={() => setCursor(null)} onPointerCancel={() => setCursor(null)}
      onPointerMove={e => {
        const rect = e.currentTarget.getBoundingClientRect();
        setCursor(Math.round(Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)) * (points.length - 1)));
      }}>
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
      <span className="chart-spot" style={{ left: (active ?? last).x / 6 + '%', top: (active ?? last).y / 1.26 + '%' }} />
      {active && <span className="chart-hint" style={{ left: 'clamp(62px, ' + active.x / 6 + '%, 100% - 62px)' }}>{active.day} · {format(active.rate)}</span>}
      <div className="days">{points.map(p => <span key={p.x}>{p.day}</span>)}</div>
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
            {change !== null && <span dir="ltr" className={'change ' + (change < 0 ? 'loss' : '')}>
              {change < 0 ? <ArrowDownRight size={15} /> : change > 0 ? <ArrowUpRight size={15} /> : null}
              {change > 0 ? '+' : ''}{change.toFixed(2)}%
            </span>}
          </div>
        </div>
        <div className="official">
          <span><Landmark size={16} />{t.centralBankRateLabel}</span>
          <bdi dir="ltr">{format(rate.centralBankRate * 100)} IQD</bdi>
        </div>
      </div>
      <div className="history-row">
        <button onClick={onHistory}>{t.rateHistoryTitle}<ChevronRight size={15} className="forward" /></button>
        {valid.length > 1 && <span>{t.lowLabel} <bdi>{format(Math.min(...valid.map(p => p.rate)))}</bdi> · {t.highLabel} <bdi>{format(Math.max(...valid.map(p => p.rate)))}</bdi></span>}
      </div>
      {valid.length > 1 ? <Trend history={valid} language={language} t={t} /> :
        <div className="no-preview">{valid.length ? t.chartSingleEntrySummary(formatMarketDate(new Date(valid[0].date), language), format(valid[0].rate)) : t.noHistoryData}</div>}
      <div className="cities" role="group" aria-label={t.regionalRatesTitle}>
        {cities.map(([name, price]) => <div key={name}>
          <span><MapPin size={14} />{name}</span><bdi>{format(price)}</bdi>
        </div>)}
      </div>
    </section>
  );
}
