'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from 'react';

import { SESSION_EVENT, getProfileId } from '@/lib/auth';
import {
  addFavorite,
  listFavorites,
  removeFavorite,
  type FavoriteItem
} from '@/lib/favorites';

type FavoritesContextValue = {
  favorites: FavoriteItem[];
  favoriteIds: Set<number>;
  isFavorite: (mediaId: number) => boolean;
  toggleFavorite: (item: FavoriteItem) => Promise<void>;
  refresh: () => Promise<void>;
  loading: boolean;
  error: string;
};

const noop = async () => {};

const FavoritesContext = createContext<FavoritesContextValue>({
  favorites: [],
  favoriteIds: new Set<number>(),
  isFavorite: () => false,
  toggleFavorite: noop,
  refresh: noop,
  loading: false,
  error: ''
});

export function FavoritesProvider({
  children
}: {
  children: React.ReactNode;
}) {
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    if (!getProfileId()) {
      setFavorites([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      const items = await listFavorites();
      setFavorites(items);
      setError('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load favorites'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();

    const handler = () => {
      void refresh();
    };

    window.addEventListener(SESSION_EVENT, handler);
    window.addEventListener('storage', handler);

    return () => {
      window.removeEventListener(SESSION_EVENT, handler);
      window.removeEventListener('storage', handler);
    };
  }, [refresh]);

  const favoriteIds = useMemo(
    () => new Set(favorites.map((item) => item.id)),
    [favorites]
  );

  const isFavorite = useCallback(
    (mediaId: number) => favoriteIds.has(mediaId),
    [favoriteIds]
  );

  const toggleFavorite = useCallback(
    async (item: FavoriteItem) => {
      if (!getProfileId()) {
        setError('Choose a profile first');
        return;
      }

      const alreadyFavorite = favoriteIds.has(item.id);
      const previous = favorites;

      setError('');
      setFavorites(
        alreadyFavorite
          ? favorites.filter((favorite) => favorite.id !== item.id)
          : [item, ...favorites]
      );

      try {
        if (alreadyFavorite) {
          await removeFavorite(item.id);
        } else {
          await addFavorite(item.id);
        }
      } catch (err) {
        setFavorites(previous);
        setError(
          err instanceof Error
            ? err.message
            : 'Could not update favorites'
        );
      }
    },
    [favorites, favoriteIds]
  );

  return (
    <FavoritesContext.Provider
      value={{
        favorites,
        favoriteIds,
        isFavorite,
        toggleFavorite,
        refresh,
        loading,
        error
      }}
    >
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites(): FavoritesContextValue {
  return useContext(FavoritesContext);
}
