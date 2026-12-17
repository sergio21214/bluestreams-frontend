import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setToken } from '@/lib/auth';
import OverviewSection from './OverviewSection';

function jsonResponse(data: unknown): Response {
  return {
    ok: true,
    status: 200,
    text: async () => JSON.stringify(data)
  } as Response;
}

function textResponse(text: string): Response {
  return {
    ok: true,
    status: 200,
    text: async () => text
  } as Response;
}

describe('OverviewSection', () => {
  beforeEach(() => {
    localStorage.clear();
    setToken('admin-token');
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('renders overview data and retries failed queue items', async () => {
    let retryCalls = 0;
    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);

        if (url.endsWith('/admin/users')) {
          return jsonResponse([
            { id: 1, username: 'alice', email: 'alice@example.com', role: 'ADMIN' }
          ]);
        }

        if (url.endsWith('/admin/profiles')) {
          return jsonResponse([
            { id: 1, userId: 1, profileName: 'Main' }
          ]);
        }

        if (url.endsWith('/admin/queue')) {
          return jsonResponse({
            processing: ['a'],
            waiting: ['b', 'c'],
            failed: ['broken']
          });
        }

        if (url.endsWith('/admin/iptv/accounts/stats')) {
          return jsonResponse({
            total: 5,
            active: 3,
            dead: 1,
            unknown: 1,
            expired: 0
          });
        }

        if (url.endsWith('/admin/retry') && init?.method === 'POST') {
          retryCalls += 1;
          return textResponse('Retry started');
        }

        throw new Error(`Unexpected request: ${url}`);
      }
    );
    vi.stubGlobal('fetch', fetchMock);
    const onNavigate = vi.fn();

    render(<OverviewSection onNavigate={onNavigate} />);

    expect(await screen.findByText('alice')).toBeInTheDocument();
    expect(screen.getByText('Profiles')).toBeInTheDocument();
    expect(screen.getByText('IPTV accounts')).toBeInTheDocument();
    expect(screen.getByText('Retry failed (1)')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Retry failed (1)' })
    );

    await waitFor(() => {
      expect(screen.getByText('Retry started')).toBeInTheDocument();
    });
    expect(retryCalls).toBe(1);
    expect(
      fetchMock.mock.calls.filter(([url]) =>
        String(url).endsWith('/admin/queue')
      ).length
    ).toBeGreaterThanOrEqual(2);

    fireEvent.click(
      screen.getByRole('button', { name: 'Manage' })
    );
    expect(onNavigate).toHaveBeenCalledWith('users');
  });
});
