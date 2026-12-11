import { describe, expect, it } from "vitest";
import { sessionFromEntries } from "./authSession";

const user = { id: "8f14e45f-ceea-467a-9d0a-2b1f4d1c0a11", email: "ada@example.com" };

function encode(value: unknown) {
  return `base64-${btoa(JSON.stringify(value))}`;
}

describe("sessionFromEntries", () => {
  it("finds a session stored under the Supabase auth key", () => {
    const session = sessionFromEntries([["sb-abcdefgh-auth-token", encode({ access_token: "t", user })]]);

    expect(session?.user.id).toBe(user.id);
  });

  it("rejoins sessions stored in numbered chunks", () => {
    const payload = encode({ access_token: "t", user });
    const session = sessionFromEntries([
      ["sb-abcdefgh-auth-token.0", payload.slice(0, 20)],
      ["sb-abcdefgh-auth-token.1", payload.slice(20)],
    ]);

    expect(session?.user.email).toBe(user.email);
  });

  it("accepts project refs that contain hyphens", () => {
    const session = sessionFromEntries([["sb-my-demo-project-auth-token", encode({ access_token: "t", user })]]);

    expect(session?.user.id).toBe(user.id);
  });

  it("accepts the array form used by older clients", () => {
    const session = sessionFromEntries([["sb-abcdefgh-auth-token", encode([{ access_token: "t", user }])]]);

    expect(session?.user.id).toBe(user.id);
  });

  it("ignores unrelated keys, malformed values and signed-out payloads", () => {
    expect(sessionFromEntries([["theme", "dark"]])).toBeNull();
    expect(sessionFromEntries([["sb-abcdefgh-auth-token", "not-json"]])).toBeNull();
    expect(sessionFromEntries([["sb-abcdefgh-auth-token", encode({ access_token: "t", user: null })]])).toBeNull();
  });
});
