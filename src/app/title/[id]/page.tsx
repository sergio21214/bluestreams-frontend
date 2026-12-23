'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { useFavorites } from '@/app/context/FavoritesProvider';
import PageTopBar from '@/components/layout/PageTopBar';
import SiteShell from '@/components/layout/SiteShell';

export default function TitlePage() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL;

  const params = useParams();

  const id = params.id;

  const [media, setMedia] = useState<any>(null);
  const [episodes, setEpisodes] = useState<any[]>([]);
  const { isFavorite, toggleFavorite } = useFavorites();

  useEffect(() => {
    fetch(`${API_URL}/media/${id}`)
      .then((res) => res.json())
      .then((data) => {
        setMedia(data);
      })
      .catch(console.error);

    fetch(`${API_URL}/media/${id}/episodes`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setEpisodes(data);
        }
      })
      .catch(console.error);
  }, [id, API_URL]);

  if (!media) {
    return (
      <SiteShell>
        <PageTopBar eyebrow="Library" title="Details" />
        <div className="flex justify-center py-24">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-500/20 border-t-blue-500" />
        </div>
      </SiteShell>
    );
  }

  const backdrop =
    media.poster && media.poster !== 'N/A'
      ? media.poster
      : media.thumbnailUrl;

  const title = media.seriesTitle || media.title;
  const favorite = isFavorite(media.id);

  return (
    <SiteShell>

      <PageTopBar eyebrow="Library" title={title || 'Details'} />

      <div className="space-y-8 p-4 pb-16 sm:p-6 lg:p-10">

        <section
          className="
            relative
            overflow-hidden
            rounded-3xl
            border
            border-white/5
            bg-gradient-to-br
            from-blue-600
            via-blue-800
            to-[#050b18]
            bg-cover
            bg-center
          "
          style={
            backdrop ? { backgroundImage: `url(${backdrop})` } : undefined
          }
        >

          {backdrop && (
            <div className="absolute inset-0 bg-gradient-to-t from-[#050b18] via-[#050b18]/75 to-[#050b18]/30" />
          )}

          <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-blue-400/20 blur-3xl" />

          <div className="relative flex min-h-[440px] items-end p-6 sm:p-8 lg:p-10">

            <div className="max-w-3xl">

              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-blue-200/80">
                {media.mediaType === 'movie' ? 'Movie' : 'Title'}
              </p>

              <h2 className="mt-2 text-4xl font-black tracking-tight sm:text-5xl lg:text-6xl">
                {title}
              </h2>

              <div className="mt-4 flex flex-wrap items-center gap-2">

                {media.year && (
                  <span className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs font-semibold text-blue-100 backdrop-blur">
                    {media.year}
                  </span>
                )}

                {media.genre && (
                  <span className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs font-semibold text-blue-100 backdrop-blur">
                    {media.genre}
                  </span>
                )}

                {media.mediaType && (
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-bold uppercase tracking-wide text-[#050b18]">
                    {media.mediaType}
                  </span>
                )}

              </div>

              {media.overview && (
                <p className="mt-4 max-w-2xl text-sm leading-relaxed text-zinc-200/80 sm:text-base">
                  {media.overview}
                </p>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-3">

                {media.mediaType === 'movie' && (
                  <Link
                    href={`/watch/${media.id}`}
                    className="
                      inline-flex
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
                    Play
                  </Link>
                )}

                <button
                  type="button"
                  onClick={() =>
                    void toggleFavorite({
                      id: media.id,
                      title,
                      poster: backdrop ?? null,
                      mediaType: media.mediaType,
                      genre: media.genre
                    })
                  }
                  className="
                    inline-flex
                    items-center
                    gap-2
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
                  "
                >
                  {favorite ? '♥' : '♡'}{' '}
                  {favorite ? 'In My List' : 'Add to My List'}
                </button>

              </div>

            </div>

          </div>

        </section>

        {episodes.length > 0 && (
          <section>

            <div className="mb-4">
              <h2 className="text-xl font-bold">Episodes</h2>
              <p className="mt-1 text-sm text-zinc-400">
                {episodes.length} episode{episodes.length === 1 ? '' : 's'}
              </p>
            </div>

            <div className="space-y-3">

              {episodes.map((episode) => (
                <Link
                  key={episode.id}
                  href={`/watch/${episode.id}`}
                  className="
                    group
                    flex
                    flex-col
                    gap-4
                    rounded-2xl
                    border
                    border-white/5
                    bg-white/[0.03]
                    p-3
                    transition
                    duration-300
                    hover:border-blue-500/30
                    hover:bg-white/[0.05]
                    sm:flex-row
                    sm:items-center
                  "
                >

                  <img
                    src={
                      episode.poster && episode.poster !== 'N/A'
                        ? episode.poster
                        : episode.thumbnailUrl
                    }
                    alt={episode.title}
                    className="
                      h-36
                      w-full
                      shrink-0
                      rounded-xl
                      object-cover
                      transition
                      duration-500
                      group-hover:scale-[1.01]
                      sm:w-56
                    "
                  />

                  <div className="min-w-0 flex-1 px-1 py-1 sm:px-2">

                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-blue-400/80">
                      S{episode.seasonNumber} E{episode.episodeNumber}
                    </p>

                    <h3 className="mt-1 text-lg font-bold text-white transition group-hover:text-blue-300 sm:text-xl">
                      {episode.title}
                    </h3>

                    {episode.overview && (
                      <p className="mt-2 line-clamp-3 text-sm text-zinc-400">
                        {episode.overview}
                      </p>
                    )}

                  </div>

                  <span className="hidden shrink-0 pr-3 text-2xl text-zinc-600 transition group-hover:translate-x-0.5 group-hover:text-blue-400 sm:block">
                    →
                  </span>

                </Link>
              ))}

            </div>

          </section>
        )}

      </div>

    </SiteShell>
  );
}
