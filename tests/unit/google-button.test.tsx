// @vitest-environment jsdom
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { GoogleButton } from "../../src/frontend/components/GoogleButton";

describe("GoogleButton", () => {
  it("invokes onClick when enabled and shows redirecting state when loading", () => {
    const onClick = vi.fn();
    const { rerender } = render(
      <GoogleButton label="Continue with Google" onClick={onClick} />,
    );
    const btn = screen.getByRole("button", { name: "Continue with Google" });
    expect(btn.getAttribute("type")).toBe("button");
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <GoogleButton
        label="Continue with Google"
        loading
        onClick={onClick}
      />,
    );
    const loadingBtn = screen.getByRole("button", {
      name: "Redirecting to Google…",
    });
    expect(loadingBtn.hasAttribute("disabled")).toBe(true);
    fireEvent.click(loadingBtn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
