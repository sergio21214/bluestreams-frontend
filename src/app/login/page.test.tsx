import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  push: vi.fn()
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push })
}));

import { getToken } from '@/lib/auth';
import LoginPage from './page';

describe('LoginPage', () => {
  beforeEach(() => {
    localStorage.clear();
    mocks.push.mockReset();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('logs in with Enter from either field and redirects', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ token: 'jwt-token' })
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<LoginPage />);

    fireEvent.change(screen.getByPlaceholderText('Username'), {
      target: { value: 'alice' }
    });
    fireEvent.change(screen.getByPlaceholderText('Password'), {
      target: { value: 'secret' }
    });

    fireEvent.keyDown(screen.getByPlaceholderText('Username'), {
      key: 'Enter'
    });

    await waitFor(() => {
      expect(mocks.push).toHaveBeenCalledWith('/profiles');
    });
    expect(getToken()).toBe('jwt-token');

    fireEvent.keyDown(screen.getByPlaceholderText('Password'), {
      key: 'Enter'
    });

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
  });

  it('shows an error for invalid credentials', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 401 })
    );

    render(<LoginPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Login' }));

    expect(
      await screen.findByText('Invalid username or password')
    ).toBeInTheDocument();
  });

  it('shows an error when the request fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new Error('Offline'))
    );

    render(<LoginPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Login' }));

    expect(
      await screen.findByText('Unable to login')
    ).toBeInTheDocument();
  });
});
