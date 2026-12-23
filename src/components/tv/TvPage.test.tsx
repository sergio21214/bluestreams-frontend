import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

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

vi.mock('@/components/tv/HlsPlayer', () => ({
  default: ({ title, src }: { title?: string; src: string | null }) => (
    <div data-testid="hls-player">
      {title}
      {src ? `:${src}` : ''}
    </div>
  )
}));

vi.mock('@/components/tv/LegacyChannels', () => ({
  default: ({
    onPlay
  }: {
    onPlay: (
      src: string,
      isHls: boolean,
      title: string,
      subtitle?: string
    ) => void;
  }) => (
    <button
      type="button"
      onClick={() =>
        onPlay('https://stream.test/live.m3u8', true, 'Channel One', 'News')
      }
    >
      Play channel
    </button>
  )
}));

vi.mock('@/components/tv/XtreamBrowser', () => ({
  default: ({ tab }: { tab: string }) => (
    <div data-testid="xtream-browser">{tab}</div>
  )
}));

import TvPage from './TvPage';

function jsonResponse(data: unknown): Response {
  return {
    ok: true,
    status: 200,
    json: async () => data
  } as Response;
}

describe('TvPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('loads providers, opens a channel and returns to providers', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);

        if (url.endsWith('/iptv/accounts/active')) {
          return jsonResponse([
            {
              id: 1,
              label: 'Provider One',
              type: 'M3U',
              url: 'https://provider.example.com/list.m3u'
            }
          ]);
        }

        if (url.endsWith('/iptv/providers')) {
          return jsonResponse([]);
        }

        throw new Error(`Unexpected request: ${url}`);
      })
    );

    render(<TvPage />);

    expect(
      await screen.findByText('Choose a provider')
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Provider One/ }));

    expect(screen.getByText(/Live TV playlist/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Play channel' }));

    expect(screen.getByTestId('hls-player')).toHaveTextContent(
      'Channel One:https://stream.test/live.m3u8'
    );

    fireEvent.click(
      screen.getByRole('button', { name: 'Back to providers' })
    );

    expect(
      await screen.findByText('Choose a provider')
    ).toBeInTheDocument();
  });

  it('shows Xtream tabs and switches between media types', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);

        if (url.endsWith('/iptv/accounts/active')) {
          return jsonResponse([
            {
              id: 2,
              label: 'Xtream Label',
              type: 'XTREAM',
              url: 'https://example.com/get.php?username=u&password=p'
            }
          ]);
        }

        if (url.endsWith('/iptv/providers')) {
          return jsonResponse([]);
        }

        throw new Error(`Unexpected request: ${url}`);
      })
    );

    render(<TvPage />);

    fireEvent.click(
      await screen.findByRole('button', { name: /Xtream Label/ })
    );

    expect(screen.getByTestId('xtream-browser')).toHaveTextContent('live');

    fireEvent.click(screen.getByRole('button', { name: 'Series' }));

    expect(screen.getByTestId('xtream-browser')).toHaveTextContent('series');

    fireEvent.click(screen.getByRole('button', { name: 'Movies' }));

    expect(screen.getByTestId('xtream-browser')).toHaveTextContent('movies');
  });

  it('shows empty and error states', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);

      if (url.endsWith('/iptv/accounts/active')) {
        return jsonResponse([]);
      }

      if (url.endsWith('/iptv/providers')) {
        return jsonResponse([]);
      }

      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    const { unmount } = render(<TvPage />);

    expect(
      await screen.findByText(
        'No active IPTV accounts. Add one from the admin panel.'
      )
    ).toBeInTheDocument();

    unmount();

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 500 })
    );
    vi.spyOn(console, 'error').mockImplementation(() => {});

    render(<TvPage />);

    expect(
      await screen.findByText(
        'Could not load your active IPTV accounts.'
      )
    ).toBeInTheDocument();
  });
});
