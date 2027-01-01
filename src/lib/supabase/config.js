export const SUPABASE_CONFIG_MESSAGE =
  "Authentication is not configured. Add the Supabase URL and publishable key to the environment.";

/**
 * Only public Supabase credentials belong in this module. In particular, never
 * use a service-role key in a browser client or in a NEXT_PUBLIC_ variable.
 *
 * The publishable key is the current Supabase API key format. The anon key is
 * kept as a fallback for projects that still use the legacy format.
 */
export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !key) return null;

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
  } catch {
    return null;
  }

  return { url, key };
}

/**
 * These options are shared by the browser and server clients so they read and
 * write the same cookie chunks. The browser client needs to read the session;
 * server-side identity checks still use Supabase's getUser endpoint.
 */
export const supabaseCookieOptions = {
  path: "/",
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
};
