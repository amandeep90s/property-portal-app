import assert from "node:assert/strict";
import test from "node:test";
import {
  criteriaFromForm,
  formValuesFromCriteria,
  formValuesFromFilters,
} from "../src/features/listings/lib/saved-search-criteria.ts";

test("saved searches preserve the discovery state, city and locality", () => {
  const filters = {
    purpose: "RENT",
    propertyTypeId: "",
    stateCode: "HR",
    cityName: "Ambala",
    localityId: "locality",
    minPrice: "",
    maxPrice: "",
    minAreaSqm: "",
    maxAreaSqm: "",
    bedrooms: "",
    sort: "newest",
  };
  assert.deepEqual(criteriaFromForm(formValuesFromFilters(filters)), {
    sort: "newest",
    purpose: "RENT",
    countryCode: "IN",
    stateCode: "HR",
    cityName: "Ambala",
    localityId: "locality",
  });
  assert.deepEqual(criteriaFromForm(formValuesFromFilters({ ...filters, cityName: "", localityId: "" })), {
    sort: "newest",
    purpose: "RENT",
    countryCode: "IN",
    stateCode: "HR",
  });
  assert.deepEqual(
    criteriaFromForm(formValuesFromFilters({ ...filters, stateCode: "", cityName: "", localityId: "" })),
    {
      sort: "newest",
      purpose: "RENT",
      countryCode: "IN",
    },
  );
});

test("editing existing saved criteria does not silently add location filters", () => {
  const original = { purpose: "SALE", cityName: "Legacy location", sort: "newest" };
  assert.deepEqual(criteriaFromForm(formValuesFromCriteria(original, "OFF")), original);
});
