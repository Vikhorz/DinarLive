import { describe, expect, it } from 'vitest';
import { getSnapshotAgeMs, isSnapshotStale } from './rateFreshness';

const STALE_AFTER_MS = 35 * 60 * 1000;
const NOW = Date.parse('2026-12-08T12:00:00.000Z');
const timestampAtAge = (ageMs: number) => new Date(NOW - ageMs).toISOString();

describe('rate snapshot freshness', () => {
  it('keeps a snapshot fresh just inside the 35-minute threshold', () => {
    const snapshotFetchedAt = timestampAtAge(STALE_AFTER_MS - 1);

    expect(getSnapshotAgeMs(snapshotFetchedAt, NOW)).toBe(STALE_AFTER_MS - 1);
    expect(isSnapshotStale(snapshotFetchedAt, NOW)).toBe(false);
  });

  it('keeps a snapshot fresh at exactly 35 minutes', () => {
    expect(isSnapshotStale(timestampAtAge(STALE_AFTER_MS), NOW)).toBe(false);
  });

  it('marks a snapshot stale just beyond 35 minutes', () => {
    expect(isSnapshotStale(timestampAtAge(STALE_AFTER_MS + 1), NOW)).toBe(true);
  });

  it.each(['', 'not-a-date'])('treats missing or invalid timestamps as unknown and stale: %s', (value) => {
    expect(getSnapshotAgeMs(value, NOW)).toBeNull();
    expect(isSnapshotStale(value, NOW)).toBe(true);
  });

  it('treats future timestamps as fresh with a zero age', () => {
    const futureTimestamp = new Date(NOW + 60_000).toISOString();

    expect(getSnapshotAgeMs(futureTimestamp, NOW)).toBe(0);
    expect(isSnapshotStale(futureTimestamp, NOW)).toBe(false);
  });
});
