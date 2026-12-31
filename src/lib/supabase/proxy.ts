import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getSupabaseConfig } from "./config";

/** Refresh the Supabase session and copy updated cookies to the response. */
export async function updateSupabaseSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  let config: ReturnType<typeof getSupabaseConfig>;
  try {
    config = getSupabaseConfig();
  } catch {
    // Keep public pages usable while the developer configures Supabase.
    return response;
  }

  const supabase = createServerClient(config.url, config.key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });

        response = NextResponse.next({ request });

        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  try {
    // getUser validates the token with Supabase rather than trusting only
    // the contents of a cookie. The proxy refreshes it before rendering.
    await supabase.auth.getUser();
  } catch {
    // A network failure should not take down public pages. Protected pages
    // perform their own authenticated check before rendering private data.
  }

  return response;
}
