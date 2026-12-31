// @vitest-environment jsdom
import { render, screen, fireEvent } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { Button } from "../../src/frontend/components/ui/button";
it("blocks repeat submission while saving", () => {
  const act = vi.fn();
  const { rerender } = render(<Button onClick={act}>Review</Button>);
  fireEvent.click(screen.getByRole("button"));
  rerender(
    <Button disabled onClick={act}>
      Saving
    </Button>,
  );
  fireEvent.click(screen.getByRole("button"));
  expect(act).toHaveBeenCalledTimes(1);
});
