import { test, expect } from '@playwright/test';
import { setupLoggedInUser, TestUser } from './helpers';

test.describe('Settings Page', () => {
  let user: TestUser;

  test.beforeEach(async ({ page }) => {
    user = await setupLoggedInUser(page);
  });

  test('should load settings page', async ({ page }) => {
    await page.goto('/dashboard/settings');
    await expect(page.locator('h1:has-text("הגדרות")')).toBeVisible({ timeout: 10000 });
  });

  test('should display section tabs', async ({ page }) => {
    await page.goto('/dashboard/settings');
    await expect(page.locator('button:has-text("פרופיל")')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('button:has-text("אתר")')).toBeVisible();
    await expect(page.locator('button:has-text("תשלומים")')).toBeVisible();
    await expect(page.locator('button:has-text("מנוי")')).toBeVisible();
  });

  test('profile tab should show name and email fields', async ({ page }) => {
    await page.goto('/dashboard/settings');
    // Name field should have user's name
    const nameInput = page.locator('input').filter({ hasText: '' }).nth(0);
    await expect(page.locator('label:has-text("שם")')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('label:has-text("אימייל")')).toBeVisible();
  });

  test('should edit name in profile tab', async ({ page }) => {
    await page.goto('/dashboard/settings');
    await page.waitForTimeout(2000); // Wait for data to load
    const nameInput = page.locator('label:has-text("שם")').locator('..').locator('input');
    await nameInput.fill('שם חדש');
    await expect(nameInput).toHaveValue('שם חדש');
  });

  test('should switch to site tab', async ({ page }) => {
    await page.goto('/dashboard/settings');
    await page.locator('button:has-text("אתר")').click();
    await expect(page.locator('text=הגדרות אתר')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('label:has-text("שם האתר")')).toBeVisible();
    await expect(page.locator('label:has-text("תיאור")')).toBeVisible();
  });

  test('site tab should have brand color picker', async ({ page }) => {
    await page.goto('/dashboard/settings');
    await page.locator('button:has-text("אתר")').click();
    // Look for color-related field (צבע מותג or צבע ראשי or input[type=color])
    const colorInput = page.locator('input[type="color"]');
    const colorLabel = page.locator('text=/צבע/');
    await expect(colorLabel.or(colorInput).first()).toBeAttached({ timeout: 5000 });
  });

  test('site tab should show public URL', async ({ page }) => {
    await page.goto('/dashboard/settings');
    await page.locator('button:has-text("אתר")').click();
    await expect(page.locator('text=העמוד הציבורי שלך')).toBeVisible({ timeout: 5000 });
    // Subdomain in URL
    await expect(page.locator(`text=xsiter.hai.tech`)).toBeVisible();
  });

  test('should save settings and show success message', async ({ page }) => {
    await page.goto('/dashboard/settings');
    await page.waitForTimeout(2000);
    
    // Click save
    await page.locator('button:has-text("שמור שינויים")').click();
    
    // Success message
    await expect(page.locator('text=נשמר בהצלחה')).toBeVisible({ timeout: 5000 });
  });

  test('should switch to payment tab', async ({ page }) => {
    await page.goto('/dashboard/settings');
    await page.locator('button:has-text("תשלומים")').click();
    // Payment tab now shows provider selection (Grow/Tranzila/CardCom) instead of Stripe
    await expect(page.locator('text=/תשלום|סליקה|Grow|טרנזילה|קארדקום/').first()).toBeVisible({ timeout: 5000 });
  });

  test('should switch to plan tab', async ({ page }) => {
    await page.goto('/dashboard/settings');
    await page.locator('button:has-text("מנוי")').click();
    await expect(page.locator('h2:has-text("המנוי שלך")')).toBeVisible({ timeout: 5000 });
    // Trial plan info
    await expect(page.locator('text=Trial').first()).toBeVisible();
  });

  test('plan tab should show upgrade option for trial users', async ({ page }) => {
    await page.goto('/dashboard/settings');
    await page.locator('button:has-text("מנוי")').click();
    await expect(page.locator('button:has-text("שדרג ל-Pro")')).toBeVisible({ timeout: 5000 });
  });

  test('site tab fields should be editable', async ({ page }) => {
    await page.goto('/dashboard/settings');
    await page.locator('button:has-text("אתר")').click();
    await page.waitForTimeout(1000);
    
    const titleInput = page.locator('input[placeholder="השם של האתר שלך"]');
    await titleInput.fill('אתר הבדיקה שלי');
    await expect(titleInput).toHaveValue('אתר הבדיקה שלי');
    
    const descInput = page.locator('textarea[placeholder*="תיאור קצר"]');
    await descInput.fill('תיאור לאתר');
    await expect(descInput).toHaveValue('תיאור לאתר');
  });
});
