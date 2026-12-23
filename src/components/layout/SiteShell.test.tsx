import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setToken } from '@/lib/auth';

const mocks = vi.hoisted(() => ({
  pathname: '/movies',
  replace: vi.fn(),
  push: vi.fn(),
  role: 'ADMIN',
  profileName: 'Sergio'
}));

vi.mock('next/navigation', () => ({
  usePathname: () => mocks.pathname,
  useRouter: () => ({
    replace: mocks.replace,
    push: mocks.push
  })
}));

vi.mock('@/lib/useSession', () => ({
  useSession: () => ({
    role: mocks.role,
    profileName: mocks.profileName
  })
}));

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: React.ReactNode;
  } & React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} {...props}>
      {children}
    </a>
  )
}));

import SiteShell from './SiteShell';

describe('SiteShell', () => {
  beforeEach(() => {
    localStorage.clear();
    mocks.pathname = '/movies';
    mocks.role = 'ADMIN';
    mocks.replace.mockReset();
    mocks.push.mockReset();
  });

  it('renders browse navigation, search and profile actions outside music', () => {
    setToken('session-token');

    render(
      <SiteShell>
        <div>Page content</div>
      </SiteShell>
    );

    expect(screen.getByText('Page content')).toBeInTheDocument();
    expect(screen.getAllByText('Movies').length).toBeGreaterThan(0);
    expect(
      screen.getAllByRole('link', { name: 'Music' })[0]
    ).toHaveAttribute('href', '/music');
    expect(
      screen.getAllByRole('link', { name: 'Live TV' })[0]
    ).toHaveAttribute('href', '/tv');
    expect(screen.queryByText('Recently Played')).not.toBeInTheDocument();
    expect(screen.getByText('Sergio')).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText('Search library...');
    fireEvent.change(searchInput, { target: { value: 'matrix' } });
    fireEvent.submit(searchInput.closest('form')!);

    expect(mocks.push).toHaveBeenCalledWith('/search?q=matrix');

    fireEvent.click(screen.getByRole('button', { name: 'Log out' }));
    expect(mocks.replace).toHaveBeenCalledWith('/login');
  });

  it('keeps the music library and collection navigation for music pages', () => {
    mocks.pathname = '/music';
    mocks.role = 'USER';

    render(
      <SiteShell>
        <div>Music content</div>
      </SiteShell>
    );

    expect(
      screen.getAllByRole('link', { name: 'Your Library' })[0]
    ).toHaveAttribute('href', '/music');
    expect(screen.getAllByText('Recently Played').length).toBeGreaterThan(0);
    expect(screen.getAllByText('On Repeat').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Most Played').length).toBeGreaterThan(0);
    expect(screen.queryByPlaceholderText('Search library...')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument();
    expect(screen.getByText('Music')).toBeInTheDocument();
  });

  it('uses streaming as the home section and ignores blank searches', () => {
    mocks.pathname = '/';

    render(
      <SiteShell>
        <div>Home content</div>
      </SiteShell>
    );

    expect(screen.getByText('Streaming')).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText('Search library...');
    fireEvent.submit(searchInput.closest('form')!);

    expect(mocks.push).not.toHaveBeenCalled();
  });
});
