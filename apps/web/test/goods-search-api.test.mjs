import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

const modules = {
  "server-only": "export {};",
  "@repo/contracts": `
    export const goodsDraftIdSchema = {};
    export const goodsPublicListQuerySchema = {
      parse: (input) => {
        if (input.sort !== undefined && !["NEWEST", "PRICE_ASC", "PRICE_DESC"].includes(input.sort)) {
          throw new Error("Invalid goods sort");
        }
        return { page: 1, sort: "NEWEST", ...input };
      },
    };
    export const goodsPublicListResponseSchema = {};
    export const goodsPublicResponseSchema = {};
  `,
  "@/lib/server-api-client": `
    let failure;
    export function setFailure(error) { failure = error; }
    export const apiClient = {
      request: (path) => {
        if (failure) throw failure;
        return path;
      },
    };
  `,
  "@repo/api-client": `
    export class ApiClientError extends Error {
      constructor(status) { super("API failure"); this.status = status; }
    }
  `,
};

const urls = Object.fromEntries(
  Object.entries(modules).map(([name, source]) => [name, `data:text/javascript,${encodeURIComponent(source)}`]),
);
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (Object.hasOwn(urls, specifier)) {
      return { url: urls[specifier], shortCircuit: true };
    }
    if (specifier === "@/lib/api-action-result") {
      return { url: new URL("../src/lib/api-action-result.ts", import.meta.url).href, shortCircuit: true };
    }
    if (specifier === "./server-goods-api") {
      return {
        url: new URL("../src/features/goods-public/lib/server-goods-api.ts", import.meta.url).href,
        shortCircuit: true,
      };
    }
    if (specifier === "./goods-search-locations") {
      return {
        url: new URL("../src/features/goods-public/lib/goods-search-locations.ts", import.meta.url).href,
        shortCircuit: true,
      };
    }
    return nextResolve(specifier, context);
  },
});

const { listPublicGoods } = await import("../src/features/goods-public/lib/server-goods-api.ts");
const { listFeaturedGoodsAction } = await import("../src/features/goods-public/lib/goods-search-actions.ts");
const { goodsSearchInput, goodsSearchValues } = await import("../src/features/goods-public/lib/goods-search.ts");
const { ApiClientError } = await import(urls["@repo/api-client"]);
const api = await import(urls["@/lib/server-api-client"]);

test("forwards the maximum mileage, including zero, without dropping other filters", async () => {
  for (const mileage of [0, 12000]) {
    const url = new URL(
      await listPublicGoods({ category: "CARS", maxMileageKm: mileage, page: 2 }),
      "https://example.test",
    );
    assert.equal(url.searchParams.get("maxMileageKm"), String(mileage));
    assert.equal(url.searchParams.get("category"), "CARS");
    assert.equal(url.searchParams.get("page"), "2");
  }
  const url = new URL(await listPublicGoods({}), "https://example.test");
  assert.equal(url.searchParams.has("maxMileageKm"), false);
});

test("the homepage goods action sends a valid newest-first Pathankot request", async () => {
  const result = await listFeaturedGoodsAction();
  assert.equal(result.ok, true);
  const url = new URL(result.data, "https://example.test");
  assert.equal(url.searchParams.get("sort"), "NEWEST");
  assert.equal(url.searchParams.get("stateCode"), "PB");
  assert.equal(url.searchParams.get("cityName"), "Pathankot");
  assert.equal(url.searchParams.get("page"), "1");
});

test("forwards literal keyword text alongside the other goods filters", async () => {
  const q = "car 50%_off & tools";
  const url = new URL(
    await listPublicGoods({ q, category: "CARS", minPriceInr: "0", page: 2 }),
    "https://example.test",
  );
  assert.equal(url.searchParams.get("q"), q);
  assert.equal(url.searchParams.get("category"), "CARS");
  assert.equal(url.searchParams.get("minPriceInr"), "0");
  assert.equal(url.searchParams.get("page"), "2");
});

test("goods URL state distinguishes launch defaults, state-only and unrestricted locations", () => {
  for (const input of [{}, { stateCode: null, cityName: null }]) {
    assert.deepEqual(goodsSearchInput(input), { stateCode: "PB", cityName: "Pathankot" });
    const values = goodsSearchValues(input);
    assert.equal(values.stateCode, "PB");
    assert.equal(values.cityName, "Pathankot");
  }
  assert.deepEqual(goodsSearchInput({ stateCode: "HR" }), { stateCode: "HR" });
  assert.equal(goodsSearchValues({ stateCode: "HR" }).cityName, "");
  const cleared = { stateCode: "", cityName: "" };
  assert.deepEqual(goodsSearchInput(cleared), {});
  assert.equal(goodsSearchValues(cleared).stateCode, "");
  assert.equal(goodsSearchValues(cleared).cityName, "");
  assert.deepEqual(goodsSearchInput({ cityName: "" }), { stateCode: "PB" });
});

test("goods URL conversion retains zero, invalid inputs and repeated parameters for validation", () => {
  const params = {
    q: "compact car",
    stateCode: "",
    cityName: "",
    minPriceInr: "0",
    maxMileageKm: "invalid",
    minYear: ["2020", "2021"],
    page: "3",
  };
  assert.deepEqual(goodsSearchInput(params), {
    q: "compact car",
    minPriceInr: "0",
    maxMileageKm: "invalid",
    minYear: ["2020", "2021"],
    page: "3",
  });
  const values = goodsSearchValues(params);
  assert.equal(values.q, "compact car");
  assert.equal(values.minPriceInr, "0");
  assert.equal(values.maxMileageKm, "invalid");
});

test("the homepage goods action preserves API failures instead of returning empty inventory", async () => {
  api.setFailure(new ApiClientError(503));
  try {
    const result = await listFeaturedGoodsAction();
    assert.equal(result.ok, false);
    assert.equal(result.error.status, 503);
  } finally {
    api.setFailure(undefined);
  }
});
