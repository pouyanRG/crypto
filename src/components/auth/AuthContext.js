"use client";

import { createContext, useContext } from "react";

/**
 * @type {import("react").Context<{
 *   user: import("@supabase/supabase-js").User | null;
 *   loading: boolean;
 *   error: string | null;
 *   supabase: import("@supabase/supabase-js").SupabaseClient | null;
 * }>}
 */
export const AuthContext = createContext({
  user: null,
  loading: false,
  error: null,
  supabase: null,
});

export function useAuth() {
  return useContext(AuthContext);
}
