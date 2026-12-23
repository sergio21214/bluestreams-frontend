'use client';

import { useEffect, useState } from 'react';

import MediaCard from '@/components/MediaCard';
import PageTopBar from '@/components/layout/PageTopBar';
import SiteShell from '@/components/layout/SiteShell';

export default function MoviesPage() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL;

  const [movies, setMovies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`${API_URL}/media/movies`)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        return res.json();
      })
      .then((data) => {
        setMovies(Array.isArray(data) ? data : []);
        setError('');
      })
      .catch((err) => {
        console.error(err);
        setError('Could not load your movies.');
      })
      .finally(() => setLoading(false));
  }, [API_URL]);

  return (
    <SiteShell>

      <PageTopBar eyebrow="Browse" title="Movies" />

      <div className="space-y-10 p-4 pb-16 sm:p-6 lg:p-10">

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

          <div className="relative">

            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-blue-100/70">
              Your collection
            </p>

            <h2 className="mt-2 text-4xl font-black tracking-tight sm:text-5xl">
              Movie night
            </h2>

            <p className="mt-3 max-w-lg text-sm text-blue-100/70">
              {loading
                ? 'Loading your movie library...'
                : `${movies.length} movie${movies.length === 1 ? '' : 's'} ready to watch.`}
            </p>

          </div>
        </section>

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-500/20 border-t-blue-500" />
          </div>
        ) : error ? (
          <p className="rounded-2xl border border-red-500/20 bg-red-500/10 px-6 py-5 text-sm text-red-300">
            {error}
          </p>
        ) : movies.length === 0 ? (
          <p className="rounded-2xl border border-white/5 bg-white/[0.02] px-6 py-16 text-center text-sm text-zinc-500">
            No movies in your library yet.
          </p>
        ) : (
          <div className="flex flex-wrap gap-5">
            {movies.map((movie) => (
              <MediaCard key={movie.id} item={movie} />
            ))}
          </div>
        )}

      </div>

    </SiteShell>
  );
}
