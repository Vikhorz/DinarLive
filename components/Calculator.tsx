import React, { useState, useId } from 'react';
import { ArrowDownUp, ChevronDown, Equal } from 'lucide-react';
import { Flag } from './Flag';
import type { Translation } from '../types';

export const defaultConversion = { amount: '100', fromCurrency: 'USD', toCurrency: 'IQD' };
type Conversion = typeof defaultConversion;

interface CalculatorProps {
  value?: Conversion;
  onChange?: (next: Conversion) => void;
  rates: {
    [key: string]: number;
  };
  t: Translation;
  onCurrencySelect: (currencyCode: string) => void;
}

const MAX_INTEGER_DIGITS = 12;
const MAX_DECIMAL_DIGITS = 4;
const MAX_SAFE_AMOUNT = 999999999999.9999;

const normalizeNumericInput = (value: string) =>
  value
    .replace(/[٠-٩]/g, (char) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(char)))
    .replace(/[۰-۹]/g, (char) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(char)));

const sanitizeAmountInput = (rawValue: string) => {
  const normalized = normalizeNumericInput(rawValue).replace(/[,٬]/g, '').replace(/٫/g, '.').trim();
  const digitsAndDotOnly = normalized.replace(/[^\d.]/g, '');
  const firstDotIndex = digitsAndDotOnly.indexOf('.');
  const collapsed =
    firstDotIndex === -1
      ? digitsAndDotOnly
      : `${digitsAndDotOnly.slice(0, firstDotIndex + 1)}${digitsAndDotOnly.slice(firstDotIndex + 1).replace(/\./g, '')}`;

  const [integerPartRaw = '', decimalPartRaw = ''] = collapsed.split('.');
  const integerPart = integerPartRaw.replace(/^0+(?=\d)/, '').slice(0, MAX_INTEGER_DIGITS);
  const decimalPart = decimalPartRaw.slice(0, MAX_DECIMAL_DIGITS);
  const candidate = collapsed.includes('.') ? `${integerPart || '0'}.${decimalPart}` : integerPart;

  if (!candidate) {
    return '';
  }

  const numericValue = Number(candidate);
  if (!Number.isFinite(numericValue)) {
    return '';
  }

  if (numericValue > MAX_SAFE_AMOUNT) {
    return MAX_SAFE_AMOUNT.toFixed(MAX_DECIMAL_DIGITS).replace(/\.?0+$/, '');
  }

  if (collapsed.endsWith('.') && !decimalPartRaw) {
    return `${integerPart || '0'}.`;
  }

  return candidate;
};

const codes = ['USD', 'IQD', 'EUR', 'TRY', 'GBP', 'IRT'];

export const Calculator: React.FC<CalculatorProps> = ({ rates, t, onCurrencySelect, value, onChange }) => {
  const [local, setLocal] = useState(defaultConversion);
  const current = value ?? local;
  const { amount, fromCurrency, toCurrency } = current;
  const update = (patch: Partial<Conversion>) => (onChange ?? setLocal)({ ...current, ...patch });
  const [rotation, setRotation] = useState(0);
  const id = useId();
  const directRate = rates[fromCurrency] > 0 && rates[toCurrency] > 0
    ? rates[toCurrency] / rates[fromCurrency] : 0;
  const setAmount = (raw: string) => update({ amount: sanitizeAmountInput(raw) });
  const result = directRate ? (Number(amount) * directRate).toLocaleString('en-US',
    ['IQD', 'IRT'].includes(toCurrency) ? { maximumFractionDigits: 0 } :
      { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—';

  function selector(from: boolean) {
    const code = from ? fromCurrency : toCurrency;
    return (
      <div className="currency-choice">
        <Flag code={code} /><b>{code}</b><ChevronDown size={15} />
        <select aria-label={from ? t.from : t.to} value={code}
          onChange={e => update(from ? { fromCurrency: e.target.value } : { toCurrency: e.target.value })}>
          {codes.map(c => <option key={c} value={c}>{c} · {t[c.toLowerCase()]}</option>)}
        </select>
      </div>
    );
  }

  return (
    <section className="panel converter">
      <h2>{t.calculatorTitle}</h2>
      <div className="convert-fields">
        <div className="money-field">
          <label htmlFor={id}>{t.amount}</label>
          <div className="money-row">
            <input id={id} type="text" inputMode="decimal" dir="ltr" autoComplete="off" value={amount}
              placeholder="0" onChange={e => setAmount(e.target.value)}
              onKeyDown={e => { if (['-', '+', 'e', 'E'].includes(e.key)) e.preventDefault(); }}
              onPaste={e => { e.preventDefault(); setAmount(e.clipboardData.getData('text')); }} />
            {selector(true)}
          </div>
        </div>
        <button className="swap" aria-label={t.swapCurrencies} onClick={() => {
          setRotation(r => r + 180);
          update({ fromCurrency: toCurrency, toCurrency: fromCurrency });
        }}>
          <ArrowDownUp size={19} style={{ transform: 'rotate(' + rotation + 'deg)' }} />
        </button>
        <div className="money-field">
          <span>{t.result}</span>
          <div className="money-row">
            <output aria-label={t.result} dir="ltr">{result}<span className="sr-only"> {toCurrency}</span></output>
            {selector(false)}
          </div>
        </div>
      </div>
      <div className="amounts" dir="ltr">
        {['100', '250', '500', '1000'].map(n => (
          <button key={n} aria-pressed={n === amount} onClick={() => setAmount(n)}>{Number(n).toLocaleString('en-US')}</button>
        ))}
      </div>
      <div className="equation" dir="ltr">
        {directRate > 0 ? <>
          <span>1 <button onClick={() => onCurrencySelect(fromCurrency)}>{fromCurrency}</button></span>
          <Equal size={14} />
          <span>{directRate.toLocaleString('en-US', { maximumSignificantDigits: 7 })}{' '}
            <button onClick={() => onCurrencySelect(toCurrency)}>{toCurrency}</button>
          </span>
        </> : t.errorFetchingOtherRates}
      </div>
    </section>
  );
};
