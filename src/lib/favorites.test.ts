import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  addFavorite,
  listFavorites,
  removeFavorite
} from './favorites';

function setSession(profileId = '7', token = 'token') {
  localStorage.setItem('profileId', profileId);
  localStorage.setItem('token', token);
}

describe('favorites API', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('requires a profile before sending requests', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    await expect(listFavorites()).resolves.toEqual([]);
    await expect(addFavorite(1)).rejects.toThrow('No profile selected');
    await expect(removeFavorite(1)).rejects.toThrow('No profile selected');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('lists favorites with profile and bearer headers', async () => {
    setSession();
    setToken('abc');
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => [{ id: 1, title: 'Movie' }]
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(listFavorites()).resolves.toEqual([
      { id: 1, title: 'Movie' }
    ]);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.test/favorites');
    expect(init.headers).toEqual({
      'X-Profile-Id': '7',
      Authorization: 'Bearer abc'
    });
    expect(init.cache).toBe('no-store');
  });

  it('handles non-array, add and remove responses', async () => {
    setSession();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ not: 'an array' })
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ id: 2, title: 'Added' })
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => ''
      })
      .mockResolvedValueOnce({ ok: true, status: 204 });
    vi.stubGlobal('fetch', fetchMock);

    await expect(listFavorites()).resolves.toEqual([]);
    await expect(addFavorite(2)).resolves.toEqual({
      id: 2,
      title: 'Added'
    });
    await expect(addFavorite(2)).resolves.toBeNull();
    await expect(removeFavorite(2)).resolves.toBeUndefined();

    expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: 'POST' });
    expect(fetchMock.mock.calls[3][1]).toMatchObject({
      method: 'DELETE'
    });
  });

  it('throws on failed requests and malformed add responses', async () => {
    setSession();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => []
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => 'not-json'
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 401
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 403
      });
    vi.stubGlobal('fetch', fetchMock);

    await expect(listFavorites()).rejects.toThrow('Request failed (500)');
    await expect(addFavorite(1)).resolves.toBeNull();
    await expect(addFavorite(1)).rejects.toThrow('Request failed (401)');
    await expect(removeFavorite(1)).rejects.toThrow('Request failed (403)');
  });
});

function setToken(token: string) {
  localStorage.setItem('token', token);
}
