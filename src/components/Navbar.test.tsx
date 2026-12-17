import { fireEvent, render, screen } from '@testing-library/react';
import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  push: vi.fn()
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push })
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

import Navbar from './Navbar';

describe('Navbar', () => {
  beforeEach(() => {
    mocks.push.mockReset();
    Object.defineProperty(window, 'scrollY', {
      configurable: true,
      value: 0
    });
  });

  it('navigates to search results for a non-empty query', () => {
    render(<Navbar />);

    const input = screen.getByPlaceholderText('Search...');
    fireEvent.change(input, { target: { value: 'hello world' } });
    fireEvent.submit(input.closest('form')!);

    expect(mocks.push).toHaveBeenCalledWith(
      '/search?q=hello%20world'
    );
  });

  it('ignores blank searches', () => {
    render(<Navbar />);

    fireEvent.submit(
      screen.getByPlaceholderText('Search...').closest('form')!
    );

    expect(mocks.push).not.toHaveBeenCalled();
  });

  it('hides when scrolling down and shows when scrolling up', () => {
    const { container } = render(<Navbar />);
    const nav = container.querySelector('nav')!;

    expect(nav.className).toContain('translate-y-0');

    Object.defineProperty(window, 'scrollY', {
      configurable: true,
      value: 120
    });
    fireEvent.scroll(window);

    expect(nav.className).toContain('-translate-y-full');

    Object.defineProperty(window, 'scrollY', {
      configurable: true,
      value: 40
    });
    fireEvent.scroll(window);

    expect(nav.className).toContain('translate-y-0');
  });
});
