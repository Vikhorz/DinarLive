import React from 'react';
import { ChevronRight } from 'lucide-react';
import { Flag } from './Flag';
import type { Translation } from '../types';

interface ComparisonRatesProps {
  iqdRate?: number;
  eurRate?: number;
  tryRate?: number;
  gbpRate?: number;
  irtRate?: number;
  t: Translation;
  onCurrencySelect: (currencyCode: string) => void;
}

export const ComparisonRates: React.FC<ComparisonRatesProps> = ({ iqdRate, eurRate, tryRate, gbpRate, irtRate, t, onCurrencySelect }) => {
  const currencies = [
    ['EUR', eurRate, t.eur], ['GBP', gbpRate, t.gbp],
    ['TRY', tryRate, t.try], ['IRT', irtRate, t.irt],
  ] as const;
  if (!iqdRate || !currencies.some(([, rate]) => rate && rate > 0)) return null;
  return (
    <section className="panel currency-list">
      <div className="list-heading"><h2>{t.comparisonRatesTitle}</h2><span>IQD</span></div>
      {currencies.map(([code, rate, name]) => {
        if (!rate || rate <= 0) return null;
        const digits = code === 'IRT' ? 4 : 0;
        return <button className="currency-row" key={code} onClick={() => onCurrencySelect(code)}>
          <Flag code={code} /><strong dir="ltr">1 {code}</strong><span>{name}</span>
          <bdi>{(iqdRate / rate).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}</bdi>
          <ChevronRight className="forward" size={17} />
        </button>;
      })}
    </section>
  );
};
