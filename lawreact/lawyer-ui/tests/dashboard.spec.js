import { test, expect } from "@playwright/test";
import { loginAsAdmin } from "./helpers/auth.js";

test.describe("Dashboard", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto("/dashboard");
    // The whole page is gated behind a loading spinner until several
    // requests resolve, including an unpaginated notices fetch - at the
    // current data volume (500+ rows from repeated test runs) that can
    // take a few seconds, so wait for a stat card's "More info" button
    // (only rendered once loading=false) before interacting with anything.
    await expect(page.getByRole("button", { name: /more info/i }).first()).toBeVisible({ timeout: 20000 });
  });

  test("Recent Hearing, Upcoming Schedule and Notice Approval sections are always visible", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Recent Hearing" })).toBeVisible();
    await expect(page.getByText("Today's Hearings")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Upcoming Schedule" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Notice Approval" })).toBeVisible();
  });

  // The stat cards render from a fixed array (Dashboard.jsx) in this exact
  // order: Disposed(0), Pending Cases(1), Pending Dates(2), Pending
  // Approvals(3), Notice(4), Notice Pending Approvals(5), Pending Tasks(6),
  // Limitation Begins(7), Filed Suit/Complaint(8) - targeting "More info"
  // buttons by that position is more robust here than DOM traversal from
  // the label text, since every ancestor div also "contains" that text.
  test("Pending Approvals card modal shows the new Associate column and export/search toolbar", async ({ page }) => {
    await expect(page.getByText("Pending Approvals", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: /more info/i }).nth(3).click();

    await expect(page.getByRole("heading", { name: "Hearing Entries Awaiting Approval" })).toBeVisible();
    await expect(page.getByRole("columnheader", { name: "Associate" })).toBeVisible();
    // exact:true to disambiguate from the Recent Hearing section's own
    // "📋 Copy" toolbar button, which also matches a plain substring "Copy".
    await expect(page.getByRole("button", { name: "Copy", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "CSV", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Excel", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Print / PDF", exact: true })).toBeVisible();
    await expect(page.getByPlaceholder("Search...")).toBeVisible();
  });

  test("Limitation Begins card modal shows the new Delivery Start/End Date columns", async ({ page }) => {
    await expect(page.getByText("Limitation Begins", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: /more info/i }).nth(7).click();

    await expect(page.getByRole("heading", { name: "Cases With Limitation Beginning Within 30 Days" })).toBeVisible();
    await expect(page.getByRole("columnheader", { name: "Delivery Start Date" })).toBeVisible();
    await expect(page.getByRole("columnheader", { name: "Delivery End Date" })).toBeVisible();
  });

  test("Pending Dates card modal has View/Edit row actions", async ({ page }) => {
    await expect(page.getByText("Pending Dates", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: /more info/i }).nth(2).click();
    await expect(page.getByRole("heading", { name: "Cases With a Scheduled Hearing Date" })).toBeVisible();
    await expect(page.getByText("Loading records...")).toHaveCount(0, { timeout: 15000 });

    const firstDataRow = page.locator("tbody tr").filter({ has: page.getByTitle("View", { exact: true }) });
    // Only assert if there's at least one real row - an empty result set
    // isn't itself a bug.
    if (await firstDataRow.count()) {
      await expect(firstDataRow.first().getByTitle("View", { exact: true })).toBeVisible();
      await expect(firstDataRow.first().getByTitle("Edit", { exact: true })).toBeVisible();
    }
  });

  // Reminder/Notice View/Delete only render for the "limitation" card
  // (Dashboard.jsx: `modalType === "limitation"`), not every case-rowType
  // modal - the "Pending Dates" modal above only gets View/Edit.
  test("Limitation Begins card modal has View/Edit/Reminder/Delete row actions", async ({ page }) => {
    await expect(page.getByText("Limitation Begins", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: /more info/i }).nth(7).click();
    await expect(page.getByRole("heading", { name: "Cases With Limitation Beginning Within 30 Days" })).toBeVisible();
    await expect(page.getByText("Loading records...")).toHaveCount(0, { timeout: 15000 });

    const firstDataRow = page.locator("tbody tr").filter({ has: page.getByTitle("View", { exact: true }) });
    if (await firstDataRow.count()) {
      await expect(firstDataRow.first().getByTitle("View", { exact: true })).toBeVisible();
      await expect(firstDataRow.first().getByTitle("Edit", { exact: true })).toBeVisible();
      await expect(firstDataRow.first().getByTitle("Reminder", { exact: true })).toBeVisible();
      await expect(firstDataRow.first().getByTitle("Delete", { exact: true })).toBeVisible();
    }
  });
});
