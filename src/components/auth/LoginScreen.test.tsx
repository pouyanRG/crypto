import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthContext } from "./AuthContext";
import LoginScreen from "./LoginScreen";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  refresh: vi.fn(),
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  signInWithOAuth: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }),
}));

const supabase = {
  auth: {
    signInWithPassword: mocks.signInWithPassword,
    signUp: mocks.signUp,
    signInWithOAuth: mocks.signInWithOAuth,
  },
};

function renderLogin(props: { initialError?: string | null; next?: string } = {}) {
  return render(
    <AuthContext.Provider
      value={
        {
          user: null,
          loading: false,
          error: null,
          supabase,
        } as any
      }
    >
      <LoginScreen {...props} />
    </AuthContext.Provider>,
  );
}

function fillForm(email = "ada@example.com", password = "password123") {
  fireEvent.change(screen.getByLabelText("Email address"), {
    target: { value: email },
  });
  fireEvent.change(screen.getByLabelText("Password"), {
    target: { value: password },
  });
}

describe("LoginScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.signInWithPassword.mockResolvedValue({
      data: { session: { user: { id: "user-1" } } },
      error: null,
    });
    mocks.signUp.mockResolvedValue({
      data: { session: null, user: { id: "user-1" } },
      error: null,
    });
    mocks.signInWithOAuth.mockResolvedValue({ data: { url: null }, error: null });
  });

  afterEach(() => {
    cleanup();
    delete document.documentElement.dataset.theme;
  });

  it.each(["light", "dark"])("preserves sign-in and sign-up interactions in %s mode", (theme) => {
    document.documentElement.dataset.theme = theme;
    renderLogin();
    expect(screen.getByRole("heading", { name: "Sign in to Crypto" })).toBeInTheDocument();
    const password = screen.getByLabelText("Password");
    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(password).toHaveAttribute("type", "text");
    fireEvent.click(screen.getByRole("button", { name: "Create an account" }));
    expect(screen.getByRole("heading", { name: "Create account" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create account" })).toHaveAttribute("type", "submit");
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(screen.getByRole("heading", { name: "Sign in to Crypto" })).toBeInTheDocument();
  });

  it("signs in with email and password and returns to a safe private destination", async () => {
    renderLogin({ next: "/watchlist" });
    fillForm();

    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => {
      expect(mocks.signInWithPassword).toHaveBeenCalledWith({
        email: "ada@example.com",
        password: "password123",
      });
      expect(mocks.push).toHaveBeenCalledWith("/watchlist");
    });
    expect(mocks.refresh).toHaveBeenCalled();
  });

  it("creates an account and asks for email confirmation when no session is returned", async () => {
    renderLogin();
    fireEvent.click(screen.getByRole("button", { name: "Create an account" }));
    fillForm();

    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("status")).toHaveTextContent("Check your email");
    expect(mocks.signUp).toHaveBeenCalledWith({
      email: "ada@example.com",
      password: "password123",
      options: {
        emailRedirectTo: expect.stringContaining("/auth/callback"),
      },
    });
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("shows Supabase errors without redirecting", async () => {
    mocks.signInWithPassword.mockResolvedValue({
      data: { session: null, user: null },
      error: { message: "Invalid login credentials" },
    });
    renderLogin();
    fillForm();

    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid login credentials");
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("validates required fields and signup password length before calling Supabase", async () => {
    renderLogin();
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Enter your email address and password");
    expect(mocks.signInWithPassword).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Create an account" }));
    fillForm("ada@example.com", "short");
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("at least 8 characters");
    expect(mocks.signUp).not.toHaveBeenCalled();
  });
});
