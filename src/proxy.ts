import type { NextRequest } from "next/server";
import { updateSupabaseSession } from "./lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSupabaseSession(request);
}

export const config = {
  matcher: [
    "/",
    "/login",
    "/market/:path*",
    "/exchanges/:path*",
    "/discover/:path*",
    "/compare/:path*",
    "/coin/:path*",
    "/watchlist/:path*",
    "/profile/:path*",
    "/auth/:path*",
  ],
};
