import { test, expect } from "@playwright/test";
import { loginAsAdmin } from "./helpers/auth.js";

test("admin can log in and reaches the dashboard", async ({ page }) => {
  await loginAsAdmin(page);
  await expect(page).toHaveURL(/\/dashboard/);
});

test("wrong password shows a specific error, not a session-expired redirect", async ({ page }) => {
  await page.goto("/login");
  await page.getByPlaceholder(/e\.g\. rajesh@abhipsa\.law/i).fill("admin@login.com");
  await page.getByPlaceholder("••••••••").fill("wrongpassword");
  await page.getByRole("button", { name: /sign in to platform/i }).click();
  await expect(page.getByText(/invalid credentials/i)).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
});

test("unknown email shows a specific error", async ({ page }) => {
  await page.goto("/login");
  await page.getByPlaceholder(/e\.g\. rajesh@abhipsa\.law/i).fill("nobody@nowhere.com");
  await page.getByPlaceholder("••••••••").fill("whatever");
  await page.getByRole("button", { name: /sign in to platform/i }).click();
  await expect(page.getByText(/invalid user id/i)).toBeVisible();
});
