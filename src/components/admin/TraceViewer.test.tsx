import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setToken } from '@/lib/auth';
import TraceViewer from './TraceViewer';

function jsonResponse(data: unknown): Response {
  return {
    ok: true,
    status: 200,
    text: async () => JSON.stringify(data)
  } as Response;
}

const summary = {
  traceId: 'trace-abcdef1234567890',
  rootName: 'GET /music/home',
  service: 'bluestreams-backend',
  startTime: '2026-12-23T13:00:00Z',
  durationMs: 250,
  spanCount: 2,
  errorCount: 1,
  status: 'ERROR'
};

const detail = {
  traceId: summary.traceId,
  rootName: summary.rootName,
  service: summary.service,
  status: 'ERROR',
  startTime: summary.startTime,
  durationMs: 250,
  spanCount: 2,
  errorCount: 1,
  spans: [
    {
      spanId: 'span-root',
      parentSpanId: null,
      name: 'GET /music/home',
      service: 'bluestreams-backend',
      kind: 'SERVER',
      startTime: '2026-12-23T13:00:00Z',
      startOffsetMs: 0,
      durationMs: 250,
      status: 'OK',
      statusMessage: null,
      attributes: {
        'http.method': 'GET',
        authorization: '[redacted]'
      },
      events: []
    },
    {
      spanId: 'span-child',
      parentSpanId: 'span-root',
      name: 'music.library',
      service: 'bluestreams-backend',
      kind: 'INTERNAL',
      startTime: '2026-12-23T13:00:00.010Z',
      startOffsetMs: 10,
      durationMs: 80,
      status: 'ERROR',
      statusMessage: 'boom',
      attributes: {
        password: '[redacted]'
      },
      events: [
        {
          name: 'cache.miss',
          time: 1798030000000,
          attributes: {}
        }
      ]
    }
  ]
};

describe('TraceViewer', () => {
  beforeEach(() => {
    localStorage.clear();
    setToken('admin-token');
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('lists traces and renders the selected waterfall', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);

      if (url.endsWith('/admin/system/traces?limit=20')) {
        return jsonResponse([summary]);
      }

      if (url.endsWith(`/admin/system/traces/${summary.traceId}`)) {
        return jsonResponse(detail);
      }

      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<TraceViewer />);

    const traceButton = await screen.findByRole('button', {
      name: /GET \/music\/home/
    });

    expect(screen.getByText('Select a trace to inspect its span waterfall.')).toBeInTheDocument();
    expect(screen.getByText('250.0 ms')).toBeInTheDocument();
    expect(screen.getByText('2 spans')).toBeInTheDocument();
    expect(screen.getByText('1 errors')).toBeInTheDocument();

    fireEvent.click(traceButton);

    expect(await screen.findByText(/music\.library/)).toBeInTheDocument();
    expect(screen.getByText('boom')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'GET /music/home' })).toBeInTheDocument();

    fireEvent.click(
      screen.getAllByText('Attributes & events')[0]
    );
    expect(screen.getAllByText(/\[redacted\]/).length).toBeGreaterThan(0);
    expect(screen.getByText(/cache\.miss/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Refresh traces' }));

    await waitFor(() => {
      expect(
        fetchMock.mock.calls.filter(([url]) =>
          String(url).endsWith('/admin/system/traces?limit=20')
        ).length
      ).toBeGreaterThanOrEqual(2);
    });
  });

  it('shows empty, list error and detail error states', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse([]))
    );

    const { unmount } = render(<TraceViewer />);

    expect(
      await screen.findByText(
        'No traces recorded yet. Generate some traffic and refresh.'
      )
    ).toBeInTheDocument();
    unmount();

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        text: async () => 'traces unavailable'
      })
    );

    const listError = render(<TraceViewer />);

    expect(
      await screen.findByText('traces unavailable')
    ).toBeInTheDocument();
    listError.unmount();

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);

      if (url.endsWith('/admin/system/traces?limit=20')) {
        return jsonResponse([summary]);
      }

      throw new Error('detail failed');
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<TraceViewer />);

    fireEvent.click(
      await screen.findByRole('button', { name: /GET \/music\/home/ })
    );

    expect(
      await screen.findByText('detail failed')
    ).toBeInTheDocument();
  });
});
