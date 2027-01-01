"use client";

import { useAuth } from "./authContext";

/* Supabase stores the session under `sb-<project-ref>-auth-token`; large
   sessions are split into `.0`, `.1`, … chunks. This parser is retained for
   compatibility with older stored sessions. Runtime auth state now comes from
   AuthProvider, which verifies the user instead of trusting stored JSON. */
const SESSION_KEY_PATTERN = /^sb-.+-auth-token(?:\.(\d+))?$/i;

function decodePayload(raw) {
  if (typeof raw !== "string" || raw.length === 0) return null;

  let text = raw;
  if (text.startsWith("base64-")) {
    try {
      text = atob(text.slice(7));
    } catch {
      return null;
    }
  }

  try {
    const parsed = JSON.parse(text);
    const session = Array.isArray(parsed) ? parsed[0] : parsed;
    return session && typeof session?.user?.id === "string" ? session : null;
  } catch {
    return null;
  }
}

/**
 * Rebuilds a legacy session from cookie/localStorage entries, joining split
 * chunks. New authentication flows should use useAuth rather than this helper.
 * @param {Array<[string, string]>} entries
 */
export function sessionFromEntries(entries) {
  /** @type {Map<string, Array<[number, string]>>} */
  const groups = new Map();

  for (const [key, value] of entries) {
    const match = SESSION_KEY_PATTERN.exec(key);
    if (!match) continue;
    const name = key.replace(/\.\d+$/, "");
    const index = match[1] ? Number(match[1]) : 0;
    const chunks = groups.get(name) ?? [];
    chunks.push([index, value]);
    groups.set(name, chunks);
  }

  for (const chunks of groups.values()) {
    chunks.sort(([a], [b]) => a - b);
    const session = decodePayload(chunks.map(([, value]) => value).join(""));
    if (session) return session;
  }

  return null;
}

/** Current verified user and initialization state from the shared provider. */
export function useAuthUser() {
  const { user, loading } = useAuth();
  return { user, loading };
}
