import { test, expect } from '@playwright/test';

test.describe('Reports', () => {
  test.beforeEach(async ({ page }) => {
    // Login before each test
    await page.goto('/');
    await page.fill('input[id="login-email"]', 'demo@sweety.app');
    await page.fill('input[id="login-password"]', 'Sweety123!');
    await page.click('button:has-text("Log In")');
    await expect(page.locator('h2:has-text("Add Glucose Reading")')).toBeVisible();
  });

  test('should display daily, month-to-date, and monthly reports', async ({ page }) => {
    // Reports section should be visible
    await expect(page.locator('h2:has-text("Reports")')).toBeVisible();

    // Check report cards
    await expect(page.locator('.stat-card:has-text("Daily")')).toBeVisible();
    await expect(page.locator('.stat-card:has-text("Month-to-date")')).toBeVisible();
    await expect(page.locator('.stat-card:has-text("Monthly (Previous)")')).toBeVisible();

    // Should show stats (average, highest, lowest, readings count)
    await expect(page.locator('.stat-grid dt:has-text("Average")').first()).toBeVisible();
    await expect(page.locator('.stat-grid dt:has-text("Highest")').first()).toBeVisible();
    await expect(page.locator('.stat-grid dt:has-text("Lowest")').first()).toBeVisible();
    await expect(page.locator('.stat-grid dt:has-text("Readings")').first()).toBeVisible();
  });

  test('should show daily readings breakdown', async ({ page }) => {
    // Select yesterday to guarantee readings
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];
    await page.fill('input[id="report-date"]', yesterdayStr);

    // Should show daily breakdown section
    await expect(page.locator('h3:has-text("Readings on")')).toBeVisible();

    // Should list readings by slot
    await expect(page.locator('.slot-list')).toBeVisible();
  });

  test('should display month-to-date trend chart', async ({ page }) => {
    // Chart should be visible
    await expect(page.locator('text=Glucose Trends')).toBeVisible();
  });

  test('should change report date', async ({ page }) => {
    // Get initial date
    const dateInput = page.locator('input[id="report-date"]');
    const initialDate = await dateInput.inputValue();

    // Change to a different date
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    await dateInput.fill(yesterdayStr);

    // Reports should update
    await expect(page.locator('h3:has-text("Readings on")')).toContainText(yesterdayStr);
  });

  test('should show empty state when no readings for period', async ({ page }) => {
    // Set a far future date (no readings)
    const futureDate = new Date();
    futureDate.setFullYear(futureDate.getFullYear() + 1);
    const dateStr = futureDate.toISOString().split('T')[0];

    await page.fill('input[id="report-date"]', dateStr);

    // Should show empty state
    await expect(page.locator('text=No readings recorded for this period').first()).toBeVisible();
  });
});
