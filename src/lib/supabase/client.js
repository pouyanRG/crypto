"use client";

import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseConfig, supabaseCookieOptions } from "./config";

let browserClient;

/**
 * Return one browser client for the whole application. A missing local
 * configuration is handled by the auth provider instead of throwing during
 * server rendering or in component tests.
 */
export function getSupabaseBrowserClient() {
  if (typeof window === "undefined") return null;

  const config = getSupabaseConfig();
  if (!config) return null;

  if (!browserClient) {
    browserClient = createBrowserClient(config.url, config.key, {
      cookieOptions: supabaseCookieOptions,
    });
  }

  return browserClient;
}
