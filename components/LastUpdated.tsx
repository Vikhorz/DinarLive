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
    <div className="mt-4 flex flex-col items-center justify-center gap-1 transition-colors duration-300">
      <div className="theme-text-secondary flex items-center gap-2 text-sm">
        {loading ? (
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full theme-live-dot opacity-75"></span>
              <span className="theme-live-dot relative inline-flex rounded-full h-2 w-2"></span>
            </span>
            <span>{t.updatingRates}</span>
          </div>
        ) : (
          <>
            <div className="relative flex h-3 w-3">
              {ageMs === null || isStale ? (
                <span className="relative inline-flex rounded-full h-3 w-3 bg-gray-400"></span>
              ) : (
                <>
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                </>
              )}
            </div>
            <span>{timeAgo === null ? t.snapshotAgeUnknown : t.rateSnapshotAge(timeAgo)}</span>
            {isStale && (
              <span className="theme-surface-strong theme-text-secondary rounded px-1.5 py-0.5 text-xs">
                {t.snapshotOlder}
              </span>
            )}
          </>
        )}
      </div>
      {formattedDate !== null && (
        <div className="theme-text-secondary text-[10px] font-mono tracking-wider md:text-xs">
          {t.snapshotGeneratedAt(formattedDate)}
        </div>
      )}
    </div>
  );
};
