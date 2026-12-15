import assert from "node:assert/strict";
import test from "node:test";
import { handleDialogOpenChange } from "../src/components/ui/dialog-open-change.ts";

test("outside presses, focus leaving and Escape cannot dismiss a dialog", () => {
  for (const reason of ["outside-press", "focus-out", "escape-key"]) {
    let cancelled = false;
    let notified = false;
    handleDialogOpenChange(
      false,
      {
        reason,
        cancel: () => {
          cancelled = true;
        },
      },
      () => {
        notified = true;
      },
    );
    assert.equal(cancelled, true);
    assert.equal(notified, false);
  }
});

test("open, explicit close and imperative changes reach the original handler", () => {
  for (const [open, reason] of [
    [true, "trigger-press"],
    [false, "close-press"],
    [false, "imperative-action"],
  ]) {
    let cancelled = false;
    const details = {
      reason,
      cancel: () => {
        cancelled = true;
      },
    };
    let received;
    handleDialogOpenChange(open, details, (next, event) => {
      received = [next, event];
    });
    assert.equal(cancelled, false);
    assert.deepEqual(received, [open, details]);
  }
});
