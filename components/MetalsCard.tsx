import React from 'react';
import { ChevronRight } from 'lucide-react';
import type { GoldData, MetalsData, Translation } from '../types';

interface MetalsCardProps {
  metals: MetalsData;
  iqdPerUsd: number;
  t: Translation;
  gold?: GoldData;
  onOpenGold?: () => void;
}

function Bullion() {
  return (
    <svg width="64" height="48" viewBox="0 0 126 94" className="bullion" aria-hidden="true">
      <defs>
        <linearGradient id="gold-face" x2=".9" y2=".4">
          <stop stopColor="#ce8315" /><stop offset=".45" stopColor="#ffd56b" /><stop offset="1" stopColor="#d98c14" />
        </linearGradient>
        <linearGradient id="gold-top" x1=".2" y1="0" x2=".85" y2="1">
          <stop stopColor="#ffcf56" /><stop offset=".52" stopColor="#fff1ac" /><stop offset="1" stopColor="#f2ad27" />
        </linearGradient>
        <g id="ingot" strokeLinejoin="round" strokeWidth="1">
          <path d="M1 28 6 13 42 18 48 35Z" fill="url(#gold-face)" stroke="#d89824" />
          <path d="M42 18 70 5 76 19 48 35Z" fill="#bb7012" stroke="#aa6409" />
          <path d="M6 13 34 1 70 5 42 18Z" fill="url(#gold-top)" stroke="#ffdc83" />
          <path d="m9 14 32 5 5 14" fill="none" stroke="#fff5b1" />
          <path d="m24 11 11-5 17 2-11 5Z" stroke="#cd8f23" opacity=".6" fill="none" />
        </g>
      </defs>
      <use href="#ingot" x="1" y="40" /><use href="#ingot" x="49" y="48" /><use href="#ingot" x="25" y="18" />
    </svg>
  );
}

export const MetalsCard: React.FC<MetalsCardProps> = ({ metals, iqdPerUsd, t, gold, onOpenGold }) => {
  const rows = [
    [t.dubaiLiraLabel, metals.dubaiLira, metals.dubaiLiraDate],
    [t.palmSilverLabel, metals.palmSilver, metals.palmSilverDate],
    [t.copper9999Label, metals.copper9999, metals.copper9999Date],
  ] as const;

  return (
    <section className="panel metals">
      <div className="list-heading"><h2>{t.metalsTitle}</h2><span>{t.metalsPriceUnit}</span></div>
      {gold && <button className="gold" onClick={onOpenGold}>
        <Bullion />
        <span className="gold-copy">
          <span>{t.goldTitle} · {t.goldKaratWord} 21</span>
          <strong dir={gold.karat21 != null ? 'ltr' : 'auto'}>
            {gold.karat21 != null ? gold.karat21.toLocaleString('en-US') + ' IQD' : t.goldPendingLabel}
          </strong>
          <span>{t.goldSellPriceLabel} · {t.goldPerMithqal}</span>
        </span>
        <ChevronRight size={18} className="forward" />
      </button>}
      {rows.map(([name, price, date], i) => <div className="metal-row" key={name}>
        <span className={'sample sample-' + i} />
        <div>{name}{date && <small>{t.metalsAsOfLabel} {new Date(date).toLocaleDateString('en-GB')}</small>}</div>
        {price === null ? <span>{t.metalsPendingLabel}</span> : <bdi>
          ${price.toLocaleString('en-US', { maximumFractionDigits: 2 })}
          <small>{Math.round(price * iqdPerUsd).toLocaleString('en-US')} IQD</small>
        </bdi>}
      </div>)}
    </section>
  );
};
