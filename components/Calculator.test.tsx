import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Calculator } from './Calculator';
import { translations } from '../translations';

const rates = {
  USD: 1,
  IQD: 1460,
  EUR: 0.92,
  TRY: 34,
  GBP: 0.78,
  IRT: 42000,
};

describe('Calculator accessible controls', () => {
  it.each(['ku', 'ar', 'en'] as const)('labels currency selectors in %s', (language) => {
    const t = translations[language];
    render(<Calculator rates={rates} t={t} onCurrencySelect={() => {}} />);

    expect(screen.getByRole('combobox', { name: t.from })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: t.to })).toBeInTheDocument();
  });

  it.each(['ku', 'ar', 'en'] as const)('localizes the swap control in %s', (language) => {
    const t = translations[language];
    expect(t.swapCurrencies).toBeTruthy();

    render(<Calculator rates={rates} t={t} onCurrencySelect={() => {}} />);

    expect(screen.getByRole('button', { name: t.swapCurrencies })).toBeInTheDocument();
  });
});
