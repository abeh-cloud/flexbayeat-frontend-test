// src/features/Auth/services/serverActions.ts
'use server';
import { cookies } from 'next/headers';
import { TokenResponseData } from '../types';

// commitSessionAction — stores access + refresh tokens only
export async function commitSessionAction(data: TokenResponseData): Promise<{ success: boolean }> {
  const cookieStore = await cookies();
  const base = {
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  };
  cookieStore.set('fb_session', data.access_token, base);
  cookieStore.set('fb_refresh_token', data.refresh_token, { 
    ...base, 
    httpOnly: true 
  });
  return { success: true };
}

// NEW — called from client after decoding token
export async function setUserRoleAction(role: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set('fb_user_role', role, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
}


export async function commitOtpVerifiedAction(contact: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set('fb_otp_verified', contact, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 60 * 10, // 10 minutes
  });
}


export async function checkOtpVerifiedAction(): Promise<boolean> {
  const cookieStore = await cookies();
  return !!cookieStore.get('fb_otp_verified')?.value;
}

export async function setStayLoggedInAction(value: boolean): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set('fb_stay_logged_in', String(value), {
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    // Long-lived — persists across sessions intentionally
    maxAge: 60 * 60 * 24 * 365,
  });
}
 

// destroySessionAction — delete all three
export async function destroySessionAction(): Promise<{ success: boolean }> {
  const cookieStore = await cookies();
  cookieStore.delete('fb_session');
  cookieStore.delete('fb_refresh_token');
  cookieStore.delete('fb_user_role');
  cookieStore.delete('fb_otp_verified');
  return { success: true };
}

/**
 * Server Action: Refreshes expired JWT access token using the httpOnly fb_refresh_token cookie.
 * Works seamlessly from client Axios interceptors because httpOnly cookies cannot be read by js-cookie.
 */
export async function refreshSessionAction(): Promise<{ access_token: string | null }> {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get('fb_refresh_token')?.value;
  if (!refreshToken) {
    return { access_token: null };
  }

  const backendUrl = (process.env.NEXT_PUBLIC_API_URL || 'http://3.250.40.253:5000').replace(/\/$/, '');

  try {
    const res = await fetch(`${backendUrl}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
      cache: 'no-store',
    });

    if (!res.ok) {
      await destroySessionAction();
      return { access_token: null };
    }

    const data = (await res.json()) as Partial<TokenResponseData>;
    if (!data.access_token || !data.refresh_token) {
      await destroySessionAction();
      return { access_token: null };
    }

    await commitSessionAction({
      access_token: data.access_token,
      refresh_token: data.refresh_token,
    });

    return { access_token: data.access_token };
  } catch {
    return { access_token: null };
  }
}

/**
 * Server Action: Reads the httpOnly refresh token to pass to POST /auth/logout before clearing cookies.
 */
export async function getRefreshTokenForLogoutAction(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get('fb_refresh_token')?.value ?? null;
}