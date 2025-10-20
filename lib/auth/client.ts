"use client";

// Client-side helper hooks built on top of next-auth
// These imports assume next-auth/react is available at runtime.
// In environments without next-auth installed, avoid importing from this module.
import { useSession, signIn, signOut } from 'next-auth/react';

export function useCurrentUser() {
  const { data, status } = useSession();
  return { user: data?.user ?? null, status } as { user: any | null; status: 'loading' | 'unauthenticated' | 'authenticated' };
}

export function useRequireRole(allowed: string | string[]) {
  const { user, status } = useCurrentUser();
  const allowedArr = Array.isArray(allowed) ? allowed : [allowed];
  const role = (user as any)?.role ?? 'guest';
  const ok = allowedArr.includes(role) || (role === 'admin' && allowedArr.includes('influencer'));
  return { ok, user, status };
}

export { signIn, signOut };
