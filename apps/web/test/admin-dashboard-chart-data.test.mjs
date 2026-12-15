import assert from "node:assert/strict";
import test from "node:test";
import { dashboardChartData } from "../src/features/admin-support/lib/dashboard-chart-data.ts";

const emptyDashboard = {
  verificationQueue: null,
  listings: null,
  users: null,
  sellers: null,
  enquiries: null,
};

test("charts do not invent values for metrics withheld by grants", () => {
  assert.deepEqual(dashboardChartData({ ...emptyDashboard, users: { total: 4 } }), []);
});

test("charts preserve authorized zero and overlapping counts", () => {
  const groups = dashboardChartData({
    ...emptyDashboard,
    listings: { pendingReview: 0, published: 7, activeInventory: 5 },
    enquiries: { total: 9, valid: 8, spam: 1, contactRevealed: 6 },
  });
  assert.deepEqual(
    groups.map((group) => group.title),
    ["listingsChart", "enquiriesChart"],
  );
  assert.deepEqual(
    groups[0].items.map((item) => item.value),
    [0, 7, 5],
  );
  assert.deepEqual(
    groups[1].items.map((item) => item.value),
    [9, 8, 1, 6],
  );
});
