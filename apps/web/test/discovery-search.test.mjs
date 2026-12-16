import assert from "node:assert/strict";
import test from "node:test";
import { legacyListingSearchHref, listingSearchHref } from "../src/features/listings/lib/listing-search-url.ts";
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
    searchFilterErrors([{ path: ["minPrice"] }, { path: ["maxAreaSqm"] }, { path: ["bedrooms"] }, { path: ["sort"] }]),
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

test("home search links seed the listing screen with all selected filters", () => {
  const filters = {
    purpose: "RENT",
    propertyTypeId: "property-type-id",
    stateCode: "PB",
    cityName: "Pathankot",
    localityId: "locality-id",
    minPrice: "",
    maxPrice: "",
    minAreaSqm: "",
    maxAreaSqm: "",
    bedrooms: "",
    sort: "newest",
  };
  const url = new URL(listingSearchHref(filters), "https://example.test");
  assert.equal(url.pathname, "/listings");
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    purpose: "RENT",
    propertyTypeId: "property-type-id",
    stateCode: "PB",
    cityName: "Pathankot",
    localityId: "locality-id",
    sort: "newest",
  });
  const allLocations = new URL(
    listingSearchHref({
      ...filters,
      stateCode: "",
      cityName: "",
      minPrice: "0",
    }),
    "https://example.test",
  );
  assert.equal(allLocations.searchParams.get("stateCode"), "");
  assert.equal(allLocations.searchParams.get("cityName"), "");
  assert.equal(allLocations.searchParams.get("minPrice"), "0");
});

test("old root search URLs retain explicit empty locations, Unicode and numeric validation inputs", () => {
  const href = legacyListingSearchHref({
    stateCode: "",
    cityName: "",
    purpose: "SALE",
    minPrice: "invalid",
    maxPrice: "0",
    localityId: "ਢਾਂਗੂ ਰੋਡ",
    tracking: "discard",
  });
  const url = new URL(href, "https://example.test");
  assert.equal(url.pathname, "/listings");
  assert.equal(url.searchParams.get("stateCode"), "");
  assert.equal(url.searchParams.get("cityName"), "");
  assert.equal(url.searchParams.get("minPrice"), "invalid");
  assert.equal(url.searchParams.get("maxPrice"), "0");
  assert.equal(url.searchParams.get("localityId"), "ਢਾਂਗੂ ਰੋਡ");
  assert.equal(url.searchParams.has("tracking"), false);
  const repeated = new URL(legacyListingSearchHref({ purpose: ["RENT", "SALE"] }), "https://example.test");
  assert.deepEqual(repeated.searchParams.getAll("purpose"), ["RENT", "SALE"]);
});

test("the homepage stays a landing page without recognized search criteria", () => {
  assert.equal(legacyListingSearchHref({}), null);
  assert.equal(legacyListingSearchHref({ campaign: "launch" }), null);
  assert.equal(legacyListingSearchHref({ purpose: undefined }), null);
});
