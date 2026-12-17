import { beforeEach, describe, expect, it } from 'vitest';

import {
  clearSession,
  getProfileId,
  getProfileName,
  getRole,
  getToken,
  getTokenPayload,
  hasAnyCredential,
  isAdmin,
  isTokenExpired,
  setProfile,
  setToken
} from './auth';

function tokenWithPayload(
  payload: Record<string, unknown>
): string {
  const encoded = btoa(JSON.stringify(payload))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  return `header.${encoded}.signature`;
}

describe('auth storage helpers', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('stores and clears the session', () => {
    setToken('token-123');
    setProfile(42, 'Main');

    expect(getToken()).toBe('token-123');
    expect(getProfileId()).toBe('42');
    expect(getProfileName()).toBe('Main');
    expect(hasAnyCredential()).toBe(true);

    clearSession();

    expect(getToken()).toBeNull();
    expect(getProfileId()).toBeNull();
    expect(getProfileName()).toBeNull();
    expect(hasAnyCredential()).toBe(false);
  });

  it('decodes role and admin state from the JWT payload', () => {
    const token = tokenWithPayload({ groups: ['ADMIN'] });

    expect(getTokenPayload(token)?.groups).toEqual(['ADMIN']);
    expect(getRole(token)).toBe('ADMIN');
    setToken(token);
    expect(isAdmin()).toBe(true);
  });

  it('supports string role claims', () => {
    const token = tokenWithPayload({ groups: 'USER' });

    expect(getRole(token)).toBe('USER');
    expect(isAdmin()).toBe(false);
  });

  it('detects expired and non-expired tokens', () => {
    const past = tokenWithPayload({ exp: 1 });
    const future = tokenWithPayload({
      exp: Math.floor(Date.now() / 1000) + 3600
    });

    expect(isTokenExpired(past)).toBe(true);
    expect(isTokenExpired(future)).toBe(false);
  });

  it('returns null for malformed tokens', () => {
    expect(getTokenPayload('not-a-jwt')).toBeNull();
    expect(getTokenPayload('header.%%%.signature')).toBeNull();
  });
});
