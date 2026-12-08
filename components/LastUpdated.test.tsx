import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LastUpdated } from './LastUpdated';
import { translations } from '../translations';

const NOW = new Date('2026-12-08T12:00:00.000Z');

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('LastUpdated snapshot freshness', () => {
  it.each(['ku', 'ar', 'en'] as const)('uses the active language for snapshot age and date in %s', (language) => {
    document.documentElement.lang = language;
    const t = translations[language];
    const fetchedAt = NOW.toISOString();
    const formattedDate = new Intl.DateTimeFormat(language, {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: 'numeric',
      minute: '2-digit',
    }).format(NOW);

    render(<LastUpdated snapshotFetchedAt={fetchedAt} loading={false} t={t} />);

    expect(screen.getByText(t.rateSnapshotAge(t.justNow))).toBeInTheDocument();
    expect(screen.getByText(t.snapshotGeneratedAt(formattedDate))).toBeInTheDocument();
    expect(screen.queryByText('Cached')).not.toBeInTheDocument();
  });

  it('uses the original Kurdish updated wording for age and timestamp', () => {
    document.documentElement.lang = 'ku';
    const formattedDate = new Intl.DateTimeFormat('ku', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: 'numeric',
      minute: '2-digit',
    }).format(NOW);

    render(
      <LastUpdated
        snapshotFetchedAt={NOW.toISOString()}
        loading={false}
        t={translations.ku}
      />,
    );

    expect(screen.getByText('نوێکرایەوە هەر ئێستا')).toBeInTheDocument();
    expect(screen.getByText(`نوێکرایەوە لە ${formattedDate}`)).toBeInTheDocument();
  });

  it('marks a snapshot older than 35 minutes', () => {
    const fetchedAt = new Date(NOW.getTime() - 35 * 60 * 1000 - 1).toISOString();
    const t = translations.en;
    document.documentElement.lang = 'en';

    render(<LastUpdated snapshotFetchedAt={fetchedAt} loading={false} t={t} />);

    expect(screen.getByText(t.snapshotOlder)).toBeInTheDocument();
  });

  it.each([null, 'not-a-date'])('shows an unknown age without claiming the snapshot is old for %s', (snapshotFetchedAt) => {
    const t = translations.en;
    document.documentElement.lang = 'en';

    render(<LastUpdated snapshotFetchedAt={snapshotFetchedAt} loading={false} t={t} />);

    expect(screen.getByText(t.snapshotAgeUnknown)).toBeInTheDocument();
    expect(screen.queryByText(t.snapshotOlder)).not.toBeInTheDocument();
  });
});
