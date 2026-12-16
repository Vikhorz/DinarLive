import type { RateHistoryEntry } from '../types';
import { historyForRange, isMarketDay, marketDay } from '../utils/history.js';
import seed from './historySeed.json' with { type: 'json' };

export interface DailyQuote extends RateHistoryEntry {
  observedAt: string;
  source: string;
}

type Post = { text: string; date: string; id: string | null; source: { url: string } };
const archiveRoot = 'https://raw.githubusercontent.com/Vikhorz/DinarLive/refs/heads';
const validPrice = (rate: number) => Number.isInteger(rate) && rate >= 120000 && rate <= 250000;

// Match the named city on the same price line, or its own heading followed by
// a selling quote. A neighboring city's price or a phone number is not a quote.
export function sulaymaniyahQuote(text: string): number | null {
  const normalized = text.replace(/[٠-٩۰-۹]/g, ch => String(ch.charCodeAt(0) & 15))
    .replace(/[\u200e\u200f*]/g, '').replace(/[٬،]/g, ',');
  const match = normalized.match(/(?:^|\n)\s*100[^\S\r\n]*\$[^\S\r\n]*=[^\S\r\n]*(\d{3}[.,]?\d{3})[^\S\r\n]+(?:سلێمانی|السليمانية|سليمانية|sulaymaniyah)(?:\s|$)/i)
    ?? normalized.match(/(?:^|\n)\s*(?:سلێمانی|السليمانية|سليمانية|sulaymaniyah)\s*[:\-]?\s*(\d{3}[.,]?\d{3})\s*ع(?:\s|$)/i);
  const price = Number(match?.[1].replace(/[.,]/g, ''));
  return validPrice(price) ? price : null;
}

function latestByDay(quotes: DailyQuote[]) {
  const latest = new Map<string, DailyQuote>();
  for (const quote of quotes) {
    const old = latest.get(quote.date);
    if (!old || quote.observedAt > old.observedAt) latest.set(quote.date, quote);
  }
  return [...latest.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export function collectQuotes(posts: Post[]): DailyQuote[] {
  const quotes: DailyQuote[] = [];
  for (const post of posts) {
    const channel = post.source.url.match(/^https:\/\/t\.me\/(?:s\/)?(\w+)/)?.[1];
    const rate = sulaymaniyahQuote(post.text);
    if (!rate || !channel || !post.id || !/^\d+$/.test(post.id) || !Number.isFinite(Date.parse(post.date))) continue;
    quotes.push({ date: marketDay(post.date), rate, observedAt: new Date(post.date).toISOString(),
      source: `https://t.me/${channel}/${post.id}` });
  }
  return latestByDay(quotes);
}

export function mergeQuotes(stored: DailyQuote[], fresh: DailyQuote[], end = marketDay()) {
  return historyForRange(latestByDay([...stored, ...fresh]), 'year', end);
}

export function parseArchive(value: unknown): DailyQuote[] {
  if (!Array.isArray(value) || !value.every(q => isMarketDay(q?.date) && validPrice(q.rate)
    && typeof q.observedAt === 'string' && Number.isFinite(Date.parse(q.observedAt))
    && new Date(q.observedAt).toISOString() === q.observedAt && marketDay(q.observedAt) === q.date
    && /^https:\/\/t\.me\/\w+\/\d+$/.test(q.source))) {
    throw new Error('Invalid market archive');
  }
  return value;
}

// Bootstrap a cold server during a GitHub outage. mergeQuotes still applies
// rolling retention and replaces older observations with newer dated posts.
let lastArchive = parseArchive(seed);
export async function loadArchive(): Promise<DailyQuote[]> {
  for (const branch of ['rate-history', 'rate-history-backup']) {
    try {
      const response = await fetch(`${archiveRoot}/${branch}/daily.json`, { signal: AbortSignal.timeout(3000) });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const observations = parseArchive(await response.json());
      if (!observations.length) throw new Error('Empty daily archive');
      lastArchive = observations;
      break;
    } catch (error) {
      console.warn(`Could not read ${branch}`, error);
    }
  }
  return lastArchive;
}
