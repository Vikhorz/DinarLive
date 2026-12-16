import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MarketTicker } from './MarketTicker';
import { translations } from '../translations';

afterEach(() => vi.unstubAllGlobals());

describe('price strip', () => {
  it('moves automatically, loops and pauses without resetting the scroll position', () => {
    let next: FrameRequestCallback | undefined;
    vi.stubGlobal('requestAnimationFrame', (fn: FrameRequestCallback) => { next = fn; return 1; });
    vi.stubGlobal('cancelAnimationFrame', () => { next = undefined; });
    render(<MarketTicker items={['100 USD', '100 EUR']} t={translations.en} />);
    const strip = screen.getByRole('region');
    Object.defineProperties(strip, { scrollWidth: { value: 1000 }, clientWidth: { value: 300 } });
    const start = performance.now();
    act(() => next?.(start + 100));
    expect(strip.scrollLeft).toBeCloseTo(4);
    strip.scrollLeft = 498;
    act(() => next?.(start + 200));
    expect(strip.scrollLeft).toBeCloseTo(2);
    fireEvent.click(screen.getByRole('button', { name: 'Pause prices' }));
    expect(next).toBeUndefined();
    expect(strip.scrollLeft).toBeCloseTo(2);
    fireEvent.click(screen.getByRole('button', { name: 'Resume prices' }));
    expect(next).toBeDefined();
  });

  it('keeps one manually scrollable list for reduced motion', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    render(<MarketTicker items={['100 USD', '100 EUR']} t={translations.ku} />);
    expect(screen.getAllByText('100 USD')).toHaveLength(1);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByRole('region')).toHaveAttribute('tabindex', '0');
  });
});
