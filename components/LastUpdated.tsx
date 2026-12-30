import { Clock3 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import type { Translation } from '../types';
import { getSnapshotAgeMs, isSnapshotStale } from '../utils/rateFreshness';

interface LastUpdatedProps {
  snapshotFetchedAt: string | null;
  loading: boolean;
  t: Translation;
}

export const LastUpdated: React.FC<LastUpdatedProps> = ({ snapshotFetchedAt, loading, t }) => {
  const [ageMs, setAgeMs] = useState<number | null>(() =>
    getSnapshotAgeMs(snapshotFetchedAt ?? ''),
  );

  useEffect(() => {
    if (loading) return;

    const updateAge = () => {
      setAgeMs(getSnapshotAgeMs(snapshotFetchedAt ?? ''));
    };

    updateAge();
    const interval = setInterval(updateAge, 1000);
    return () => clearInterval(interval);
  }, [snapshotFetchedAt, loading]);

  const timeAgo = ageMs === null
    ? null
    : ageMs < 5_000
      ? t.justNow
      : ageMs < 60_000
        ? t.secondsAgo(Math.floor(ageMs / 1000))
        : ageMs < 60 * 60 * 1000
          ? t.minutesAgo(Math.floor(ageMs / 60_000))
          : t.hoursAgo(Math.floor(ageMs / (60 * 60 * 1000)));

  const isStale = snapshotFetchedAt !== null
    && ageMs !== null
    && isSnapshotStale(snapshotFetchedAt);
  const formattedDate = snapshotFetchedAt !== null && ageMs !== null
    ? new Date(snapshotFetchedAt).toLocaleString(document.documentElement.lang || undefined, {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: 'numeric',
        minute: '2-digit',
      })
    : null;

  return (
    <div className="freshness" title={formattedDate ? t.snapshotGeneratedAt(formattedDate) : undefined}>
      <span className={isStale || ageMs === null ? 'stale' : ''}>
        <Clock3 size={15} aria-hidden="true" />
        {loading ? t.updatingRates : timeAgo === null ? t.snapshotAgeUnknown : t.rateSnapshotAge(timeAgo)}
      </span>
      {isStale && <small>{t.snapshotOlder}</small>}
      {formattedDate && <small className="sr-only">{t.snapshotGeneratedAt(formattedDate)}</small>}
    </div>
  );
};
