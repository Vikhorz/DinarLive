import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import type { Translation } from '../types';

export function MarketTicker({ items, t }: { items: string[]; t: Translation }) {
  const viewport = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!preference) return;
    const update = () => setReduced(preference.matches);
    update();
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const el = viewport.current;
    if (!el || reduced || paused || interacting || !window.requestAnimationFrame) return;
    let previous = performance.now();
    let offset = el.scrollLeft;
    let frame: number;
    const advance = (now: number) => {
      const distance = el.scrollWidth / 2;
      if (distance > el.clientWidth) {
        // Keep fractional pixels so speed is independent of display refresh rate.
        if (Math.abs(el.scrollLeft - offset) > 1) offset = el.scrollLeft;
        offset = (offset + Math.min(100, now - previous) * 0.04) % distance;
        el.scrollLeft = offset;
      }
      previous = now;
      frame = requestAnimationFrame(advance);
    };
    frame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(frame);
  }, [items.length, paused, interacting, reduced]);

  if (!items.length) return null;
  const quotes = items.map(item => <bdi key={item}>{item}</bdi>);
  const label = paused ? t.resumePrices : t.pausePrices;
  return (
    <div className="ticker">
      {!reduced && <button type="button" aria-label={label} title={label} onClick={() => setPaused(value => !value)}>
        {paused ? <Play size={15} /> : <Pause size={15} />}
      </button>}
      <div className="price-strip" ref={viewport} role="region" dir="ltr" tabIndex={0} aria-label={t.liveMarketPrices}
        onPointerEnter={e => { if (e.pointerType === 'mouse') setInteracting(true); }}
        onPointerLeave={() => setInteracting(false)}
        onPointerDown={() => setInteracting(true)} onPointerCancel={() => setInteracting(false)}
        onPointerUp={e => { if (e.pointerType !== 'mouse') setInteracting(false); }}
        onFocus={() => setInteracting(true)} onBlur={() => setInteracting(false)}>
        <div className="price-group">{quotes}</div>
        {!reduced && <div className="price-group" aria-hidden="true">{quotes}</div>}
      </div>
    </div>
  );
}
