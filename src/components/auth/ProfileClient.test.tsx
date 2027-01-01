import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthContext } from "../../lib/authContext";
import ProfileClient from "./ProfileClient";

const { push, refresh } = vi.hoisted(() => ({
  push: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, refresh }),
}));

describe("ProfileClient", () => {
  afterEach(() => {
    cleanup();
    push.mockReset();
    refresh.mockReset();
  });

  it("signs out and returns to login", async () => {
    const signOut = vi.fn().mockResolvedValue({ data: null, error: null });
    const value = {
      user: { id: "user-1", email: "ada@example.com" },
      signOut,
    } as any;

    render(
      <AuthContext.Provider value={value}>
        <ProfileClient initialUser={{ id: "user-1", email: "ada@example.com" }} />
      </AuthContext.Provider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));

    await waitFor(() => expect(signOut).toHaveBeenCalledOnce());
    expect(push).toHaveBeenCalledWith("/login");
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("keeps the user signed in and shows a sign-out error", async () => {
    const signOut = vi.fn().mockResolvedValue({
      data: null,
      error: new Error("Network request failed"),
    });
    const value = { user: { id: "user-1" }, signOut } as any;

    render(
      <AuthContext.Provider value={value}>
        <ProfileClient initialUser={{ id: "user-1" }} />
      </AuthContext.Provider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to reach the authentication service",
    );
    expect(push).not.toHaveBeenCalled();
  });

  it("does not restore the server user after another tab signs out", async () => {
    const value = {
      user: null,
      loading: false,
      signOut: vi.fn(),
    } as any;

    render(
      <AuthContext.Provider value={value}>
        <ProfileClient
          initialUser={{ id: "user-1", email: "ada@example.com" }}
        />
      </AuthContext.Provider>,
    );

    expect(screen.queryByText("ada@example.com")).not.toBeInTheDocument();
    await waitFor(() => expect(push).toHaveBeenCalledWith("/login"));
    expect(refresh).toHaveBeenCalledOnce();
  });
});
