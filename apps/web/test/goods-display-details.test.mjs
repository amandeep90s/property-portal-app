import assert from "node:assert/strict";
import test from "node:test";
import { goodsDisplayDetails } from "../src/features/goods-public/lib/goods-display-details.ts";

test("shows supplied vehicle details including zero mileage and excludes unrelated fields", () => {
  assert.deepEqual(
    goodsDisplayDetails(
      {
        category: "CARS",
        schemaVersion: 1,
        attributes: {
          make: "Example",
          model: "Sample",
          year: 2020,
          mileageKm: 0,
          powerType: "Electric",
          registrationNumber: "not public",
        },
      },
      "en",
    ),
    [
      { name: "make", value: "Example" },
      { name: "model", value: "Sample" },
      { name: "year", value: "2020" },
      { name: "mileageKm", value: "0" },
      { name: "powerType", value: "Electric" },
    ],
  );
  assert.equal(
    goodsDisplayDetails(
      {
        category: "TRACTORS",
        schemaVersion: 1,
        attributes: { mileageKm: 12500 },
      },
      "en-US",
    )[0].value,
    "12,500",
  );
});

test("shows only supplied category-specific household attributes", () => {
  assert.deepEqual(
    goodsDisplayDetails(
      {
        category: "FURNITURE",
        schemaVersion: 1,
        attributes: { brand: "Example", dimensions: "100 cm" },
      },
      "en",
    ),
    [
      { name: "brand", value: "Example" },
      { name: "dimensions", value: "100 cm" },
    ],
  );
  assert.deepEqual(
    goodsDisplayDetails(
      {
        category: "APPLIANCES",
        schemaVersion: 1,
        attributes: { workingCondition: "Working" },
      },
      "en",
    ),
    [{ name: "workingCondition", value: "Working" }],
  );
  assert.deepEqual(
    goodsDisplayDetails(
      {
        category: "TOOLS",
        schemaVersion: 1,
        attributes: {},
      },
      "en",
    ),
    [],
  );
});
