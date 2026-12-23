'use client';

import MediaCard from '@/components/MediaCard';
import PageTopBar from '@/components/layout/PageTopBar';
import SiteShell from '@/components/layout/SiteShell';
import { useFavorites } from '@/app/context/FavoritesProvider';

export default function FavoritesPage() {
  const { favorites, loading, error, refresh } = useFavorites();

  return (
    <SiteShell>

      <PageTopBar eyebrow="Library" title="My List" />

      <div className="space-y-8 p-4 pb-16 sm:p-6 lg:p-10">

        <section
          className="
            relative
            overflow-hidden
            rounded-3xl
            bg-gradient-to-br
            from-rose-600
            via-blue-800
            to-[#050b18]
            p-6
            sm:p-8
            lg:p-10
          "
        >

          <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-blue-400/20 blur-3xl" />

          <div className="relative flex flex-wrap items-end justify-between gap-4">

            <div>

              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-blue-100/70">
                Your collection
              </p>

              <h2 className="mt-2 text-4xl font-black tracking-tight sm:text-5xl">
                My List
              </h2>

              <p className="mt-3 max-w-lg text-sm text-blue-100/70">
                {loading && favorites.length === 0
                  ? 'Loading your saved titles...'
                  : `${favorites.length} saved title${favorites.length === 1 ? '' : 's'}.`}
              </p>

            </div>

            <button
              type="button"
              onClick={() => void refresh()}
              className="
                rounded-full
                border
                border-white/25
                bg-white/10
                px-5
                py-2.5
                text-sm
                font-semibold
                text-white
                backdrop-blur
                transition
                hover:bg-white/20
              "
            >
              Refresh
            </button>

          </div>

        </section>

        {error && (
          <p className="rounded-2xl border border-red-500/20 bg-red-500/10 px-6 py-5 text-sm text-red-300">
            {error}
          </p>
        )}

        {loading && favorites.length === 0 ? (
          <div className="flex justify-center py-16">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-500/20 border-t-blue-500" />
          </div>
        ) : favorites.length === 0 ? (
          <div className="rounded-2xl border border-white/5 bg-white/[0.02] px-6 py-16 text-center">
            <p className="text-sm font-semibold text-zinc-300">
              Your list is empty
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Use the heart button on any movie or show to save it here.
            </p>
          </div>
        ) : (
          <div className="flex flex-wrap gap-5">
            {favorites.map((item) => (
              <MediaCard key={item.id} item={item} />
            ))}
          </div>
        )}

      </div>

    </SiteShell>
  );
}
