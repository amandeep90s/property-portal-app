import assert from "node:assert/strict";
import test from "node:test";
import { userStatusTransition } from "../src/features/admin-support/lib/user-status-transition.ts";

test("only active and suspended accounts offer a status change", () => {
  assert.equal(userStatusTransition("ACTIVE"), "SUSPENDED");
  assert.equal(userStatusTransition("SUSPENDED"), "ACTIVE");
  assert.equal(userStatusTransition("PENDING"), null);
});
