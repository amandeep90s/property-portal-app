import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

const modules = {
  "server-only": "export {};",
  "@repo/contracts": `
    export const goodsDraftIdSchema = {};
    export const goodsPublicListQuerySchema = {
      parse: (input) => ({ page: 1, sort: "NEWEST", ...input }),
    };
    export const goodsPublicListResponseSchema = {};
    export const goodsPublicResponseSchema = {};
  `,
  "@/lib/server-api-client": `
    export const apiClient = {
      request: (path) => path,
    };
  `,
};

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (Object.hasOwn(modules, specifier)) {
      return { url: `data:text/javascript,${encodeURIComponent(modules[specifier])}`, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const { listPublicGoods } = await import("../src/features/goods-public/lib/server-goods-api.ts");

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
