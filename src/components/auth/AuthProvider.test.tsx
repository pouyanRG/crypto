import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AuthProvider from "./AuthProvider";
import { useAuth } from "./AuthContext";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
  unsubscribe: vi.fn(),
}));

vi.mock("../../lib/supabase/client", () => ({
  getSupabaseBrowserClient: () => ({
    auth: {
      getSession: mocks.getSession,
      onAuthStateChange: mocks.onAuthStateChange,
    },
  }),
}));

function SessionState() {
  const { user, loading } = useAuth();
  if (loading) return <div>restoring</div>;
  return <div>{user?.id ?? "signed-out"}</div>;
}

describe("AuthProvider", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSession.mockResolvedValue({
      data: { session: { user: { id: "user-1", email: "ada@example.com" } } },
      error: null,
    });
    mocks.onAuthStateChange.mockImplementation(() => ({
      data: { subscription: { unsubscribe: mocks.unsubscribe } },
    }));
  });

  afterEach(cleanup);

  it("restores a persisted session and follows later auth events", async () => {
    render(
      <AuthProvider>
        <SessionState />
      </AuthProvider>,
    );

    expect(await screen.findByText("user-1")).toBeInTheDocument();
    const authCallback = mocks.onAuthStateChange.mock.calls[0][0];

    act(() => authCallback("SIGNED_OUT", null));
    expect(screen.getByText("signed-out")).toBeInTheDocument();
  });
});
