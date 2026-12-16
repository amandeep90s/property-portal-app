import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

const sources = {
  "@tanstack/react-query": "export function useQuery(options) { return options; }",
  "./listing-api": "export async function getPublicListingImages() { return { items: [] }; }",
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

const { orderedListingImages } = await import("../src/features/listings/lib/use-listing-images.ts");

test("property previews prefer the cover, then gallery order, without changing the API response", () => {
  const first = { id: "first", isCover: false, sortOrder: 0 };
  const later = { id: "later", isCover: false, sortOrder: 2 };
  const cover = { id: "cover", isCover: true, sortOrder: 3 };
  const images = [later, first, cover];

  assert.deepEqual(orderedListingImages(images), [cover, first, later]);
  assert.deepEqual(images, [later, first, cover]);
  assert.equal(orderedListingImages([later, first])[0], first);
  assert.equal(orderedListingImages([])[0], undefined);
});
