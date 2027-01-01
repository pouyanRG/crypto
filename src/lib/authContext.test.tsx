import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getSupabaseBrowserClient } from "./supabase/client";
import { AuthProvider, useAuth } from "./authContext";

vi.mock("./supabase/client", () => ({
  getSupabaseBrowserClient: vi.fn(),
}));

const auth = vi.hoisted(() => ({
  getSession: vi.fn(),
  getUser: vi.fn(),
  onAuthStateChange: vi.fn(),
  signOut: vi.fn(),
  unsubscribe: vi.fn(),
}));

function AuthState() {
  const { user, loading, signOut } = useAuth();
  return (
    <div>
      <span data-testid="auth-loading">{loading ? "loading" : "ready"}</span>
      <span data-testid="auth-user">{(user as any)?.email ?? "signed-out"}</span>
      <button type="button" onClick={() => void signOut()}>
        Sign out
      </button>
    </div>
  );
}

describe("AuthProvider", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const session = {
      access_token: "access-token",
      user: {
        id: "user-1",
        email: "ada@example.com",
        email_confirmed_at: "2026-01-01T00:00:00Z",
        app_metadata: { provider: "email", providers: ["email"] },
      },
    };
    auth.getSession.mockResolvedValue({ data: { session }, error: null });
    auth.getUser.mockResolvedValue({
      data: { user: session.user },
      error: null,
    });
    auth.onAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe: auth.unsubscribe } },
    });
    auth.signOut.mockResolvedValue({ data: null, error: null });
    vi.mocked(getSupabaseBrowserClient).mockReturnValue({ auth } as any);
  });

  afterEach(cleanup);

  it("loads the verified user and clears it on sign-out", async () => {
    render(
      <AuthProvider>
        <AuthState />
      </AuthProvider>,
    );

    await waitFor(() =>
      expect(screen.getByTestId("auth-user")).toHaveTextContent(
        "ada@example.com",
      ),
    );
    expect(screen.getByTestId("auth-loading")).toHaveTextContent("ready");

    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));

    await waitFor(() =>
      expect(screen.getByTestId("auth-user")).toHaveTextContent("signed-out"),
    );
    expect(auth.signOut).toHaveBeenCalledOnce();
  });

  it("clears a session whose email is not confirmed", async () => {
    const unverifiedUser = {
      id: "user-1",
      email: "ada@example.com",
      email_confirmed_at: null,
      app_metadata: { provider: "email", providers: ["email"] },
    };
    auth.getSession.mockResolvedValue({
      data: {
        session: { access_token: "token", user: unverifiedUser },
      },
      error: null,
    });
    auth.getUser.mockResolvedValue({
      data: { user: unverifiedUser },
      error: null,
    });

    render(
      <AuthProvider>
        <AuthState />
      </AuthProvider>,
    );

    await waitFor(() => expect(auth.signOut).toHaveBeenCalledOnce());
    expect(screen.getByTestId("auth-user")).toHaveTextContent("signed-out");
    expect(screen.getByTestId("auth-loading")).toHaveTextContent("ready");
  });
});
