'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import PageTopBar from '@/components/layout/PageTopBar';
import SiteShell from '@/components/layout/SiteShell';

export default function SeriesDetailPage() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL;

  const params = useParams();

  const title = decodeURIComponent(params.title as string);

  const [series, setSeries] = useState<any>(null);
  const [selectedSeason, setSelectedSeason] = useState<number | null>(null);

  useEffect(() => {
    if (!title) {
      return;
    }

    fetch(`${API_URL}/media/series/${encodeURIComponent(title)}`)
      .then((res) => res.json())
      .then((data) => {
        setSeries(data);

        if (data?.seasons?.length > 0) {
          setSelectedSeason(data.seasons[0].seasonNumber);
        }
      })
      .catch(console.error);
  }, [title, API_URL]);

  if (!series) {
    return (
      <SiteShell>
        <PageTopBar eyebrow="TV Shows" title={title || 'TV Show'} />
        <div className="flex justify-center py-24">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-500/20 border-t-blue-500" />
        </div>
      </SiteShell>
    );
  }

  const currentSeason = series.seasons?.find(
    (season: any) => season.seasonNumber === selectedSeason
  );

  const banner = currentSeason?.episodes?.[0];

  const totalEpisodes =
    series.seasons?.reduce(
      (total: number, season: any) =>
        total + (season.episodes?.length || 0),
      0
    ) || 0;

  const backdrop = banner?.poster;

  return (
    <SiteShell>

      <PageTopBar eyebrow="TV Shows" title={series.title} />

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
            backdrop
              ? { backgroundImage: `url(${backdrop})` }
              : undefined
          }
        >

          {backdrop && (
            <div className="absolute inset-0 bg-gradient-to-t from-[#050b18] via-[#050b18]/75 to-[#050b18]/30" />
          )}

          <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-blue-400/20 blur-3xl" />

          <div className="relative flex min-h-[420px] items-end p-6 sm:p-8 lg:p-10">

            <div className="max-w-3xl">

              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-blue-200/80">
                TV Show
              </p>

              <h2 className="mt-2 text-4xl font-black tracking-tight sm:text-5xl lg:text-6xl">
                {series.title}
              </h2>

              <div className="mt-4 flex flex-wrap items-center gap-2">

                <span className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs font-semibold text-blue-100 backdrop-blur">
                  {series.seasons?.length || 0} season
                  {(series.seasons?.length || 0) === 1 ? '' : 's'}
                </span>

                <span className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs font-semibold text-blue-100 backdrop-blur">
                  {totalEpisodes} episode
                  {totalEpisodes === 1 ? '' : 's'}
                </span>

              </div>

            </div>

          </div>

        </section>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">

          <div>
            <h2 className="text-xl font-bold">Episodes</h2>
            <p className="mt-1 text-sm text-zinc-400">
              Pick a season and start watching.
            </p>
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">

            Season

            <select
              value={selectedSeason ?? ''}
              onChange={(event) =>
                setSelectedSeason(Number(event.target.value))
              }
              className="
                rounded-full
                border
                border-white/10
                bg-[#0a1322]
                px-4
                py-2.5
                text-sm
                font-medium
                normal-case
                tracking-normal
                text-white
                outline-none
                transition
                focus:border-blue-500/60
              "
            >
              {series.seasons?.map((season: any) => (
                <option key={season.seasonNumber} value={season.seasonNumber}>
                  {season.seasonNumber === 0
                    ? 'Unidentified'
                    : `Season ${season.seasonNumber}`}
                </option>
              ))}
            </select>

          </label>

        </div>

        <div className="space-y-3">

          {currentSeason?.episodes?.map((episode: any) => (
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

              {episode.poster && (
                <img
                  src={episode.poster}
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
              )}

              <div className="min-w-0 flex-1 px-1 py-1 sm:px-2">

                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-blue-400/80">
                  {episode.episodeNumber
                    ? `Episode ${episode.episodeNumber}`
                    : 'Episode'}
                </p>

                <h3 className="mt-1 text-lg font-bold text-white transition group-hover:text-blue-300 sm:text-xl">
                  {episode.title}
                </h3>

                {episode.overview && (
                  <p className="mt-2 line-clamp-2 text-sm text-zinc-400">
                    {episode.overview}
                  </p>
                )}

                <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-blue-500/15 px-4 py-1.5 text-xs font-semibold text-blue-300 transition group-hover:bg-blue-500 group-hover:text-white">
                  ▶ Watch episode
                </span>

              </div>

              <span className="hidden shrink-0 pr-3 text-2xl text-zinc-600 transition group-hover:translate-x-0.5 group-hover:text-blue-400 sm:block">
                →
              </span>

            </Link>
          ))}

          {(!currentSeason || currentSeason.episodes?.length === 0) && (
            <p className="rounded-2xl border border-white/5 bg-white/[0.02] px-6 py-16 text-center text-sm text-zinc-500">
              No episodes available for this season.
            </p>
          )}

        </div>

      </div>

    </SiteShell>
  );
}
