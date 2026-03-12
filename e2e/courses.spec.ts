import { test, expect } from '@playwright/test';
import { setupLoggedInUser, createCourse, TestUser } from './helpers';

test.describe('Courses Management', () => {
  let user: TestUser;

  test.beforeEach(async ({ page }) => {
    user = await setupLoggedInUser(page);
  });

  test('should show empty state when no courses', async ({ page }) => {
    await page.goto('/dashboard/courses');
    await expect(page.locator('text=עדיין אין קורסים')).toBeVisible({ timeout: 10000 });
  });

  test('should have search field', async ({ page }) => {
    await page.goto('/dashboard/courses');
    await expect(page.locator('input[placeholder="חיפוש קורסים..."]')).toBeVisible({ timeout: 10000 });
  });

  test('should have status filter tabs', async ({ page }) => {
    await page.goto('/dashboard/courses');
    await expect(page.locator('button:has-text("הכל")')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('button:has-text("פעיל")')).toBeVisible();
    await expect(page.locator('button:has-text("טיוטה")')).toBeVisible();
  });

  test('should navigate to new course page', async ({ page }) => {
    await page.goto('/dashboard/courses');
    await page.locator('a[href="/dashboard/courses/new"]').click();
    await expect(page).toHaveURL(/\/dashboard\/courses\/new/);
  });

  test('should fill in and submit new course form', async ({ page }) => {
    await page.goto('/dashboard/courses/new');
    await expect(page.locator('text=קורס חדש')).toBeVisible({ timeout: 10000 });
    
    // Fill form
    await page.locator('input[name="title"]').fill('קורס בדיקה');
    await page.locator('input[name="shortDescription"]').fill('תיאור קצר');
    await page.locator('textarea[name="description"]').fill('תיאור מפורט של הקורס');
    await page.locator('input[name="price"]').fill('199');
    
    // Submit
    await page.locator('button:has-text("צור קורס")').click();
    
    // Should redirect to course editor
    await expect(page).toHaveURL(/\/dashboard\/courses\/[a-z0-9-]+/, { timeout: 10000 });
  });

  test('should show course in list after creation', async ({ page }) => {
    await createCourse(page, { title: 'קורס רשימה', price: 100 });
    await page.goto('/dashboard/courses');
    await expect(page.locator('text=קורס רשימה')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=₪100')).toBeVisible();
  });

  test('should click course and open editor', async ({ page }) => {
    const course = await createCourse(page, { title: 'קורס לעריכה' });
    await page.goto('/dashboard/courses');
    await page.locator('a:has-text("קורס לעריכה")').click();
    await expect(page).toHaveURL(new RegExp(`/dashboard/courses/${course.id}`));
  });

  test('course editor should have tabs', async ({ page }) => {
    const course = await createCourse(page, { title: 'קורס טאבים' });
    await page.goto(`/dashboard/courses/${course.id}`);
    await expect(page.locator('button:has-text("פרטים")')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('button:has-text("שיעורים")')).toBeVisible();
    await expect(page.locator('button:has-text("הגדרות")')).toBeVisible();
  });

  test('should switch between editor tabs', async ({ page }) => {
    const course = await createCourse(page);
    await page.goto(`/dashboard/courses/${course.id}`);
    
    // Click Lessons tab
    await page.locator('button:has-text("שיעורים")').click();
    await expect(page.locator('text=אין שיעורים עדיין')).toBeVisible();
    
    // Click Settings tab
    await page.locator('button:has-text("הגדרות")').click();
    await expect(page.locator('text=הגדרות קורס')).toBeVisible();
    
    // Back to Details
    await page.locator('button:has-text("פרטים")').click();
    await expect(page.locator('input[name="title"]')).toBeVisible();
  });

  test('should add a lesson', async ({ page }) => {
    const course = await createCourse(page);
    await page.goto(`/dashboard/courses/${course.id}`);
    
    // Switch to lessons tab
    await page.locator('button:has-text("שיעורים")').click();
    
    // Add lesson
    await page.locator('input[placeholder="שם השיעור החדש..."]').fill('שיעור ראשון');
    await page.locator('button:has-text("הוסף")').click();
    
    // Lesson should appear
    await expect(page.locator('text=שיעור ראשון')).toBeVisible({ timeout: 5000 });
  });

  test('should toggle publish/draft', async ({ page }) => {
    const course = await createCourse(page, { status: 'draft' });
    await page.goto(`/dashboard/courses/${course.id}`);
    
    // Should show publish button
    await expect(page.locator('button:has-text("פרסם")')).toBeVisible({ timeout: 10000 });
    await page.locator('button:has-text("פרסם")').click();
    
    // Should change to draft button
    await expect(page.locator('button:has-text("העבר לטיוטה")')).toBeVisible({ timeout: 5000 });
  });

  test('should filter courses by search', async ({ page }) => {
    await createCourse(page, { title: 'פייתון מתקדם' });
    await createCourse(page, { title: 'ריאקט בסיסי' });
    await page.goto('/dashboard/courses');
    await expect(page.locator('text=פייתון מתקדם')).toBeVisible({ timeout: 10000 });
    
    // Search
    await page.locator('input[placeholder="חיפוש קורסים..."]').fill('ריאקט');
    await expect(page.locator('text=ריאקט בסיסי')).toBeVisible();
    await expect(page.locator('text=פייתון מתקדם')).not.toBeVisible();
  });

  test('should filter courses by status tabs', async ({ page }) => {
    await createCourse(page, { title: 'קורס פעיל', status: 'published' });
    await createCourse(page, { title: 'קורס טיוטה', status: 'draft' });
    await page.goto('/dashboard/courses');
    
    // Click published filter
    await page.locator('button:has-text("פעיל")').click();
    await expect(page.locator('text=קורס פעיל')).toBeVisible({ timeout: 5000 });
    // Draft course should not be visible
    await expect(page.locator('a:has-text("קורס טיוטה")')).not.toBeVisible();
    
    // Click draft filter
    await page.locator('button:has-text("טיוטה")').click();
    await expect(page.locator('text=קורס טיוטה')).toBeVisible({ timeout: 5000 });
  });

  test('settings tab should show danger zone', async ({ page }) => {
    const course = await createCourse(page);
    await page.goto(`/dashboard/courses/${course.id}`);
    await page.locator('button:has-text("הגדרות")').click();
    await expect(page.locator('text=אזור מסוכן')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('button:has-text("מחק קורס לצמיתות")')).toBeVisible();
  });
});
