import { fireEvent, render, screen } from '@testing-library/react';
import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  id: '42'
}));

vi.mock('next/navigation', () => ({
  useParams: () => ({ id: mocks.id })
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

import TitlePage from './page';

describe('TitlePage', () => {
  beforeEach(() => {
    mocks.id = '42';
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('renders a movie hero with play action', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);

        if (url.endsWith('/episodes')) {
          return {
            ok: true,
            status: 200,
            json: async () => []
          };
        }

        return {
          ok: true,
          status: 200,
          json: async () => ({
            id: 42,
            title: 'Test Movie',
            mediaType: 'movie',
            overview: 'A movie overview.',
            year: 2024,
            genre: 'Drama',
            poster: 'https://img.test/movie.jpg'
          })
        };
      })
    );

    render(<TitlePage />);

    expect(
      await screen.findByRole('heading', { name: 'Test Movie' })
    ).toBeInTheDocument();
    expect(screen.getByText('2024')).toBeInTheDocument();
    expect(screen.getByText('Drama')).toBeInTheDocument();
    expect(screen.getByText('A movie overview.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Play' })).toHaveAttribute(
      'href',
      '/watch/42'
    );

    fireEvent.click(
      screen.getByRole('button', { name: /Add to My List/ })
    );
  });

  it('renders series episodes with thumbnail fallback', async () => {
    mocks.id = '43';

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);

        if (url.endsWith('/episodes')) {
          return {
            ok: true,
            status: 200,
            json: async () => [
              {
                id: 44,
                seasonNumber: 1,
                episodeNumber: 1,
                title: 'Episode One',
                overview: 'An episode overview.',
                poster: 'N/A',
                thumbnailUrl: 'https://img.test/episode.jpg'
              }
            ]
          };
        }

        return {
          ok: true,
          status: 200,
          json: async () => ({
            id: 43,
            title: 'Episode Title',
            seriesTitle: 'My Series',
            mediaType: 'series',
            poster: 'N/A',
            thumbnailUrl: 'https://img.test/series.jpg'
          })
        };
      })
    );

    render(<TitlePage />);

    expect(
      await screen.findByRole('heading', { name: 'My Series' })
    ).toBeInTheDocument();
    expect(screen.getByText('Episode One')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Episode One/ })).toHaveAttribute(
      'href',
      '/watch/44'
    );
    expect(screen.queryByRole('link', { name: 'Play' })).not.toBeInTheDocument();
  });
});
