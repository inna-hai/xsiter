import { test, expect } from '@playwright/test';
import { setupLoggedInUser, createCustomer, TestUser } from './helpers';

test.describe('Customers Management', () => {
  let user: TestUser;

  test.beforeEach(async ({ page }) => {
    user = await setupLoggedInUser(page);
  });

  test('should show empty state when no customers', async ({ page }) => {
    await page.goto('/dashboard/customers');
    await expect(page.locator('text=אין עדיין לקוחות')).toBeVisible({ timeout: 10000 });
  });

  test('should have search field', async ({ page }) => {
    await page.goto('/dashboard/customers');
    await expect(page.locator('input[placeholder*="חיפוש"]')).toBeVisible({ timeout: 10000 });
  });

  test('should open add customer modal', async ({ page }) => {
    await page.goto('/dashboard/customers');
    await page.locator('button:has-text("לקוח חדש")').click();
    await expect(page.locator('.fixed h3:has-text("לקוח חדש")')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('.fixed input[name="name"]')).toBeVisible();
    await expect(page.locator('.fixed input[name="email"]')).toBeVisible();
    await expect(page.locator('.fixed input[name="phone"]')).toBeVisible();
  });

  test('should create customer via modal', async ({ page }) => {
    await page.goto('/dashboard/customers');
    await page.locator('button:has-text("לקוח חדש")').click();
    
    await page.locator('.fixed input[name="name"]').fill('לקוח מודל');
    await page.locator('.fixed input[name="email"]').fill('newcustomer@test.com');
    await page.locator('.fixed input[name="phone"]').fill('050-1111111');
    
    await page.locator('.fixed button:has-text("הוסף לקוח")').click();
    
    // Customer should appear in list (wait for modal to close and list to update)
    await expect(page.locator('.fixed h3:has-text("לקוח חדש")')).not.toBeVisible({ timeout: 5000 });
    await expect(page.locator('p:has-text("לקוח מודל")')).toBeVisible({ timeout: 5000 });
  });

  test('should show customer in table after API creation', async ({ page }) => {
    await createCustomer(page, { name: 'לקוח API', email: 'api@test.com', phone: '050-2222222' });
    await page.goto('/dashboard/customers');
    await expect(page.locator('text=לקוח API')).toBeVisible({ timeout: 10000 });
  });

  test('should search customers', async ({ page }) => {
    await createCustomer(page, { name: 'אליס חיפוש' });
    await createCustomer(page, { name: 'בוב חיפוש' });
    await page.goto('/dashboard/customers');
    await expect(page.locator('text=אליס חיפוש')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=בוב חיפוש')).toBeVisible();
    
    await page.locator('input[placeholder*="חיפוש"]').fill('בוב');
    // Wait for filtering
    await expect(page.locator('text=בוב חיפוש')).toBeVisible({ timeout: 5000 });
  });

  test('should expand customer details on click', async ({ page }) => {
    await createCustomer(page, { name: 'לקוח מורחב', email: 'expand@test.com', phone: '050-3333333' });
    await page.goto('/dashboard/customers');
    
    await page.locator('text=לקוח מורחב').click();
    
    // Expanded details should show fields
    await expect(page.locator('span:has-text("אימייל")').first()).toBeVisible({ timeout: 5000 });
    await expect(page.locator('span:has-text("טלפון")').first()).toBeVisible();
  });

  test('should close modal with cancel button', async ({ page }) => {
    await page.goto('/dashboard/customers');
    await page.waitForTimeout(1000);
    const addBtn = page.locator('button:has-text("לקוח חדש"), button:has-text("הוסף לקוח ראשון")').first();
    await addBtn.click();
    await expect(page.locator('.fixed h3:has-text("לקוח חדש")')).toBeVisible({ timeout: 5000 });
    
    await page.locator('.fixed button:has-text("ביטול")').click();
    await expect(page.locator('.fixed h3:has-text("לקוח חדש")')).not.toBeVisible();
  });
});
