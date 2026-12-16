import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import type { Translation } from '../types';

const motionKey = 'dinarLive_tickerMotion';
const reducedMotion = '(prefers-reduced-motion: reduce)';

function savedMotion() {
  try {
    const value = localStorage.getItem(motionKey);
    if (value === 'play' || value === 'pause') return value;
  } catch {
    // The controls still work when browser storage is unavailable.
  }
  return null;
}

export function MarketTicker({ items, t }: { items: string[]; t: Translation }) {
  const viewport = useRef<HTMLDivElement>(null);
  const [choice, setChoice] = useState(savedMotion);
  const [interacting, setInteracting] = useState(false);
  const [reduced, setReduced] = useState(() => window.matchMedia?.(reducedMotion).matches ?? false);
  const paused = choice === null ? reduced : choice === 'pause';

  function toggleMotion() {
    const next = paused ? 'play' : 'pause';
    setChoice(next);
    try {
      localStorage.setItem(motionKey, next);
    } catch {
      // Keep the current choice for this visit.
    }
  }

  useEffect(() => {
    const preference = window.matchMedia?.(reducedMotion);
    if (!preference) return;
    const update = () => setReduced(preference.matches);
    update();
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const el = viewport.current;
    if (!el || paused || interacting || !window.requestAnimationFrame) return;
    let previous = performance.now();
    let offset = el.scrollLeft;
    let frame: number;
    const advance = (now: number) => {
      const distance = el.scrollWidth / 2;
      if (el.scrollWidth > el.clientWidth) {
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
  }, [items.length, paused, interacting]);

  if (!items.length) return null;
  const quotes = items.map(item => <bdi key={item}>{item}</bdi>);
  const label = paused ? t.resumePrices : t.pausePrices;
  return (
    <div className="ticker">
      <button type="button" aria-label={label} title={label} onClick={toggleMotion}>
        {paused ? <Play size={15} /> : <Pause size={15} />}
      </button>
      <div className="price-strip" ref={viewport} role="region" dir="ltr" tabIndex={0} aria-label={t.liveMarketPrices}
        onPointerLeave={() => setInteracting(false)}
        onPointerDown={() => setInteracting(true)} onPointerCancel={() => setInteracting(false)}
        onPointerUp={() => setInteracting(false)}
        onFocus={() => setInteracting(true)} onBlur={() => setInteracting(false)}>
        <div className="price-group">{quotes}</div>
        {(!reduced || choice !== null) && <div className="price-group" aria-hidden="true">{quotes}</div>}
      </div>
    </div>
  );
}
