import { beforeEach, describe, expect, it } from 'vitest';

import {
  clearProgress,
  getProgressPercent,
  readProgress,
  saveProgress
} from './progress';

describe('progress helpers', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('saves and reads progress', () => {
    saveProgress(7, 30.9, 120.8);

    const stored = readProgress(7);

    expect(stored?.currentTime).toBe(30);
    expect(stored?.duration).toBe(120);
    expect(stored?.updatedAt).toBeTypeOf('number');
    expect(getProgressPercent(7)).toBe(25);
  });

  it('ignores invalid input and malformed stored values', () => {
    saveProgress(1, Number.NaN, 100);
    saveProgress(1, 10, 0);
    expect(readProgress(1)).toBeNull();

    localStorage.setItem(
      'progress-2',
      JSON.stringify({ currentTime: 'bad', duration: 10 })
    );
    expect(readProgress(2)).toBeNull();

    localStorage.setItem('progress-3', '{broken');
    expect(readProgress(3)).toBeNull();
  });

  it('clamps percentages and clears progress', () => {
    saveProgress(4, 500, 100);
    expect(getProgressPercent(4)).toBe(100);

    saveProgress(5, 10, 100);
    expect(getProgressPercent(5)).toBe(10);

    clearProgress(5);
    expect(readProgress(5)).toBeNull();
    expect(getProgressPercent(99)).toBe(0);
  });
});
