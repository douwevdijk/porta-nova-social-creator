const IG_APP_ID = import.meta.env.VITE_INSTAGRAM_APP_ID || '';
const FUNCTIONS_BASE = import.meta.env.VITE_FUNCTIONS_BASE || '';
const REDIRECT_URI = window.location.origin + '/';
const STORAGE_KEY = 'pn_instagram_session';

export interface InstagramSession {
  accessToken: string;
  userId: string;
  username: string;
  expiresAt: number;
}

// ─── OAuth ──────────────────────────────────────────────────────────────────

export function startLogin(): void {
  const params = new URLSearchParams({
    client_id: IG_APP_ID,
    redirect_uri: REDIRECT_URI,
    scope: 'instagram_business_basic,instagram_business_content_publish',
    response_type: 'code',
  });
  window.location.href = `https://www.instagram.com/oauth/authorize?${params}`;
}

export async function handleCallback(code: string): Promise<InstagramSession> {
  const res = await fetch(`${FUNCTIONS_BASE}/exchangeToken`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, redirectUri: REDIRECT_URI }),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Token exchange failed');
  }

  const session: InstagramSession = await res.json();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  return session;
}

export function getSession(): InstagramSession | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;

  try {
    const session: InstagramSession = JSON.parse(raw);
    if (isTokenExpired(session)) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return session;
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export function logout(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function isTokenExpired(session: InstagramSession): boolean {
  return Date.now() > session.expiresAt;
}

// ─── Publishing ─────────────────────────────────────────────────────────────

export async function publishPost(
  blob: Blob,
  caption: string,
  session: InstagramSession
): Promise<{ postId: string; permalink: string | null }> {
  // Convert blob to base64
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const imageBase64 = btoa(binary);

  const res = await fetch(`${FUNCTIONS_BASE}/publishPost`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      imageBase64,
      caption,
      accessToken: session.accessToken,
      userId: session.userId,
    }),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Publishing failed');
  }

  return res.json();
}
