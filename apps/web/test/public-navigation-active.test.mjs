import assert from "node:assert/strict";
import test from "node:test";
import { isPublicNavigationActive } from "../src/components/layout/public-navigation-active.ts";

test("public navigation highlights only the matching discovery section", () => {
  assert.equal(isPublicNavigationActive("/", "/"), true);
  assert.equal(isPublicNavigationActive("/listings/example", "/"), true);
  assert.equal(isPublicNavigationActive("/services", "/"), false);
  assert.equal(isPublicNavigationActive("/goods", "/goods"), true);
  assert.equal(isPublicNavigationActive("/goods/item", "/goods"), true);
  assert.equal(isPublicNavigationActive("/goods-extra", "/goods"), false);
  assert.equal(isPublicNavigationActive("/services", "/services"), true);
  assert.equal(isPublicNavigationActive("/services/example", "/services"), true);
  assert.equal(isPublicNavigationActive("/services-extra", "/services"), false);
  assert.equal(isPublicNavigationActive("/login", "/"), false);
});
