import assert from "node:assert/strict";
import test from "node:test";

import { createAdminSessionMonitor } from "../src/features/admin-auth/lib/admin-session-monitor.ts";
import { getLocalityScopes, localityScopeKey } from "../src/features/admin-configuration/lib/locality-scopes.ts";
import { eligibleDuplicateListings } from "../src/features/admin-duplicates/lib/decision-options.ts";
import {
  canAttemptListingApproval,
  isGalleryAvailable,
  recordGalleryImageResult,
} from "../src/features/admin-listings/lib/listing-approval-readiness.ts";
import { parseListingQueueFilter } from "../src/features/admin-listings/lib/listing-queue-filter.ts";
import {
  isAvailableDecision,
  reportDecisions,
  reviewDecisions,
} from "../src/features/admin-moderation/lib/transitions.ts";
import { parsePrivacyQueueFilter } from "../src/features/admin-support/lib/privacy-queue-filter.ts";
import { userStatusTransition } from "../src/features/admin-support/lib/user-status-transition.ts";

const settle = () => new Promise((resolve) => setImmediate(resolve));

function sessionMonitorFixture() {
  let time = 0;
  const calls = [];
  const session = { user: { id: "synthetic-admin" } };
  const unauthorized = new Error("expired");
  const options = {
    now: () => time,
    getSession: async () => {
      calls.push("read");
      return session;
    },
    refresh: async (activity) => {
      calls.push(["refresh", activity]);
      return session;
    },
    isUnauthorized: (error) => error === unauthorized,
    onSession: (value) => calls.push(["session", value]),
    onExpired: () => calls.push("expired"),
    onError: () => calls.push("error"),
  };
  return {
    options,
    calls,
    session,
    unauthorized,
    advance: (ms) => {
      time += ms;
    },
  };
}

test("admin session reads without rotation and refreshes only after activity", async () => {
  const { options, calls, session, advance } = sessionMonitorFixture();
  const monitor = createAdminSessionMonitor(options);
  await monitor.load();
  assert.deepEqual(calls, ["read", ["session", session]]);
  calls.length = 0;
  monitor.tick(true);
  monitor.recordActivity();
  monitor.tick(false);
  await settle();
  assert.deepEqual(calls, []);
  monitor.tick(true);
  await settle();
  assert.deepEqual(calls, [
    ["refresh", true],
    ["session", session],
  ]);
  calls.length = 0;
  advance(10 * 60 * 1000);
  monitor.recordActivity();
  monitor.recordActivity();
  await settle();
  assert.deepEqual(calls, [
    ["refresh", true],
    ["session", session],
  ]);
  monitor.dispose();
});

test("expired access resumes without extending idle time and expired refresh redirects", async () => {
  const { options, calls, session, unauthorized } = sessionMonitorFixture();
  options.getSession = async () => {
    throw unauthorized;
  };
  const monitor = createAdminSessionMonitor(options);
  await monitor.load();
  assert.deepEqual(calls, [
    ["refresh", false],
    ["session", session],
  ]);
  calls.length = 0;
  options.refresh = async () => {
    throw unauthorized;
  };
  await monitor.load();
  assert.deepEqual(calls, ["expired"]);
  calls.length = 0;
  monitor.recordActivity();
  monitor.tick(true);
  await monitor.load();
  await settle();
  assert.deepEqual(calls, []);
  monitor.dispose();
});

test("network errors do not log out and disposed monitors ignore late responses", async () => {
  const { options, calls, session } = sessionMonitorFixture();
  options.getSession = async () => {
    throw new Error("offline");
  };
  const monitor = createAdminSessionMonitor(options);
  await monitor.load();
  assert.deepEqual(calls, ["error"]);
  calls.length = 0;
  let resolve;
  options.getSession = () =>
    new Promise((done) => {
      resolve = done;
    });
  const loading = monitor.load();
  monitor.dispose();
  resolve(session);
  await loading;
  assert.deepEqual(calls, []);
});

test("a failed activity refresh can retry without expiring the admin session", async () => {
  const { options, calls, session } = sessionMonitorFixture();
  let attempts = 0;
  options.refresh = async (activity) => {
    calls.push(["refresh", activity]);
    if (++attempts === 1) throw new Error("offline");
    return session;
  };
  const monitor = createAdminSessionMonitor(options);
  monitor.recordActivity();
  monitor.tick(true);
  await settle();
  assert.deepEqual(calls, [["refresh", true], "error"]);
  monitor.tick(true);
  await settle();
  assert.deepEqual(calls.slice(-2), [
    ["refresh", true],
    ["session", session],
  ]);
  monitor.dispose();
});

test("listing queue filters accept supported statuses and clear to all", () => {
  for (const status of ["PENDING_REVIEW", "UNDER_REVIEW", "ALL"]) {
    assert.equal(parseListingQueueFilter(status), status);
  }
  for (const value of ["", "INVALID"]) assert.equal(parseListingQueueFilter(value), "ALL");
});

