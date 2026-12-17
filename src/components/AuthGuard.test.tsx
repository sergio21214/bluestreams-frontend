import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { clearSession, setProfile, setToken } from '@/lib/auth';

const mocks = vi.hoisted(() => ({
  pathname: '/',
  replace: vi.fn()
}));

vi.mock('next/navigation', () => ({
  usePathname: () => mocks.pathname,
  useRouter: () => ({ replace: mocks.replace })
}));

import AuthGuard from './AuthGuard';

function tokenWithRole(role: string): string {
  const encoded = btoa(JSON.stringify({ groups: [role] }))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  return `header.${encoded}.signature`;
}

describe('AuthGuard', () => {
  beforeEach(() => {
    localStorage.clear();
    mocks.replace.mockReset();
    mocks.pathname = '/';
  });

  it('allows public routes without a session', () => {
    mocks.pathname = '/login';

    render(<AuthGuard><div>Login content</div></AuthGuard>);

    expect(screen.getByText('Login content')).toBeInTheDocument();
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it('redirects authenticated-less users to login', async () => {
    render(<AuthGuard><div>Private</div></AuthGuard>);

    expect(screen.getByText('Loading BlueStreams...')).toBeInTheDocument();

    await waitFor(() => {
      expect(mocks.replace).toHaveBeenCalledWith('/login');
    });
    expect(screen.queryByText('Private')).not.toBeInTheDocument();
  });

  it('requires a profile before accessing content', async () => {
    setToken(tokenWithRole('USER'));

    render(<AuthGuard><div>Private</div></AuthGuard>);

    await waitFor(() => {
      expect(mocks.replace).toHaveBeenCalledWith('/profiles');
    });
  });

  it('rejects non-admin users on admin routes', async () => {
    mocks.pathname = '/admin';
    setToken(tokenWithRole('USER'));
    setProfile('5');

    render(<AuthGuard><div>Admin</div></AuthGuard>);

    await waitFor(() => {
      expect(mocks.replace).toHaveBeenCalledWith('/');
    });
  });

  it('allows admins with a profile on admin routes', async () => {
    mocks.pathname = '/admin';
    setToken(tokenWithRole('ADMIN'));
    setProfile('5');

    render(<AuthGuard><div>Admin content</div></AuthGuard>);

    expect(
      await screen.findByText('Admin content')
    ).toBeInTheDocument();
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it('updates the guarded view when the session changes', async () => {
    mocks.pathname = '/';
    const { rerender } = render(
      <AuthGuard><div>Private</div></AuthGuard>
    );

    await waitFor(() => {
      expect(mocks.replace).toHaveBeenCalledWith('/login');
    });

    clearSession();
    setToken(tokenWithRole('ADMIN'));
    setProfile('5');

    rerender(<AuthGuard><div>Private</div></AuthGuard>);

    expect(await screen.findByText('Private')).toBeInTheDocument();
  });
});
