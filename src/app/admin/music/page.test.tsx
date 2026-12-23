import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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

import AdminMusicPage from './page';

function jsonResponse(data: unknown): Response {
  return {
    ok: true,
    status: 200,
    json: async () => data
  } as Response;
}

describe('AdminMusicPage', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('token', 'admin-token');
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('renders download jobs across statuses and error details', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse([
          {
            id: 1,
            url: 'https://youtu.be/1',
            status: 'COMPLETED',
            title: 'Completed Song',
            artist: 'Artist A',
            album: 'Album A',
            trackNumber: 2,
            durationSeconds: 185,
            createdAt: '2026-01-01T12:00:00Z',
            thumbnailUrl: 'https://img.test/1.jpg'
          },
          {
            id: 2,
            url: 'https://youtu.be/2',
            status: 'FAILED',
            title: 'Failed Song',
            artist: null,
            errorMessage: 'Download exploded',
            createdAt: '2026-01-01T12:00:00Z'
          },
          {
            id: 3,
            url: 'https://youtu.be/3',
            status: 'UNKNOWN',
            title: null,
            artist: null,
            createdAt: '2026-01-01T12:00:00Z'
          }
        ])
      )
    );

    render(<AdminMusicPage />);

    expect(await screen.findByText('Completed Song')).toBeInTheDocument();
    expect(screen.getByText('Completed')).toBeInTheDocument();
    expect(screen.getByText('Failed')).toBeInTheDocument();
    expect(screen.getByText('UNKNOWN')).toBeInTheDocument();
    expect(screen.getAllByText('Unknown title').length).toBeGreaterThan(0);
    expect(screen.getByText('Track #2')).toBeInTheDocument();
    expect(screen.getByText('3:05')).toBeInTheDocument();
    expect(screen.getByText('Download exploded')).toBeInTheDocument();
    expect(screen.getByText('3 recent jobs')).toBeInTheDocument();
    expect(screen.getByText('Music Downloader')).toBeInTheDocument();
  });

  it('renders the empty state and validates the download form', async () => {
    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);

        if (url.endsWith('/music/download/jobs')) {
          return jsonResponse([]);
        }

        if (url.endsWith('/music/download') && init?.method === 'POST') {
          return jsonResponse({ jobs: [{ title: 'New Song' }] });
        }

        throw new Error(`Unexpected request: ${url}`);
      }
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminMusicPage />);

    expect(await screen.findByText('No downloads yet.')).toBeInTheDocument();

    const urlInput = screen.getByPlaceholderText(/Paste a YouTube/);
    const trackInput = screen.getByPlaceholderText('Track #');
    const downloadButton = screen.getByRole('button', { name: 'Download' });

    fireEvent.change(urlInput, {
      target: { value: 'https://youtu.be/abc' }
    });
    fireEvent.change(trackInput, { target: { value: '0' } });
    fireEvent.click(downloadButton);

    expect(
      screen.getByText('Track number must be a positive integer.')
    ).toBeInTheDocument();

    fireEvent.change(trackInput, { target: { value: '2' } });
    fireEvent.click(downloadButton);

    expect(
      await screen.findByText('Download queued: New Song')
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        'https://api.test/music/download',
        expect.objectContaining({ method: 'POST' })
      );
    });

    const postCall = fetchMock.mock.calls.find(
      ([url, init]) =>
        String(url).endsWith('/music/download') &&
        (init as RequestInit | undefined)?.method === 'POST'
    );
    expect(
      JSON.parse(String((postCall?.[1] as RequestInit).body))
    ).toEqual({
      url: 'https://youtu.be/abc',
      trackNumber: 2
    });
  });
});
