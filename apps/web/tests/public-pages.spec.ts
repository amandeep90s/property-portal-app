import { expect, test } from "@playwright/test";

import en from "../src/messages/en.json";
import hi from "../src/messages/hi.json";
import pa from "../src/messages/pa.json";

test.describe("public pages", () => {
  test("desktop navigation reaches the discovery pages", async ({ page }) => {
    await page.goto("/");

    const navigation = page.getByRole("navigation", { name: en.PublicNavigation.label });
    for (const [label, path, title] of [
      [en.PublicNavigation.properties, "/listings", en.Listings.title],
      [en.PublicNavigation.goods, "/goods", en.GoodsPublic.title],
      [en.PublicNavigation.services, "/services", en.Services.title],
      [en.PublicNavigation.dealers, "/dealers", en.DealerDirectory.title],
    ]) {
      await navigation.getByRole("link", { name: label, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
      await expect(navigation.getByRole("link", { name: label, exact: true })).toHaveAttribute("aria-current", "page");
    }
  });

  for (const [label, path, title] of [
    [en.Footer.about, "/about", en.About.title],
    [en.Footer.faq, "/faq", en.Faq.title],
    [en.Footer.contact, "/contact", en.Contact.title],
    [en.Footer.team, "/team", en.Team.title],
    [en.Footer.privacyPolicy, "/privacy-policy", en.Legal.privacyPolicy.title],
    [en.Footer.termsAndConditions, "/terms-and-conditions", en.Legal.termsAndConditions.title],
    [en.Footer.grievanceRedressal, "/grievance-redressal", en.Legal.grievanceRedressal.title],
  ]) {
    test(`footer links to ${path}`, async ({ page }) => {
      await page.goto("/");
      const link = page.locator("footer").getByRole("link", { name: label, exact: true });
      await expect(link).toHaveAttribute("href", path);
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    });
  }

  for (const [locale, messages] of [
    ["en", en],
    ["pa", pa],
    ["hi", hi],
  ] as const) {
    test(`renders the homepage in ${locale}`, async ({ page, context, baseURL }) => {
      if (!baseURL) throw new Error("Playwright baseURL must be configured.");
      await context.addCookies([{ name: "property_portal_locale", value: locale, url: baseURL }]);
      await page.goto("/");
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(messages.PublicPages.heroTitle);
      await expect(page.getByRole("form", { name: messages.PublicPages.searchTitle })).toBeVisible();
    });
  }

  test("language and theme choices persist across navigation", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: en.Language.toggle }).click();
    await page.getByRole("menuitemradio", { name: "ਪੰਜਾਬੀ" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "pa");
    await page.getByRole("button", { name: pa.Theme.toggle }).click();
    await page.getByRole("menuitem", { name: pa.Theme.dark, exact: true }).click();
    await expect(page.locator("html")).toHaveClass(/(?:^|\s)dark(?:\s|$)/);
    await page.goto("/faq");
    await expect(page.locator("html")).toHaveAttribute("lang", "pa");
    await expect(page.locator("html")).toHaveClass(/(?:^|\s)dark(?:\s|$)/);
    await expect(page.getByRole("heading", { level: 1, name: pa.Faq.title })).toBeVisible();
  });

  test("guest auth pages are reachable and empty login is rejected locally", async ({ page }) => {
    await page.goto("/login");
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { level: 1, name: en.Auth.title.login })).toBeVisible();
    await main.getByRole("button", { name: en.Auth.sendCode }).click();
    await expect(main.getByText(en.Auth.validation.invalidEmail)).toBeVisible();
    await expect(main.getByText(en.Auth.validation.passwordRequired)).toBeVisible();

    await main.getByRole("link", { name: en.Auth.links.forgot }).click();
    await expect(page.getByRole("heading", { level: 1, name: en.Auth.title.forgot })).toBeVisible();
    await page.goto("/register");
    await expect(page.getByRole("heading", { level: 1, name: en.Auth.title.register })).toBeVisible();
    await page.goto("/verify-email");
    await expect(page.getByText(en.Auth.missingToken)).toBeVisible();
    await page.goto("/reset-password");
    await expect(page.getByText(en.Auth.errors.invalidToken)).toBeVisible();
  });
});

test.describe("mobile public navigation", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("opens the menu and navigates to goods", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: en.Auth.openMenu }).click();
    await page.getByRole("menuitem", { name: en.GoodsPublic.browse }).click();
    await expect(page).toHaveURL(/\/goods$/);
    await expect(page.getByRole("heading", { level: 1, name: en.GoodsPublic.title })).toBeVisible();
  });
});
