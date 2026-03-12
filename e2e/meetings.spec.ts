import { test, expect } from '@playwright/test';
import { setupLoggedInUser, createMeeting, TestUser } from './helpers';

test.describe('Meetings Management', () => {
  let user: TestUser;

  test.beforeEach(async ({ page }) => {
    user = await setupLoggedInUser(page);
  });

  test('should show empty state when no meetings', async ({ page }) => {
    await page.goto('/dashboard/meetings');
    await expect(page.locator('text=אין עדיין פגישות')).toBeVisible({ timeout: 10000 });
  });

  test('should open create meeting form', async ({ page }) => {
    await page.goto('/dashboard/meetings');
    await page.locator('button:has-text("פגישה חדשה")').click();
    await expect(page.locator('h2:has-text("פגישה חדשה")')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('input[name="title"]')).toBeVisible();
    await expect(page.locator('input[name="price"]')).toBeVisible();
    await expect(page.locator('input[name="durationMinutes"]')).toBeVisible();
    await expect(page.locator('textarea[name="description"]')).toBeVisible();
  });

  test('should create meeting via form', async ({ page }) => {
    await page.goto('/dashboard/meetings');
    await page.locator('button:has-text("פגישה חדשה")').click();
    
    await page.locator('input[name="title"]').fill('ייעוץ אישי');
    await page.locator('input[name="price"]').fill('150');
    await page.locator('input[name="durationMinutes"]').fill('45');
    await page.locator('textarea[name="description"]').fill('פגישת ייעוץ אישי');
    
    await page.locator('button:has-text("צור פגישה")').click();
    
    await expect(page.locator('h3:has-text("ייעוץ אישי")')).toBeVisible({ timeout: 5000 });
  });

  test('should show meeting in list after API creation', async ({ page }) => {
    await createMeeting(page, { title: 'פגישת API', price: 200, durationMinutes: 30 });
    await page.goto('/dashboard/meetings');
    await expect(page.locator('h3:has-text("פגישת API")')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=₪200')).toBeVisible();
    await expect(page.locator('text=30 דק׳')).toBeVisible();
  });

  test('should edit meeting via menu', async ({ page }) => {
    await createMeeting(page, { title: 'פגישה לעריכה' });
    await page.goto('/dashboard/meetings');
    await expect(page.locator('h3:has-text("פגישה לעריכה")')).toBeVisible({ timeout: 10000 });
    
    // The meeting card has a MoreVertical button - find it relative to the meeting title
    const meetingCard = page.locator('div.rounded-2xl', { has: page.locator('h3:has-text("פגישה לעריכה")') });
    await meetingCard.locator('button').last().click();
    await page.locator('button:has-text("עריכה")').click();
    
    await expect(page.locator('h2:has-text("עריכת פגישה")')).toBeVisible({ timeout: 5000 });
    
    await page.locator('input[name="title"]').fill('פגישה מעודכנת');
    await page.locator('button:has-text("עדכן פגישה")').click();
    
    await expect(page.locator('h3:has-text("פגישה מעודכנת")')).toBeVisible({ timeout: 5000 });
  });

  test('should delete meeting via menu', async ({ page }) => {
    await createMeeting(page, { title: 'פגישה למחיקה' });
    await page.goto('/dashboard/meetings');
    await expect(page.locator('h3:has-text("פגישה למחיקה")')).toBeVisible({ timeout: 10000 });
    
    // Find the menu button within the meeting card
    const meetingCard = page.locator('div.rounded-2xl', { has: page.locator('h3:has-text("פגישה למחיקה")') });
    await meetingCard.locator('button').last().click();
    
    page.on('dialog', dialog => dialog.accept());
    await page.locator('button:has-text("מחיקה")').click();
    
    await expect(page.locator('h3:has-text("פגישה למחיקה")')).not.toBeVisible({ timeout: 5000 });
  });

  test('should close form with cancel button', async ({ page }) => {
    await page.goto('/dashboard/meetings');
    await page.locator('button:has-text("פגישה חדשה")').click();
    await expect(page.locator('h2:has-text("פגישה חדשה")')).toBeVisible({ timeout: 5000 });
    
    await page.locator('button:has-text("ביטול")').click();
    await expect(page.locator('h2:has-text("פגישה חדשה")')).not.toBeVisible();
  });
});
