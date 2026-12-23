'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { clearSession, setToken } from '@/lib/auth';

export default function LoginPage() {
  const router = useRouter();

  const API_URL = process.env.NEXT_PUBLIC_API_URL;

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function login() {
    setError('');

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ username, password })
      });

      if (!response.ok) {
        setError('Invalid username or password');
        return;
      }

      const data = await response.json();

      clearSession();
      setToken(data.token);

      router.push('/profiles');
    } catch (err) {
      console.error(err);
      setError('Unable to login');
    }
  }

  return (
    <main
      className="
        relative
        flex
        min-h-screen
        items-center
        justify-center
        overflow-hidden
        bg-[#050b18]
        px-6
        text-white
      "
    >

      <div className="absolute -left-32 top-0 h-96 w-96 rounded-full bg-blue-600/20 blur-3xl" />
      <div className="absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />

      <div
        className="
          relative
          w-full
          max-w-md
          rounded-3xl
          border
          border-white/10
          bg-white/[0.04]
          p-8
          shadow-2xl
          shadow-blue-900/20
          backdrop-blur
          sm:p-10
        "
      >

        <div className="mb-8 flex items-center gap-3">

          <span
            className="
              flex
              h-12
              w-12
              items-center
              justify-center
              rounded-2xl
              bg-gradient-to-br
              from-blue-500
              to-blue-700
              text-xl
              font-bold
              shadow-lg
              shadow-blue-900/40
            "
          >
            B
          </span>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-blue-400/80">
              BlueStreams
            </p>
            <h1 className="mt-0.5 text-2xl font-black tracking-tight">
              Welcome back
            </h1>
          </div>

        </div>

        <p className="mb-6 text-sm text-zinc-400">
          Sign in to your movies, shows and music.
        </p>

        <input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              void login();
            }
          }}
          className="
            mb-4
            w-full
            rounded-xl
            border
            border-white/10
            bg-[#0a1322]
            px-4
            py-3.5
            text-sm
            text-white
            outline-none
            transition
            placeholder:text-zinc-600
            focus:border-blue-500/60
            focus:bg-[#0d1930]
          "
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              void login();
            }
          }}
          className="
            mb-6
            w-full
            rounded-xl
            border
            border-white/10
            bg-[#0a1322]
            px-4
            py-3.5
            text-sm
            text-white
            outline-none
            transition
            placeholder:text-zinc-600
            focus:border-blue-500/60
            focus:bg-[#0d1930]
          "
        />

        <button
          type="button"
          onClick={login}
          className="
            w-full
            rounded-full
            bg-blue-600
            px-6
            py-3.5
            text-sm
            font-bold
            text-white
            shadow-lg
            shadow-blue-900/40
            transition
            hover:scale-[1.01]
            hover:bg-blue-500
            active:scale-[0.99]
          "
        >
          Login
        </button>

        {error && (
          <p className="mt-4 text-sm text-red-400">{error}</p>
        )}

      </div>

    </main>
  );
}
