// Logs in through the real UI (not a token shortcut) so every test also
// exercises the actual login form - matches how a user would hit these
// pages, and would have caught the login-error-masking bug from earlier
// in this session if it were still present.
export async function loginAsAdmin(page) {
  await page.goto("/login");
  await page.getByPlaceholder(/e\.g\. rajesh@abhipsa\.law/i).fill("admin@login.com");
  await page.getByPlaceholder("••••••••").fill("admin");
  await page.getByRole("button", { name: /sign in to platform/i }).click();
  await page.waitForURL(/\/dashboard|\/my-case/, { timeout: 10000 });
}
