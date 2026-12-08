'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useState
} from 'react';

import {
  adminJson,
  type MusicMediaItem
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
  const [items, setItems] = useState<MusicMediaItem[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [search, setSearch] = useState('');
  const [genre, setGenre] = useState('');
  const [artist, setArtist] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const data = await adminJson<MusicMediaItem[]>(
        '/admin/music/media?limit=150'
      );

      setItems(data);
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
  }, []);

  useEffect(() => {
    const initial = setTimeout(load, 0);

    return () => clearTimeout(initial);
  }, [load]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) {
      return items;
    }

    return items.filter((item) =>
      [
        item.title,
        item.artist,
        item.album,
        item.genre,
        item.filename
      ].some((value) =>
        (value ?? '').toLowerCase().includes(term)
      )
    );
  }, [items, search]);

  const allFilteredSelected =
    filtered.length > 0 &&
    filtered.every((item) => selected.has(item.id));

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

  function toggleAllFiltered() {
    setSelected((previous) => {
      const next = new Set(previous);

      if (allFilteredSelected) {
        filtered.forEach((item) => next.delete(item.id));
      } else {
        filtered.forEach((item) => next.add(item.id));
      }

      return next;
    });
  }

  async function applyUpdate() {
    if (selected.size === 0) {
      setError('Select at least one song first.');
      return;
    }

    const trimmedGenre = genre.trim();
    const trimmedArtist = artist.trim();

    if (!trimmedGenre && !trimmedArtist) {
      setError('Enter a genre or artist to update.');
      return;
    }

    const payload: {
      ids: number[];
      genre?: string;
      artist?: string;
    } = {
      ids: Array.from(selected)
    };

    if (trimmedGenre) {
      payload.genre = trimmedGenre;
    }

    if (trimmedArtist) {
      payload.artist = trimmedArtist;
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

      setMessage(
        `Updated ${result.updated} item${
          result.updated === 1 ? '' : 's'
        }.`
      );

      setGenre('');
      setArtist('');
      await load();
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
        subtitle="150 most recent music items. Select one or more songs to update their genre or artist."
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
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Filter by title, artist, album, genre or filename..."
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-zinc-300">
            <input
              type="checkbox"
              checked={allFilteredSelected}
              onChange={toggleAllFiltered}
              disabled={filtered.length === 0}
              className="h-4 w-4 rounded border-white/20 accent-blue-500"
            />
            Select all filtered
          </label>

          <Button
            variant="ghost"
            onClick={() => setSelected(new Set())}
            disabled={selected.size === 0}
          >
            Clear
          </Button>

          <span className="text-xs text-zinc-500">
            {filtered.length} shown · {selected.size} selected
          </span>
        </div>

        <div className="mt-4 max-h-[65vh] overflow-y-auto rounded-xl border border-white/5">
          {loading && items.length === 0 ? (
            <div className="p-6">
              <Spinner label="Loading music items..." />
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              title="No music items found"
              description="Try a different filter or refresh the list."
            />
          ) : (
            <table className="w-full min-w-[900px] border-collapse text-left text-sm">
              <thead className="sticky top-0 z-10 bg-[#0a1322] text-[11px] uppercase tracking-wide text-zinc-500">
                <tr>
                  <th className="w-10 px-3 py-3">
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={toggleAllFiltered}
                      aria-label="Select all filtered songs"
                      className="h-4 w-4 rounded border-white/20 accent-blue-500"
                    />
                  </th>
                  <th className="px-3 py-3">Title</th>
                  <th className="px-3 py-3">Artist</th>
                  <th className="px-3 py-3">Album</th>
                  <th className="px-3 py-3">Genre</th>
                  <th className="px-3 py-3">Duration</th>
                </tr>
              </thead>

              <tbody>
                {filtered.map((item) => {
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
                        {formatDuration(item.durationMs)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </Card>
    </div>
  );
}
