import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  listFavorites: vi.fn(),
  addFavorite: vi.fn(),
  removeFavorite: vi.fn()
}));

vi.mock('@/lib/favorites', () => ({
  listFavorites: mocks.listFavorites,
  addFavorite: mocks.addFavorite,
  removeFavorite: mocks.removeFavorite
}));

import {
  FavoritesProvider,
  useFavorites
} from './FavoritesProvider';

function Consumer() {
  const {
    favorites,
    isFavorite,
    toggleFavorite,
    refresh,
    loading,
    error
  } = useFavorites();

  return (
    <div>
      <span data-testid="count">{favorites.length}</span>
      <span data-testid="loading">{String(loading)}</span>
      <span data-testid="error">{error}</span>
      <span data-testid="has-one">{String(isFavorite(1))}</span>
      <span data-testid="has-two">{String(isFavorite(2))}</span>
      <button
        type="button"
        onClick={() => void toggleFavorite({ id: 2, title: 'Second' })}
      >
        Toggle second
      </button>
      <button type="button" onClick={() => void refresh()}>
        Refresh
      </button>
    </div>
  );
}

describe('FavoritesProvider', () => {
  beforeEach(() => {
    localStorage.clear();
    mocks.listFavorites.mockReset();
    mocks.addFavorite.mockReset();
    mocks.removeFavorite.mockReset();
  });

  it('loads favorites and toggles additions and removals', async () => {
    localStorage.setItem('profileId', '1');
    mocks.listFavorites.mockResolvedValue([
      { id: 1, title: 'First' }
    ]);
    mocks.addFavorite.mockResolvedValue({ id: 2, title: 'Second' });
    mocks.removeFavorite.mockResolvedValue(undefined);

    render(
      <FavoritesProvider>
        <Consumer />
      </FavoritesProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('count')).toHaveTextContent('1');
    });
    expect(screen.getByTestId('has-one')).toHaveTextContent('true');
    expect(screen.getByTestId('has-two')).toHaveTextContent('false');

    fireEvent.click(screen.getByRole('button', { name: 'Toggle second' }));

    await waitFor(() => {
      expect(screen.getByTestId('count')).toHaveTextContent('2');
    });
    expect(mocks.addFavorite).toHaveBeenCalledWith(2);

    fireEvent.click(screen.getByRole('button', { name: 'Toggle second' }));

    await waitFor(() => {
      expect(screen.getByTestId('count')).toHaveTextContent('1');
    });
    expect(mocks.removeFavorite).toHaveBeenCalledWith(2);

    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    await waitFor(() => {
      expect(mocks.listFavorites).toHaveBeenCalledTimes(2);
    });
  });

  it('requires a profile and rolls back failed toggles', async () => {
    const { unmount } = render(
      <FavoritesProvider>
        <Consumer />
      </FavoritesProvider>
    );

    expect(mocks.listFavorites).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Toggle second' }));

    expect(
      await screen.findByText('Choose a profile first')
    ).toBeInTheDocument();
    expect(mocks.addFavorite).not.toHaveBeenCalled();
    unmount();

    localStorage.setItem('profileId', '1');
    mocks.listFavorites.mockResolvedValue([
      { id: 1, title: 'First' }
    ]);
    mocks.addFavorite.mockRejectedValue(new Error('request failed'));

    render(
      <FavoritesProvider>
        <Consumer />
      </FavoritesProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('count')).toHaveTextContent('1');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Toggle second' }));

    expect(
      await screen.findByText('request failed')
    ).toBeInTheDocument();
    expect(screen.getByTestId('count')).toHaveTextContent('1');
  });

  it('shows load errors and supports storage refresh', async () => {
    localStorage.setItem('profileId', '1');
    mocks.listFavorites.mockRejectedValueOnce(new Error('offline'));

    render(
      <FavoritesProvider>
        <Consumer />
      </FavoritesProvider>
    );

    expect(await screen.findByText('offline')).toBeInTheDocument();

    mocks.listFavorites.mockResolvedValueOnce([
      { id: 1, title: 'First' }
    ]);
    fireEvent(window, new Event('storage'));

    await waitFor(() => {
      expect(screen.getByTestId('count')).toHaveTextContent('1');
    });
  });
});
