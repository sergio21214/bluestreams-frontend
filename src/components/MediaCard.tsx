'use client';

import Link from 'next/link';
import { useState } from 'react';

import { useFavorites } from '@/app/context/FavoritesProvider';
import { getProgressPercent } from '@/lib/progress';
import type { MediaItem } from '@/lib/types';

import VideoPreview from './VideoPreview';

export default function MediaCard({
  item
}: {
  item: MediaItem;
}) {
  const [hovered, setHovered] = useState(false);
  const [progress] = useState(() => getProgressPercent(item.id));
  const { isFavorite, toggleFavorite } = useFavorites();

  const poster =
    item.poster && item.poster !== 'N/A'
      ? item.poster
      : item.thumbnailUrl;

  const preview = item.previewUrl || item.manifestUrl;
  const title = item.title ?? item.name ?? 'Untitled';
  const favorite = isFavorite(item.id);

  function handleFavorite() {
    void toggleFavorite({
      id: item.id,
      title,
      poster: poster ?? null,
      mediaType: item.mediaType,
      genre: item.genre,
      year: item.year
    });
  }

  return (
    <div
      className="
        group
        relative
        w-[240px]
        min-w-[240px]
        transition
        duration-300
        hover:z-30
      "
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >

      <div
        className="
          relative
          overflow-hidden
          rounded-2xl
          border
          border-white/5
          bg-white/[0.03]
          p-2.5
          shadow-xl
          shadow-black/30
          transition
          duration-300
          group-hover:-translate-y-0.5
          group-hover:border-blue-500/30
          group-hover:bg-white/[0.05]
        "
      >

        <button
          type="button"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            handleFavorite();
          }}
          aria-label={
            favorite
              ? `Remove ${title} from favorites`
              : `Add ${title} to favorites`
          }
          title={favorite ? 'Remove from My List' : 'Add to My List'}
          className="
            absolute
            right-4
            top-4
            z-10
            flex
            h-9
            w-9
            items-center
            justify-center
            rounded-full
            border
            border-white/10
            bg-black/55
            text-base
            text-white
            backdrop-blur
            transition
            hover:border-blue-400/40
            hover:bg-black/75
          "
        >
          {favorite ? '♥' : '♡'}
        </button>

        <Link
          href={`/title/${item.id}`}
          className="relative block h-[140px] overflow-hidden rounded-xl bg-zinc-950"
        >

          {!hovered || !preview ? (
            poster && poster !== 'N/A' ? (
              <img
                src={poster}
                alt={item.title ?? 'Media'}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-900/50 to-slate-900 text-3xl text-blue-300/50">
                ▶
              </div>
            )
          ) : (
            <VideoPreview
              src={preview}
              className="h-full w-full object-cover"
            />
          )}

          <div
            className="
              pointer-events-none
              absolute
              inset-0
              bg-gradient-to-t
              from-black/60
              via-transparent
              to-transparent
              opacity-0
              transition
              group-hover:opacity-100
            "
          />

          <span
            className="
              pointer-events-none
              absolute
              bottom-3
              right-3
              flex
              h-9
              w-9
              translate-y-2
              items-center
              justify-center
              rounded-full
              bg-blue-600
              text-white
              opacity-0
              shadow-lg
              shadow-blue-900/50
              transition
              duration-200
              group-hover:translate-y-0
              group-hover:opacity-100
            "
          >
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              className="ml-0.5 h-4 w-4"
            >
              <path d="M8 5v14l11-7L8 5z" />
            </svg>
          </span>

        </Link>

        {progress > 0 && progress < 100 && (
          <div className="mx-1 mt-2 h-1 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-blue-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}

        <div className="p-3">

          <Link href={`/title/${item.id}`}>

            <h3 className="truncate text-sm font-bold text-white transition group-hover:text-blue-300">
              {title}
            </h3>

          </Link>

          <div className="mt-1.5 flex items-center gap-2 text-xs text-zinc-400">

            {item.year && <span>{item.year}</span>}

            {item.genre && (
              <>
                <span>•</span>
                <span className="truncate">{item.genre}</span>
              </>
            )}

          </div>

          <div
            className={`
              mt-3
              flex
              gap-2
              transition
              ${
                hovered
                  ? 'translate-y-0 opacity-100'
                  : 'pointer-events-none translate-y-1 opacity-0'
              }
            `}
          >

            <Link
              href={`/watch/${item.id}`}
              className="
                rounded-full
                bg-blue-600
                px-4
                py-2
                text-xs
                font-bold
                text-white
                transition
                hover:bg-blue-500
              "
            >
              ▶ Play
            </Link>

            <Link
              href={`/title/${item.id}`}
              className="
                rounded-full
                border
                border-white/10
                bg-white/5
                px-4
                py-2
                text-xs
                font-semibold
                text-zinc-300
                transition
                hover:bg-white/10
                hover:text-white
              "
            >
              Details
            </Link>

          </div>

        </div>

      </div>

    </div>
  );
}
