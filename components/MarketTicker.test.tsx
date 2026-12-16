import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MarketTicker } from './MarketTicker';
import { translations } from '../translations';

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

function trackFrames() {
  let next: FrameRequestCallback | undefined;
  vi.stubGlobal('requestAnimationFrame', (fn: FrameRequestCallback) => { next = fn; return 1; });
  vi.stubGlobal('cancelAnimationFrame', () => { next = undefined; });
  return { get next() { return next; } };
}

describe('price strip', () => {
  it('moves automatically, loops and pauses without resetting the scroll position', () => {
    const frame = trackFrames();
    render(<MarketTicker items={['100 USD', '100 EUR']} t={translations.en} />);
    const strip = screen.getByRole('region');
    Object.defineProperties(strip, { scrollWidth: { value: 1000 }, clientWidth: { value: 300 } });
    const start = performance.now();
    act(() => frame.next?.(start + 100));
    expect(strip.scrollLeft).toBeCloseTo(4);
    strip.scrollLeft = 498;
    act(() => frame.next?.(start + 200));
    expect(strip.scrollLeft).toBeCloseTo(2);
    fireEvent.click(screen.getByRole('button', { name: 'Pause prices' }));
    expect(frame.next).toBeUndefined();
    expect(strip.scrollLeft).toBeCloseTo(2);
    fireEvent.click(screen.getByRole('button', { name: 'Resume prices' }));
    expect(frame.next).toBeDefined();
  });

  it('loops on desktop when a group fits the viewport exactly', () => {
    const frame = trackFrames();
    render(<MarketTicker items={['100 USD', '100 EUR']} t={translations.en} />);
    const strip = screen.getByRole('region');
    Object.defineProperties(strip, { scrollWidth: { value: 2232 }, clientWidth: { value: 1116 } });
    const start = performance.now();
    act(() => frame.next?.(start + 100));
    expect(strip.scrollLeft).toBeCloseTo(4);
    strip.scrollLeft = 1114;
    act(() => frame.next?.(start + 200));
    expect(strip.scrollLeft).toBeCloseTo(2);
  });

  it('continues under a resting mouse and resumes after a desktop click', () => {
    const frame = trackFrames();
    render(<MarketTicker items={['100 USD', '100 EUR']} t={translations.en} />);
    const strip = screen.getByRole('region');
    Object.defineProperties(strip, { scrollWidth: { value: 4000 }, clientWidth: { value: 1116 } });
    fireEvent.pointerOver(strip, { pointerType: 'mouse' });
    act(() => frame.next?.(performance.now() + 100));
    expect(strip.scrollLeft).toBeCloseTo(4);
    fireEvent.pointerDown(strip, { pointerType: 'mouse' });
    fireEvent.focus(strip);
    expect(frame.next).toBeUndefined();
    fireEvent.pointerUp(strip, { pointerType: 'mouse' });
    act(() => frame.next?.(performance.now() + 100));
    expect(strip.scrollLeft).toBeCloseTo(8);
  });

  it('lets reduced-motion visitors start the ticker and remembers play and pause across visits', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    const frame = trackFrames();
    const visit = () => {
      const view = render(<MarketTicker items={['100 USD', '100 EUR']} t={translations.en} />);
      const strip = screen.getByRole('region');
      Object.defineProperties(strip, { scrollWidth: { value: 4000 }, clientWidth: { value: 1116 } });
      return { strip, unmount: view.unmount };
    };
    const first = visit();
    expect(frame.next).toBeUndefined();
    fireEvent.click(screen.getByRole('button', { name: 'Resume prices' }));
    act(() => frame.next?.(performance.now() + 100));
    expect(first.strip.scrollLeft).toBeCloseTo(4);
    first.unmount();
    const second = visit();
    act(() => frame.next?.(performance.now() + 100));
    expect(second.strip.scrollLeft).toBeCloseTo(4);
    fireEvent.click(screen.getByRole('button', { name: 'Pause prices' }));
    expect(frame.next).toBeUndefined();
    second.unmount();
    visit();
    expect(frame.next).toBeUndefined();
    expect(screen.getByRole('button', { name: 'Resume prices' })).toBeInTheDocument();
  });

  it('keeps one manually scrollable list for reduced motion', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    render(<MarketTicker items={['100 USD', '100 EUR']} t={translations.ku} />);
    expect(screen.getAllByText('100 USD')).toHaveLength(1);
    expect(screen.getByRole('button', { name: translations.ku.resumePrices })).toBeInTheDocument();
    expect(screen.getByRole('region')).toHaveAttribute('tabindex', '0');
  });
});
