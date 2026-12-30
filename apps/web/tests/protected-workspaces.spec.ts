import { type APIRequestContext, expect, type Page, test } from "@playwright/test";

import en from "../src/messages/en.json";

test.setTimeout(90_000);

const accounts = {
  customer: "demo-customer@example.test",
  owner: "demo-owner@example.test",
  provider: "demo-provider@example.test",
} as const;

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required for protected workspace tests.`);
  return value;
}

async function signIn(page: Page, request: APIRequestContext, email: string) {
  const password = requiredEnv("DEMO_ACCOUNT_PASSWORD");
  const secret = requiredEnv("PLAYWRIGHT_OTP_INBOX_SECRET");
  const inbox = new URL(requiredEnv("PLAYWRIGHT_OTP_INBOX_URL"));
  if (
    inbox.protocol !== "http:" ||
    !["localhost", "127.0.0.1", "[::1]"].includes(inbox.hostname) ||
    inbox.username ||
    inbox.password ||
    inbox.pathname !== "/__playwright/otp" ||
    inbox.search ||
    inbox.hash
  ) {
    throw new Error("PLAYWRIGHT_OTP_INBOX_URL must be the local test API's /__playwright/otp URL.");
  }

  const health = await request.get(new URL("/__playwright/health", inbox).toString(), {
    headers: { "x-playwright-secret": secret },
  });
  if (!health.ok()) throw new Error(`Test OTP inbox health check returned status ${health.status()}.`);
  await page.goto("/login");
  const emailInput = page.getByRole("textbox", { name: en.Auth.email, exact: true });
  const passwordInput = page.getByRole("textbox", { name: en.Auth.password, exact: true });
  await expect(emailInput).toBeVisible();
  await emailInput.fill(email);
  await passwordInput.fill(password);
  await page.getByRole("button", { name: en.Auth.sendCode }).click();
  await expect(page.getByText(en.Auth.codeSent)).toBeVisible();

  inbox.searchParams.set("email", email);
  const response = await request.get(inbox.toString(), { headers: { "x-playwright-secret": secret } });
  if (!response.ok()) throw new Error(`Test OTP inbox returned status ${response.status()}.`);
  const payload: unknown = await response.json();
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("code" in payload) ||
    typeof payload.code !== "string" ||
    !/^\d{6}$/.test(payload.code)
  ) {
    throw new Error("Test OTP inbox did not return a valid sign-in code.");
  }
  await page.getByRole("textbox", { name: en.Auth.emailCode, exact: true }).fill(payload.code);
  await page.getByRole("button", { name: en.Auth.submit.login, exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { level: 1, name: en.Dashboard.title })).toBeVisible();
}

test.beforeEach(async ({ baseURL }) => {
  if (!baseURL) throw new Error("Playwright baseURL must be configured.");
  const web = new URL(baseURL);
  if (web.protocol !== "http:" || !["localhost", "127.0.0.1", "[::1]"].includes(web.hostname)) {
    throw new Error("Protected workspace tests require a local HTTP web origin.");
  }
});

test("guests are redirected from protected and admin workspaces", async ({ page }) => {
  for (const [path, destination] of [
    ["/dashboard", "/login"],
    ["/seller/listings/drafts", "/login"],
    ["/provider/services", "/login"],
    ["/admin", "/admin/login"],
  ]) {
    await page.goto(path);
    await expect(page).toHaveURL(new RegExp(`${destination}$`));
  }
});

test("customer can use account pages but cannot manage seller or provider workspaces", async ({ page, request }) => {
  await signIn(page, request, accounts.customer);
  await page.goto("/account");
  await expect(page.getByRole("heading", { level: 1, name: en.Account.title })).toBeVisible();
  const sidebar = page.locator('[data-slot="sidebar"]');
  await expect(sidebar.getByRole("link", { name: en.ProtectedNav.savedListings, exact: true })).toBeVisible();
  await expect(sidebar.getByRole("link", { name: en.ProtectedNav.sellerListingDrafts, exact: true })).toHaveCount(0);
  await expect(sidebar.getByRole("link", { name: en.Services.providerServicesTitle, exact: true })).toHaveCount(0);

  await page.goto("/saved-listings");
  await expect(page.getByRole("heading", { level: 1, name: en.SavedListings.title })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Demo owner published villa for sale" })).toBeVisible();
  await page.goto("/saved-searches");
  await expect(page.getByRole("heading", { level: 1, name: en.SavedSearches.title })).toBeVisible();
  await expect(page.getByRole("heading", { name: en.SavedSearches.savedListTitle })).toBeVisible();
  await page.goto("/seller/listings/drafts");
  await expect(page.getByText(en.SellerListings.sellerCapabilityRequiredTitle)).toBeVisible();
  await page.goto("/provider/services");
  await expect(page.getByText(en.Services.providerRequired)).toBeVisible();
});

test("owner sees only their seeded property drafts", async ({ page, request }) => {
  await signIn(page, request, accounts.owner);
  const sidebar = page.locator('[data-slot="sidebar"]');
  const drafts = sidebar.getByRole("link", { name: en.ProtectedNav.sellerListingDrafts, exact: true });
  await expect(drafts).toBeVisible();
  await expect(sidebar.getByRole("link", { name: en.Services.providerServicesTitle, exact: true })).toHaveCount(0);
  await drafts.click();
  await expect(page).toHaveURL(/\/seller\/listings\/drafts$/);
  await expect(page.getByRole("heading", { level: 1, name: en.SellerListings.pages.DRAFTS.title })).toBeVisible();
  await expect(page.getByText("Demo owner draft house for sale", { exact: true })).toBeVisible();
  await expect(page.getByText("Demo dealer draft shop for lease", { exact: true })).toHaveCount(0);
});

test("provider can open services and does not receive seller navigation", async ({ page, request }) => {
  await signIn(page, request, accounts.provider);
  const sidebar = page.locator('[data-slot="sidebar"]');
  const services = sidebar.getByRole("link", { name: en.Services.providerServicesTitle, exact: true });
  await expect(services).toBeVisible();
  await expect(sidebar.getByRole("link", { name: en.ProtectedNav.sellerListingDrafts, exact: true })).toHaveCount(0);
  await services.click();
  await expect(page).toHaveURL(/\/provider\/services$/);
  await expect(page.getByRole("heading", { level: 1, name: en.Services.providerServicesTitle })).toBeVisible();
  await expect(page.getByRole("table", { name: en.Services.providerYourServices })).toBeVisible();
  await page.goto("/provider/onboarding");
  await expect(page.getByRole("heading", { level: 1, name: en.ProviderOnboarding.title })).toBeVisible();
});
