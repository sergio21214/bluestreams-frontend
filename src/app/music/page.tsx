'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';

import { useAudioPlayer } from '@/app/context/AudioPlayerContext';
import MusicCard from '@/components/music/MusicCard';
import MusicShell from '@/components/music/MusicShell';
import TrackList from '@/components/music/TrackList';
import { getProfileId, getToken } from '@/lib/auth';
import type {
  MusicAlbum,
  MusicArtist,
  MusicHome,
  MusicLibrary,
  MusicTrack
} from '@/lib/types';

function normalizeTrack(track: MusicTrack): MusicTrack {
  return {
    ...track,
    id: Number(track.id ?? track.mediaId)
  };
}


function albumKey(track: MusicTrack): string {
  const album = track.album?.trim();

  if (!album) {
    return `track:${track.id}`;
  }

  const artist = track.artist?.trim() ?? '';

  return `${artist}\u0000${album}`;
}

function shuffleInPlace<T>(items: T[]): T[] {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(
      Math.random() * (index + 1)
    );

    [items[index], items[randomIndex]] = [
      items[randomIndex],
      items[index]
    ];
  }

  return items;
}

function buildRandomQueue(
  tracks: MusicTrack[],
  first: MusicTrack
): MusicTrack[] {
  const groups = new Map<string, MusicTrack[]>();
  let remaining = tracks.length;

  for (const track of tracks) {
    if (track.id === first.id) {
      remaining -= 1;
      continue;
    }

    const key = albumKey(track);
    const group = groups.get(key);

    if (group) {
      group.push(track);
    } else {
      groups.set(key, [track]);
    }
  }

  const groupList = Array.from(groups.entries()).map(
    ([key, groupTracks]) => {
      shuffleInPlace(groupTracks);
      return {
        key,
        tracks: groupTracks
      };
    }
  );

  const queue: MusicTrack[] = [first];
  let lastKey = albumKey(first);

  while (remaining > 0) {
    let totalWeight = 0;
    let fallbackIndex = -1;

    for (
      let index = 0;
      index < groupList.length;
      index += 1
    ) {
      const group = groupList[index];

      if (group.tracks.length === 0) {
        continue;
      }

      if (fallbackIndex === -1) {
        fallbackIndex = index;
      }

      if (group.key !== lastKey) {
        totalWeight += group.tracks.length;
      }
    }

    let selectedIndex = -1;

    if (totalWeight > 0) {
      let target = Math.random() * totalWeight;

      for (
        let index = 0;
        index < groupList.length;
        index += 1
      ) {
        const group = groupList[index];

        if (
          group.tracks.length === 0 ||
          group.key === lastKey
        ) {
          continue;
        }

        target -= group.tracks.length;

        if (target <= 0) {
          selectedIndex = index;
          break;
        }
      }
    }

    if (selectedIndex === -1) {
      selectedIndex = fallbackIndex;
    }

    if (selectedIndex === -1) {
      break;
    }

    const group = groupList[selectedIndex];
    const trackIndex = Math.floor(
      Math.random() * group.tracks.length
    );
    const [nextTrack] = group.tracks.splice(trackIndex, 1);

    queue.push(nextTrack);
    lastKey = group.key;
    remaining -= 1;
  }

  return queue;
}

function artistArtwork(artist: MusicArtist): string | null {
  return (
    artist.albums[0]?.artwork ??
    artist.albums[0]?.tracks[0]?.poster ??
    null
  );
}

function albumArtwork(album: MusicAlbum): string | null {
  return album.artwork ?? album.tracks[0]?.poster ?? null;
}

function getAuthHeaders(): Record<string, string> | null {
  const token = getToken();
  const profileId = getProfileId();

  if (!token || !profileId) {
    return null;
  }

  return {
    Authorization: `Bearer ${token}`,
    'X-Profile-Id': profileId
  };
}

const QUICK_LINKS = [
  {
    href: '/music/recent',
    title: 'Recently Played',
    caption: 'Pick up where you left off',
    gradient: 'from-blue-600/80 to-blue-900/40',
    icon: 'M12 8v5l3 2M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9z'
  },
  {
    href: '/music/repeat',
    title: 'On Repeat',
    caption: 'Your repeat favourites',
    gradient: 'from-cyan-600/80 to-blue-900/40',
    icon: 'M17 2l4 4-4 4M3 11V9a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v2a4 4 0 0 1-4 4H3'
  },
  {
    href: '/music/top',
    title: 'Most Played',
    caption: 'Your all-time top songs',
    gradient: 'from-indigo-600/80 to-blue-900/40',
    icon: 'M12 3l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.8 6.2 20.9l1.1-6.5L2.6 9.8l6.5-.9L12 3z'
  }
];

