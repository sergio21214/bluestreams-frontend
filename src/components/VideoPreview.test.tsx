import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import VideoPreview from './VideoPreview';

describe('VideoPreview', () => {
  beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(
      undefined
    );
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(
      () => {}
    );
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(
      () => {}
    );
  });

  it('loads a direct video source and cleans it up on unmount', () => {
    const { container, unmount } = render(
      <VideoPreview
        src="https://media.test/video.mp4"
        className="preview"
      />
    );

    const video = container.querySelector('video')!;

    expect(video).toHaveAttribute(
      'src',
      'https://media.test/video.mp4'
    );
    expect(video).toHaveAttribute('loop');
    expect(video.muted).toBe(true);
    expect(video.className).toContain('preview');

    unmount();

    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled();
    expect(HTMLMediaElement.prototype.load).toHaveBeenCalled();
    expect(video).not.toHaveAttribute('src');
  });

  it('does nothing when no source is provided', () => {
    const { container } = render(<VideoPreview />);

    const video = container.querySelector('video')!;

    expect(video).not.toHaveAttribute('src');
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
  });
});
