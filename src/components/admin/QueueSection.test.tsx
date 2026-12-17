import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setToken } from '@/lib/auth';
import QueueSection from './QueueSection';

function jsonResponse(data: unknown): Response {
  return {
    ok: true,
    status: 200,
    text: async () => JSON.stringify(data)
  } as Response;
}

function textResponse(text: string): Response {
  return {
    ok: true,
    status: 200,
    text: async () => text
  } as Response;
}

describe('QueueSection', () => {
  beforeEach(() => {
    localStorage.clear();
    setToken('admin-token');
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('loads the queue and runs quick actions', async () => {
    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);

        if (url.endsWith('/admin/queue')) {
          return jsonResponse({
            processing: ['movie.mp4'],
            waiting: ['next.mp4'],
            failed: ['broken.mp4']
          });
        }

        if (url.endsWith('/admin/scan') && init?.method === 'POST') {
          return textResponse('Scan started');
        }

        throw new Error(`Unexpected request: ${url}`);
      }
    );
    vi.stubGlobal('fetch', fetchMock);

    const { unmount } = render(<QueueSection />);

    expect(await screen.findByText('movie.mp4')).toBeInTheDocument();
    expect(screen.getByText('next.mp4')).toBeInTheDocument();
    expect(screen.getByText('broken.mp4')).toBeInTheDocument();
    expect(screen.getByText(/Retry failed \(1\)/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Scan media' }));

    await waitFor(() => {
      expect(screen.getByText('Scan started')).toBeInTheDocument();
    });
    expect(
      fetchMock.mock.calls.filter(([url]) =>
        String(url).endsWith('/admin/queue')
      ).length
    ).toBeGreaterThanOrEqual(2);

    unmount();
  });

  it('shows an error when the queue cannot be loaded', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new Error('Queue unavailable'))
    );

    render(<QueueSection />);

    expect(
      await screen.findByText('Queue unavailable')
    ).toBeInTheDocument();
  });
});
