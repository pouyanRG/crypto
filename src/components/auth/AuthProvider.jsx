"use client";

import { useEffect, useMemo, useState } from "react";
import { getSupabaseBrowserClient } from "../../lib/supabase/client";
import { AuthContext } from "./AuthContext";

function toErrorMessage(error) {
  return error instanceof Error ? error.message : "Unable to restore your session.";
}

export default function AuthProvider({ children }) {
  const [state, setState] = useState({
    user: null,
    loading: true,
    error: null,
    supabase: null,
  });

  useEffect(() => {
    let active = true;
    let client;
    let subscription;

    const initialize = async () => {
      try {
        client = getSupabaseBrowserClient();

        const { data } = client.auth.onAuthStateChange((_event, session) => {
          if (!active) return;

          setState({
            user: session?.user ?? null,
            loading: false,
            error: null,
            supabase: client,
          });
          window.dispatchEvent(new Event("supabase:auth"));
        });

        if (!active) {
          data.subscription.unsubscribe();
          return;
        }
        subscription = data.subscription;

        const { data: sessionData, error } = await client.auth.getSession();
        if (!active) return;

        setState({
          user: error ? null : sessionData.session?.user ?? null,
          loading: false,
          error: error?.message ?? null,
          supabase: client,
        });
      } catch (error) {
        if (!active) return;
        setState({
          user: null,
          loading: false,
          error: toErrorMessage(error),
          supabase: client ?? null,
        });
      }
    };

    void initialize();

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, []);

  const value = useMemo(() => state, [state]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