export default function MusicPage() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL;

  const { playTrack, currentTrack, showPlayer } = useAudioPlayer();

  const [home, setHome] = useState<MusicHome | null>(null);
  const [library, setLibrary] = useState<MusicLibrary | null>(null);
  const [genres, setGenres] = useState<string[]>([]);

  const [selectedGenre, setSelectedGenre] = useState('');
  const [filter, setFilter] = useState('');

  const [selectedArtist, setSelectedArtist] =
    useState<MusicArtist | null>(null);
  const [selectedAlbum, setSelectedAlbum] =
    useState<MusicAlbum | null>(null);

  const [loadingLibrary, setLoadingLibrary] = useState(true);
  const [libraryError, setLibraryError] = useState('');

  useEffect(() => {
    const headers = getAuthHeaders();

    if (!headers) {
      return;
    }

    fetch(`${API_URL}/music/home`, { headers })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        return response.json();
      })
      .then((data: MusicHome) => {
        setHome({
          ...data,
          continuePlaying: data.continuePlaying
            ? normalizeTrack(data.continuePlaying)
            : null,
          onRepeat: (data.onRepeat ?? []).map(normalizeTrack),
          mostPlayed: (data.mostPlayed ?? []).map(normalizeTrack)
        });
      })
      .catch((error) => {
        console.error('Failed to load music home:', error);
      });
  }, [API_URL]);

  useEffect(() => {
    const headers = getAuthHeaders();

    if (!headers) {
      return;
    }

    fetch(`${API_URL}/media/music/genres`, { headers })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        return response.json();
      })
      .then((data: string[]) => setGenres(data))
      .catch((error) => {
        console.error('Failed to load music genres:', error);
      });
  }, [API_URL]);

  useEffect(() => {
    const headers = getAuthHeaders();

    if (!headers) {
      return;
    }

    setLoadingLibrary(true);
    setLibraryError('');

    const params = new URLSearchParams();

    if (selectedGenre) {
      params.set('genre', selectedGenre);
    }

    const url =
      `${API_URL}/music/library` +
      (params.toString() ? `?${params.toString()}` : '');

    fetch(url, { headers })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        return response.json();
      })
      .then((data: MusicLibrary) => {
        setLibrary(data);

        const firstArtist = data.artists?.[0] ?? null;

        setSelectedArtist(firstArtist);
        setSelectedAlbum(firstArtist?.albums?.[0] ?? null);
      })
      .catch((error) => {
        console.error('Failed to load music library:', error);
        setLibraryError('Could not load your music library.');
      })
      .finally(() => setLoadingLibrary(false));
  }, [API_URL, selectedGenre]);

  const allTracks = useMemo(() => {
    if (!library) {
      return [];
    }

    const tracks = new Map<number, MusicTrack>();

    library.artists.forEach((artist) => {
      artist.albums.forEach((album) => {
        album.tracks.forEach((track) => {
          tracks.set(track.id, track);
        });
      });
    });

    return Array.from(tracks.values());
  }, [library]);

  const randomPool = useMemo(() => {
    if (!library) {
      return [];
    }

    const term = filter.trim().toLowerCase();

    const sourceArtists = term
      ? library.artists.filter(
          (artist) =>
            artist.name.toLowerCase().includes(term) ||
            artist.albums.some((album) =>
              album.name.toLowerCase().includes(term)
            )
        )
      : library.artists;

    const tracks = new Map<number, MusicTrack>();

    sourceArtists.forEach((artist) => {
      artist.albums.forEach((album) => {
        album.tracks.forEach((track) => {
          tracks.set(track.id, track);
        });
      });
    });

    return Array.from(tracks.values());
  }, [library, filter]);

  const jumpBackIn = useMemo(() => {
    const tracks = new Map<number, MusicTrack>();

    [...(home?.onRepeat ?? []), ...(home?.mostPlayed ?? [])].forEach(
      (track) => {
        tracks.set(track.id, track);
      }
    );

    return Array.from(tracks.values()).slice(0, 12);
  }, [home]);

  const artists = library?.artists ?? [];

  const filteredArtists = artists.filter((artist) => {
    const term = filter.trim().toLowerCase();

    if (!term) {
      return true;
    }

    return (
      artist.name.toLowerCase().includes(term) ||
      artist.albums.some((album) =>
        album.name.toLowerCase().includes(term)
      )
    );
  });

  const continuePlaying = home?.continuePlaying ?? null;

  function playLibrary() {
    if (allTracks.length > 0) {
      playTrack(allTracks[0], allTracks);
    }
  }

  function playRandomSong() {
    if (randomPool.length === 0) {
      return;
    }

    const candidates =
      randomPool.length > 1
        ? randomPool.filter(
            (track) => track.id !== currentTrack?.id
          )
        : randomPool;

    const pool = candidates.length > 0 ? candidates : randomPool;
    const track =
      pool[Math.floor(Math.random() * pool.length)];
    const queue = buildRandomQueue(randomPool, track);

    playTrack(track, queue);
  }

  function selectArtist(artist: MusicArtist) {
    setSelectedArtist(artist);
    setSelectedAlbum(artist.albums?.[0] ?? null);
  }

  return (
    <MusicShell>

      {/* TOP BAR */}

      <div
        className="
          sticky
          top-0
          z-20
          flex
          items-center
          justify-between
          gap-4
          border-b
          border-white/5
          bg-[#050b18]/85
          px-4
          py-3
          backdrop-blur-xl
          sm:px-6
          lg:px-10
        "
      >

        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-blue-400/80">
            Your Library
          </p>
          <h1 className="text-lg font-bold sm:text-xl">
            Music
          </h1>
        </div>

        <div className="relative w-full max-w-sm">

          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            className="
              pointer-events-none
              absolute
              left-3
              top-1/2
              h-4
              w-4
              -translate-y-1/2
              text-zinc-500
            "
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M21 21l-4.35-4.35" />
          </svg>

          <input
            type="text"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            placeholder="Search artists or albums..."
            className="
              w-full
              rounded-full
              border
              border-white/10
              bg-white/5
              py-2.5
              pl-9
              pr-4
              text-sm
              text-white
              outline-none
              transition
              placeholder:text-zinc-500
              focus:border-blue-500/60
              focus:bg-white/[0.07]
            "
          />

        </div>

      </div>

      <div className="space-y-10 p-4 pb-16 sm:p-6 lg:p-10">

        {/* HERO + JUMP BACK IN */}

        <section
          className="
            relative
            overflow-hidden
            rounded-3xl
            bg-gradient-to-br
            from-blue-600
            via-blue-800
            to-[#050b18]
            p-6
            sm:p-8
            lg:p-10
          "
        >

          <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-cyan-400/20 blur-3xl" />

          <div className="relative grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-center">

            <div>

              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-blue-100/70">
                Welcome back
              </p>

              <h2 className="mt-2 text-4xl font-black tracking-tight sm:text-5xl">
                Good evening
              </h2>

              <p className="mt-3 max-w-lg text-sm text-blue-100/70">
                {continuePlaying
                  ? `Continue where you left off with "${continuePlaying.title}".`
                  : 'Your movies, shows and music, all in one place.'}
              </p>

              <div className="mt-6 flex flex-wrap gap-3">

                {continuePlaying && (
                  <button
                    type="button"
                    onClick={() =>
                      playTrack(continuePlaying, jumpBackIn)
                    }
                    className="
                      flex
                      items-center
                      gap-2
                      rounded-full
                      bg-white
                      px-6
                      py-3
                      text-sm
                      font-bold
                      text-black
                      shadow-xl
                      transition
                      hover:scale-105
                      hover:bg-blue-50
                    "
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      className="h-4 w-4"
                    >
                      <path d="M8 5v14l11-7L8 5z" />
                    </svg>
                    Resume
                  </button>
                )}

                <button
                  type="button"
                  onClick={playLibrary}
                  disabled={allTracks.length === 0}
                  className="
                    rounded-full
                    border
                    border-white/25
                    bg-white/10
                    px-6
                    py-3
                    text-sm
                    font-semibold
                    text-white
                    backdrop-blur
                    transition
                    hover:bg-white/20
                    disabled:cursor-not-allowed
                    disabled:opacity-40
                  "
                >
                  Play library
                </button>

              </div>

            </div>

            <div>

              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-100/70">
                  Jump back in
                </h3>
              </div>

              <div className="space-y-2">

                {QUICK_LINKS.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="
                      group
                      flex
                      items-center
                      gap-3
                      rounded-2xl
                      bg-black/20
                      p-3
                      transition
                      hover:bg-black/30
                    "
                  >

                    <span
                      className="
                        flex
                        h-10
                        w-10
                        shrink-0
                        items-center
                        justify-center
                        rounded-xl
                        bg-white/10
                        text-blue-100
                        backdrop-blur
                      "
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-5 w-5"
                      >
                        <path d={link.icon} />
                      </svg>
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">
                        {link.title}
                      </span>
                      <span className="block truncate text-xs text-blue-100/60">
                        {link.caption}
                      </span>
                    </span>

                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-4 w-4 shrink-0 text-blue-100/40 transition group-hover:translate-x-0.5 group-hover:text-blue-100"
                    >
                      <path d="M9 18l6-6-6-6" />
                    </svg>

                  </Link>
                ))}

              </div>

            </div>

          </div>

        </section>

        {/* GENRES + ARTISTS */}

        <section>

          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

            <div>
              <h2 className="text-xl font-bold">
                Your artists
              </h2>
              <p className="mt-1 text-sm text-zinc-400">
                {filteredArtists.length} artist
                {filteredArtists.length === 1 ? '' : 's'}
              </p>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1">

              <button
                type="button"
                onClick={() => setSelectedGenre('')}
                className={`
                  shrink-0
                  rounded-full
                  px-3
                  py-1.5
                  text-xs
                  font-semibold
                  transition
                  ${
                    selectedGenre === ''
                      ? 'bg-blue-500 text-white'
                      : 'bg-white/5 text-zinc-400 hover:bg-white/10'
                  }
                `}
              >
                All genres
              </button>

              {genres.map((genre) => (
                <button
                  type="button"
                  key={genre}
                  onClick={() => setSelectedGenre(genre)}
                  className={`
                    shrink-0
                    rounded-full
                    px-3
                    py-1.5
                    text-xs
                    font-semibold
                    transition
                    ${
                      selectedGenre === genre
                        ? 'bg-blue-500 text-white'
                        : 'bg-white/5 text-zinc-400 hover:bg-white/10'
                    }
                  `}
                >
                  {genre}
                </button>
              ))}

            </div>

          </div>

          {loadingLibrary ? (
            <div className="flex justify-center py-16">
              <div className="h-9 w-9 animate-spin rounded-full border-4 border-blue-500/20 border-t-blue-500" />
            </div>
          ) : libraryError ? (
            <p className="rounded-2xl border border-red-500/20 bg-red-500/10 px-5 py-4 text-sm text-red-300">
              {libraryError}
            </p>
          ) : filteredArtists.length === 0 ? (
            <p className="rounded-2xl border border-white/5 bg-white/[0.02] px-6 py-10 text-center text-sm text-zinc-500">
              No artists match your search.
            </p>
          ) : (
            <div className="flex gap-4 overflow-x-auto pb-2">
              {filteredArtists.map((artist) => (
                <MusicCard
                  key={artist.name}
                  image={artistArtwork(artist)}
                  title={artist.name}
                  subtitle={`${artist.albums.length} album${
                    artist.albums.length === 1 ? '' : 's'
                  }`}
                  round
                  active={selectedArtist?.name === artist.name}
                  onClick={() => selectArtist(artist)}
                />
              ))}
            </div>
          )}

        </section>

        {/* ALBUMS + TRACKS */}

        <section className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">

          <div>

            <div className="mb-4">
              <h2 className="text-xl font-bold">
                Albums
              </h2>
              <p className="mt-1 text-sm text-zinc-400">
                {selectedArtist
                  ? `Albums by ${selectedArtist.name}`
                  : 'Select an artist to see their albums.'}
              </p>
            </div>

            {selectedArtist && selectedArtist.albums.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2">
                {selectedArtist.albums.map((album) => (
                  <MusicCard
                    key={album.name}
                    image={albumArtwork(album)}
                    title={album.name}
                    subtitle={`${album.tracks.length} track${
                      album.tracks.length === 1 ? '' : 's'
                    }`}
                    active={selectedAlbum?.name === album.name}
                    onClick={() => setSelectedAlbum(album)}
                  />
                ))}
              </div>
            ) : (
              <p className="rounded-2xl border border-white/5 bg-white/[0.02] px-6 py-10 text-center text-sm text-zinc-500">
                No albums here.
              </p>
            )}

          </div>

          <div>

            <TrackList
              tracks={selectedAlbum?.tracks ?? []}
              showHeader
              showAlbum={false}
              title={selectedAlbum?.name ?? 'Tracks'}
              subtitle={
                selectedAlbum
                  ? `${selectedAlbum.tracks.length} songs${
                      selectedArtist
                        ? ` • ${selectedArtist.name}`
                        : ''
                    }`
                  : 'Pick an album to see its tracks.'
              }
              emptyText="Select an album to see its tracks."
            />

          </div>

        </section>

      </div>

      {/* CONTEXTUAL RANDOM SONG */}

      <button
        type="button"
        onClick={playRandomSong}
        disabled={randomPool.length === 0 || loadingLibrary}
        title="Play a random song from the current filter"
        aria-label="Play a random song from the current filter"
        className={`
          fixed
          right-4
          z-40
          flex
          items-center
          gap-2
          rounded-full
          bg-blue-600
          px-5
          py-3
          text-sm
          font-semibold
          text-white
          shadow-2xl
          shadow-blue-900/40
          transition
          hover:scale-105
          hover:bg-blue-500
          disabled:cursor-not-allowed
          disabled:opacity-50
          sm:right-6
          lg:right-10
          ${showPlayer ? 'bottom-28' : 'bottom-6'}
        `}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5"
        >
          <path d="M16 3h5v5" />
          <path d="M4 20 21 3" />
          <path d="M21 16v5h-5" />
          <path d="M15 15l6 6" />
          <path d="M4 4l5 5" />
        </svg>
        <span className="hidden sm:inline">Random song</span>
      </button>

    </MusicShell>
  );
}
