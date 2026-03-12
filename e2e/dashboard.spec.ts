import { test, expect } from '@playwright/test';
import { setupLoggedInUser, TestUser } from './helpers';

test.describe('Dashboard', () => {
  let user: TestUser;

  test.beforeEach(async ({ page }) => {
    user = await setupLoggedInUser(page);
  });

  test('should redirect to dashboard after login', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/dashboard/);
    // h1 on main content
    await expect(page.getByRole('heading', { name: 'לוח בקרה', level: 1 })).toBeVisible({ timeout: 10000 });
  });

  test('should display stats cards', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.locator('text=סה״כ קורסים')).toBeVisible({ timeout: 10000 });
    // Stats card labels - use the specific text that appears only in stat cards
    await expect(page.locator('p:has-text("לקוחות")')).toBeVisible();
    await expect(page.locator('p:has-text("הכנסות")')).toBeVisible();
    await expect(page.locator('p:has-text("לידים פעילים")')).toBeVisible();
  });

  test('should display quick action buttons', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.locator('a:has-text("צור קורס חדש")')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('a:has-text("הוסף פגישה")').first()).toBeVisible();
    await expect(page.locator('a:has-text("ליד חדש")')).toBeVisible();
  });

  test('quick action "צור קורס חדש" should navigate', async ({ page }) => {
    await page.goto('/dashboard');
    await page.locator('a:has-text("צור קורס חדש")').first().click();
    await expect(page).toHaveURL(/\/dashboard\/courses\/new/);
  });

  test('should display sidebar navigation', async ({ page }) => {
    await page.goto('/dashboard');
    const sidebar = page.locator('aside');
    await expect(sidebar.locator('text=לוח בקרה')).toBeVisible({ timeout: 10000 });
    await expect(sidebar.locator('text=קורסים')).toBeVisible();
    await expect(sidebar.locator('text=פגישות 1 על 1')).toBeVisible();
    await expect(sidebar.locator('text=וובינרים')).toBeVisible();
    await expect(sidebar.locator('text=לידים')).toBeVisible();
    await expect(sidebar.locator('text=לקוחות')).toBeVisible();
    await expect(sidebar.locator('text=הגדרות')).toBeVisible();
    await expect(sidebar.locator('text=האתר שלך')).toBeVisible();
  });

  test('sidebar navigation should work — courses', async ({ page }) => {
    await page.goto('/dashboard');
    await page.locator('aside >> a:has-text("קורסים")').click();
    await expect(page).toHaveURL(/\/dashboard\/courses/);
  });

  test('sidebar navigation should work — meetings', async ({ page }) => {
    await page.goto('/dashboard');
    await page.locator('aside >> a:has-text("פגישות 1 על 1")').click();
    await expect(page).toHaveURL(/\/dashboard\/meetings/);
  });

  test('sidebar navigation should work — webinars', async ({ page }) => {
    await page.goto('/dashboard');
    await page.locator('aside >> a:has-text("וובינרים")').click();
    await expect(page).toHaveURL(/\/dashboard\/webinars/);
  });

  test('sidebar navigation should work — leads', async ({ page }) => {
    await page.goto('/dashboard');
    await page.locator('aside >> a:has-text("לידים")').click();
    await expect(page).toHaveURL(/\/dashboard\/leads/);
  });

  test('sidebar navigation should work — customers', async ({ page }) => {
    await page.goto('/dashboard');
    await page.locator('aside >> a:has-text("לקוחות")').click();
    await expect(page).toHaveURL(/\/dashboard\/customers/);
  });

  test('sidebar navigation should work — settings', async ({ page }) => {
    await page.goto('/dashboard');
    await page.locator('aside >> a:has-text("הגדרות")').click();
    await expect(page).toHaveURL(/\/dashboard\/settings/);
  });

  test('should show user info in sidebar', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.locator('aside').locator(`text=${user.name}`)).toBeVisible({ timeout: 10000 });
  });

  test('should show empty state for new users', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.locator('text=ברוך הבא ל-Xsiter!')).toBeVisible({ timeout: 10000 });
  });

  test('should show revenue and activity sections', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.locator('h2:has-text("הכנסות")')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('h2:has-text("פעילות אחרונה")')).toBeVisible();
  });
});
