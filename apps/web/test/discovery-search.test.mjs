import assert from "node:assert/strict";
import test from "node:test";
import {
  matchesLocality,
  savedSearchHref,
  searchFilterErrors,
  toListingQueryInput,
  updateSearchFilter,
  withCurrentOption,
} from "../src/features/listings/lib/discovery-search.ts";

test("invalid URL filter values map to localized field errors", () => {
  assert.deepEqual(
    searchFilterErrors([
      { path: ["minPrice"] },
      { path: ["maxAreaSqm"] },
      { path: ["bedrooms"] },
      { path: ["sort"] },
    ]),
    {
      minPrice: "invalidPrice",
      maxAreaSqm: "invalidArea",
      bedrooms: "invalidBedrooms",
    },
  );
});

test("saved search links preserve an explicitly empty city and other active filters", () => {
  const filters = {
    purpose: "RENT",
    propertyTypeId: "",
    stateCode: "PB",
    cityName: "",
    localityId: "",
    minPrice: "0",
    maxPrice: "",
    minAreaSqm: "",
    maxAreaSqm: "",
    bedrooms: "",
    sort: "price_asc",
  };
  const url = new URL(savedSearchHref(filters), "https://example.test");
  assert.equal(url.pathname, "/saved-searches");
  assert.equal(url.searchParams.get("cityName"), "");
  assert.equal(url.searchParams.get("stateCode"), "PB");
  assert.equal(url.searchParams.get("purpose"), "RENT");
  assert.equal(url.searchParams.get("minPrice"), "0");
  assert.equal(url.searchParams.get("sort"), "price_asc");
  assert.equal(url.searchParams.has("localityId"), false);

  filters.cityName = "Pathankot";
  assert.equal(new URL(savedSearchHref(filters), "https://example.test").searchParams.get("cityName"), "Pathankot");
  filters.stateCode = "";
  assert.equal(new URL(savedSearchHref(filters), "https://example.test").searchParams.get("stateCode"), "");
});

test("changing a state clears city and locality while changing city clears only locality", () => {
  const filters = {
    purpose: "",
    propertyTypeId: "",
    stateCode: "PB",
    cityName: "Pathankot",
    localityId: "locality",
    minPrice: "",
    maxPrice: "",
    minAreaSqm: "",
    maxAreaSqm: "",
    bedrooms: "",
    sort: "newest",
  };
  assert.deepEqual(updateSearchFilter(filters, "stateCode", "HR"), {
    ...filters,
    stateCode: "HR",
    cityName: "",
    localityId: "",
  });
  assert.deepEqual(updateSearchFilter(filters, "cityName", "Amritsar"), {
    ...filters,
    cityName: "Amritsar",
    localityId: "",
  });
  assert.deepEqual(updateSearchFilter(filters, "stateCode", "PB"), filters);
  const query = toListingQueryInput(updateSearchFilter(filters, "stateCode", "HR"), 1);
  assert.equal(query.stateCode, "HR");
  assert.equal(query.countryCode, "IN");
  assert.equal(query.cityName, undefined);
  assert.equal(query.localityId, undefined);
  assert.equal(toListingQueryInput(updateSearchFilter(filters, "stateCode", ""), 1).stateCode, undefined);
});

test("existing locations missing from the catalog remain selectable", () => {
  const options = [{ value: "Pathankot", label: "Pathankot" }];
  assert.deepEqual(withCurrentOption(options, "Existing city"), [
    { value: "Existing city", label: "Existing city" },
    ...options,
  ]);
  assert.deepEqual(withCurrentOption(options, "Pathankot"), options);
  assert.deepEqual(withCurrentOption(options, ""), options);
});

test("locality search matches the displayed name and catalog aliases", () => {
  const locality = { label: "Dhangu Road", aliases: ["Dhangoo Road", "ਢਾਂਗੂ ਰੋਡ", "Cafe\u0301"] };
  assert.equal(matchesLocality(locality, "DHANGU"), true);
  assert.equal(matchesLocality(locality, "dhangoo"), true);
  assert.equal(matchesLocality(locality, "ਢਾਂਗੂ"), true);
  assert.equal(matchesLocality(locality, "Café"), true);
  assert.equal(matchesLocality(locality, "unrelated"), false);
  assert.equal(matchesLocality({ label: "Any locality" }, "any"), true);
});
