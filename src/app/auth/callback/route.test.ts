import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseServerClient } from "../../../lib/supabase/server";
import { GET } from "./route";

const { exchangeCodeForSession, verifyOtp, signOut } = vi.hoisted(() => ({
  exchangeCodeForSession: vi.fn(),
  verifyOtp: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock("../../../lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(),
}));

describe("auth callback", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    exchangeCodeForSession.mockResolvedValue({ error: null });
    verifyOtp.mockResolvedValue({ error: null });
    signOut.mockResolvedValue({ data: null, error: null });
    vi.mocked(createSupabaseServerClient).mockResolvedValue({
      auth: { exchangeCodeForSession, verifyOtp, signOut },
    } as any);
  });

  it("exchanges a PKCE code and keeps a safe destination", async () => {
    const response = await GET(
      new Request(
        "https://crypto.example/auth/callback?code=pkce-code&next=%2Fprofile",
      ),
    );

    expect(exchangeCodeForSession).toHaveBeenCalledWith("pkce-code");
    expect(response.headers.get("location")).toBe(
      "https://crypto.example/profile",
    );
  });

  it("uses the PKCE flow id and recovery redirect type", async () => {
    const user = {
      id: "user-1",
      email_confirmed_at: "2026-01-01T00:00:00Z",
      app_metadata: { provider: "email", providers: ["email"] },
    };
    exchangeCodeForSession.mockResolvedValue({
      data: { user, session: { user }, redirectType: "recovery" },
      error: null,
    });

    const response = await GET(
      new Request(
        "https://crypto.example/auth/callback?code=pkce-recovery&sb_flow_id=flow_123456",
      ),
    );

    expect(exchangeCodeForSession).toHaveBeenCalledWith("pkce-recovery", {
      flowId: "flow_123456",
    });
    expect(response.headers.get("location")).toBe(
      "https://crypto.example/login?recovery=1",
    );
  });

  it("verifies an email token hash with its declared type", async () => {
    const response = await GET(
      new Request(
        "https://crypto.example/auth/callback?token_hash=email-token&type=signup",
      ),
    );

    expect(verifyOtp).toHaveBeenCalledWith({
      token_hash: "email-token",
      type: "signup",
    });
    expect(response.headers.get("location")).toBe(
      "https://crypto.example/login?verified=1",
    );
  });

  it("rejects an email token without a supported type", async () => {
    const response = await GET(
      new Request(
        "https://crypto.example/auth/callback?token_hash=email-token&type=unknown",
      ),
    );

    expect(verifyOtp).not.toHaveBeenCalled();
    expect(response.headers.get("location")).toContain(
      "error=auth_callback_failed",
    );
  });

  it("sends recovery links to the new-password step", async () => {
    const user = {
      id: "user-1",
      email_confirmed_at: "2026-01-01T00:00:00Z",
      app_metadata: { provider: "email", providers: ["email"] },
    };
    verifyOtp.mockResolvedValue({
      data: { user, session: { user } },
      error: null,
    });

    const response = await GET(
      new Request(
        "https://crypto.example/auth/callback?token_hash=recovery-token&type=recovery",
      ),
    );

    expect(response.headers.get("location")).toBe(
      "https://crypto.example/login?recovery=1",
    );
  });

  it("does not keep a session for an unverified callback user", async () => {
    const user = {
      id: "user-1",
      email: "ada@example.com",
      email_confirmed_at: null,
      app_metadata: { provider: "email", providers: ["email"] },
    };
    verifyOtp.mockResolvedValue({
      data: { user, session: { user } },
      error: null,
    });

    const response = await GET(
      new Request(
        "https://crypto.example/auth/callback?token_hash=email-token&type=email",
      ),
    );

    expect(signOut).toHaveBeenCalledOnce();
    expect(response.headers.get("location")).toContain(
      "error=auth_email_not_verified",
    );
  });

  it("maps expired email codes to a request-new-code error", async () => {
    verifyOtp.mockResolvedValue({
      error: new Error("Token has expired or is invalid"),
    });

    const response = await GET(
      new Request(
        "https://crypto.example/auth/callback?token_hash=old-token&type=email",
      ),
    );

    expect(response.headers.get("location")).toContain(
      "error=auth_code_expired",
    );
  });

  it("does not confuse a magic link with sign-up verification", async () => {
    const response = await GET(
      new Request(
        "https://crypto.example/auth/callback?token_hash=magic-token&type=email&next=%2Fprofile",
      ),
    );

    expect(response.headers.get("location")).toBe(
      "https://crypto.example/profile",
    );
  });
});
