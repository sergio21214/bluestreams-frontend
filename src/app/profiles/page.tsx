'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import {
  clearSession,
  getToken,
  setProfile
} from '@/lib/auth';
import { useSession } from '@/lib/useSession';

export default function ProfilesPage() {
  const router = useRouter();

  const API_URL = process.env.NEXT_PUBLIC_API_URL;

  const [profiles, setProfiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const { role } = useSession();

  const admin = role === 'ADMIN';

  async function loadProfiles() {
    try {
      const token = getToken();

      const response = await fetch(`${API_URL}/profiles`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      console.log('PROFILE STATUS', response.status);

      const text = await response.text();

      console.log('PROFILE BODY', text);

      if (!response.ok) {
        setError(`Backend returned ${response.status}`);
        setLoading(false);
        return;
      }

      if (!text) {
        setProfiles([]);
        setLoading(false);
        return;
      }

      const data = JSON.parse(text);

      setProfiles(data);
      setLoading(false);
    } catch (err) {
      console.error(err);
      setError('Unable to load profiles');
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }

    void loadProfiles();
  }, [router]);

  function selectProfile(profile: any) {
    setProfile(profile.id, profile.profileName);
    router.push('/');
  }

  function logout() {
    clearSession();
    router.replace('/login');
  }

  if (loading) {
    return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#050b18] px-6 text-white">

        <div className="absolute -left-32 top-0 h-96 w-96 rounded-full bg-blue-600/20 blur-3xl" />
        <div className="absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />

        <div className="relative flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-500/20 border-t-blue-500" />
          <p className="text-sm text-zinc-400">Loading profiles...</p>
        </div>

      </main>
    );
  }

  if (error) {
    return (
      <main className="relative flex min-h-screen flex-col items-center justify-center gap-4 overflow-hidden bg-[#050b18] px-6 text-white">

        <div className="absolute -left-32 top-0 h-96 w-96 rounded-full bg-blue-600/20 blur-3xl" />

        <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 text-xl font-bold shadow-lg shadow-blue-900/40">
          B
        </span>

        <h1 className="relative text-2xl font-black text-red-400">
          Error
        </h1>

        <p className="relative text-sm text-zinc-400">{error}</p>

      </main>
    );
  }

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#050b18] px-6 py-16 text-white">

      <div className="absolute -left-32 top-0 h-96 w-96 rounded-full bg-blue-600/20 blur-3xl" />
      <div className="absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />

      <div className="absolute right-4 top-4 z-10 flex items-center gap-2 sm:right-6 sm:top-6">

        {admin && (
          <Link
            href="/admin"
            className="
              rounded-full
              border
              border-white/10
              bg-white/5
              px-4
              py-2
              text-sm
              font-semibold
              text-zinc-300
              backdrop-blur
              transition
              hover:bg-white/10
              hover:text-white
            "
          >
            Admin
          </Link>
        )}

        <button
          type="button"
          onClick={logout}
          className="
            rounded-full
            border
            border-white/10
            bg-white/5
            px-4
            py-2
            text-sm
            font-semibold
            text-zinc-300
            backdrop-blur
            transition
            hover:bg-white/10
            hover:text-white
          "
        >
          Log out
        </button>

      </div>

      <div className="relative mb-3 flex items-center gap-3">

        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 text-lg font-bold shadow-lg shadow-blue-900/40">
          B
        </span>

        <span className="text-sm font-semibold uppercase tracking-[0.3em] text-blue-400">
          BlueStreams
        </span>

      </div>

      <p className="relative text-xs font-semibold uppercase tracking-[0.25em] text-blue-400/80">
        Profiles
      </p>

      <h1 className="relative mt-2 text-4xl font-black tracking-tight sm:text-5xl">
        Who&apos;s Watching?
      </h1>

      <p className="relative mt-3 text-sm text-zinc-400">
        Choose a profile to continue.
      </p>

      <div className="relative mt-10 flex flex-wrap justify-center gap-6">

        {profiles.map((profile) => (
          <button
            key={profile.id}
            type="button"
            onClick={() => selectProfile(profile)}
            className="
              group
              flex
              w-40
              flex-col
              items-center
              gap-4
              rounded-3xl
              border
              border-white/5
              bg-white/[0.03]
              p-4
              transition
              duration-300
              hover:-translate-y-1
              hover:border-blue-500/40
              hover:bg-white/[0.06]
            "
          >

            <div
              className="
                flex
                h-28
                w-28
                items-center
                justify-center
                rounded-2xl
                border
                border-white/10
                bg-gradient-to-br
                from-blue-500/30
                to-blue-900/30
                text-4xl
                font-black
                text-blue-200
                shadow-xl
                shadow-black/30
              "
            >
              {profile.profileName.charAt(0).toUpperCase()}
            </div>

            <span className="truncate text-sm font-bold text-white transition group-hover:text-blue-300">
              {profile.profileName}
            </span>

          </button>
        ))}

      </div>

      {profiles.length === 0 && (
        <p className="relative mt-8 rounded-2xl border border-white/5 bg-white/[0.02] px-6 py-5 text-sm text-zinc-500">
          No profiles found.
        </p>
      )}

    </main>
  );
}
