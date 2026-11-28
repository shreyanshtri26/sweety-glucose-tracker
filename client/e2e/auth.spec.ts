import { test, expect } from '@playwright/test';

test.describe('Authentication', () => {
  test('should allow user to register and login', async ({ page }) => {
    await page.goto('/');

    // Switch to register
    await page.click('text=Create an account');

    // Fill registration form
    await page.fill('input[id="reg-name"]', 'Test User');
    await page.fill('input[id="reg-email"]', `test${Date.now()}@example.com`);
    await page.fill('input[id="reg-password"]', 'Test123!');
    await page.selectOption('select[id="reg-role"]', 'patient');

    // Submit
    await page.click('button:has-text("Sign Up")');

    // Should redirect to dashboard
    await expect(page.locator('h2:has-text("Add Glucose Reading")')).toBeVisible();
  });

  test('should allow user to login with demo credentials', async ({ page }) => {
    await page.goto('/');

    // Fill login form
    await page.fill('input[id="login-email"]', 'demo@sweety.app');
    await page.fill('input[id="login-password"]', 'Sweety123!');

    // Submit
    await page.click('button:has-text("Log In")');

    // Should redirect to dashboard
    await expect(page.locator('h2:has-text("Add Glucose Reading")')).toBeVisible();
  });

  test('should show error for invalid credentials', async ({ page }) => {
    await page.goto('/');

    // Fill with invalid credentials
    await page.fill('input[id="login-email"]', 'invalid@example.com');
    await page.fill('input[id="login-password"]', 'wrongpassword');

    // Submit
    await page.click('button:has-text("Log In")');

    // Should show error
    await expect(page.locator('.error-banner')).toBeVisible();
  });

  test('should allow user to logout', async ({ page }) => {
    await page.goto('/');

    // Login
    await page.fill('input[id="login-email"]', 'demo@sweety.app');
    await page.fill('input[id="login-password"]', 'Sweety123!');
    await page.click('button:has-text("Log In")');

    // Wait for dashboard
    await expect(page.locator('h2:has-text("Add Glucose Reading")')).toBeVisible();

    // Logout
    await page.click('button:has-text("Log Out")');

    // Should redirect to login
    await expect(page.locator('h1:has-text("Sign in to Sweety")')).toBeVisible();
  });
});
