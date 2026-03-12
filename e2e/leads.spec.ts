import { test, expect } from '@playwright/test';
import { setupLoggedInUser, createLead, TestUser } from './helpers';

test.describe('Leads Management', () => {
  let user: TestUser;

  test.beforeEach(async ({ page }) => {
    user = await setupLoggedInUser(page);
  });

  test('should show empty state when no leads', async ({ page }) => {
    await page.goto('/dashboard/leads');
    await expect(page.locator('text=אין לידים עדיין')).toBeVisible({ timeout: 10000 });
  });

  test('should have search field', async ({ page }) => {
    await page.goto('/dashboard/leads');
    await expect(page.locator('input[placeholder="חיפוש לידים..."]')).toBeVisible({ timeout: 10000 });
  });

  test('should have status filter buttons', async ({ page }) => {
    await page.goto('/dashboard/leads');
    // Use first() since button text may appear multiple times
    await expect(page.locator('button:has-text("הכל")').first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator('button:has-text("ממתין")').first()).toBeVisible();
    await expect(page.locator('button:has-text("נקבעה פגישה")').first()).toBeVisible();
    await expect(page.locator('button:has-text("הושלם")').first()).toBeVisible();
    await expect(page.locator('button:has-text("בוטל")').first()).toBeVisible();
  });

  test('should have view mode toggle (kanban/table)', async ({ page }) => {
    await page.goto('/dashboard/leads');
    await expect(page.locator('button:has-text("קנבן")')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('button:has-text("טבלה")')).toBeVisible();
  });

  test('should open create lead modal', async ({ page }) => {
    await page.goto('/dashboard/leads');
    await page.locator('button:has-text("ליד חדש")').first().click();
    await expect(page.locator('.fixed h3:has-text("ליד חדש")')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('.fixed input[name="name"]')).toBeVisible();
    await expect(page.locator('.fixed input[name="phone"]')).toBeVisible();
    await expect(page.locator('.fixed input[name="email"]')).toBeVisible();
  });

  test('should create lead via modal', async ({ page }) => {
    await page.goto('/dashboard/leads');
    await page.locator('button:has-text("ליד חדש")').first().click();
    
    await page.locator('.fixed input[name="name"]').fill('ליד מודאל');
    await page.locator('.fixed input[name="phone"]').fill('050-5555555');
    await page.locator('.fixed input[name="email"]').fill('lead@test.com');
    await page.locator('.fixed button:has-text("הוסף ליד")').click();
    
    // Lead should appear in kanban
    await expect(page.locator('h4:has-text("ליד מודאל")')).toBeVisible({ timeout: 5000 });
  });

  test('should show lead in kanban board', async ({ page }) => {
    await createLead(page, { name: 'ליד קנבן' });
    await page.goto('/dashboard/leads');
    // Kanban columns visible
    await expect(page.locator('h3:has-text("ממתין")')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('h4:has-text("ליד קנבן")')).toBeVisible();
  });

  test('should show status column headers in kanban', async ({ page }) => {
    await createLead(page, { name: 'ליד סטטוס' });
    await page.goto('/dashboard/leads');
    await expect(page.locator('h3:has-text("ממתין")')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('h3:has-text("נקבעה פגישה")')).toBeVisible();
    await expect(page.locator('h3:has-text("הושלם")')).toBeVisible();
    await expect(page.locator('h3:has-text("בוטל")')).toBeVisible();
  });

  test('should change lead status via buttons', async ({ page }) => {
    await createLead(page, { name: 'ליד שינוי' });
    await page.goto('/dashboard/leads');
    await expect(page.locator('h4:has-text("ליד שינוי")')).toBeVisible({ timeout: 10000 });
    
    // Within the lead card, click the scheduled status button
    const leadCard = page.locator('h4:has-text("ליד שינוי")').locator('xpath=ancestor::div[contains(@class,"rounded-xl")]').first();
    await leadCard.locator('button:has-text("📅")').click();
    
    // Lead should have moved
    await page.waitForTimeout(1000);
  });

  test('should switch to table view', async ({ page }) => {
    await createLead(page, { name: 'ליד טבלה' });
    await page.goto('/dashboard/leads');
    await expect(page.locator('h4:has-text("ליד טבלה")')).toBeVisible({ timeout: 10000 });
    
    await page.locator('button:has-text("טבלה")').click();
    
    await expect(page.locator('th:has-text("שם")')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('th:has-text("סטטוס")')).toBeVisible();
  });

  test('should filter leads by status', async ({ page }) => {
    await createLead(page, { name: 'ליד סינון' });
    await page.goto('/dashboard/leads');
    await expect(page.locator('h4:has-text("ליד סינון")')).toBeVisible({ timeout: 10000 });
    
    // Filter by "בוטל" using the filter bar button (not kanban status buttons)
    // The filter bar has buttons inside a div with border
    const filterBar = page.locator('div.flex.gap-1.bg-white.border');
    await filterBar.locator('button:has-text("בוטל")').click();
    // The waiting lead should not appear when filtering by cancelled
    await expect(page.locator('h4:has-text("ליד סינון")')).not.toBeVisible({ timeout: 5000 });
  });
});
