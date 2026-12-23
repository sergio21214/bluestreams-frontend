import { fireEvent, render, screen } from '@testing-library/react';
import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  query: 'matrix',
  push: vi.fn()
}));

vi.mock('next/navigation', () => ({
  useSearchParams: () => ({
    get: (key: string) => (key === 'q' ? mocks.query : null)
  }),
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

import SearchContent from './searchContent';

describe('SearchContent', () => {
  beforeEach(() => {
    mocks.query = 'matrix';
    mocks.push.mockReset();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('shows search results and submits a new query', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => [
        {
          id: 1,
          title: 'The Matrix',
          poster: 'https://img.test/matrix.jpg',
          year: 1999,
          genre: 'Sci-Fi'
        }
      ]
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<SearchContent />);

    expect(
      await screen.findByRole('heading', { name: 'Results for "matrix"' })
    ).toBeInTheDocument();
    expect(screen.getByText('The Matrix')).toBeInTheDocument();
    expect(screen.getByText('1 result')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.test/media/search?q=matrix'
    );

    const input = screen.getByPlaceholderText(
      'Search movies, shows and more...'
    );
    fireEvent.change(input, { target: { value: 'alien' } });
    fireEvent.submit(input.closest('form')!);

    expect(mocks.push).toHaveBeenCalledWith('/search?q=alien');

    fireEvent.change(input, { target: { value: '   ' } });
    fireEvent.submit(input.closest('form')!);

    expect(mocks.push).toHaveBeenCalledWith('/search');
  });

  it('shows discovery cards without a query', async () => {
    mocks.query = '';
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    render(<SearchContent />);

    expect(screen.getByText('Search your library')).toBeInTheDocument();
    expect(screen.getByText('Movies')).toBeInTheDocument();
    expect(screen.getByText('TV Shows')).toBeInTheDocument();
    expect(screen.getByText('Live TV')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows empty and error states', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => []
      })
    );

    const { unmount } = render(<SearchContent />);

    expect(await screen.findByText('Nothing found')).toBeInTheDocument();

    unmount();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 500 })
    );

    render(<SearchContent />);

    expect(
      await screen.findByText('Search is unavailable right now.')
    ).toBeInTheDocument();
  });
});
