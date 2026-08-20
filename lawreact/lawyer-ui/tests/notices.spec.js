import { test, expect } from "@playwright/test";
import { loginAsAdmin } from "./helpers/auth.js";

// Regression coverage for the "Unable to edit notice, popup coming failed
// to update data" bug: NoticeService.update() used to re-run the
// approved-before-dispatch check on every save, not just when dispatch
// info was newly added, so a saved notice could become permanently
// uneditable. The exact grandfathered-data edge case (a notice that
// already has dispatch info while unapproved) can only be reproduced via
// direct DB manipulation, not through the UI/API - that path was verified
// separately with curl+mysql. This test covers the same fix from the
// angle a real user hits it: create, then edit repeatedly, and confirm it
// never falls back to the generic failure alert.
test.describe("Notices", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto("/notices/hub");
  });

  test("create a notice with the new fields, then edit it successfully more than once", async ({ page }) => {
    const refNo = `PW-REF-${Date.now()}`;
    let alertText = null;
    page.on("dialog", async (dialog) => {
      alertText = dialog.message();
      await dialog.accept();
    });

    await page.getByRole("button", { name: "➕ New Notice" }).click();
    await page.getByPlaceholder("Office File No *").fill(`PW-OFN-${Date.now()}`);
    await page.getByPlaceholder("Reference No *").fill(refNo);
    await page.getByPlaceholder("Your Client").fill("PW Client");
    await page.getByPlaceholder("Others").fill("PW Other Party");
    await page.getByPlaceholder("Name", { exact: true }).fill("PW Contact");
    await page.getByPlaceholder("WhatsApp Number").fill("9800000003");
    await page.getByPlaceholder("Email ID").fill("pw.contact@example.com");
    await page.getByPlaceholder("Notice Description").fill("Initial description");
    await page.getByPlaceholder("Summary").fill("Initial summary");
    await page.locator('input[type="date"]').first().fill("2026-01-01");
    await page.getByRole("button", { name: /save notice/i }).click();

    // A fixed short sleep here is flaky under variable backend response
    // times (e.g. right after a restart) - poll instead of assuming the
    // dialog fires within a fixed window.
    await expect.poll(() => alertText, { timeout: 10000 }).toBe("Notice saved successfully!");
    alertText = null;

    // Open it back up and edit an unrelated field twice in a row - this is
    // exactly the shape of the original bug (any second edit failed).
    await page.getByPlaceholder("Search notices...").fill(refNo);
    await page.getByText(refNo).first().click();
    await expect(page.getByRole("heading", { name: /legal notice/i })).toBeVisible();

    for (const description of ["Edited description 1", "Edited description 2"]) {
      await page.getByRole("button", { name: "Edit" }).click();
      const descriptionBox = page.locator('textarea[name="description"]');
      await descriptionBox.fill(description);
      await page.getByRole("button", { name: /save changes/i }).click();
      await expect(page.getByText(description)).toBeVisible({ timeout: 10000 });
      expect(alertText, `editing to "${description}" should not error`).toBeNull();
    }
  });
});
