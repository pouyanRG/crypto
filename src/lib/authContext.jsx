"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { getSupabaseBrowserClient } from "./supabase/client";
import { SUPABASE_CONFIG_MESSAGE } from "./supabase/config";
import {
  EMAIL_VERIFICATION_MESSAGE,
  hasVerifiedEmail,
} from "./authUtils";

function missingClientResult() {
  return {
    data: null,
    error: new Error(SUPABASE_CONFIG_MESSAGE),
  };
}

async function callWithoutProvider(method, args) {
  const client = getSupabaseBrowserClient();
  if (!client) return missingClientResult();

  try {
    return await client.auth[method](...args);
  } catch (error) {
    return { data: null, error };
  }
}

async function discardClientSession(client) {
  try {
    await client.auth.signOut({ scope: "local" });
  } catch {
    // Local state must still be cleared when the network is unavailable.
  }
}

/* A safe signed-out value keeps components usable in isolation and during
   the first server render. The real provider replaces it after hydration. */
const defaultAuthValue = {
  supabase: null,
  user: null,
  session: null,
  loading: false,
  error: null,
  refresh: async () => {},
  signInWithPassword: (credentials) =>
    callWithoutProvider("signInWithPassword", [credentials]),
  signUp: (credentials) => callWithoutProvider("signUp", [credentials]),
  verifyOtp: (params) => callWithoutProvider("verifyOtp", [params]),
  resetPasswordForEmail: (email, options) =>
    callWithoutProvider("resetPasswordForEmail", [email, options]),
  updateUser: (attributes) => callWithoutProvider("updateUser", [attributes]),
  resend: (credentials) => callWithoutProvider("resend", [credentials]),
  signInWithOAuth: (options) => callWithoutProvider("signInWithOAuth", [options]),
  signOut: (options) =>
    callWithoutProvider("signOut", options ? [options] : []),
};

