import { test, expect } from "@playwright/test";
import { loginAsAdmin } from "./helpers/auth.js";

test.describe("Associates", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test("WhatsApp Number field exists and is required", async ({ page }) => {
    await page.goto("/associates/list");
    await page.getByRole("button", { name: /new associate/i }).click();
    const whatsapp = page.getByPlaceholder("WhatsApp Number");
    await expect(whatsapp).toBeVisible();
    await expect(whatsapp).toHaveAttribute("required", "");
  });

  test("creating an associate with all required fields (including WhatsApp) succeeds", async ({ page }) => {
    const email = `pw.assoc.${Date.now()}@example.com`;

    // window.alert() is a native dialog, not DOM text - it must be handled
    // here or Playwright's auto-dismiss would silently swallow it and any
    // getByText() assertion on the message would be a no-op that always
    // "passes" without checking anything. Capturing it is what makes this
    // a real regression guard for the client:{id:""} foreign-key bug,
    // which previously surfaced as exactly this alert with no real detail.
    let alertText = null;
    page.on("dialog", async (dialog) => {
      alertText = dialog.message();
      await dialog.accept();
    });

    await page.goto("/associates/list");
    await page.getByRole("button", { name: /new associate/i }).click();
    await page.getByPlaceholder("Name", { exact: true }).fill("Playwright");
    await page.getByPlaceholder("Surname").fill("Test");
    await page.getByPlaceholder("Email").fill(email);
    await page.getByPlaceholder("Password").fill("Test@1234");
    await page.getByPlaceholder("Phone").fill("9800000001");
    await page.getByPlaceholder("WhatsApp Number").fill("9800000002");
    await page.getByRole("button", { name: /^save$/i }).click();

    // The modal only closes on a successful save (handleSaveAssociate only
    // calls setIsModalOpen(false) after the POST resolves) - waiting for
    // that is a more reliable success signal than a fixed sleep.
    await expect(page.getByPlaceholder("WhatsApp Number")).not.toBeVisible({ timeout: 10000 });
    expect(alertText, "save should not show an error alert").toBeNull();

    // The list is paginated and shows every associate, not just new ones -
    // search rather than assume the new row lands on page 1.
    await page.getByPlaceholder("Search associates...").fill(email);
    await expect(page.getByText(email)).toBeVisible({ timeout: 10000 });
  });
});
