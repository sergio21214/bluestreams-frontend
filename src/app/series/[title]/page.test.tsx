import { fireEvent, render, screen } from '@testing-library/react';
import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  title: 'Test Show'
}));

vi.mock('next/navigation', () => ({
  useParams: () => ({ title: encodeURIComponent(mocks.title) })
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

import SeriesDetailPage from './page';

describe('SeriesDetailPage', () => {
  beforeEach(() => {
    mocks.title = 'Test Show';
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('loads seasons, episodes and switches season', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          title: 'Test Show',
          seasons: [
            {
              seasonNumber: 1,
              episodes: [
                {
                  id: 10,
                  episodeNumber: 1,
                  title: 'Pilot',
                  poster: 'https://img.test/e1.jpg',
                  overview: 'First episode'
                },
                {
                  id: 11,
                  episodeNumber: 2,
                  title: 'Second',
                  poster: 'https://img.test/e2.jpg'
                }
              ]
            },
            {
              seasonNumber: 2,
              episodes: [
                {
                  id: 20,
                  episodeNumber: 1,
                  title: 'Season Two',
                  poster: 'https://img.test/e3.jpg'
                }
              ]
            }
          ]
        })
      })
    );

    render(<SeriesDetailPage />);

    expect(
      await screen.findByRole('heading', { name: 'Test Show' })
    ).toBeInTheDocument();
    expect(screen.getByText('2 seasons')).toBeInTheDocument();
    expect(screen.getByText('3 episodes')).toBeInTheDocument();
    expect(screen.getByText('Pilot')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Pilot/ })).toHaveAttribute(
      'href',
      '/watch/10'
    );

    fireEvent.change(screen.getByRole('combobox'), {
      target: { value: '2' }
    });

    expect(screen.getByText('Season Two')).toBeInTheDocument();
    expect(screen.queryByText('Pilot')).not.toBeInTheDocument();
  });

  it('shows the empty season state when no episodes exist', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          title: 'Empty Show',
          seasons: [{ seasonNumber: 1, episodes: [] }]
        })
      })
    );

    render(<SeriesDetailPage />);

    expect(
      await screen.findByText('No episodes available for this season.')
    ).toBeInTheDocument();
  });
});
