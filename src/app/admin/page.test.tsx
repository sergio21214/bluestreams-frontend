import { fireEvent, render, screen } from '@testing-library/react';
import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getToken, setToken } from '@/lib/auth';

const mocks = vi.hoisted(() => ({
  replace: vi.fn()
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mocks.replace })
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

vi.mock('@/components/admin/OverviewSection', () => ({
  default: ({ onNavigate }: { onNavigate: (tab: string) => void }) => (
    <div data-testid="section-overview">
      <button type="button" onClick={() => onNavigate('users')}>
        Open users
      </button>
    </div>
  )
}));
vi.mock('@/components/admin/UsersSection', () => ({
  default: () => <div data-testid="section-users">Users</div>
}));
vi.mock('@/components/admin/ProfilesSection', () => ({
  default: () => <div data-testid="section-profiles">Profiles</div>
}));
vi.mock('@/components/admin/IptvSection', () => ({
  default: () => <div data-testid="section-iptv">IPTV</div>
}));
vi.mock('@/components/admin/QueueSection', () => ({
  default: () => <div data-testid="section-queue">Queue</div>
}));
vi.mock('@/components/admin/MusicSection', () => ({
  default: () => <div data-testid="section-music">Music</div>
}));
vi.mock('@/components/admin/MusicLibrarySection', () => ({
  default: () => <div data-testid="section-library">Library</div>
}));
vi.mock('@/components/admin/SystemSection', () => ({
  default: () => <div data-testid="section-system">System</div>
}));

import AdminPage from './page';

describe('AdminPage', () => {
  beforeEach(() => {
    localStorage.clear();
    mocks.replace.mockReset();
  });

  it('renders the admin hero and switches through every tab', async () => {
    setToken('admin-token');

    render(<AdminPage />);

    expect(screen.getByText('Control your server')).toBeInTheDocument();
    expect(screen.getByTestId('section-overview')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Music downloader' })
    ).toHaveAttribute('href', '/admin/music');

    fireEvent.click(screen.getByRole('button', { name: 'Open users' }));
    expect(screen.getByTestId('section-users')).toBeInTheDocument();

    const tabs = [
      ['Users', 'section-users'],
      ['Profiles', 'section-profiles'],
      ['IPTV', 'section-iptv'],
      ['Queue', 'section-queue'],
      ['Music', 'section-music'],
      ['Music library', 'section-library'],
      ['System', 'section-system'],
      ['Overview', 'section-overview']
    ];

    for (const [label, testId] of tabs) {
      fireEvent.click(screen.getByRole('button', { name: label }));
      expect(screen.getByTestId(testId)).toBeInTheDocument();
    }

    fireEvent.click(screen.getByRole('button', { name: 'Log out' }));
    expect(getToken()).toBeNull();
    expect(mocks.replace).toHaveBeenCalledWith('/login');
  });
});
