import { render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getToken, setToken } from '@/lib/auth';

const mocks = vi.hoisted(() => ({
  pathname: '/'
}));

vi.mock('next/navigation', () => ({
  usePathname: () => mocks.pathname
}));

import SessionHeartbeat from './SessionHeartbeat';

describe('SessionHeartbeat', () => {
  beforeEach(() => {
    localStorage.clear();
    mocks.pathname = '/';
  });

  it('does nothing on public routes', async () => {
    mocks.pathname = '/login';
    setToken('token');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const { unmount } = render(<SessionHeartbeat />);

    await Promise.resolve();
    expect(fetchMock).not.toHaveBeenCalled();
    unmount();
  });

  it('does nothing without credentials', async () => {
    mocks.pathname = '/';
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const { unmount } = render(<SessionHeartbeat />);

    await Promise.resolve();
    expect(fetchMock).not.toHaveBeenCalled();
    unmount();
  });

  it('checks the session with the bearer token', async () => {
    mocks.pathname = '/';
    setToken('heartbeat-token');
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200
    });
    vi.stubGlobal('fetch', fetchMock);

    const { unmount } = render(<SessionHeartbeat />);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.test/auth/check');
    expect(init.credentials).toBe('include');
    expect(init.headers.Authorization).toBe(
      'Bearer heartbeat-token'
    );

    unmount();
  });

  it('clears the session when the server returns 401', async () => {
    mocks.pathname = '/';
    setToken('expired-token');
    const originalLocation = window.location;
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: {
        pathname: '/',
        href: 'http://localhost/'
      }
    });

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ status: 401 })
    );

    const { unmount } = render(<SessionHeartbeat />);

    await waitFor(() => {
      expect(getToken()).toBeNull();
    });
    expect(window.location.href).toBe('/login');

    Object.defineProperty(window, 'location', {
      configurable: true,
      value: originalLocation
    });
    unmount();
  });
});
