import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthContext } from "./AuthContext";
import SignOutButton from "./SignOutButton";

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  refresh: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace, refresh: mocks.refresh }),
}));

function renderButton() {
  return render(
    <AuthContext.Provider
      value={
        {
          user: { id: "user-1" },
          loading: false,
          error: null,
          supabase: { auth: { signOut: mocks.signOut } },
        } as any
      }
    >
      <SignOutButton />
    </AuthContext.Provider>,
  );
}

describe("SignOutButton", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.signOut.mockResolvedValue({ error: null });
  });

  afterEach(cleanup);

  it("signs out, clears the auth state through Supabase, and returns to login", async () => {
    renderButton();
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));

    await waitFor(() => {
      expect(mocks.signOut).toHaveBeenCalledOnce();
      expect(mocks.replace).toHaveBeenCalledWith("/login");
    });
    expect(mocks.refresh).toHaveBeenCalled();
  });

  it("keeps the user on the page and shows a sign-out error", async () => {
    mocks.signOut.mockResolvedValue({ error: { message: "Network request failed" } });
    renderButton();
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Network request failed");
    expect(mocks.replace).not.toHaveBeenCalled();
  });
});
