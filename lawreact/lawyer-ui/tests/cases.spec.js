import { test, expect } from "@playwright/test";
import { loginAsAdmin } from "./helpers/auth.js";

test.describe("Cases", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test("Classification & Deadlines fields are hidden on the Add New Case form", async ({ page }) => {
    await page.goto("/cases/new");
    await expect(page.getByText("Court Case Number*")).toBeVisible();
    await expect(page.getByText("Classification & Deadlines")).toHaveCount(0);
    await expect(page.getByPlaceholder("e.g. Civil Suit")).toHaveCount(0);
  });

  test("creating a case with all required fields (including Email/WhatsApp) succeeds and shows in the list", async ({ page }) => {
    const caseNumber = `PW-CASE-${Date.now()}`;

    await page.goto("/cases/new");
    await page.getByPlaceholder("e.g. RCS/214/2024").fill(caseNumber);
    await page.getByPlaceholder("e.g. 1024").fill(`PW-OFN-${Date.now()}`);
    await page.locator("input[name='plaintiff']").fill("PW Plaintiff");
    await page.locator("input[name='defendant']").fill("PW Defendant");

    // Court and Assigned Associate are plain <select>s with a
    // "Choose..." placeholder option - pick the first real option.
    const courtSelect = page.locator("select[name='courtId']");
    await courtSelect.selectOption({ index: 1 });
    const associateSelect = page.locator("select[name='assignedUserId']");
    if (await associateSelect.isEnabled()) {
      await associateSelect.selectOption({ index: 1 });
    }

    await page.getByPlaceholder("Contact Name...").fill("PW Contact Person");
    await page.getByPlaceholder("address@firm.com").fill(`pw.case.${Date.now()}@example.com`);
    await page.getByPlaceholder("+91 XXXXX XXXXX").fill("9800000004");

    await page.getByRole("button", { name: /submit case/i }).click();
    await expect(page.getByText(/registered successfully/i)).toBeVisible({ timeout: 10000 });

    await page.goto("/cases/all");
    await page.getByPlaceholder(/search complete system directory/i).fill(caseNumber);
    await expect(page.getByText(caseNumber)).toBeVisible({ timeout: 10000 });
    // A freshly created case defaults to status "Pending", displayed as "Active".
    await expect(page.getByText("Active", { exact: true })).toBeVisible();
  });

  test("edit modal hides Classification fields, shows Your Client/Other, and status change reflects in the list", async ({ page }) => {
    const caseNumber = `PW-CASE-${Date.now()}`;

    await page.goto("/cases/new");
    await page.getByPlaceholder("e.g. RCS/214/2024").fill(caseNumber);
    await page.getByPlaceholder("e.g. 1024").fill(`PW-OFN-${Date.now()}`);
    await page.locator("input[name='plaintiff']").fill("PW Plaintiff");
    await page.locator("input[name='defendant']").fill("PW Defendant");
    const courtSelect = page.locator("select[name='courtId']");
    await courtSelect.selectOption({ index: 1 });
    const associateSelect = page.locator("select[name='assignedUserId']");
    if (await associateSelect.isEnabled()) {
      await associateSelect.selectOption({ index: 1 });
    }
    await page.getByPlaceholder("address@firm.com").fill(`pw.case.${Date.now()}@example.com`);
    await page.getByPlaceholder("+91 XXXXX XXXXX").fill("9800000005");
    await page.getByRole("button", { name: /submit case/i }).click();
    await expect(page.getByText(/registered successfully/i)).toBeVisible({ timeout: 10000 });

    await page.goto("/cases/all");
    await page.getByPlaceholder(/search complete system directory/i).fill(caseNumber);
    await expect(page.getByText(caseNumber)).toBeVisible({ timeout: 10000 });

    await page.getByTitle("Edit Entry").click();
    await expect(page.getByRole("heading", { name: "Edit Case" })).toBeVisible();
    await expect(page.getByText("Classification & Deadlines")).toHaveCount(0);
    await expect(page.locator("input[name='yourClient']")).toBeVisible();
    await expect(page.locator("input[name='otherParty']")).toBeVisible();

    await page.locator("select[name='status']").selectOption("Disposed");
    await page.getByRole("button", { name: /save changes/i }).click();

    await expect(page.getByRole("heading", { name: "Edit Case" })).toHaveCount(0);
    await page.getByPlaceholder(/search complete system directory/i).fill(caseNumber);
    await expect(page.getByText("Disposed", { exact: true })).toBeVisible({ timeout: 10000 });
  });
});
