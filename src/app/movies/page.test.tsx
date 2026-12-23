import { render, screen } from '@testing-library/react';
import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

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

import MoviesPage from './page';

function jsonResponse(data: unknown): Response {
  return {
    ok: true,
    status: 200,
    json: async () => data
  } as Response;
}

describe('MoviesPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('renders the gradient header and movie cards', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse([
          {
            id: 1,
            title: 'Movie One',
            poster: 'https://img.test/one.jpg',
            year: 2024,
            genre: 'Action'
          }
        ])
      )
    );

    render(<MoviesPage />);

    expect(await screen.findByText('Movie One')).toBeInTheDocument();
    expect(screen.getByText('Movie night')).toBeInTheDocument();
    expect(screen.getByText('1 movie ready to watch.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '▶ Play' })).toHaveAttribute(
      'href',
      '/watch/1'
    );
  });

  it('shows an empty library state', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse([])));

    render(<MoviesPage />);

    expect(
      await screen.findByText('No movies in your library yet.')
    ).toBeInTheDocument();
  });

  it('shows an error state on failed requests', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 500 })
    );
    vi.spyOn(console, 'error').mockImplementation(() => {});

    render(<MoviesPage />);

    expect(
      await screen.findByText('Could not load your movies.')
    ).toBeInTheDocument();
  });
});
