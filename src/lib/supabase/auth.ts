import { cache } from "react";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { getSafeRedirectPath } from "../authRedirect";
import { createSupabaseServerClient } from "./server";

/** Validate the current user on the server, never just from local storage. */
export const getAuthUser = cache(async (): Promise<User | null> => {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getUser();

    if (error) return null;
    return data.user;
  } catch {
    return null;
  }
});

/** Guard a private page and preserve a safe destination for after login. */
export async function requireAuthUser(path: string): Promise<User> {
  const user = await getAuthUser();

  if (!user) {
    const next = getSafeRedirectPath(path);
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }

  return user;
}
