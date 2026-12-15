import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

const sources = {
  "server-only": "export {};",
  "next/navigation": `
    export function notFound() { throw new Error("NOT_FOUND"); }
  `,
  "@repo/api-client": `
    export class ApiClientError extends Error {
      constructor(status) { super("API failure"); this.status = status; }
    }
  `,
  "@repo/contracts": `
    export const goodsDraftIdSchema = {
      safeParse: ({ id }) => ({ success: id === "valid-id" }),
    };
  `,
  "./server-goods-api": `
    let response;
    let calls = 0;
    export function configure(value) { response = value; calls = 0; }
    export function callCount() { return calls; }
    export async function getPublicGoods() {
      calls++;
      if (response instanceof Error) throw response;
      return response;
    }
  `,
};
const urls = Object.fromEntries(
  Object.entries(sources).map(([name, source]) => [name, `data:text/javascript,${encodeURIComponent(source)}`]),
);
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (Object.hasOwn(urls, specifier)) return { url: urls[specifier], shortCircuit: true };
    return nextResolve(specifier, context);
  },
});

const { ApiClientError } = await import(urls["@repo/api-client"]);
const api = await import(urls["./server-goods-api"]);
const { loadPublicGoods } = await import("../src/features/goods-public/lib/public-goods-data.ts");

test("validates the item ID and distinguishes missing items from API failures", async () => {
  api.configure({ id: "valid-id" });
  assert.deepEqual(await loadPublicGoods("valid-id"), { id: "valid-id" });
  assert.equal(api.callCount(), 1);

  api.configure(null);
  await assert.rejects(loadPublicGoods("invalid-id"), { message: "NOT_FOUND" });
  assert.equal(api.callCount(), 0);

  api.configure(new ApiClientError(404));
  await assert.rejects(loadPublicGoods("valid-id"), { message: "NOT_FOUND" });

  const failure = new ApiClientError(503);
  api.configure(failure);
  await assert.rejects(loadPublicGoods("valid-id"), (error) => error === failure);
});
