'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import MediaCard from '@/components/MediaCard';
import PageTopBar from '@/components/layout/PageTopBar';
import SiteShell from '@/components/layout/SiteShell';
import type { MediaItem } from '@/lib/types';

export default function SearchContent() {
  const router = useRouter();
  const params = useSearchParams();

  const query = params.get('q') || '';

  const API_URL = process.env.NEXT_PUBLIC_API_URL;

  const [input, setInput] = useState(query);
  const [results, setResults] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setInput(query);
  }, [query]);

  useEffect(() => {
    if (!query) {
      setResults([]);
      setLoading(false);
      setError('');
      return;
    }

    let cancelled = false;

    setLoading(true);
    setError('');

    fetch(`${API_URL}/media/search?q=${encodeURIComponent(query)}`)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        return response.json();
      })
      .then((data: MediaItem[]) => {
        if (!cancelled) {
          setResults(Array.isArray(data) ? data : []);
        }
      })
      .catch((err) => {
        console.error('Search failed', err);

        if (!cancelled) {
          setResults([]);
          setError('Search is unavailable right now.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [query, API_URL]);

  function submit(event: React.FormEvent) {
    event.preventDefault();

    const value = input.trim();

    if (!value) {
      router.push('/search');
      return;
    }

    router.push(`/search?q=${encodeURIComponent(value)}`);
  }

  return (
    <SiteShell>

      <PageTopBar eyebrow="Library" title="Search" />

      <div className="space-y-8 p-4 pb-16 sm:p-6 lg:p-10">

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
          "
        >

          <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-cyan-400/20 blur-3xl" />

          <div className="relative">

            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-blue-100/70">
              Find something to watch
            </p>

            <h2 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">
              {query ? `Results for "${query}"` : 'Search your library'}
            </h2>

            <p className="mt-2 text-sm text-blue-100/70">
              {loading
                ? 'Searching...'
                : `${results.length} result${results.length === 1 ? '' : 's'}`}
            </p>

            <form onSubmit={submit} className="mt-5 flex max-w-2xl flex-col gap-3 sm:flex-row">

              <div className="relative flex-1">

                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="
                    pointer-events-none
                    absolute
                    left-4
                    top-1/2
                    h-4
                    w-4
                    -translate-y-1/2
                    text-blue-100/60
                  "
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="M21 21l-4.35-4.35" />
                </svg>

                <input
                  type="text"
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder="Search movies, shows and more..."
                  className="
                    w-full
                    rounded-full
                    border
                    border-white/15
                    bg-black/25
                    py-3
                    pl-11
                    pr-4
                    text-sm
                    text-white
                    outline-none
                    backdrop-blur
                    transition
                    placeholder:text-blue-100/50
                    focus:border-white/40
                    focus:bg-black/35
                  "
                />

              </div>

              <button
                type="submit"
                className="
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
                Search
              </button>

            </form>

          </div>

        </section>

        {error && (
          <p className="rounded-2xl border border-red-500/20 bg-red-500/10 px-6 py-5 text-sm text-red-300">
            {error}
          </p>
        )}

        {!loading && !error && query && results.length === 0 && (
          <div className="rounded-2xl border border-white/5 bg-white/[0.02] px-6 py-12 text-center">
            <p className="text-sm font-semibold text-zinc-300">
              Nothing found
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Try a different title.
            </p>
          </div>
        )}

        {!loading && !error && !query && (
          <div className="grid gap-3 sm:grid-cols-3">

            {['Movies', 'TV Shows', 'Live TV'].map((label) => (
              <div
                key={label}
                className="rounded-2xl border border-white/5 bg-white/[0.03] px-5 py-6 text-center"
              >
                <p className="text-sm font-semibold text-zinc-200">{label}</p>
                <p className="mt-1 text-xs text-zinc-500">
                  Search across your {label.toLowerCase()}
                </p>
              </div>
            ))}

          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-500/20 border-t-blue-500" />
          </div>
        ) : results.length > 0 ? (
          <div className="flex flex-wrap gap-5 pb-4">
            {results.map((item) => (
              <MediaCard key={item.id} item={item} />
            ))}
          </div>
        ) : null}

      </div>

    </SiteShell>
  );
}
