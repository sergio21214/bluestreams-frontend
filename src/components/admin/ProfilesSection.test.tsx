import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setToken } from '@/lib/auth';
import ProfilesSection from './ProfilesSection';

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

describe('ProfilesSection', () => {
  beforeEach(() => {
    localStorage.clear();
    setToken('admin-token');
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('loads, searches and deletes profiles', async () => {
    let profiles = [
      {
        id: 1,
        userId: 1,
        profileName: 'Alice',
        isKidsProfile: true
      },
      {
        id: 2,
        userId: 2,
        profileName: 'Bob',
        isKidsProfile: false
      }
    ];
    const users = [
      { id: 1, username: 'alice' },
      { id: 2, username: 'bob' }
    ];

    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);

        if (url.endsWith('/admin/profiles') && !init?.method) {
          return jsonResponse(profiles);
        }

        if (url.endsWith('/admin/users')) {
          return jsonResponse(users);
        }

        if (
          url.endsWith('/admin/profiles/1') &&
          init?.method === 'DELETE'
        ) {
          profiles = profiles.filter((profile) => profile.id !== 1);
          return textResponse('deleted');
        }

        throw new Error(`Unexpected request: ${url}`);
      }
    );
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    render(<ProfilesSection />);

    expect(await screen.findByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('alice')).toBeInTheDocument();
    expect(screen.getByText('Kids')).toBeInTheDocument();
    expect(screen.getByText('Standard')).toBeInTheDocument();
    expect(screen.getByText(/2 profiles/)).toBeInTheDocument();

    fireEvent.change(
      screen.getByPlaceholderText('Search profiles...'),
      { target: { value: 'bob' } }
    );

    expect(screen.queryByText('Alice')).not.toBeInTheDocument();
    expect(screen.getByText('Bob')).toBeInTheDocument();

    fireEvent.change(
      screen.getByPlaceholderText('Search profiles...'),
      { target: { value: '' } }
    );
    fireEvent.click(screen.getAllByRole('button', { name: 'Delete' })[0]);

    await waitFor(() => {
      expect(
        screen.getByText('Profile "Alice" deleted.')
      ).toBeInTheDocument();
    });
    expect(screen.queryByText('Alice')).not.toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some(
        ([url, init]) =>
          String(url).endsWith('/admin/profiles/1') &&
          (init as RequestInit | undefined)?.method === 'DELETE'
      )
    ).toBe(true);
  });

  it('does not delete when confirmation is cancelled', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);

      if (url.endsWith('/admin/profiles')) {
        return jsonResponse([
          { id: 1, userId: 1, profileName: 'Alice' }
        ]);
      }

      if (url.endsWith('/admin/users')) {
        return jsonResponse([{ id: 1, username: 'alice' }]);
      }

      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(window, 'confirm').mockReturnValue(false);

    render(<ProfilesSection />);

    fireEvent.click(
      await screen.findByRole('button', { name: 'Delete' })
    );

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(screen.getByText('Alice')).toBeInTheDocument();
  });

  it('shows load errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new Error('Network down'))
    );

    render(<ProfilesSection />);

    expect(
      await screen.findByText('Network down')
    ).toBeInTheDocument();
  });
});
