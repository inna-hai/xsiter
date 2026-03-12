import { test, expect } from '@playwright/test';
import { setupLoggedInUser, createWebinar, TestUser } from './helpers';

test.describe('Webinars Management', () => {
  let user: TestUser;

  test.beforeEach(async ({ page }) => {
    user = await setupLoggedInUser(page);
  });

  test('should show empty state when no webinars', async ({ page }) => {
    await page.goto('/dashboard/webinars');
    await expect(page.locator('text=אין עדיין וובינרים')).toBeVisible({ timeout: 10000 });
  });

  test('should open create webinar form', async ({ page }) => {
    await page.goto('/dashboard/webinars');
    await page.locator('button:has-text("וובינר חדש")').click();
    await expect(page.locator('h2:has-text("וובינר חדש")')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('input[name="title"]')).toBeVisible();
    await expect(page.locator('input[name="price"]')).toBeVisible();
    await expect(page.locator('input[name="scheduledAt"]')).toBeVisible();
    await expect(page.locator('textarea[name="description"]')).toBeVisible();
  });

  test('should create webinar via form', async ({ page }) => {
    await page.goto('/dashboard/webinars');
    await page.locator('button:has-text("וובינר חדש")').click();
    
    await page.locator('input[name="title"]').fill('וובינר שיווק');
    await page.locator('input[name="price"]').fill('79');
    await page.locator('textarea[name="description"]').fill('וובינר על שיווק דיגיטלי');
    
    await page.locator('button:has-text("צור וובינר")').click();
    
    await expect(page.locator('h3:has-text("וובינר שיווק")')).toBeVisible({ timeout: 5000 });
  });

  test('should show webinar in list after API creation', async ({ page }) => {
    await createWebinar(page, { title: 'וובינר API', price: 120 });
    await page.goto('/dashboard/webinars');
    await expect(page.locator('h3:has-text("וובינר API")')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=₪120')).toBeVisible();
  });

  test('should edit webinar via menu', async ({ page }) => {
    await createWebinar(page, { title: 'וובינר לעריכה' });
    await page.goto('/dashboard/webinars');
    await expect(page.locator('h3:has-text("וובינר לעריכה")')).toBeVisible({ timeout: 10000 });
    
    // Find the menu button within the webinar card
    const webinarCard = page.locator('div.rounded-2xl', { has: page.locator('h3:has-text("וובינר לעריכה")') });
    await webinarCard.locator('button').last().click();
    await page.locator('button:has-text("עריכה")').click();
    
    await expect(page.locator('h2:has-text("עריכת וובינר")')).toBeVisible({ timeout: 5000 });
    
    await page.locator('input[name="title"]').fill('וובינר מעודכן');
    await page.locator('button:has-text("עדכן וובינר")').click();
    
    await expect(page.locator('h3:has-text("וובינר מעודכן")')).toBeVisible({ timeout: 5000 });
  });

  test('should delete webinar via menu', async ({ page }) => {
    await createWebinar(page, { title: 'וובינר למחיקה' });
    await page.goto('/dashboard/webinars');
    await expect(page.locator('h3:has-text("וובינר למחיקה")')).toBeVisible({ timeout: 10000 });
    
    const webinarCard = page.locator('div.rounded-2xl', { has: page.locator('h3:has-text("וובינר למחיקה")') });
    await webinarCard.locator('button').last().click();
    
    page.on('dialog', dialog => dialog.accept());
    await page.locator('button:has-text("מחיקה")').click();
    
    await expect(page.locator('h3:has-text("וובינר למחיקה")')).not.toBeVisible({ timeout: 5000 });
  });

  test('should close form with cancel button', async ({ page }) => {
    await page.goto('/dashboard/webinars');
    await page.locator('button:has-text("וובינר חדש")').click();
    await expect(page.locator('h2:has-text("וובינר חדש")')).toBeVisible({ timeout: 5000 });
    
    await page.locator('button:has-text("ביטול")').click();
    await expect(page.locator('h2:has-text("וובינר חדש")')).not.toBeVisible();
  });
});
