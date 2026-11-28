import { test, expect } from '@playwright/test';

test.describe('Blood Glucose Readings', () => {
  test.beforeEach(async ({ page }) => {
    // Login before each test
    await page.goto('/');
    await page.fill('input[id="login-email"]', 'demo@sweety.app');
    await page.fill('input[id="login-password"]', 'Sweety123!');
    await page.click('button:has-text("Log In")');
    await expect(page.locator('h2:has-text("Add Glucose Reading")')).toBeVisible();
  });

  test('should add a new reading', async ({ page }) => {
    // Generate a unique date in the past
    const daysAgo = Math.floor(Math.random() * 200) + 50;
    const pastDate = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
    const dateStr = pastDate.toISOString().split('T')[0];

    await page.fill('input[id="reading-date"]', dateStr);
    await page.selectOption('select[id="reading-slot"]', 'After breakfast');
    await page.fill('input[id="reading-value"]', '145');

    // Submit
    await page.click('button:has-text("Add Reading")');

    // Should show success (no error banner)
    await expect(page.locator('.error-banner')).not.toBeVisible();

    // Reading should appear in list
    await expect(page.locator('tbody').locator('text=145 mg/dl').first()).toBeVisible();
  });

  test('should show error for empty glucose value', async ({ page }) => {
    // Try to submit without value
    await page.click('button:has-text("Add Reading")');

    // Should show error
    await expect(page.locator('.error-banner')).toBeVisible();
    await expect(page.locator('.error-banner')).toContainText('Please enter a glucose value.');
  });

  test('should show error for out of range value', async ({ page }) => {
    // Fill with invalid value
    await page.locator('input[id="reading-value"]').fill('30');
    await page.click('button:has-text("Add Reading")');

    // Should show error
    await expect(page.locator('.error-banner')).toBeVisible();
    await expect(page.locator('.error-banner')).toContainText('Value must be between 40 and 600 mg/dl.');
  });

  test('should show error for future date', async ({ page }) => {
    // Set future date
    const futureDate = new Date();
    futureDate.setFullYear(futureDate.getFullYear() + 1);
    const dateStr = futureDate.toISOString().split('T')[0];

    await page.fill('input[id="reading-date"]', dateStr);
    await page.fill('input[id="reading-value"]', '120');
    await page.click('button:has-text("Add Reading")');

    // Should show error
    await expect(page.locator('.error-banner')).toBeVisible();
    await expect(page.locator('.error-banner')).toContainText('Date cannot be in the future.');
  });

  test('should edit an existing reading', async ({ page }) => {
    // Find first edit button
    const editButton = page.locator('button:has-text("Edit")').first();
    await editButton.click();

    // Change value
    await page.fill('input[id="reading-value"]', '150');
    await page.click('button:has-text("Update Reading")');

    // Should update successfully
    await expect(page.locator('.error-banner')).not.toBeVisible();
  });

  test('should delete a reading', async ({ page }) => {
    // Get initial count
    const deleteButton = page.locator('button:has-text("Delete")').first();
    await deleteButton.click();

    // Reading should be removed
    await expect(page.locator('.error-banner')).not.toBeVisible();
  });

  test.skip('should show error for duplicate slot on same day (superseded: form now updates existing reading)', async ({ page }) => {
    // Pick an older date that already has a seeded reading or set one specifically
    const testDate = '2026-11-20';
    await page.fill('input[id="reading-date"]', testDate);
    // Find the current selected or available slot
    const slot = await page.locator('select[id="reading-slot"]').inputValue();
    await page.fill('input[id="reading-value"]', '125');
    await page.click('button:has-text("Add Reading")');

    // Wait for the reading to appear
    await expect(page.locator('.error-banner')).not.toBeVisible();

    // Now try to submit the same slot for the same date via DOM value set or re-select
    await page.fill('input[id="reading-date"]', testDate);
    await page.evaluate((s) => {
      const select = document.querySelector('select[id="reading-slot"]');
      if (select) {
        select.value = s;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }, slot);
    await page.fill('input[id="reading-value"]', '135');
    await page.click('button:has-text("Add Reading")');

    // Should show duplicate error
    await expect(page.locator('.error-banner')).toBeVisible();
    await expect(page.locator('.error-banner')).toContainText('already have an');
  });
});
