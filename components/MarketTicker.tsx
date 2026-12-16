import type { Translation } from '../types';

export function MarketTicker({ items, t }: { items: string[]; t: Translation }) {
  if (!items.length) return null;
  return (
    <div className="price-strip" role="region" tabIndex={0} aria-label={t.liveMarketPrices}>
      {items.map(item => <bdi key={item}>{item}</bdi>)}
    </div>
  );
}
