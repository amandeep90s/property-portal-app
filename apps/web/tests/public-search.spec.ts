import { expect, test } from "@playwright/test";

import en from "../src/messages/en.json";

test("home search carries the chosen purpose and default location to properties", async ({ page }) => {
  await page.goto("/");
  const search = page.getByRole("form", { name: en.PublicPages.searchTitle });
  const purpose = search.getByRole("combobox", { name: en.Listings.purposeLabel });
  await purpose.click();
  const rentOption = page.getByRole("option", { name: en.Listings.purposes.RENT, exact: true });
  await rentOption.click();
  await search.getByRole("button", { name: en.PublicPages.searchAction }).click();

  await expect(page).toHaveURL((url) => {
    return (
      url.pathname === "/listings" &&
      url.searchParams.get("purpose") === "RENT" &&
      url.searchParams.get("stateCode") === "PB" &&
      url.searchParams.get("cityName") === "Pathankot"
    );
  });
  await expect(page.getByRole("heading", { level: 1, name: en.Listings.title })).toBeVisible();
});

test("property price filters validate and survive reload", async ({ page }) => {
  await page.goto("/listings");
  const minimum = page.getByLabel(en.Listings.minPriceLabel);
  const maximum = page.getByLabel(en.Listings.maxPriceLabel);
  await minimum.fill("2000");
  await maximum.fill("1000");
  await page.getByRole("button", { name: en.Listings.search, exact: true }).click();
  await expect(page.getByText(en.Listings.invalidPrice).first()).toBeVisible();
  await expect(page).toHaveURL((url) => !url.searchParams.has("minPrice"));

  await maximum.fill("3000");
  await page.getByRole("button", { name: en.Listings.search, exact: true }).click();
  await expect(page).toHaveURL(
    (url) => url.searchParams.get("minPrice") === "2000" && url.searchParams.get("maxPrice") === "3000",
  );
  await page.reload();
  await expect(minimum).toHaveValue("2000");
  await expect(maximum).toHaveValue("3000");
});

test("goods filters reject invalid prices and preserve a keyword in the URL", async ({ page }) => {
  await page.goto("/goods");
  await page.getByLabel(en.GoodsPublic.minPrice).fill("2000");
  await page.getByLabel(en.GoodsPublic.maxPrice).fill("1000");
  await page.getByRole("button", { name: en.GoodsPublic.apply, exact: true }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(en.GoodsPublic.invalidFilters);
  await expect(page).toHaveURL((url) => !url.searchParams.has("q"));

  await page.getByLabel(en.GoodsPublic.maxPrice).fill("3000");
  await page.getByLabel(en.GoodsPublic.keyword).fill("test search");
  await page.getByRole("button", { name: en.GoodsPublic.apply, exact: true }).click();
  await expect(page).toHaveURL((url) => url.searchParams.get("q") === "test search");
  await page.reload();
  await expect(page.getByLabel(en.GoodsPublic.keyword)).toHaveValue("test search");
  await page.getByRole("button", { name: en.GoodsPublic.clear, exact: true }).click();
  await expect(page).toHaveURL((url) => !url.searchParams.has("q"));
  await expect(page.getByLabel(en.GoodsPublic.keyword)).toHaveValue("");
});

test("applying service filters returns to the first results page", async ({ page }) => {
  await page.goto("/services?page=2");
  await page.getByRole("button", { name: en.Services.applyFilters, exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === "/services" && !url.searchParams.has("page"));
  await expect(page.getByRole("heading", { level: 1, name: en.Services.title })).toBeVisible();
});

test("clearing service filters removes their shareable URL state", async ({ page }) => {
  await page.goto(
    "/services?categoryId=00000000-0000-4000-8000-000000000001&localityId=00000000-0000-4000-8000-000000000002&page=2",
  );
  await page.getByRole("button", { name: en.Services.clearFilters, exact: true }).click();
  await expect(page).toHaveURL(
    (url) =>
      !url.searchParams.has("categoryId") && !url.searchParams.has("localityId") && !url.searchParams.has("page"),
  );
});

test.describe("mobile discovery filters", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const [path, title] of [
    ["/listings", en.Listings.filtersTitle],
    ["/goods", en.GoodsPublic.filtersTitle],
    ["/services", en.Services.filtersTitle],
  ]) {
    test(`${path} filter drawer closes with Escape`, async ({ page }) => {
      await page.goto(path);
      await page.getByRole("button", { name: en.Listings.filtersTrigger }).click();
      const dialog = page.getByRole("dialog", { name: title });
      await expect(dialog).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
    });
  }
});
