import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthContext } from "../../lib/authContext";
import LoginScreen from "./LoginScreen";

function authValue(overrides: Record<string, unknown> = {}) {
  return {
    supabase: null,
    user: null,
    session: null,
    loading: false,
    error: null,
    refresh: vi.fn(),
    signInWithPassword: vi.fn(),
    signUp: vi.fn(),
    verifyOtp: vi.fn(),
    resetPasswordForEmail: vi.fn(),
    updateUser: vi.fn(),
    resend: vi.fn(),
    signInWithOAuth: vi.fn(),
    signOut: vi.fn(),
    ...overrides,
  } as any;
}

function renderLogin(value: ReturnType<typeof authValue>, props: any = {}) {
  return render(
    <AuthContext.Provider value={value}>
      <LoginScreen {...props} />
    </AuthContext.Provider>,
  );
}

const confirmedUser = {
  id: "user-1",
  email: "ada@example.com",
  email_confirmed_at: "2026-01-01T00:00:00Z",
  app_metadata: { provider: "email", providers: ["email"] },
};

async function enterSignUpCredentials() {
  fireEvent.click(screen.getByRole("button", { name: "Create an account" }));
  fireEvent.change(screen.getByLabelText("Email address"), {
    target: { value: "ada@example.com" },
  });
  fireEvent.change(screen.getByLabelText("Password"), {
    target: { value: "secret-password" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Create account" }));
}

describe("LoginScreen Supabase auth", () => {
  afterEach(cleanup);

  it("signs in with the entered email and shows provider errors", async () => {
    const signInWithPassword = vi.fn().mockResolvedValue({
      data: null,
      error: new Error("Invalid login credentials"),
    });
    renderLogin(authValue({ signInWithPassword }));

    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "  ada@example.com  " },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "secret-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() =>
      expect(signInWithPassword).toHaveBeenCalledWith({
        email: "ada@example.com",
        password: "secret-password",
      }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Invalid email or password.",
    );
  });

  it("starts sign-up with an auth callback and confirms email delivery", async () => {
    const signUp = vi.fn().mockResolvedValue({
      data: { user: { id: "user-1" }, session: null },
      error: null,
    });
    renderLogin(authValue({ signUp }));

    await enterSignUpCredentials();

    await waitFor(() => expect(signUp).toHaveBeenCalledOnce());
    const credentials = signUp.mock.calls[0][0];
    expect(credentials.email).toBe("ada@example.com");
    const callback = new URL(credentials.options.emailRedirectTo);
    expect(callback.pathname).toBe("/auth/callback");
    expect(callback.search).toBe("");
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Check your email",
    );
  });

  it("verifies a 6 or 8 digit sign-up code and shows success", async () => {
    const signUp = vi.fn().mockResolvedValue({
      data: { user: { id: "user-1" }, session: null },
      error: null,
    });
    const verifyOtp = vi.fn().mockResolvedValue({
      data: {
        user: confirmedUser,
        session: { access_token: "token", user: confirmedUser },
      },
      error: null,
    });
    renderLogin(authValue({ signUp, verifyOtp }));

    await enterSignUpCredentials();
    const codeInput = await screen.findByLabelText("Verification code");
    fireEvent.change(codeInput, { target: { value: "12345678" } });
    fireEvent.click(screen.getByRole("button", { name: "Verify email" }));

    await waitFor(() =>
      expect(verifyOtp).toHaveBeenCalledWith({
        email: "ada@example.com",
        token: "12345678",
        type: "email",
      }),
    );
    expect(
      await screen.findByText("Email verified successfully. Your account is ready."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Continue to Crypto" }),
    ).toBeInTheDocument();
  });

  it("shows an expired-code error and can resend the code", async () => {
    const signUp = vi.fn().mockResolvedValue({
      data: { user: { id: "user-1" }, session: null },
      error: null,
    });
    const verifyOtp = vi.fn().mockResolvedValue({
      data: { user: null, session: null },
      error: new Error("Token has expired or is invalid"),
    });
    const resend = vi.fn().mockResolvedValue({ data: {}, error: null });
    renderLogin(authValue({ signUp, verifyOtp, resend }));

    await enterSignUpCredentials();
    fireEvent.change(await screen.findByLabelText("Verification code"), {
      target: { value: "12345678" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Verify email" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This code is invalid or has expired. Request a new code.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Resend code" }));

    await waitFor(() =>
      expect(resend).toHaveBeenCalledWith({
        type: "signup",
        email: "ada@example.com",
        options: { emailRedirectTo: expect.any(String) },
      }),
    );
    expect(await screen.findByRole("status")).toHaveTextContent(
      "A new code has been sent",
    );
  });

  it("rejects a malformed email before calling Supabase", async () => {
    const signInWithPassword = vi.fn();
    renderLogin(authValue({ signInWithPassword }));

    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "not-an-email" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "secret-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Enter a valid email address.",
    );
    expect(signInWithPassword).not.toHaveBeenCalled();
  });

  it("validates a new password without calling Supabase", async () => {
    const signUp = vi.fn();
    renderLogin(authValue({ signUp }));

    fireEvent.click(screen.getByRole("button", { name: "Create an account" }));
    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "ada@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Password must be at least 6 characters.",
    );
    expect(signUp).not.toHaveBeenCalled();
  });

  it("recovers a password with an email code and updates it once", async () => {
    const resetPasswordForEmail = vi.fn().mockResolvedValue({
      data: {},
      error: null,
    });
    const verifyOtp = vi.fn().mockResolvedValue({
      data: {
        user: confirmedUser,
        session: { access_token: "token", user: confirmedUser },
      },
      error: null,
    });
    const updateUser = vi.fn().mockResolvedValue({
      data: { user: confirmedUser },
      error: null,
    });
    renderLogin(
      authValue({ resetPasswordForEmail, verifyOtp, updateUser }),
    );

    fireEvent.click(screen.getByRole("link", { name: "Forgot password?" }));
    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "ada@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send recovery code" }));

    await waitFor(() =>
      expect(resetPasswordForEmail).toHaveBeenCalledWith(
        "ada@example.com",
        expect.objectContaining({ redirectTo: expect.any(String) }),
      ),
    );
    fireEvent.change(await screen.findByLabelText("Verification code"), {
      target: { value: "123456" },
    });
    fireEvent.change(screen.getByLabelText("New password"), {
      target: { value: "new-secret-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Verify code" }));

    await waitFor(() =>
      expect(verifyOtp).toHaveBeenCalledWith({
        email: "ada@example.com",
        token: "123456",
        type: "recovery",
      }),
    );
    await waitFor(() =>
      expect(updateUser).toHaveBeenCalledWith({
        password: "new-secret-password",
      }),
    );
    expect(verifyOtp).toHaveBeenCalledTimes(1);
    expect(
      await screen.findByText(
        "Password updated successfully. You can continue to Crypto.",
      ),
    ).toBeInTheDocument();
  });

  it("does not leave a session for an unverified email login", async () => {
    const unconfirmedUser = {
      ...confirmedUser,
      email_confirmed_at: null,
      confirmed_at: null,
    };
    const signInWithPassword = vi.fn().mockResolvedValue({
      data: {
        user: unconfirmedUser,
        session: { access_token: "token", user: unconfirmedUser },
      },
      error: null,
    });
    const signOut = vi.fn().mockResolvedValue({ data: null, error: null });
    renderLogin(authValue({ signInWithPassword, signOut }));

    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "ada@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "secret-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => expect(signOut).toHaveBeenCalledOnce());
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Please verify your email address before signing in.",
    );
    expect(await screen.findByLabelText("Verification code")).toBeInTheDocument();
  });

  it("updates a password from a verified recovery link without reusing the code", async () => {
    const verifyOtp = vi.fn();
    const updateUser = vi.fn().mockResolvedValue({
      data: { user: confirmedUser },
      error: null,
    });
    renderLogin(authValue({ verifyOtp, updateUser }), {
      initialRecovery: true,
    });

    fireEvent.change(screen.getByLabelText("New password"), {
      target: { value: "new-secret-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Update password" }));

    await waitFor(() =>
      expect(updateUser).toHaveBeenCalledWith({
        password: "new-secret-password",
      }),
    );
    expect(verifyOtp).not.toHaveBeenCalled();
  });
});
