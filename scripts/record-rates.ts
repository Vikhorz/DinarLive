import { readFile, writeFile } from 'node:fs/promises';
import { setTimeout as pause } from 'node:timers/promises';
import { collectQuotes, mergeQuotes, parseArchive } from '../server/marketHistory.js';
import { extractTelegramPosts, fetchText, getTelegramSources } from '../server/ratesService.js';
import { marketDay } from '../utils/history.js';

const path = process.argv[2];
if (!path) throw new Error('Pass the path to the existing daily.json archive');
const stored = parseArchive(JSON.parse(await readFile(path, 'utf8')));
const today = marketDay();
const since = new Date(today);
since.setUTCDate(since.getUTCDate() - 2);
const cutoff = since.toISOString().slice(0, 10);

// Revisit the preceding days to catch late posts and recover missed runs.
const results = await Promise.allSettled(getTelegramSources().map(async source => {
  const posts: ReturnType<typeof extractTelegramPosts> = [];
  let before = '';
  for (let page = 0; page < 10; page++) {
    const url = new URL(source.url);
    if (before) url.searchParams.set('before', before);
    let html: string;
    try {
      html = await fetchText(url.href);
    } catch (error) {
      if (!posts.length) throw error;
      console.warn('Older page unavailable, keeping collected posts:', error);
      break;
    }
    const batch = extractTelegramPosts(html, source)
      .filter(p => Number.isFinite(Date.parse(p.date))).sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
    const oldest = batch[0];
    if (!oldest || oldest.id === before) break;
    posts.push(...batch);
    if (!oldest.id || marketDay(oldest.date) < cutoff) break;
    before = oldest.id;
    await pause(500);
  }
  return collectQuotes(posts);
}));

const fresh = results.flatMap(result => {
  if (result.status === 'fulfilled') return result.value;
  console.warn('Could not refresh a source:', result.reason);
  return [];
});
if (!fresh.some(q => q.date >= cutoff && q.date <= today)) {
  throw new Error('No recent dated market quotes found. Preserving the archive.');
}
const merged = mergeQuotes(stored, fresh, today);
await writeFile(path, JSON.stringify(merged, null, 2) + '\n');
console.log('Stored', merged.length, 'daily observations from', merged[0].date, 'to', merged.at(-1)?.date);
