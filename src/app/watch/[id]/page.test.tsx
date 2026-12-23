import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  back: vi.fn()
}));

vi.mock('next/navigation', () => ({
  useParams: () => ({ id: '1' }),
  useRouter: () => ({ back: mocks.back })
}));

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: () => false
  }
}));

vi.mock('@capacitor/status-bar', () => ({
  StatusBar: {
    hide: vi.fn(),
    show: vi.fn(),
    setStyle: vi.fn()
  },
  Style: {
    Dark: 'DARK'
  }
}));

vi.mock('shaka-player/dist/shaka-player.ui.js', () => {
  class Player {
    attach = vi.fn().mockResolvedValue(undefined);
    load = vi.fn().mockResolvedValue(undefined);
    addTextTrackAsync = vi.fn().mockResolvedValue(undefined);
    destroy = vi.fn();
  }

  (Player as unknown as { isBrowserSupported: () => boolean }).isBrowserSupported =
    () => true;

  function Overlay() {
    return {
      configure: vi.fn(),
      destroy: vi.fn()
    };
  }

  return {
    default: {
      polyfill: {
        installAll: vi.fn()
      },
      Player,
      ui: {
        Overlay
      }
    }
  };
});

vi.mock('shaka-player/dist/controls.css', () => ({}));

import WatchPage from './page';

describe('WatchPage', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('profileId', '1');
    mocks.back.mockReset();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  });

  it('renders the player and media details, then navigates back', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);

        if (url.endsWith('/media/1')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              id: 1,
              title: 'Watch Movie',
              name: 'Watch Movie',
              description: 'A watch description.',
              type: 'movie',
              manifestUrl: 'https://media.test/manifest.mpd',
              folderName: 'folder'
            })
          };
        }

        if (url.endsWith('/history/resume/1')) {
          return {
            ok: false,
            status: 404,
            text: async () => ''
          };
        }

        if (url.endsWith('/subtitles/folder/list')) {
          return {
            ok: true,
            status: 200,
            json: async () => []
          };
        }

        if (url.endsWith('/history') && init?.method === 'POST') {
          return { ok: true, status: 200 };
        }

        throw new Error(`Unexpected request: ${url}`);
      })
    );

    render(<WatchPage />);

    expect(await screen.findByText('A watch description.')).toBeInTheDocument();
    expect(screen.getAllByText('Watch Movie').length).toBeGreaterThan(0);
    expect(screen.getByText('Now playing')).toBeInTheDocument();
    expect(document.querySelector('video')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('A watch description.')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Go back' }));
    expect(mocks.back).toHaveBeenCalledTimes(1);
  });
});
