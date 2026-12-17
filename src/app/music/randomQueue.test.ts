import { describe, expect, it } from 'vitest';

import type { MusicTrack } from '@/lib/types';
import { albumKey, buildRandomQueue } from './randomQueue';

function track(
  id: number,
  album: string,
  artist = 'Artist'
): MusicTrack {
  return {
    id,
    title: `Song ${id}`,
    album,
    artist
  };
}

describe('buildRandomQueue', () => {
  it('starts with the selected song and keeps every track', () => {
    const tracks = [
      track(1, 'Album A'),
      track(2, 'Album A'),
      track(3, 'Album B'),
      track(4, 'Album B'),
      track(5, 'Album C')
    ];

    const queue = buildRandomQueue(tracks, tracks[0]);

    expect(queue[0]).toBe(tracks[0]);
    expect(queue).toHaveLength(tracks.length);
    expect(new Set(queue.map((item) => item.id)).size).toBe(
      tracks.length
    );
  });

  it('starts the next song from another album when available', () => {
    const tracks = [
      track(1, 'Album A'),
      track(2, 'Album A'),
      track(3, 'Album B'),
      track(4, 'Album B'),
      track(5, 'Album C')
    ];

    for (let run = 0; run < 20; run += 1) {
      const queue = buildRandomQueue(tracks, tracks[0]);

      expect(albumKey(queue[0])).not.toBe(albumKey(queue[1]));
    }
  });

  it('handles a context with only one album', () => {
    const tracks = [
      track(1, 'Album A'),
      track(2, 'Album A')
    ];

    const queue = buildRandomQueue(tracks, tracks[0]);

    expect(queue).toHaveLength(2);
    expect(albumKey(queue[0])).toBe(albumKey(queue[1]));
  });
});
