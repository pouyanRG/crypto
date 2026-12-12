import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/styles/tokens.css", "utf8");
const dark = css.split('[data-theme="light"]')[0];
const light = css.split('[data-theme="light"]')[1];

function token(name: string, theme: string) {
  const match = theme.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{3,6})\\s*;`));
  if (!match) throw new Error(`Missing hex token: ${name}`);
  const hex = match[1].slice(1);
  return hex.length === 3 ? [...hex].map((digit) => digit + digit).join("") : hex;
}

function contrast(a: string, b: string) {
  const luminance = (hex: string) => {
    const channels = [0, 2, 4].map((index) => {
      const value = parseInt(hex.slice(index, index + 2), 16) / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  };
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

describe("auth-inspired theme palette", () => {
  it.each([["dark", dark], ["light", light]])("keeps text and selected controls legible in %s mode", (_name, theme) => {
    for (const [text, background] of [
      ["color-text-primary", "color-bg-elevated"],
      ["color-text-secondary", "color-bg-elevated"],
      ["color-text-muted", "color-bg-elevated"],
      ["color-accent-text", "color-bg-elevated"],
      ["color-on-accent", "color-accent"],
      ["color-on-down", "color-down"],
    ]) {
      expect(contrast(token(text, theme), token(background, theme))).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("keeps dark text legible over both ends of the primary gradient", () => {
    const text = token("color-on-primary", dark);
    const gradient = dark.match(/--gradient-primary:\s*([^;]+);/)?.[1] ?? "";
    const colors = [...gradient.matchAll(/#([0-9a-f]{6})/gi)].map((match) => match[1]);
    expect(colors).toHaveLength(2);
    for (const color of colors) expect(contrast(text, color)).toBeGreaterThanOrEqual(4.5);
  });
});


describe("authentication light theme", () => {
  const authCss = readFileSync("src/components/auth/login-screen.css", "utf8");
  const lightAuth = authCss.split('[data-theme="light"] .auth-page')[1];

  it("keeps the light authentication controls and text readable", () => {
    for (const [text, background] of [
      ["auth-title", "auth-bg"],
      ["auth-subtitle", "auth-bg"],
      ["auth-divider-text", "auth-bg"],
      ["auth-label", "auth-bg"],
      ["auth-link", "auth-bg"],
      ["auth-signup", "auth-bg"],
      ["auth-legal", "auth-bg"],
      ["auth-mode", "auth-bg"],
      ["auth-google-text", "auth-google-bg"],
      ["auth-input-text", "auth-input-bg"],
      ["auth-placeholder", "auth-input-bg"],
      ["auth-show", "auth-input-bg"],
      ["auth-submit-text", "auth-submit-bg"],
      ["auth-submit-text", "auth-submit-hover"],
    ]) {
      expect(contrast(token(text, lightAuth), token(background, lightAuth))).toBeGreaterThanOrEqual(4.5);
    }
  });
});
