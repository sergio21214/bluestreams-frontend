import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import PageTopBar from './PageTopBar';

describe('PageTopBar', () => {
  it('renders eyebrow, title and optional action', () => {
    const { rerender } = render(
      <PageTopBar eyebrow="Browse" title="Movies" />
    );

    expect(screen.getByText('Browse')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Movies' })).toBeInTheDocument();

    rerender(
      <PageTopBar
        eyebrow="Admin"
        title="Console"
        action={<button type="button">Action</button>}
      />
    );

    expect(screen.getByText('Admin')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Action' })).toBeInTheDocument();
  });
});
