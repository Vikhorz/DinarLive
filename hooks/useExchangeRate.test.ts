import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useExchangeRate } from './useExchangeRate';
import type { ExchangeRateData } from '../types';

const rate: ExchangeRateData = {
  iqd: 1500,
  centralBankRate: 1320,
  cities: { sulaymaniyah: 1500, erbil: 1490, duhok: 1480 },
  eurPerUsd: 0.92,
  tryPerUsd: 32,
  gbpPerUsd: 0.79,
  irtPerUsd: 42000,
  updated: '2026-12-08T10:00:00.000Z',
};

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  localStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('useExchangeRate snapshot timestamps', () => {
  it('keeps older daily observations and never turns a fallback snapshot into a new day', async () => {
    const history = Array.from({ length: 12 }, (_, i) => ({
      date: '2026-12-' + String(i + 1).padStart(2, '0'), rate: 155000 + i,
    }));
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true, json: async () => ({ rate: { ...rate, updated: '2026-12-16T13:00:00Z' },
        rateHistory: history, sources: [], fetchedAt: '2026-12-16T13:00:00Z' }),
    }));
    const { result } = renderHook(() => useExchangeRate());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.rateHistory).toEqual(history);
  });

  it('preserves the API snapshot time separately from the browser refresh time', async () => {
    const now = Date.parse('2026-12-08T12:00:00.000Z');
    const fetchedAt = '2026-12-08T11:59:58.123+00:00';
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        rate,
        sources: [],
        rateHistory: [],
        fetchedAt,
      }),
    });
    vi.spyOn(Date, 'now').mockReturnValue(now);
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useExchangeRate());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.snapshotFetchedAt).toBe(fetchedAt);
    expect(localStorage.getItem('dinarLive_cachedFetchedAt')).toBe(fetchedAt);
    expect(localStorage.getItem('dinarLive_lastRefresh')).toBe(String(now));
  });

  it('loads the shared archive immediately for a returning visitor with a fresh seven-day cache', async () => {
    localStorage.setItem('dinarLive_cachedRate', JSON.stringify(rate));
    localStorage.setItem('dinarLive_lastRefresh', String(Date.now()));
    localStorage.setItem('dinarLive_cachedHistory', JSON.stringify([{ date: '2026-12-08', rate: 111111 }]));
    const history = [{ date: '2026-10-03', rate: 150000 }];
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true, json: async () => ({ rate, rateHistory: history, sources: [], fetchedAt: rate.updated }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const { result } = renderHook(() => useExchangeRate());
    await waitFor(() => expect(result.current.rateHistory).toEqual(history));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem('dinarLive_cachedHistory')).toBeNull();
  });

  it('migrates a cached legacy snapshot time from rate.updated', async () => {
    const now = Date.parse('2026-12-08T12:00:00.000Z');
    localStorage.setItem('dinarLive_cachedRate', JSON.stringify(rate));
    localStorage.setItem('dinarLive_lastRefresh', String(now));
    const fetchMock = vi.fn();
    vi.spyOn(Date, 'now').mockReturnValue(now);
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useExchangeRate());
    await act(async () => {});

    expect(result.current.snapshotFetchedAt).toBe(rate.updated);
    expect(localStorage.getItem('dinarLive_cachedFetchedAt')).toBe(rate.updated);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('prefers the preserved snapshot time over the cached rate update time', async () => {
    const now = Date.parse('2026-12-08T12:00:00.000Z');
    const fetchedAt = '2026-12-08T11:45:00.000Z';
    localStorage.setItem('dinarLive_cachedRate', JSON.stringify(rate));
    localStorage.setItem('dinarLive_cachedFetchedAt', fetchedAt);
    localStorage.setItem('dinarLive_lastRefresh', String(now));
    vi.spyOn(Date, 'now').mockReturnValue(now);
    vi.stubGlobal('fetch', vi.fn());

    const { result } = renderHook(() => useExchangeRate());
    await act(async () => {});

    expect(result.current.snapshotFetchedAt).toBe(fetchedAt);
    expect(localStorage.getItem('dinarLive_cachedFetchedAt')).toBe(fetchedAt);
  });

  it.each([
    ['missing', undefined],
    ['invalid', 'not-a-date'],
  ] as const)('rejects a %s API snapshot timestamp', async (_kind, fetchedAt) => {
    const payload = {
      rate,
      sources: [],
      rateHistory: [],
      ...(fetchedAt === undefined ? {} : { fetchedAt }),
    };
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => payload,
    });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('fetch', fetchMock);
    vi.useFakeTimers();

    const { result } = renderHook(() => useExchangeRate());
    await act(async () => {
      await vi.advanceTimersByTimeAsync(6_000);
    });

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(result.current.rate).toBeNull();
    expect(result.current.error).toBe('FAILED_AFTER_RETRIES');
    expect(localStorage.getItem('dinarLive_cachedFetchedAt')).toBeNull();
  });
});
