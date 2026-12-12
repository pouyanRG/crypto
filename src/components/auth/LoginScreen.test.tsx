import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import LoginScreen from "./LoginScreen";

describe("LoginScreen", () => {
  afterEach(() => {
    cleanup();
    delete document.documentElement.dataset.theme;
  });

  it.each(["light", "dark"])("preserves sign-in and sign-up interactions in %s mode", (theme) => {
    document.documentElement.dataset.theme = theme;
    render(<LoginScreen />);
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
});
