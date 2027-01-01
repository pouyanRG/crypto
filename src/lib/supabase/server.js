import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabaseConfig, supabaseCookieOptions } from "./config";
import { hasVerifiedEmail } from "../authUtils";

/**
 * Create a request-scoped server client. Never share this client between
 * requests because its cookie adapters belong to one incoming request.
 */
export async function createSupabaseServerClient() {
  const config = getSupabaseConfig();
  if (!config) return null;

  const cookieStore = await cookies();

  return createServerClient(config.url, config.key, {
    cookieOptions: supabaseCookieOptions,
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server Components cannot write cookies. The proxy refreshes and
          // writes them on the response; route handlers can write them here.
        }
      },
    },
  });
}

/**
 * getUser validates the access token with Supabase Auth. Do not replace this
 * with a trust-the-cookie getSession check when establishing server identity.
 */
export async function getSupabaseUser() {
  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return null;

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    return error || !hasVerifiedEmail(user) ? null : user;
  } catch {
    return null;
  }
}
