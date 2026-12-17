import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { MusicTrack } from '@/lib/types';

const mocks = vi.hoisted(() => ({
  useAudioPlayer: vi.fn()
}));

vi.mock('@/app/context/AudioPlayerContext', () => ({
  useAudioPlayer: mocks.useAudioPlayer
}));

import TrackList from './TrackList';

const tracks: MusicTrack[] = [
  {
    id: 1,
    title: 'First',
    artist: 'Artist A',
    album: 'Album A',
    poster: 'https://img.test/one.jpg',
    durationMs: 65_000,
    playCount: 3
  },
  {
    id: 2,
    title: 'Second',
    artist: null,
    album: null,
    durationMs: null
  }
];

describe('TrackList', () => {
  const playTrack = vi.fn();

  beforeEach(() => {
    playTrack.mockReset();
    mocks.useAudioPlayer.mockReturnValue({
      currentTrack: null,
      playTrack
    });
  });

  it('shows the empty state when there are no tracks', () => {
    render(<TrackList tracks={[]} emptyText="No songs" />);

    expect(screen.getByText('No songs')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('renders headers and plays all tracks', () => {
    render(
      <TrackList
        tracks={tracks}
        title="Playlist"
        subtitle="2 tracks"
        showHeader
        showPlayCount
      />
    );

    expect(screen.getByText('Playlist')).toBeInTheDocument();
    expect(screen.getByText('2 tracks')).toBeInTheDocument();
    expect(screen.getByText('3 plays')).toBeInTheDocument();
    expect(screen.getByText('1:05')).toBeInTheDocument();
    expect(screen.getByText('Unknown artist')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '▶ Play all' }));
    expect(playTrack).toHaveBeenCalledWith(tracks[0], tracks);
  });

  it('plays the clicked track and hides the album column when requested', () => {
    mocks.useAudioPlayer.mockReturnValue({
      currentTrack: tracks[0],
      playTrack
    });

    render(
      <TrackList
        tracks={tracks}
        showAlbum={false}
        showHeader
      />
    );

    expect(screen.queryByText('Album A')).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('Second'));
    expect(playTrack).toHaveBeenCalledWith(tracks[1], tracks);
  });
});
