'use client';

import {
  useCallback,
  useEffect,
  useState
} from 'react';

import {
  adminJson,
  type MusicMediaPage
} from '@/lib/admin';

import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  SectionTitle,
  Spinner,
  TextInput
} from './ui';

function formatDuration(value?: number | null): string {
  if (value == null || !Number.isFinite(value)) {
    return '—';
  }

  const totalSeconds = Math.round(value / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

function display(value?: string | null): string {
  return value && value.trim() ? value : '—';
}

export default function MusicLibrarySection() {
  const [page, setPage] = useState<MusicMediaPage | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [missingGenre, setMissingGenre] = useState(false);
  const [offset, setOffset] = useState(0);
  const [genre, setGenre] = useState('');
  const [artist, setArtist] = useState('');
  const [trackNumberInput, setTrackNumberInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const params = new URLSearchParams({
        limit: '150',
        offset: String(offset)
      });

      if (search) {
        params.set('search', search);
      }

      if (missingGenre) {
        params.set('missingGenre', 'true');
      }

      const data = await adminJson<MusicMediaPage>(
        `/admin/music/media?${params.toString()}`
      );

      setPage(data);
      setSelected(new Set());
      setError('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load music items'
      );
    } finally {
      setLoading(false);
    }
  }, [missingGenre, offset, search]);

  useEffect(() => {
    const initial = setTimeout(load, 0);

    return () => clearTimeout(initial);
  }, [load]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const next = searchInput.trim();

      if (next !== search) {
        setSearch(next);
        setOffset(0);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput, search]);

  const items = page?.items ?? [];
  const total = page?.total ?? 0;
  const limit = page?.limit ?? 150;
  const pageOffset = page?.offset ?? offset;
  const start = total === 0 ? 0 : pageOffset + 1;
  const end = Math.min(pageOffset + items.length, total);

  const allPageSelected =
    items.length > 0 &&
    items.every((item) => selected.has(item.id));

  function toggleItem(id: number) {
    setSelected((previous) => {
      const next = new Set(previous);

      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }

      return next;
    });
  }

  function toggleAllPage() {
    setSelected((previous) => {
      const next = new Set(previous);

      if (allPageSelected) {
        items.forEach((item) => next.delete(item.id));
      } else {
        items.forEach((item) => next.add(item.id));
      }

      return next;
    });
  }

  function toggleMissingGenre() {
    setMissingGenre((current) => !current);
    setOffset(0);
  }

  function resetFilters() {
    setSearchInput('');
    setSearch('');
    setMissingGenre(false);
    setOffset(0);
  }

  async function applyUpdate() {
    if (selected.size === 0) {
      setError('Select at least one song first.');
      return;
    }

    const trimmedGenre = genre.trim();
    const trimmedArtist = artist.trim();
    const trimmedTrackNumber = trackNumberInput.trim();
    const parsedTrackNumber = trimmedTrackNumber
      ? Number(trimmedTrackNumber)
      : null;

    if (
      parsedTrackNumber !== null &&
      (!Number.isInteger(parsedTrackNumber) ||
        parsedTrackNumber < 1)
    ) {
      setError('Track number must be a positive integer.');
      return;
    }

    if (parsedTrackNumber !== null && selected.size > 1) {
      setError('Select a single song to set its track number.');
      return;
    }

    if (
      !trimmedGenre &&
      !trimmedArtist &&
      parsedTrackNumber === null
    ) {
      setError('Enter a genre, artist or track number to update.');
      return;
    }

    const payload: {
      ids: number[];
      genre?: string;
      artist?: string;
      trackNumber?: number;
    } = {
      ids: Array.from(selected)
    };

    if (trimmedGenre) {
      payload.genre = trimmedGenre;
    }

    if (trimmedArtist) {
      payload.artist = trimmedArtist;
    }

    if (parsedTrackNumber !== null) {
      payload.trackNumber = parsedTrackNumber;
    }

    setSaving(true);
    setError('');
    setMessage('');

    try {
      const result = await adminJson<{ updated: number }>(
        '/admin/music/media',
        {
          method: 'PUT',
          body: JSON.stringify(payload)
        }
      );

      setGenre('');
      setArtist('');
      setTrackNumberInput('');
      await load();

      setMessage(
        `Updated ${result.updated} item${
          result.updated === 1 ? '' : 's'
        }.`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not update the selected songs'
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <SectionTitle
        title="Music library"
        subtitle="Browse the latest 150 songs, search the full library, or filter songs without a genre."
        action={
          <Button variant="secondary" onClick={load}>
            Refresh
          </Button>
        }
      />

      {message && <Alert tone="success">{message}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}

      <Card>
        <div className="flex flex-wrap items-end gap-4">
          <div className="min-w-[220px] flex-1">
            <Field
              label="Genre"
              hint="Leave blank to keep the current genre."
            >
              <TextInput
                value={genre}
                onChange={(event) =>
                  setGenre(event.target.value)
                }
                placeholder="e.g. Rock"
              />
            </Field>
          </div>

          <div className="min-w-[220px] flex-1">
            <Field
              label="Artist"
              hint="Leave blank to keep the current artist."
            >
              <TextInput
                value={artist}
                onChange={(event) =>
                  setArtist(event.target.value)
                }
                placeholder="e.g. Daft Punk"
              />
            </Field>
          </div>

          <div className="w-40">
            <Field
              label="Track #"
              hint="Applies to one selected song."
            >
              <TextInput
                type="number"
                min={1}
                step={1}
                value={trackNumberInput}
                onChange={(event) =>
                  setTrackNumberInput(event.target.value)
                }
                placeholder="Optional"
              />
            </Field>
          </div>

          <div className="pb-6">
            <Button
              onClick={applyUpdate}
              disabled={saving || selected.size === 0}
            >
              {saving
                ? 'Updating...'
                : `Update ${selected.size} selected`}
            </Button>
          </div>
        </div>

        <p className="text-xs text-zinc-500">
          Fill only the field(s) you want to change. Blank fields are
          ignored.
        </p>
      </Card>

      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-[260px] flex-1">
            <TextInput
              value={searchInput}
              onChange={(event) =>
                setSearchInput(event.target.value)
              }
              placeholder="Search by title, artist, album, genre or filename..."
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-zinc-300">
            <input
              type="checkbox"
              checked={missingGenre}
              onChange={toggleMissingGenre}
              className="h-4 w-4 rounded border-white/20 accent-blue-500"
            />
            Only missing genre
          </label>

          <Button variant="ghost" onClick={resetFilters}>
            Reset
          </Button>

          <span className="text-xs text-zinc-500">
            {selected.size} selected
          </span>

          {loading && (
            <Spinner label="Loading..." />
          )}
        </div>

        <div className="mt-4 max-h-[65vh] overflow-y-auto rounded-xl border border-white/5">
          {loading && !page ? (
            <div className="p-6">
              <Spinner label="Loading music items..." />
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              title="No songs found"
              description={
                search || missingGenre
                  ? 'Try a different search or remove the missing-genre filter.'
                  : 'No music items found.'
              }
            />
          ) : (
            <table className="w-full min-w-[900px] border-collapse text-left text-sm">
              <thead className="sticky top-0 z-10 bg-[#0a1322] text-[11px] uppercase tracking-wide text-zinc-500">
                <tr>
                  <th className="w-10 px-3 py-3">
                    <input
                      type="checkbox"
                      checked={allPageSelected}
                      onChange={toggleAllPage}
                      disabled={items.length === 0}
                      aria-label="Select all songs on this page"
                      className="h-4 w-4 rounded border-white/20 accent-blue-500"
                    />
                  </th>
                  <th className="px-3 py-3">Title</th>
                  <th className="px-3 py-3">Artist</th>
                  <th className="px-3 py-3">Album</th>
                  <th className="px-3 py-3">Genre</th>
                  <th className="px-3 py-3">Track #</th>
                  <th className="px-3 py-3">Duration</th>
                </tr>
              </thead>

              <tbody>
                {items.map((item) => {
                  const checked = selected.has(item.id);

                  return (
                    <tr
                      key={item.id}
                      className={`border-t border-white/5 transition hover:bg-white/[0.03] ${
                        checked ? 'bg-blue-500/5' : ''
                      }`}
                    >
                      <td className="px-3 py-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleItem(item.id)}
                          aria-label={`Select ${item.title ?? 'song'}`}
                          className="h-4 w-4 rounded border-white/20 accent-blue-500"
                        />
                      </td>

                      <td className="max-w-[260px] px-3 py-2">
                        <p
                          className="truncate font-medium text-white"
                          title={item.title ?? ''}
                        >
                          {display(item.title)}
                        </p>
                        <p
                          className="truncate text-[11px] text-zinc-500"
                          title={item.filename ?? ''}
                        >
                          {item.filename ?? ''}
                        </p>
                      </td>

                      <td className="max-w-[180px] truncate px-3 py-2 text-zinc-300">
                        {display(item.artist)}
                      </td>

                      <td className="max-w-[180px] truncate px-3 py-2 text-zinc-300">
                        {display(item.album)}
                      </td>

                      <td className="px-3 py-2">
                        {item.genre ? (
                          <Badge tone="blue">{item.genre}</Badge>
                        ) : (
                          <span className="text-zinc-500">—</span>
                        )}
                      </td>

                      <td className="px-3 py-2 text-zinc-400">
                        {item.trackNumber ?? '—'}
                      </td>

                      <td className="px-3 py-2 text-zinc-400">
                        {formatDuration(item.durationMs)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-zinc-500">
            Showing {start}–{end} of {total}
          </span>

          <div className="flex gap-2">
            <Button
              variant="secondary"
              onClick={() =>
                setOffset(Math.max(0, offset - limit))
              }
              disabled={loading || pageOffset === 0}
            >
              Previous
            </Button>

            <Button
              variant="secondary"
              onClick={() => setOffset(offset + limit)}
              disabled={
                loading ||
                total === 0 ||
                pageOffset + items.length >= total
              }
            >
              Next
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
