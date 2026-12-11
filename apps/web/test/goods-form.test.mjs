import assert from "node:assert/strict";
import test from "node:test";
import { goodsFormInput, goodsFormValues } from "../src/features/seller-goods/lib/goods-form.ts";

test("round-trips an existing rental draft without losing its category details or locality", () => {
  const draft = {
    id: "018f0000-0000-7000-8000-000000000001",
    status: "DRAFT",
    title: "Synthetic tractor",
    description: "Private",
    condition: "Used",
    categoryDetails: { category: "TRACTORS", schemaVersion: 1, attributes: { year: 2020, mileageKm: 0 } },
    offer: { type: "RENT", priceInr: "1200", period: "WEEK", depositInr: "0" },
    countryCode: "IN",
    countryName: "India",
    stateCode: "PB",
    stateName: "Punjab",
    cityName: "Pathankot",
    localityId: "018f0000-0000-7000-8000-000000000002",
    availability: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
  const values = goodsFormValues(draft);
  const input = goodsFormInput(values, draft);
  assert.equal(input.localityId, draft.localityId);
  assert.deepEqual(input.offer, draft.offer);
  assert.equal(input.categoryDetails.attributes.year, 2020);
  assert.equal(input.categoryDetails.attributes.mileageKm, 0);
  assert.equal(goodsFormInput({ ...values, cityName: "Amritsar" }, draft).localityId, null);
});

test("builds category-specific details and does not coerce invalid numbers into valid values", () => {
  const values = {
    ...goodsFormValues(null),
    category: "FURNITURE",
    brand: "Example",
    dimensions: "100 cm",
    mileageKm: "10",
    price: "500",
  };
  const furniture = goodsFormInput(values, null);
  assert.deepEqual(furniture.categoryDetails.attributes, { brand: "Example", dimensions: "100 cm" });
  assert.deepEqual(furniture.offer, { type: "SALE", askingPriceInr: "500" });
  const vehicle = goodsFormInput({ ...values, category: "CARS", year: "1e3" }, null);
  assert.equal(Number.isNaN(vehicle.categoryDetails.attributes.year), true);
  assert.equal(vehicle.categoryDetails.attributes.mileageKm, 10);
  assert.equal("brand" in vehicle.categoryDetails.attributes, false);
});
