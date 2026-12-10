import assert from "node:assert/strict";
import test from "node:test";
import { parseServicePage } from "../src/features/services/lib/service-pagination.ts";

test("service pagination accepts valid pages and respects the API limit", () => {
  assert.equal(parseServicePage("2"), 2);
  assert.equal(parseServicePage("10000"), 10000);
  assert.equal(parseServicePage("99999"), 10000);
});

test("invalid or repeated service page parameters use the first page", () => {
  for (const value of [undefined, "", "0", "-1", "1.5", "1e2", "100000", ["2", "3"]]) {
    assert.equal(parseServicePage(value), 1);
  }
});
