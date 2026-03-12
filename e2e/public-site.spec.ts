import { test, expect } from '@playwright/test';
import { setupLoggedInUser, createCourse, createMeeting, createWebinar, TestUser } from './helpers';

test.describe('Public Site', () => {
  let user: TestUser;
  let course: any;
  let meeting: any;
  let webinar: any;

  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    user = await setupLoggedInUser(page);
    course = await createCourse(page, { title: 'קורס ציבורי', description: 'תיאור הקורס', price: 199, status: 'published' });
    meeting = await createMeeting(page, { title: 'פגישת ייעוץ', description: 'ייעוץ אישי', price: 100, durationMinutes: 60, status: 'published' });
    webinar = await createWebinar(page, { title: 'וובינר חי', description: 'וובינר על שיווק', price: 50, status: 'published' });
    await page.close();
  });

  test('should load public site page', async ({ page }) => {
    await page.goto(`/s/${user.subdomain}`);
    await expect(page.locator(`h1:has-text("${user.name}")`)).toBeVisible({ timeout: 10000 });
  });

  test('should display creator name and welcome text', async ({ page }) => {
    await page.goto(`/s/${user.subdomain}`);
    await expect(page.locator('text=ברוכים הבאים').first()).toBeVisible({ timeout: 10000 });
  });

  test('should display course cards with title and price', async ({ page }) => {
    await page.goto(`/s/${user.subdomain}`);
    await expect(page.locator('h2:has-text("קורסים")')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('h3:has-text("קורס ציבורי")')).toBeVisible();
    await expect(page.locator('text=₪199').first()).toBeAttached();
  });

  test('should display meeting cards', async ({ page }) => {
    await page.goto(`/s/${user.subdomain}`);
    await expect(page.locator('h2:has-text("פגישות אישיות")')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('h3:has-text("פגישת ייעוץ")')).toBeVisible();
    await expect(page.locator('text=₪100').first()).toBeVisible();
    await expect(page.locator('text=60 דקות').first()).toBeVisible();
  });

  test('should display webinar cards', async ({ page }) => {
    await page.goto(`/s/${user.subdomain}`);
    await expect(page.locator('h2:has-text("וובינרים")')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('h3:has-text("וובינר חי")')).toBeVisible();
    await expect(page.locator('text=₪50').first()).toBeVisible();
  });

  test('should navigate to course detail page', async ({ page }) => {
    await page.goto(`/s/${user.subdomain}`);
    await page.locator('a:has-text("קורס ציבורי")').click();
    await expect(page).toHaveURL(new RegExp(`/s/${user.subdomain}/course/${course.id}`));
    await expect(page.locator('h1:has-text("קורס ציבורי")')).toBeVisible({ timeout: 10000 });
  });

  test('course detail page should show title, price, and purchase link', async ({ page }) => {
    await page.goto(`/s/${user.subdomain}/course/${course.id}`);
    await expect(page.locator('h1:has-text("קורס ציבורי")')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=₪199').first()).toBeAttached();
    // Buy/enroll button - look for the main CTA link
    await expect(page.locator('a[href*="checkout"]').first()).toBeAttached();
  });

  test('should navigate to meeting detail page', async ({ page }) => {
    await page.goto(`/s/${user.subdomain}/meeting/${meeting.id}`);
    await expect(page.locator('h1:has-text("פגישת ייעוץ")')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=₪100').first()).toBeVisible();
    await expect(page.locator('text=60 דקות').first()).toBeVisible();
    // Book button link
    await expect(page.locator('a[href*="checkout"]').first()).toBeAttached();
  });

  test('should navigate to webinar detail page', async ({ page }) => {
    await page.goto(`/s/${user.subdomain}/webinar/${webinar.id}`);
    await expect(page.locator('h1:has-text("וובינר חי")')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=₪50').first()).toBeVisible();
    // Register button
    await expect(page.locator('a:has-text("הרשמה")').first()).toBeVisible();
  });

  test('webinar page should show countdown timer', async ({ page }) => {
    await page.goto(`/s/${user.subdomain}/webinar/${webinar.id}`);
    await expect(page.locator('h1:has-text("וובינר חי")')).toBeVisible({ timeout: 10000 });
    // Countdown labels (use first() to avoid strict mode since multiple may exist)
    await expect(page.locator('span:has-text("ימים")').first()).toBeVisible();
    await expect(page.locator('span:has-text("שעות")').first()).toBeVisible();
    await expect(page.locator('span:has-text("דקות")').first()).toBeVisible();
    await expect(page.locator('span:has-text("שניות")').first()).toBeVisible();
  });

  test('checkout page should load with form fields', async ({ page }) => {
    await page.goto(`/s/${user.subdomain}/checkout?type=course&id=${course.id}`);
    await expect(page.locator('text=השלמת הרשמה')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('input[placeholder="השם שלך"]')).toBeVisible();
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="tel"]')).toBeVisible();
    await expect(page.locator('input[type="checkbox"]')).toBeVisible();
    await expect(page.locator('button:has-text("השלם הרשמה")')).toBeVisible();
  });

  test('checkout should show order summary', async ({ page }) => {
    await page.goto(`/s/${user.subdomain}/checkout?type=course&id=${course.id}`);
    await expect(page.locator('h2:has-text("סיכום הזמנה")')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('p:has-text("קורס ציבורי")')).toBeVisible();
    await expect(page.locator('text=₪199').first()).toBeAttached();
  });

  test('checkout should require terms checkbox', async ({ page }) => {
    await page.goto(`/s/${user.subdomain}/checkout?type=course&id=${course.id}`);
    await page.waitForTimeout(1000);
    
    await page.locator('input[placeholder="השם שלך"]').fill('Test Buyer');
    await page.locator('input[type="email"]').fill('buyer@test.com');
    
    const submitBtn = page.locator('button:has-text("השלם הרשמה")');
    await expect(submitBtn).toBeDisabled();
    
    await page.locator('input[type="checkbox"]').check();
    await expect(submitBtn).toBeEnabled();
  });

  test('checkout should submit successfully', async ({ page }) => {
    await page.goto(`/s/${user.subdomain}/checkout?type=course&id=${course.id}`);
    await page.waitForTimeout(1000);
    
    await page.locator('input[placeholder="השם שלך"]').fill('Buyer Test');
    await page.locator('input[type="email"]').fill('checkout-test@test.com');
    await page.locator('input[type="tel"]').fill('050-9999999');
    await page.locator('input[type="checkbox"]').check();
    
    await page.locator('button:has-text("השלם הרשמה")').click();
    
    await expect(page.locator('text=ההרשמה בוצעה בהצלחה')).toBeVisible({ timeout: 10000 });
  });

  test('should show 404 for invalid subdomain', async ({ page }) => {
    await page.goto('/s/nonexistent-subdomain-xyz');
    await expect(page.locator('text=404')).toBeVisible({ timeout: 10000 });
  });
});
