import assert from "node:assert/strict";
import test from "node:test";
import { eligibleDuplicateListings } from "../src/features/admin-duplicates/lib/decision-options.ts";

test("published listings must return to moderation before a duplicate rejection", () => {
  const listings = [
    { id: "first", status: "PUBLISHED", isDeleted: false },
    { id: "second", status: "PENDING_REVIEW", isDeleted: false },
  ];
  assert.deepEqual(
    eligibleDuplicateListings(listings, "START_REVIEW").map((listing) => listing.id),
    ["first"],
  );
  assert.deepEqual(
    eligibleDuplicateListings(listings, "DUPLICATE").map((listing) => listing.id),
    ["second"],
  );
  listings[0].status = "UNDER_REVIEW";
  assert.deepEqual(
    eligibleDuplicateListings(listings, "DUPLICATE").map((listing) => listing.id),
    ["first", "second"],
  );
});

test("neither action can change a listing if either side was deleted", () => {
  const listings = [
    { id: "first", status: "PUBLISHED", isDeleted: false },
    { id: "second", status: "UNDER_REVIEW", isDeleted: true },
  ];
  assert.deepEqual(eligibleDuplicateListings(listings, "START_REVIEW"), []);
  assert.deepEqual(eligibleDuplicateListings(listings, "DUPLICATE"), []);
});

test("rejected and other non-reviewable listings cannot be selected", () => {
  const listings = [
    { id: "first", status: "REJECTED", isDeleted: false },
    { id: "second", status: "DRAFT", isDeleted: false },
  ];
  assert.deepEqual(eligibleDuplicateListings(listings, "START_REVIEW"), []);
  assert.deepEqual(eligibleDuplicateListings(listings, "DUPLICATE"), []);
});
