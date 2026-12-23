import { fireEvent, render, screen } from '@testing-library/react';
import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  useFavorites: vi.fn()
}));

vi.mock('@/app/context/FavoritesProvider', () => ({
  useFavorites: mocks.useFavorites
}));

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: ReactNode;
  } & AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} {...props}>
      {children}
    </a>
  )
}));

vi.mock('@/components/layout/SiteShell', () => ({
  default: ({ children }: { children: ReactNode }) => (
    <div data-testid="site-shell">{children}</div>
  )
}));

vi.mock('@/components/layout/PageTopBar', () => ({
  default: ({ title }: { title: string }) => (
    <div data-testid="page-top-bar">{title}</div>
  )
}));

import FavoritesPage from './page';

function favoritesState(overrides: Record<string, unknown> = {}) {
  return {
    favorites: [],
    favoriteIds: new Set<number>(),
    isFavorite: () => false,
    toggleFavorite: vi.fn(),
    refresh: vi.fn(),
    loading: false,
    error: '',
    ...overrides
  };
}

describe('FavoritesPage', () => {
  beforeEach(() => {
    mocks.useFavorites.mockReset();
  });

  it('renders saved media cards and refreshes', () => {
    const refresh = vi.fn();
    mocks.useFavorites.mockReturnValue(
      favoritesState({
        favorites: [
          {
            id: 1,
            title: 'Saved Movie',
            poster: 'https://img.test/saved.jpg'
          }
        ],
        refresh
      })
    );

    render(<FavoritesPage />);

    expect(
      screen.getByRole('heading', { name: 'My List' })
    ).toBeInTheDocument();
    expect(screen.getByText('1 saved title.')).toBeInTheDocument();
    expect(screen.getByText('Saved Movie')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('renders loading, empty and error states', () => {
    mocks.useFavorites.mockReturnValue(
      favoritesState({ loading: true })
    );

    const { unmount } = render(<FavoritesPage />);
    expect(screen.getByText('Loading your saved titles...')).toBeInTheDocument();
    unmount();

    mocks.useFavorites.mockReturnValue(favoritesState());

    const empty = render(<FavoritesPage />);
    expect(screen.getByText('Your list is empty')).toBeInTheDocument();
    empty.unmount();

    mocks.useFavorites.mockReturnValue(
      favoritesState({ error: 'Could not load favorites' })
    );

    render(<FavoritesPage />);
    expect(screen.getByText('Could not load favorites')).toBeInTheDocument();
  });
});
