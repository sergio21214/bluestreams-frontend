import { render, screen, waitFor } from '@testing-library/react';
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

import SeriesPage from './page';

describe('SeriesPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('loads and deduplicates series cards', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => [
        { seriesTitle: 'Show A', poster: 'https://img.test/a.jpg' },
        { seriesTitle: 'Show A', poster: 'https://img.test/a2.jpg' },
        { seriesTitle: null, poster: 'https://img.test/none.jpg' },
        { seriesTitle: 'Show B', poster: 'https://img.test/b.jpg' }
      ]
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<SeriesPage />);

    expect(await screen.findByText('Show A')).toBeInTheDocument();
    expect(screen.getByText('Show B')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Show A' })).toHaveAttribute(
      'src',
      'https://img.test/a2.jpg'
    );
    expect(
      screen.getByRole('link', { name: /Show B/ })
    ).toHaveAttribute('href', '/series/Show%20B');
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.test/media/series'
    );
  });

  it('logs fetch failures', async () => {
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new Error('offline'))
    );

    render(<SeriesPage />);

    await waitFor(() => {
      expect(consoleError).toHaveBeenCalled();
    });
    expect(screen.getByText('TV Shows')).toBeInTheDocument();
  });
});
