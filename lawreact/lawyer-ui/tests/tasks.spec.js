import { test, expect } from "@playwright/test";
import { loginAsAdmin } from "./helpers/auth.js";

test.describe("Tasks", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto("/tasks/all");
  });

  test("a newly created task is immediately visible without a manual refresh", async ({ page }) => {
    const taskName = `PW Task ${Date.now()}`;
    await page.getByRole("button", { name: /add task/i }).click();
    await page.getByPlaceholder("Task Assignment").fill(taskName);
    // Case is required - pick whatever the first real option is.
    const caseSelect = page.locator("select").filter({ has: page.locator('option[value=""]:has-text("Select Case")') });
    await caseSelect.selectOption({ index: 1 });
    const userSelect = page.locator("select").filter({ has: page.locator('option[value=""]:has-text("Select Assigned User")') });
    await userSelect.selectOption({ index: 1 });
    await page.getByRole("button", { name: /save task/i }).click();

    // The bug: refetching an unsorted server page (with no reset to page
    // 0) meant a brand-new row wasn't guaranteed to land in the visible
    // set. Search isn't used here on purpose - this checks the row shows
    // up in the default view, matching how the bug was actually reported.
    await expect(page.getByText(taskName)).toBeVisible({ timeout: 10000 });
  });

  test("search bar filters the task list", async ({ page }) => {
    const taskName = `PW Searchable Task ${Date.now()}`;
    await page.getByRole("button", { name: /add task/i }).click();
    await page.getByPlaceholder("Task Assignment").fill(taskName);
    const caseSelect = page.locator("select").filter({ has: page.locator('option[value=""]:has-text("Select Case")') });
    await caseSelect.selectOption({ index: 1 });
    const userSelect = page.locator("select").filter({ has: page.locator('option[value=""]:has-text("Select Assigned User")') });
    await userSelect.selectOption({ index: 1 });
    await page.getByRole("button", { name: /save task/i }).click();
    await expect(page.getByText(taskName)).toBeVisible({ timeout: 10000 });

    await page.getByPlaceholder(/search tasks/i).fill("zzz_no_such_task_zzz");
    await expect(page.getByText(taskName)).not.toBeVisible();

    await page.getByPlaceholder(/search tasks/i).fill(taskName);
    await expect(page.getByText(taskName)).toBeVisible();
  });

  test("due date cannot be set in the past for a new task", async ({ page }) => {
    await page.getByRole("button", { name: /add task/i }).click();
    const dueDate = page.locator('input[type="date"]');
    const min = await dueDate.getAttribute("min");
    expect(min).not.toBeNull();
    const today = new Date().toISOString().split("T")[0];
    expect(min >= today).toBeTruthy();
  });
});
