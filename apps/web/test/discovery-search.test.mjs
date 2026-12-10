import assert from "node:assert/strict";
import test from "node:test";
import { matchesLocality, savedSearchHref } from "../src/features/listings/lib/discovery-search.ts";

test("saved search links preserve an explicitly empty city and other active filters", () => {
  const filters = {
    purpose: "RENT",
    propertyTypeId: "",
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
  assert.equal(url.searchParams.get("purpose"), "RENT");
  assert.equal(url.searchParams.get("minPrice"), "0");
  assert.equal(url.searchParams.get("sort"), "price_asc");
  assert.equal(url.searchParams.has("localityId"), false);

  filters.cityName = "Pathankot";
  assert.equal(new URL(savedSearchHref(filters), "https://example.test").searchParams.get("cityName"), "Pathankot");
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
