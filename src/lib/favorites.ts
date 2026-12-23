'use client';

import { getProfileId, getToken } from './auth';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export type FavoriteItem = {
  id: number;
  title?: string;
  poster?: string | null;
  mediaType?: string;
  genre?: string | null;
  seriesTitle?: string | null;
  seasonNumber?: number;
  episodeNumber?: number;
  year?: number | string | null;
};

function requestHeaders(): Record<string, string> | null {
  const profileId = getProfileId();

  if (!profileId) {
    return null;
  }

  const headers: Record<string, string> = {
    'X-Profile-Id': profileId
  };

  const token = getToken();

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return headers;
}

export async function listFavorites(): Promise<FavoriteItem[]> {
  const headers = requestHeaders();

  if (!headers) {
    return [];
  }

  const response = await fetch(`${API_URL}/favorites`, {
    headers,
    cache: 'no-store'
  });

  if (!response.ok) {
    throw new Error(`Request failed (${response.status})`);
  }

  const data = await response.json();

  return Array.isArray(data) ? (data as FavoriteItem[]) : [];
}

export async function addFavorite(
  mediaId: number
): Promise<FavoriteItem | null> {
  const headers = requestHeaders();

  if (!headers) {
    throw new Error('No profile selected');
  }

  const response = await fetch(`${API_URL}/favorites/${mediaId}`, {
    method: 'POST',
    headers
  });

  if (!response.ok) {
    throw new Error(`Request failed (${response.status})`);
  }

  const text = await response.text();

  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text) as FavoriteItem;
  } catch {
    return null;
  }
}

export async function removeFavorite(mediaId: number): Promise<void> {
  const headers = requestHeaders();

  if (!headers) {
    throw new Error('No profile selected');
  }

  const response = await fetch(`${API_URL}/favorites/${mediaId}`, {
    method: 'DELETE',
    headers
  });

  if (!response.ok) {
    throw new Error(`Request failed (${response.status})`);
  }
}
