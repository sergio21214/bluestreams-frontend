import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setToken } from '@/lib/auth';
import UsersSection from './UsersSection';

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

describe('UsersSection', () => {
  beforeEach(() => {
    localStorage.clear();
    setToken('admin-token');
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('loads users, filters them and navigates to profiles', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);

      if (url.endsWith('/admin/users')) {
        return jsonResponse([
          {
            id: 1,
            username: 'alice',
            email: 'alice@example.com',
            role: 'ADMIN',
            enabled: true
          },
          {
            id: 2,
            username: 'bob',
            email: null,
            role: 'USER',
            enabled: false
          }
        ]);
      }

      if (url.endsWith('/admin/profiles')) {
        return jsonResponse([
          { id: 10, userId: 1, profileName: 'Main' },
          { id: 11, userId: 1, profileName: 'Kids', isKidsProfile: true }
        ]);
      }

      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);
    const onNavigate = vi.fn();

    render(<UsersSection onNavigate={onNavigate} />);

    expect(await screen.findByText('alice')).toBeInTheDocument();
    expect(screen.getByText('ADMIN')).toBeInTheDocument();
    expect(screen.getByText('Disabled')).toBeInTheDocument();
    expect(screen.getByText(/2 accounts/)).toBeInTheDocument();

    fireEvent.change(
      screen.getByPlaceholderText('Search users...'),
      { target: { value: 'bob' } }
    );

    expect(screen.queryByText('alice')).not.toBeInTheDocument();
    expect(screen.getByText('bob')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Profiles' }));
    expect(onNavigate).toHaveBeenCalledWith('profiles');
  });

  it('validates and creates a user, then reloads the list', async () => {
    let users = [{ id: 1, username: 'alice', role: 'ADMIN' }];
    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);

        if (url.endsWith('/admin/users') && init?.method === 'POST') {
          users = [
            ...users,
            { id: 2, username: 'newuser', role: 'USER' }
          ];
          return jsonResponse({ id: 2, username: 'newuser' });
        }

        if (url.endsWith('/admin/users')) {
          return jsonResponse(users);
        }

        if (url.endsWith('/admin/profiles')) {
          return jsonResponse([
            { id: 10, userId: 1, profileName: 'Main' }
          ]);
        }

        throw new Error(`Unexpected request: ${url}`);
      }
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<UsersSection onNavigate={vi.fn()} />);

    await screen.findByText('alice');

    fireEvent.click(screen.getByRole('button', { name: 'Create user' }));
    expect(
      screen.getByText('Username and password are required.')
    ).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('jdoe'), {
      target: { value: 'newuser' }
    });
    fireEvent.change(screen.getByPlaceholderText('jdoe@example.com'), {
      target: { value: 'new@example.com' }
    });
    fireEvent.change(screen.getByPlaceholderText('••••••••'), {
      target: { value: 'secret' }
    });

    fireEvent.click(screen.getByRole('button', { name: 'Create user' }));

    await waitFor(() => {
      expect(
        screen.getByText(/User created\./)
      ).toBeInTheDocument();
    });
    expect(await screen.findByText('newuser')).toBeInTheDocument();

    const postCall = fetchMock.mock.calls.find(
      ([url, init]) =>
        String(url).endsWith('/admin/users') &&
        (init as RequestInit | undefined)?.method === 'POST'
    );
    expect(postCall).toBeDefined();
    expect(
      JSON.parse(String((postCall?.[1] as RequestInit).body))
    ).toMatchObject({
      username: 'newuser',
      email: 'new@example.com',
      password: 'secret',
      role: 'USER'
    });
  });

  it('deletes a confirmed user', async () => {
    let users = [{ id: 1, username: 'alice', role: 'ADMIN' }];
    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);

        if (url.endsWith('/admin/users/1') && init?.method === 'DELETE') {
          users = [];
          return textResponse('deleted');
        }

        if (url.endsWith('/admin/users')) {
          return jsonResponse(users);
        }

        if (url.endsWith('/admin/profiles')) {
          return jsonResponse([]);
        }

        throw new Error(`Unexpected request: ${url}`);
      }
    );
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    render(<UsersSection onNavigate={vi.fn()} />);

    fireEvent.click(
      await screen.findByRole('button', { name: 'Delete' })
    );

    await waitFor(() => {
      expect(
        screen.getByText('User "alice" deleted.')
      ).toBeInTheDocument();
    });
    expect(await screen.findByText('No users found')).toBeInTheDocument();
  });
});
