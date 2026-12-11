"use client";

import { useSyncExternalStore } from "react";

/* Supabase stores the session under `sb-<project-ref>-auth-token`; large
   sessions are split into `.0`, `.1`, … chunks. Reading those keys directly
   keeps the header honest without booting a Supabase client on every page —
   the authentication flow itself is not wired up yet. */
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
 * Rebuilds a session from cookie/localStorage entries, joining split chunks.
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

function readEntries() {
  /** @type {Array<[string, string]>} */
  const entries = [];

  if (typeof document !== "undefined") {
    for (const part of document.cookie.split(";")) {
      const separator = part.indexOf("=");
      if (separator === -1) continue;
      const key = part.slice(0, separator).trim();
      if (!key) continue;
      let value = part.slice(separator + 1);
      try {
        value = decodeURIComponent(value);
      } catch {
        /* keep the raw value when it is not URI-encoded */
      }
      entries.push([key, value]);
    }
  }

  try {
    const storage = typeof window === "undefined" ? null : window.localStorage;
    for (let index = 0; index < (storage?.length ?? 0); index += 1) {
      const key = storage.key(index);
      if (!key) continue;
      entries.push([key, storage.getItem(key) ?? ""]);
    }
  } catch {
    /* private mode / disabled storage: fall back to cookies only */
  }

  return entries;
}

function readUserId() {
  if (typeof window === "undefined") return null;
  return sessionFromEntries(readEntries())?.user?.id ?? null;
}

function subscribe(onChange) {
  if (typeof window === "undefined") return () => {};

  window.addEventListener("storage", onChange);
  window.addEventListener("focus", onChange);
  /* Supabase emits this event in the same tab after a sign-in/sign-out. */
  window.addEventListener("supabase:auth", onChange);

  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener("focus", onChange);
    window.removeEventListener("supabase:auth", onChange);
  };
}

const getServerSnapshot = () => null;

/**
 * Current signed-in user, or null. React swaps in the browser snapshot right
 * after hydrating, so the server render stays stable and the button settles
 * on the real affordance without a mismatch warning.
 */
export function useAuthUser() {
  const userId = useSyncExternalStore(subscribe, readUserId, getServerSnapshot);
  return { user: userId ? { id: userId } : null };
}