export const AuthContext = createContext(defaultAuthValue);

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  // The initializer is safe on the server (it returns null). The initial
  // loading state is identical on server and client, avoiding a UI flicker or
  // hydration mismatch while the browser session is verified.
  const [supabase] = useState(() => getSupabaseBrowserClient());
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const applySession = useCallback((nextSession) => {
    setSession(nextSession ?? null);
    setUser(nextSession?.user ?? null);
  }, []);

  const clearSession = useCallback(() => {
    setSession(null);
    setUser(null);
  }, []);

  const refresh = useCallback(async () => {
    const client = supabase ?? getSupabaseBrowserClient();
    if (!client) {
      setLoading(false);
      setError(SUPABASE_CONFIG_MESSAGE);
      return;
    }

    try {
      const {
        data: { session: currentSession },
        error: sessionError,
      } = await client.auth.getSession();

      if (sessionError || !currentSession) {
        clearSession();
        setLoading(false);
        setError(null);
        return;
      }

      // The session cookie is useful for the client state, but identity shown
      // by the application is verified with the Auth server as well.
      const {
        data: { user: verifiedUser },
        error: userError,
      } = await client.auth.getUser();

      if (userError || !verifiedUser) {
        clearSession();
        setLoading(false);
        setError(null);
        return;
      }

      if (!hasVerifiedEmail(verifiedUser)) {
        await discardClientSession(client);
        clearSession();
        setLoading(false);
        setError(EMAIL_VERIFICATION_MESSAGE);
        return;
      }

      setUser(verifiedUser);
      setSession(currentSession);
      setLoading(false);
      setError(null);
    } catch {
      clearSession();
      setLoading(false);
    }
  }, [clearSession, supabase]);

  const runAuth = useCallback(
    async (method, args) => {
      const client = supabase ?? getSupabaseBrowserClient();
      if (!client) return missingClientResult();

      try {
        const result = await client.auth[method](...args);
        if (result.error) return result;

        if (method === "signOut") {
          clearSession();
          setLoading(false);
          setError(null);
          return result;
        }

        // A password sign-up must always finish with an email OTP. If a
        // project accidentally enables autoconfirm, do not leave a session
        // behind; the form will explain the required setting.
        if (method === "signUp" && result.data?.session) {
          await discardClientSession(client);
          clearSession();
          setLoading(false);
          return result;
        }

        if (result.data?.session) {
          const sessionUser =
            result.data.user ?? result.data.session.user ?? null;
          if (!hasVerifiedEmail(sessionUser)) {
            await discardClientSession(client);
            clearSession();
            setLoading(false);
            setError(EMAIL_VERIFICATION_MESSAGE);
            return {
              data: { user: null, session: null },
              error: new Error("Email not confirmed"),
            };
          }

          applySession(result.data.session);
          setLoading(false);
          setError(null);
        }
        return result;
      } catch (authError) {
        return { data: null, error: authError };
      }
    },
    [applySession, clearSession, supabase],
  );

  const signInWithPassword = useCallback(
    (credentials) => runAuth("signInWithPassword", [credentials]),
    [runAuth],
  );
  const signUp = useCallback(
    (credentials) => runAuth("signUp", [credentials]),
    [runAuth],
  );
  const verifyOtp = useCallback(
    (params) => runAuth("verifyOtp", [params]),
    [runAuth],
  );
  const resetPasswordForEmail = useCallback(
    (email, options) => runAuth("resetPasswordForEmail", [email, options]),
    [runAuth],
  );
  const updateUser = useCallback(
    (attributes) => runAuth("updateUser", [attributes]),
    [runAuth],
  );
  const resend = useCallback(
    (credentials) => runAuth("resend", [credentials]),
    [runAuth],
  );
  const signInWithOAuth = useCallback(
    (options) => runAuth("signInWithOAuth", [options]),
    [runAuth],
  );
  const signOut = useCallback(
    (options) => runAuth("signOut", options ? [options] : []),
    [runAuth],
  );

  useEffect(() => {
    let active = true;
    let channel = null;

    const onAuthStateChange = (event, nextSession) => {
      if (!active) return;
      if (nextSession && !hasVerifiedEmail(nextSession.user)) {
        clearSession();
        setError(EMAIL_VERIFICATION_MESSAGE);
      } else {
        applySession(nextSession);
        setError(null);
      }
      setLoading(false);
      // Kept for small legacy listeners; new components use this context.
      window.dispatchEvent(new Event("supabase:auth"));
      if (event !== "INITIAL_SESSION") {
        channel?.postMessage({ type: "auth-changed", event });
      }
    };

    if (!supabase) {
      // Defer the update so this remains an external initialization effect,
      // rather than a synchronous setState cascade during render/effect setup.
      const timeout = window.setTimeout(() => {
        if (!active) return;
        setLoading(false);
        setError(SUPABASE_CONFIG_MESSAGE);
      }, 0);

      return () => {
        active = false;
        window.clearTimeout(timeout);
      };
    }

    channel =
      typeof window.BroadcastChannel === "function"
        ? new window.BroadcastChannel("crypto-auth")
        : null;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(onAuthStateChange);
    const sync = () => {
      if (active) void refresh();
    };
    if (channel) channel.onmessage = sync;

    window.addEventListener("storage", sync);
    window.addEventListener("focus", sync);
    const refreshTimeout = window.setTimeout(() => {
      if (active) void refresh();
    }, 0);

    return () => {
      active = false;
      window.clearTimeout(refreshTimeout);
      subscription?.unsubscribe();
      channel?.close();
      window.removeEventListener("storage", sync);
      window.removeEventListener("focus", sync);
    };
  }, [applySession, clearSession, refresh, supabase]);

  const value = useMemo(
    () => ({
      supabase,
      user,
      session,
      loading,
      error,
      refresh,
      signInWithPassword,
      signUp,
      verifyOtp,
      resetPasswordForEmail,
      updateUser,
      resend,
      signInWithOAuth,
      signOut,
    }),
    [
      error,
      loading,
      refresh,
      session,
      resend,
      resetPasswordForEmail,
      signInWithOAuth,
      signInWithPassword,
      signOut,
      signUp,
      updateUser,
      verifyOtp,
      supabase,
      user,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthProvider;
