'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import IptvSection from '@/components/admin/IptvSection';
import MusicLibrarySection from '@/components/admin/MusicLibrarySection';
import MusicSection from '@/components/admin/MusicSection';
import OverviewSection from '@/components/admin/OverviewSection';
import ProfilesSection from '@/components/admin/ProfilesSection';
import QueueSection from '@/components/admin/QueueSection';
import SystemSection from '@/components/admin/SystemSection';
import UsersSection from '@/components/admin/UsersSection';
import PageTopBar from '@/components/layout/PageTopBar';
import SiteShell from '@/components/layout/SiteShell';
import { clearSession } from '@/lib/auth';
import type { AdminTab } from '@/lib/admin';

const TABS: {
  id: AdminTab;
  label: string;
}[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'users', label: 'Users' },
  { id: 'profiles', label: 'Profiles' },
  { id: 'iptv', label: 'IPTV' },
  { id: 'queue', label: 'Queue' },
  { id: 'music', label: 'Music' },
  { id: 'library', label: 'Music library' },
  { id: 'system', label: 'System' }
];

export default function AdminPage() {
  const router = useRouter();

  const [tab, setTab] = useState<AdminTab>('overview');

  function logout() {
    clearSession();
    router.replace('/login');
  }

  return (
    <SiteShell>

      <PageTopBar eyebrow="Administration" title="Admin console" />

      <div className="space-y-6 p-4 pb-16 sm:p-6 lg:p-10">

        <section
          className="
            relative
            overflow-hidden
            rounded-3xl
            bg-gradient-to-br
            from-blue-600
            via-blue-800
            to-[#050b18]
            p-6
            sm:p-8
            lg:p-10
          "
        >

          <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-cyan-400/20 blur-3xl" />

          <div className="relative">

            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-blue-100/70">
              Administration
            </p>

            <h2 className="mt-2 text-4xl font-black tracking-tight sm:text-5xl">
              Control your server
            </h2>

            <p className="mt-3 max-w-2xl text-sm text-blue-100/70">
              Manage users and profiles, monitor IPTV providers, and keep your
              media library healthy.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">

              <Link
                href="/"
                className="
                  rounded-full
                  bg-white
                  px-5
                  py-2.5
                  text-sm
                  font-bold
                  text-black
                  shadow-xl
                  transition
                  hover:scale-105
                  hover:bg-blue-50
                "
              >
                Back to app
              </Link>

              <Link
                href="/admin/music"
                className="
                  rounded-full
                  border
                  border-white/25
                  bg-white/10
                  px-5
                  py-2.5
                  text-sm
                  font-semibold
                  text-white
                  backdrop-blur
                  transition
                  hover:bg-white/20
                "
              >
                Music downloader
              </Link>

              <button
                type="button"
                onClick={logout}
                className="
                  rounded-full
                  border
                  border-white/10
                  bg-black/20
                  px-5
                  py-2.5
                  text-sm
                  font-semibold
                  text-zinc-200
                  transition
                  hover:bg-black/30
                  hover:text-white
                "
              >
                Log out
              </button>

            </div>

          </div>

        </section>

        <nav className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">

          {TABS.map((item) => (
            <button
              type="button"
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`
                shrink-0
                rounded-full
                px-4
                py-2
                text-sm
                font-semibold
                transition
                ${
                  tab === item.id
                    ? 'bg-blue-500 text-white'
                    : 'border border-white/5 bg-white/[0.03] text-zinc-400 hover:bg-white/[0.07] hover:text-white'
                }
              `}
            >
              {item.label}
            </button>
          ))}

        </nav>

        {tab === 'overview' && (
          <OverviewSection onNavigate={setTab} />
        )}

        {tab === 'users' && (
          <UsersSection onNavigate={setTab} />
        )}

        {tab === 'profiles' && <ProfilesSection />}

        {tab === 'iptv' && <IptvSection />}

        {tab === 'queue' && <QueueSection />}

        {tab === 'music' && <MusicSection />}

        {tab === 'library' && <MusicLibrarySection />}

        {tab === 'system' && <SystemSection />}

      </div>

    </SiteShell>
  );
}
