import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getProfileId, getToken, setToken } from '@/lib/auth';

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  push: vi.fn(),
  role: 'USER'
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: mocks.replace,
    push: mocks.push
  })
}));

vi.mock('@/lib/useSession', () => ({
  useSession: () => ({ role: mocks.role })
}));

import ProfilesPage from './page';

describe('ProfilesPage', () => {
  beforeEach(() => {
    localStorage.clear();
    mocks.replace.mockReset();
    mocks.push.mockReset();
    mocks.role = 'USER';
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('redirects to login without a token', async () => {
    render(<ProfilesPage />);

    await waitFor(() => {
      expect(mocks.replace).toHaveBeenCalledWith('/login');
    });
  });

  it('loads profiles, selects one and logs out', async () => {
    setToken('profile-token');
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify([
          { id: 1, profileName: 'Alice' },
          { id: 2, profileName: 'Bob' }
        ])
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<ProfilesPage />);

    expect(
      await screen.findByText("Who's Watching?")
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.test/profiles',
      expect.objectContaining({
        headers: { Authorization: 'Bearer profile-token' }
      })
    );

    fireEvent.click(screen.getByText('Alice'));

    expect(getProfileId()).toBe('1');
    expect(mocks.push).toHaveBeenCalledWith('/');

    fireEvent.click(screen.getByRole('button', { name: 'Log out' }));

    expect(getToken()).toBeNull();
    expect(mocks.replace).toHaveBeenCalledWith('/login');
  });

  it('shows backend errors', async () => {
    setToken('profile-token');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        text: async () => 'failed'
      })
    );
    vi.spyOn(console, 'log').mockImplementation(() => {});

    render(<ProfilesPage />);

    expect(
      await screen.findByText('Backend returned 500')
    ).toBeInTheDocument();
  });

  it('shows the admin link for admin users', async () => {
    mocks.role = 'ADMIN';
    setToken('profile-token');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        text: async () => '[]'
      })
    );
    vi.spyOn(console, 'log').mockImplementation(() => {});

    render(<ProfilesPage />);

    expect(
      await screen.findByRole('link', { name: 'Admin' })
    ).toHaveAttribute('href', '/admin');
  });
});
