import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_METALS_SOURCE, fetchMetalsData } from './ratesService';

const telegramPost = (id: string, date: string, text: string) => `
  <div class="tgme_widget_message_wrap" data-post="YarGold_Co/${id}">
    <time datetime="${date}"></time>
    <div class="tgme_widget_message_text js-message_text">${text}</div>
  </div>
`;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('fetchMetalsData', () => {
  it('continues through older Telegram pages to retain last-known metal prices', async () => {
    let pageNumber = 0;
    const fetchMock = vi.fn(async (_url: string) => {
      const currentPage = pageNumber;
      pageNumber += 1;
      const id = String(1000 - currentPage);
      const post = currentPage === 0
        ? telegramPost(id, '2026-12-08T09:00:00.000Z', 'نرخی زیوی پاڵم $1510')
        : currentPage === 29
          ? telegramPost(
              id,
              '2026-09-14T09:57:25.000Z',
              'نرخی لیرە دوبەی $935 نرخی مس ٩٩٩٩ $17',
            )
          : telegramPost(id, '2026-10-01T09:00:00.000Z', 'پۆستی تر');

      return {
        ok: true,
        text: async () => post,
      };
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await fetchMetalsData();

    expect(fetchMock).toHaveBeenCalledTimes(30);
    expect(fetchMock.mock.calls[0][0]).toBe(DEFAULT_METALS_SOURCE.url);
    expect(fetchMock.mock.calls[1][0]).toBe(`${DEFAULT_METALS_SOURCE.url}?before=1000`);
    expect(result.metals).toEqual({
      dubaiLira: 935,
      dubaiLiraDate: '2026-09-14T09:57:25.000Z',
      palmSilver: 1510,
      palmSilverDate: '2026-12-08T09:00:00.000Z',
      copper9999: 17,
      copper9999Date: '2026-09-14T09:57:25.000Z',
    });
  });
});