test("privacy queue filters accept supported statuses and clear to all", () => {
  for (const status of ["OPEN", "IN_REVIEW", "COMPLETED", "REJECTED"]) {
    assert.equal(parsePrivacyQueueFilter(status), status);
  }
  for (const value of ["", "ALL", "INVALID"]) assert.equal(parsePrivacyQueueFilter(value), "ALL");
});

test("account and moderation controls offer only valid transitions", () => {
  assert.equal(userStatusTransition("ACTIVE"), "SUSPENDED");
  assert.equal(userStatusTransition("SUSPENDED"), "ACTIVE");
  assert.equal(userStatusTransition("PENDING"), null);
  assert.deepEqual(reportDecisions("OPEN"), ["RESOLVED", "DISMISSED"]);
  assert.deepEqual(reportDecisions("RESOLVED"), []);
  assert.deepEqual(reviewDecisions("APPROVED"), ["HIDDEN"]);
  assert.deepEqual(reviewDecisions("PENDING"), ["APPROVED", "REJECTED"]);
});

test("duplicate decisions exclude deleted and ineligible listings", () => {
  const published = { id: "a", status: "PUBLISHED", isDeleted: false };
  const pending = { id: "b", status: "PENDING_REVIEW", isDeleted: false };
  assert.deepEqual(eligibleDuplicateListings([published, pending], "START_REVIEW"), [published]);
  assert.deepEqual(eligibleDuplicateListings([published, pending], "DUPLICATE"), [pending]);
  assert.deepEqual(eligibleDuplicateListings([published, { ...pending, isDeleted: true }], "START_REVIEW"), []);
});

test("moderation requires an explicit decision valid for the current status", () => {
  const decisions = reviewDecisions("PENDING");
  assert.equal(isAvailableDecision("", decisions), false);
  assert.equal(isAvailableDecision("HIDDEN", decisions), false);
  assert.equal(isAvailableDecision("REJECTED", decisions), true);
  assert.equal(isAvailableDecision("RESOLVED", reportDecisions("RESOLVED")), false);
});

test("listing approval requires visible prerequisites and an available gallery", () => {
  const listing = { identityVerified: true, authorityAttestedAt: "2026-01-01", authorityStatus: null, photoCount: 2 };
  assert.equal(canAttemptListingApproval(listing, true), true);
  assert.equal(canAttemptListingApproval(listing, false), false);
  assert.equal(canAttemptListingApproval({ ...listing, identityVerified: false }, true), false);
  assert.equal(canAttemptListingApproval({ ...listing, photoCount: 0 }, true), false);
  assert.equal(canAttemptListingApproval({ ...listing, authorityAttestedAt: null }, true), false);
  assert.equal(
    canAttemptListingApproval({ ...listing, authorityAttestedAt: null, authorityStatus: "APPROVED" }, true),
    true,
  );
});

test("every gallery photo must load in the current signed gallery before approval", () => {
  const initial = { version: 0, results: {} };
  const ids = ["cover", "interior"];
  assert.equal(isGalleryAvailable(initial, 1, ids, false), false);
  const cover = recordGalleryImageResult(initial, 1, "cover", false);
  assert.equal(isGalleryAvailable(cover, 1, ids, false), false);
  const loaded = recordGalleryImageResult(cover, 1, "interior", false);
  assert.equal(isGalleryAvailable(loaded, 1, ids, false), true);
  const failed = recordGalleryImageResult(loaded, 1, "interior", true);
  assert.equal(isGalleryAvailable(recordGalleryImageResult(failed, 1, "interior", false), 1, ids, false), false);
  const refreshed = recordGalleryImageResult(failed, 2, "cover", false);
  assert.equal(isGalleryAvailable(refreshed, 2, ids, false), false);
  const complete = recordGalleryImageResult(refreshed, 2, "interior", false);
  assert.equal(isGalleryAvailable(complete, 2, ids, false), true);
  assert.deepEqual(recordGalleryImageResult(complete, 1, "cover", true), complete);
  assert.equal(isGalleryAvailable(complete, 2, ids, true), false);
  assert.equal(isGalleryAvailable(complete, 2, [], false), false);
  assert.equal(isGalleryAvailable(complete, 2, ["cover", "other"], false), false);
});

test("locality scope choices use configuration grants and deduplicate cities", () => {
  const city = {
    permission: "CONFIGURATION",
    scopeType: "CITY",
    countryCode: "IN",
    stateCode: "PB",
    cityName: "Pathankot",
    expiresAt: null,
  };
  const other = { ...city, cityName: "Amritsar" };
  const expected = { countryCode: "IN", stateCode: "PB", cityName: "Pathankot" };
  assert.deepEqual(getLocalityScopes([city, city, other, { ...city, permission: "LISTING_MODERATION" }]), [
    expected,
    { ...expected, cityName: "Amritsar" },
  ]);
  assert.equal(getLocalityScopes([city, { permission: "CONFIGURATION", scopeType: "GLOBAL", expiresAt: null }]), null);
  assert.deepEqual(getLocalityScopes([]), []);
  assert.notEqual(localityScopeKey(expected), localityScopeKey({ ...expected, cityName: "Amritsar" }));
});
