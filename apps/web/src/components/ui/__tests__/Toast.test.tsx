import { describe, expect, it } from "vitest";
import { render, waitFor } from "@solidjs/testing-library";
import { toast, ToastRegion } from "../Toast";

/**
 * Each toast is a `role="status"`, which is not a listitem, so a stack exposed
 * as a list fails axe's `list` rule for as long as any toast is on screen.
 * Kobalte renders plain `<div>`s since 2.1.2; before that it used `<ol>`/`<li>`.
 */
describe("ToastRegion list semantics", () => {
  it("does not expose the toast stack as a list", async () => {
    // Scoped to this render's container: querying the whole document would let
    // a region left behind by another test satisfy the assertion.
    const { container } = render(() => <ToastRegion />);
    toast.info("Saved");

    await waitFor(() => {
      expect(container.querySelector('[role="status"]')).toBeTruthy();
    });

    expect(container.querySelector("ol, ul, li, [role='list'], [role='listitem']")).toBeNull();
  });

  it("keeps the labelled notification region that carries the announcements", async () => {
    const { container } = render(() => <ToastRegion />);

    await waitFor(() => {
      expect(container.querySelector('[role="region"]')).toBeTruthy();
    });
  });
});
