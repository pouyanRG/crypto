import { describe, expect, it } from "vitest";
import { getSafeRedirectPath } from "./authRedirect";

describe("getSafeRedirectPath", () => {
  it("keeps local application paths", () => {
    expect(getSafeRedirectPath("/watchlist?sort=price#top")).toBe(
      "/watchlist?sort=price#top",
    );
  });

  it.each([null, undefined, "", "https://evil.example", "//evil.example", "/\\evil.example"])(
    "rejects unsafe destination %s",
    (value) => {
      expect(getSafeRedirectPath(value)).toBe("/");
    },
  );
});
