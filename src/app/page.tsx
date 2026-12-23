'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import MediaCard from '@/components/MediaCard';
import PageTopBar from '@/components/layout/PageTopBar';
import SiteShell from '@/components/layout/SiteShell';

export default function Home() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL;

  const router = useRouter();

  const [rows, setRows] = useState<any[]>([]);
  const [continueWatching, setContinueWatching] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');

    if (!token) {
      router.push('/login');
      return;
    }

    const profileId = localStorage.getItem('profileId');

    if (!profileId) {
      router.push('/profiles');
    }
  }, [router]);

  useEffect(() => {
    fetch(`${API_URL}/media/home`)
      .then((res) => res.json())
      .then((data) => {
        setRows(Array.isArray(data) ? data : data.rows || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [API_URL]);

  useEffect(() => {
    const profileId = localStorage.getItem('profileId');

    if (!profileId) {
      return;
    }

    fetch(`${API_URL}/history/continue`, {
      headers: {
        'X-Profile-Id': profileId
      }
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setContinueWatching(data);
        }
      })
      .catch(console.error);
  }, [API_URL]);

  const hero = rows?.[0]?.items?.[0];

  const heroImage =
    hero &&
    (hero.poster && hero.poster !== 'N/A'
      ? hero.poster
      : hero.thumbnailUrl);

  return (
    <SiteShell>

      <PageTopBar eyebrow="Home" title="BlueStreams" />

      <div className="space-y-10 p-4 pb-16 sm:p-6 lg:p-10">

        {hero ? (
          <section
            className="
              relative
              overflow-hidden
              rounded-3xl
              border
              border-white/5
              bg-zinc-950
              bg-cover
              bg-center
            "
            style={
              heroImage
                ? { backgroundImage: `url(${heroImage})` }
                : undefined
            }
          >

            <div className="absolute inset-0 bg-gradient-to-t from-[#050b18] via-[#050b18]/70 to-[#050b18]/20" />
            <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-blue-500/25 blur-3xl" />
            <div className="absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-cyan-400/15 blur-3xl" />

            <div className="relative flex min-h-[440px] items-end p-6 sm:min-h-[500px] sm:p-8 lg:p-10">

              <div className="max-w-2xl">

                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-blue-200/80">
                  Featured
                </p>

                <h2 className="mt-2 text-4xl font-black tracking-tight sm:text-5xl lg:text-6xl">
                  {hero.title}
                </h2>

                {hero.overview && (
                  <p className="mt-4 line-clamp-4 max-w-xl text-sm leading-relaxed text-zinc-200/80 sm:text-base">
                    {hero.overview}
                  </p>
                )}

                <div className="mt-6 flex flex-wrap gap-3">

                  <Link
                    href={`/watch/${hero.id}`}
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
                    Play
                  </Link>

                  <Link
                    href={`/title/${hero.id}`}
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
                    "
                  >
                    More info
                  </Link>

                </div>

              </div>

            </div>

          </section>
        ) : loading ? (
          <div className="flex justify-center py-24">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-500/20 border-t-blue-500" />
          </div>
        ) : (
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
            <div className="relative">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-blue-100/70">
                Welcome back
              </p>
              <h2 className="mt-2 text-4xl font-black tracking-tight sm:text-5xl">
                Your library is ready
              </h2>
              <p className="mt-3 max-w-lg text-sm text-blue-100/70">
                Your movies, shows and music, all in one place.
              </p>
            </div>
          </section>
        )}

        {continueWatching.length > 0 && (
          <section>

            <div className="mb-4">
              <h2 className="text-xl font-bold">Continue Watching</h2>
              <p className="mt-1 text-sm text-zinc-400">
                Pick up where you left off
              </p>
            </div>

            <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">

              {continueWatching.map((item: any) => (
                <Link
                  key={item.mediaId}
                  href={`/watch/${item.mediaId}`}
                  className="
                    group
                    w-[260px]
                    min-w-[260px]
                    rounded-2xl
                    border
                    border-white/5
                    bg-white/[0.03]
                    p-2.5
                    transition
                    duration-300
                    hover:-translate-y-0.5
                    hover:border-blue-500/30
                    hover:bg-white/[0.05]
                  "
                >

                  <div className="relative h-[140px] overflow-hidden rounded-xl bg-zinc-950">

                    <img
                      src={item.poster}
                      alt={item.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />

                    <span
                      className="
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
                        text-xs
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
                      ▶
                    </span>

                  </div>

                  <div className="p-2 pb-1">
                    <p className="truncate text-sm font-bold text-white transition group-hover:text-blue-300">
                      {item.title}
                    </p>
                    <p className="mt-1 text-xs text-zinc-400">
                      {Math.floor(item.positionSeconds / 60)} min watched
                    </p>
                  </div>

                </Link>
              ))}

            </div>

          </section>
        )}

        {rows.map((row) => (
          <section key={row.title}>

            <div className="mb-4">
              <h2 className="text-xl font-bold">{row.title}</h2>
              <p className="mt-1 text-sm text-zinc-400">
                {row.items?.length ?? 0} titles
              </p>
            </div>

            <div className="flex gap-5 overflow-x-auto pb-4 scrollbar-hide">

              {row.items?.map((item: any) => (
                <MediaCard key={item.id} item={item} />
              ))}

            </div>

          </section>
        ))}

      </div>

    </SiteShell>
  );
}
