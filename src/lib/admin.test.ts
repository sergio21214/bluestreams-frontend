import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setToken } from './auth';
import {
  accountHost,
  adminJson,
  statusTone
} from './admin';

describe('admin helpers', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('extracts the host and falls back to the label', () => {
    expect(
      accountHost({
        id: 1,
        url: 'http://provider.example.com:8080/get.php',
        label: 'Provider'
      })
    ).toBe('provider.example.com:8080');

    expect(
      accountHost({ id: 2, url: null, label: 'Fallback' })
    ).toBe('—');

    expect(
      accountHost({ id: 3, url: 'not a url', label: 'Fallback' })
    ).toBe('Fallback');
  });

  it('maps IPTV statuses to UI tones', () => {
    expect(statusTone('ACTIVE')).toContain('emerald');
    expect(statusTone('DEAD')).toContain('red');
    expect(statusTone('EXPIRED')).toContain('amber');
    expect(statusTone('UNKNOWN')).toContain('zinc');
  });

  it('sends the bearer token and parses JSON responses', async () => {
    setToken('admin-token');

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ updated: 2 })
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await adminJson<{ updated: number }>(
      '/admin/music/media',
      { method: 'PUT', body: JSON.stringify({ ids: [1] }) }
    );

    expect(result).toEqual({ updated: 2 });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0];
    const headers = init.headers as Headers;

    expect(url).toBe('https://api.test/admin/music/media');
    expect(init.method).toBe('PUT');
    expect(init.cache).toBe('no-store');
    expect(headers.get('Authorization')).toBe('Bearer admin-token');
    expect(headers.get('Content-Type')).toBe('application/json');
  });

  it('throws the response text on API errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 403,
        text: async () => 'forbidden'
      })
    );

    await expect(adminJson('/admin/private')).rejects.toThrow(
      'forbidden'
    );
  });
});
