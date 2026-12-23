'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

import PageTopBar from '@/components/layout/PageTopBar';
import SiteShell from '@/components/layout/SiteShell';

export default function SeriesPage() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL;

  const [series, setSeries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`${API_URL}/media/series`)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        return res.json();
      })
      .then((data) => {
        const items = Array.isArray(data) ? data : [];

        const uniqueSeries = Array.from(
          new Map(
            items
              .filter((item: any) => item.seriesTitle)
              .map((item: any) => [item.seriesTitle, item])
          ).values()
        );

        setSeries(uniqueSeries);
        setError('');
      })
      .catch((err) => {
        console.error(err);
        setError('Could not load your TV shows.');
      })
      .finally(() => setLoading(false));
  }, [API_URL]);

  return (
    <SiteShell>

      <PageTopBar eyebrow="Browse" title="TV Shows" />

      <div className="space-y-10 p-4 pb-16 sm:p-6 lg:p-10">

        <section
          className="
            relative
            overflow-hidden
            rounded-3xl
            bg-gradient-to-br
            from-indigo-600
            via-blue-800
            to-[#050b18]
            p-6
            sm:p-8
            lg:p-10
          "
        >
          <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-blue-400/20 blur-3xl" />

          <div className="relative">

            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-blue-100/70">
              Your collection
            </p>

            <h2 className="mt-2 text-4xl font-black tracking-tight sm:text-5xl">
              Binge-worthy
            </h2>

            <p className="mt-3 max-w-lg text-sm text-blue-100/70">
              {loading
                ? 'Loading your shows...'
                : `${series.length} show${series.length === 1 ? '' : 's'} in your library.`}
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
        ) : series.length === 0 ? (
          <p className="rounded-2xl border border-white/5 bg-white/[0.02] px-6 py-16 text-center text-sm text-zinc-500">
            No TV shows in your library yet.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">

            {series.map((item) => (
              <Link
                key={item.seriesTitle}
                href={`/series/${encodeURIComponent(item.seriesTitle)}`}
                className="
                  group
                  overflow-hidden
                  rounded-2xl
                  border
                  border-white/5
                  bg-white/[0.03]
                  transition
                  duration-300
                  hover:-translate-y-0.5
                  hover:border-blue-500/30
                  hover:bg-white/[0.05]
                "
              >

                <div className="aspect-[2/3] overflow-hidden bg-zinc-950">

                  <img
                    src={item.poster}
                    alt={item.seriesTitle}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />

                </div>

                <div className="p-3.5">
                  <h2 className="truncate text-sm font-bold text-white transition group-hover:text-blue-300">
                    {item.seriesTitle}
                  </h2>
                  <p className="mt-1 text-xs text-zinc-500">
                    TV Show
                  </p>
                </div>

              </Link>
            ))}

          </div>
        )}

      </div>

    </SiteShell>
  );
}
