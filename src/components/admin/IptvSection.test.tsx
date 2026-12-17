import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setToken } from '@/lib/auth';
import IptvSection from './IptvSection';

function jsonResponse(data: unknown): Response {
  return {
    ok: true,
    status: 200,
    text: async () => JSON.stringify(data)
  } as Response;
}

describe('IptvSection', () => {
  beforeEach(() => {
    localStorage.clear();
    setToken('admin-token');
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('loads accounts, filters them and imports a playlist', async () => {
    const accounts = [
      {
        id: 1,
        label: 'Provider One',
        url: 'http://provider1.example.com/get.php',
        status: 'ACTIVE',
        expiresAt: '2027-01-01T00:00:00'
      },
      {
        id: 2,
        label: 'Provider Two',
        url: 'http://provider2.example.com/list.m3u',
        status: 'DEAD'
      }
    ];
    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);

        if (url.endsWith('/admin/iptv/accounts/stats')) {
          return jsonResponse({
            total: 2,
            active: 1,
            dead: 1,
            unknown: 0,
            expired: 0
          });
        }

        if (
          url.endsWith('/admin/iptv/accounts/import') &&
          init?.method === 'POST'
        ) {
          return jsonResponse({ total: 2, inserted: 1, updated: 1 });
        }

        if (url.endsWith('/admin/iptv/accounts')) {
          return jsonResponse(accounts);
        }

        throw new Error(`Unexpected request: ${url}`);
      }
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<IptvSection />);

    expect(await screen.findByText('Provider One')).toBeInTheDocument();
    expect(screen.getByText('Provider Two')).toBeInTheDocument();

    fireEvent.change(
      screen.getByPlaceholderText('Search label or host...'),
      { target: { value: 'two' } }
    );

    expect(screen.queryByText('Provider One')).not.toBeInTheDocument();
    expect(screen.getByText('Provider Two')).toBeInTheDocument();

    expect(
      screen.getByRole('button', { name: 'Import playlist' })
    ).toBeDisabled();

    fireEvent.change(
      screen.getByPlaceholderText('Paste playlist content here...'),
      { target: { value: 'http://example.com/list.m3u' } }
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Import playlist' })
    );

    await waitFor(() => {
      expect(
        screen.getByText(
          'Playlist imported: 2 found, 1 new, 1 updated.'
        )
      ).toBeInTheDocument();
    });

    const importCall = fetchMock.mock.calls.find(
      ([url, init]) =>
        String(url).endsWith('/admin/iptv/accounts/import') &&
        (init as RequestInit | undefined)?.method === 'POST'
    );
    expect(importCall).toBeDefined();
  });
});
