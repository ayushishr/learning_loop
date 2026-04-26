import { test, expect } from "@playwright/test";

/**
 * Smoke test: landing page renders and the primary CTAs are wired up.
 *
 * Full auth + CRUD flows are intentionally not run end-to-end here because
 * they require a live MongoDB. Instead they are covered by:
 *   - SM-2 unit tests (deterministic, no DB)
 *   - Manual QA against a Mongo Atlas instance per the README
 */
test("landing page loads and routes to auth screens", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Learn anything/i })).toBeVisible();

  await page.getByRole("link", { name: /Sign in/i }).first().click();
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole("heading", { name: /Sign in/i })).toBeVisible();

  await page.goto("/");
  await page.getByRole("link", { name: /Get started|Start learning free/i }).first().click();
  await expect(page).toHaveURL(/\/signup/);
  await expect(page.getByRole("heading", { name: /Create your account/i })).toBeVisible();
});

test("protected pages redirect unauthenticated users to /login", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
});
