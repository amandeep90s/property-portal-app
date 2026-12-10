import assert from "node:assert/strict";
import test from "node:test";
import { reportDecisions, reviewDecisions } from "../src/features/admin-moderation/lib/transitions.ts";

test("only open and under-review reports can be resolved or dismissed", () => {
  for (const status of ["OPEN", "UNDER_REVIEW"]) {
    assert.deepEqual(reportDecisions(status), ["RESOLVED", "DISMISSED"]);
  }
  for (const status of ["RESOLVED", "DISMISSED"]) {
    assert.deepEqual(reportDecisions(status), []);
  }
});

test("review decisions match the supported moderation transitions", () => {
  assert.deepEqual(reviewDecisions("PENDING"), ["APPROVED", "REJECTED"]);
  assert.deepEqual(reviewDecisions("APPROVED"), ["HIDDEN"]);
  assert.deepEqual(reviewDecisions("HIDDEN"), ["APPROVED", "REJECTED"]);
  assert.deepEqual(reviewDecisions("REJECTED"), ["APPROVED"]);
});
