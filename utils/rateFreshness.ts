const SNAPSHOT_STALE_AFTER_MS = 35 * 60 * 1000;

export const getSnapshotAgeMs = (snapshotFetchedAt: string, now = Date.now()): number | null => {
  const fetchedAtMs = Date.parse(snapshotFetchedAt);
  if (!Number.isFinite(fetchedAtMs)) {
    return null;
  }

  return Math.max(0, now - fetchedAtMs);
};

export const isSnapshotStale = (snapshotFetchedAt: string, now = Date.now()): boolean => {
  const ageMs = getSnapshotAgeMs(snapshotFetchedAt, now);
  return ageMs === null || ageMs > SNAPSHOT_STALE_AFTER_MS;
};
