import { fireEvent, render, screen } from '@testing-library/react';
import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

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

vi.mock('./VideoPreview', () => ({
  default: ({ src }: { src: string }) => (
    <div data-testid="video-preview" data-src={src} />
  )
}));

import type { MediaItem } from '@/lib/types';
import MediaCard from './MediaCard';

const baseItem: MediaItem = {
  id: 7,
  title: 'Movie',
  poster: 'https://img.test/poster.jpg',
  previewUrl: 'https://stream.test/preview.m3u8',
  year: 2024,
  genre: 'Drama'
};

describe('MediaCard', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders media details and progress', () => {
    localStorage.setItem(
      'progress-7',
      JSON.stringify({
        currentTime: 50,
        duration: 100,
        updatedAt: Date.now()
      })
    );

    render(<MediaCard item={baseItem} />);

    expect(screen.getByText('Movie')).toBeInTheDocument();
    expect(screen.getByText('2024')).toBeInTheDocument();
    expect(screen.getByText('Drama')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '▶ Play' })).toHaveAttribute(
      'href',
      '/watch/7'
    );
    expect(screen.getByRole('link', { name: 'Details' })).toHaveAttribute(
      'href',
      '/title/7'
    );

    const progress = document.querySelector('.bg-blue-500');
    expect(progress).toHaveStyle({ width: '50%' });

    fireEvent.click(
      screen.getByRole('button', { name: 'Add Movie to favorites' })
    );
  });

  it('falls back to the thumbnail and placeholder when needed', () => {
    const { container } = render(
      <MediaCard
        item={{
          id: 8,
          title: 'Fallback',
          poster: 'N/A',
          thumbnailUrl: 'https://img.test/thumb.jpg'
        }}
      />
    );

    expect(screen.getByRole('img', { name: 'Fallback' })).toHaveAttribute(
      'src',
      'https://img.test/thumb.jpg'
    );

    container.firstElementChild &&
      fireEvent.mouseLeave(container.firstElementChild);

    expect(screen.getByText('Fallback')).toBeInTheDocument();
  });

  it('shows a placeholder and preview on hover', () => {
    const { container, rerender } = render(
      <MediaCard item={{ id: 9 }} />
    );

    expect(screen.getByText('Untitled')).toBeInTheDocument();
    expect(screen.getByText('▶')).toBeInTheDocument();

    rerender(<MediaCard item={{ ...baseItem, id: 9 }} />);

    fireEvent.mouseEnter(container.firstElementChild as Element);

    expect(screen.getByTestId('video-preview')).toHaveAttribute(
      'data-src',
      'https://stream.test/preview.m3u8'
    );
  });
});
