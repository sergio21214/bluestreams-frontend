import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import MusicCard from './MusicCard';

describe('MusicCard', () => {
  it('renders artwork, title, subtitle, badge and active state', () => {
    render(
      <MusicCard
        image="https://img.test/cover.jpg"
        title="Song"
        subtitle="Artist"
        badge="NEW"
        active
        round
      />
    );

    expect(screen.getByText('Song')).toBeInTheDocument();
    expect(screen.getByText('Artist')).toBeInTheDocument();
    expect(screen.getByText('NEW')).toBeInTheDocument();

    const image = screen.getByRole('img', { name: 'Song' });
    expect(image).toHaveAttribute('src', 'https://img.test/cover.jpg');
    expect(image.className).toContain('rounded-full');
  });

  it('falls back to a note when the image is missing or broken', () => {
    const { rerender } = render(<MusicCard title="No art" />);

    expect(screen.getByText('♪')).toBeInTheDocument();

    rerender(
      <MusicCard image="https://img.test/broken.jpg" title="Broken" />
    );

    fireEvent.error(screen.getByRole('img', { name: 'Broken' }));
    expect(screen.getByText('♪')).toBeInTheDocument();
  });

  it('handles card clicks and play button clicks', () => {
    const onClick = vi.fn();
    const onPlay = vi.fn();

    const { rerender } = render(
      <MusicCard title="Clickable" onClick={onClick} />
    );

    fireEvent.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <MusicCard title="Playable" onPlay={onPlay} />
    );

    fireEvent.click(
      screen.getByRole('button', { name: 'Play Playable' })
    );
    expect(onPlay).toHaveBeenCalledTimes(1);
  });
});
