import assert from "node:assert/strict";
import test from "node:test";
import { getMatchedSignals, isMatchOutdated } from "../src/features/admin-duplicates/lib/matched-signals.ts";

test("shows recognized, valid duplicate signals without exposing unrelated data", () => {
  assert.deepEqual(
    getMatchedSignals({
      sameSeller: false,
      sameLocality: true,
      titleSimilarity: 0.75,
      imageSimilarity: 1,
      contact: "private",
      areaSimilarity: -1,
      descriptionSimilarity: "0.5",
    }),
    [
      { name: "sameSeller", value: false },
      { name: "sameLocality", value: true },
      { name: "titleSimilarity", value: 0.75 },
      { name: "imageSimilarity", value: 1 },
    ],
  );
});

test("handles legacy or malformed signal payloads", () => {
  for (const input of [null, [], "value", { areaSimilarity: Infinity }, { sameSeller: null }]) {
    assert.deepEqual(getMatchedSignals(input), []);
  }
});

test("recognizes explicitly outdated matching signals", () => {
  assert.equal(isMatchOutdated({ matchOutdated: true }), true);
  for (const input of [null, [], {}, { matchOutdated: "true" }]) {
    assert.equal(isMatchOutdated(input), false);
  }
});
