import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

const mocks = vi.hoisted(() => ({
  exchangeCodeForSession: vi.fn(),
  verifyOtp: vi.fn(),
}));

vi.mock("../../../lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    auth: {
      exchangeCodeForSession: mocks.exchangeCodeForSession,
      verifyOtp: mocks.verifyOtp,
    },
  }),
}));

describe("auth callback", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.exchangeCodeForSession.mockResolvedValue({ error: null });
    mocks.verifyOtp.mockResolvedValue({ error: null });
  });

  it("exchanges a PKCE code and preserves a local destination", async () => {
    const response = await GET(
      new Request("https://app.example/auth/callback?code=pkce-code&next=%2Fwatchlist"),
    );

    expect(mocks.exchangeCodeForSession).toHaveBeenCalledWith("pkce-code");
    expect(response.headers.get("location")).toBe("https://app.example/watchlist");
  });

  it("verifies an email confirmation token hash", async () => {
    const response = await GET(
      new Request("https://app.example/auth/callback?token_hash=email-token&type=signup&next=%2Fprofile"),
    );

    expect(mocks.verifyOtp).toHaveBeenCalledWith({
      token_hash: "email-token",
      type: "signup",
    });
    expect(response.headers.get("location")).toBe("https://app.example/profile");
  });

  it("does not allow an external post-auth redirect", async () => {
    const response = await GET(
      new Request("https://app.example/auth/callback?code=pkce-code&next=https%3A%2F%2Fevil.example"),
    );

    expect(response.headers.get("location")).toBe("https://app.example/");
  });

  it("returns a login error when the provider rejects the token", async () => {
    mocks.exchangeCodeForSession.mockResolvedValue({
      error: { message: "Invalid or expired token" },
    });
    const response = await GET(
      new Request("https://app.example/auth/callback?code=expired"),
    );

    expect(response.headers.get("location")).toBe(
      "https://app.example/login?error=confirmation",
    );
  });
});
