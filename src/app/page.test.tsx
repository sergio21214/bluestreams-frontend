import { render, screen, waitFor } from '@testing-library/react';
import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  push: vi.fn()
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push })
}));

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: ReactNode;
  } & AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} {...props}>
      {children}
    </a>
  )
}));

vi.mock('@/components/layout/SiteShell', () => ({
  default: ({ children }: { children: ReactNode }) => (
    <div data-testid="site-shell">{children}</div>
  )
}));

vi.mock('@/components/layout/PageTopBar', () => ({
  default: ({ title }: { title: string }) => (
    <div data-testid="page-top-bar">{title}</div>
  )
}));

import Home from './page';

function jsonResponse(data: unknown): Response {
  return {
    ok: true,
    status: 200,
    json: async () => data
  } as Response;
}

describe('Home page', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('token', 'token');
    localStorage.setItem('profileId', '1');
    mocks.push.mockReset();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('renders featured hero, continue watching and media rows', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);

        if (url.endsWith('/media/home')) {
          return jsonResponse([
            {
              title: 'Featured',
              items: [
                {
                  id: 1,
                  title: 'Hero Movie',
                  overview: 'A featured movie overview.',
                  poster: 'https://img.test/hero.jpg'
                }
              ]
            },
            {
              title: 'More to watch',
              items: [
                {
                  id: 2,
                  title: 'Second Movie',
                  poster: 'https://img.test/second.jpg'
                }
              ]
            }
          ]);
        }

        if (url.endsWith('/history/continue')) {
          return jsonResponse([
            {
              mediaId: 5,
              title: 'Continue Movie',
              poster: 'https://img.test/continue.jpg',
              positionSeconds: 600
            }
          ]);
        }

        throw new Error(`Unexpected request: ${url}`);
      })
    );

    render(<Home />);

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Hero Movie' })
    ).toBeInTheDocument();
    expect(screen.getByText('A featured movie overview.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Play' })).toHaveAttribute(
      'href',
      '/watch/1'
    );
    expect(screen.getByRole('link', { name: 'More info' })).toHaveAttribute(
      'href',
      '/title/1'
    );
    expect(await screen.findByText('Continue Movie')).toBeInTheDocument();
    expect(screen.getByText('10 min watched')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Continue Movie/ })).toHaveAttribute(
      'href',
      '/watch/5'
    );
    expect(screen.getByText('More to watch')).toBeInTheDocument();
    expect(screen.getByText('Second Movie')).toBeInTheDocument();
  });

  it('renders the welcome panel when no rows are available', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);

        if (url.endsWith('/media/home')) {
          return jsonResponse([]);
        }

        if (url.endsWith('/history/continue')) {
          return jsonResponse([]);
        }

        throw new Error(`Unexpected request: ${url}`);
      })
    );

    render(<Home />);

    expect(
      await screen.findByText('Your library is ready')
    ).toBeInTheDocument();
    expect(screen.queryByText('Continue Watching')).not.toBeInTheDocument();
  });

  it('redirects when the session storage is missing', async () => {
    localStorage.clear();

    render(<Home />);

    await waitFor(() => {
      expect(mocks.push).toHaveBeenCalledWith('/login');
    });
  });
});
