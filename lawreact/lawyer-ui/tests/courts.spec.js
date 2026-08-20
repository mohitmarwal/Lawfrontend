import { test, expect } from "@playwright/test";
import { loginAsAdmin } from "./helpers/auth.js";

test.describe("Courts", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto("/courts");
  });

  test("button is labeled 'Add New Court', not 'Register New Court'", async ({ page }) => {
    await expect(page.getByRole("button", { name: "+ Add New Court" })).toBeVisible();
    await expect(page.getByRole("button", { name: /register new court/i })).toHaveCount(0);
  });

  test("search bar filters the court list", async ({ page }) => {
    const uniqueName = `PW Test Court ${Date.now()}`;
    await page.getByRole("button", { name: "+ Add New Court" }).click();
    await page.getByPlaceholder(/district & sessions court pune/i).fill(uniqueName);
    await page.getByPlaceholder(/shivajinagar, pune/i).fill("Test City");
    await page.getByRole("button", { name: /^submit$/i }).click();
    await expect(page.getByText("Failed to persist court record.")).not.toBeVisible();

    await page.getByPlaceholder(/search courts/i).fill(uniqueName);
    await expect(page.getByText(uniqueName)).toBeVisible({ timeout: 10000 });

    await page.getByPlaceholder(/search courts/i).fill("zzz_no_such_court_zzz");
    await expect(page.getByText(uniqueName)).not.toBeVisible();
  });

  test("edit modal shows Delete (not Deregister)", async ({ page }) => {
    // Open the first row's edit modal via the DataTable's "Manage" action.
    await page.getByRole("button", { name: /manage/i }).first().click();
    await expect(page.getByRole("button", { name: "Delete" })).toBeVisible();
    await expect(page.getByRole("button", { name: /deregister/i })).toHaveCount(0);
  });
});
