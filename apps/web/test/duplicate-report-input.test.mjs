import assert from "node:assert/strict";
import test from "node:test";
import { parseDuplicateReportDescription } from "../src/features/listings/lib/duplicate-report-input.ts";

test("duplicate report descriptions are optional and trimmed", () => {
  assert.deepEqual(parseDuplicateReportDescription(" \n ").data, {});
  assert.deepEqual(parseDuplicateReportDescription("  Another listing  ").data, { description: "Another listing" });
});

test("duplicate report descriptions enforce the 2,000-character contract", () => {
  assert.equal(parseDuplicateReportDescription("x".repeat(2000)).success, true);
  assert.equal(parseDuplicateReportDescription("x".repeat(2001)).success, false);
});
