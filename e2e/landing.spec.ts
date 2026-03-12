import { test, expect } from '@playwright/test';

test.describe('Landing Page', () => {
  test('should show landing page when not logged in', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('text=צרו את האתר שלכם')).toBeVisible({ timeout: 10000 });
  });

  test('should display hero section with correct text', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('text=צרו את האתר שלכם')).toBeVisible();
    await expect(page.locator('text=מכרו קורסים. גדלו.')).toBeVisible();
    await expect(page.locator('text=14 ימי נסיון חינם — בלי כרטיס אשראי')).toBeVisible();
  });

  test('should display navigation bar with login and register buttons', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('nav a:has-text("התחברות")')).toBeVisible();
    await expect(page.locator('nav a:has-text("התחילו בחינם")')).toBeVisible();
  });

  test('should display all 6 feature cards', async ({ page }) => {
    await page.goto('/');
    const features = ['קורסים דיגיטליים', 'פגישות 1-על-1', 'וובינרים חיים', 'תשלומים ומנויים', 'ניהול לידים', 'אנליטיקס ודוחות'];
    for (const feature of features) {
      await expect(page.locator(`text=${feature}`).first()).toBeVisible();
    }
  });

  test('should display how it works section with 3 steps', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('text=איך זה עובד?')).toBeVisible();
    await expect(page.locator('text=צרו חשבון').first()).toBeVisible();
    await expect(page.locator('text=העלה תוכן').first()).toBeVisible();
    await expect(page.locator('text=התחילו למכור').first()).toBeVisible();
  });

  test('should display pricing section with 3 tiers', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('text=תוכניות ומחירים')).toBeVisible();
    // Check for free tier
    await expect(page.locator('h3:has-text("נסיון חינם")').first()).toBeVisible();
    await expect(page.locator('text=₪0').first()).toBeVisible();
    // Pro tier
    await expect(page.locator('h3:has-text("Pro")')).toBeVisible();
    await expect(page.locator('text=₪99').first()).toBeVisible();
    // Business tier
    await expect(page.locator('h3:has-text("Business")')).toBeVisible();
    await expect(page.locator('text=₪249').first()).toBeVisible();
  });

  test('should have CTA buttons that navigate to register', async ({ page }) => {
    await page.goto('/');
    const ctaButton = page.locator('a:has-text("התחילו בחינם")').first();
    await expect(ctaButton).toBeVisible();
    await ctaButton.click();
    await expect(page).toHaveURL(/\/register/);
  });

  test('should display footer with links', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('footer')).toBeVisible();
    await expect(page.locator('footer >> text=מוצר')).toBeVisible();
    await expect(page.locator('footer >> text=חברה')).toBeVisible();
    await expect(page.locator('footer >> text=תמיכה')).toBeVisible();
    await expect(page.locator('footer >> text=כל הזכויות שמורות')).toBeVisible();
  });

  test('should display stats in hero', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('text=99.9%')).toBeVisible();
    await expect(page.locator('text=זמינות')).toBeVisible();
    await expect(page.locator('text=0%')).toBeVisible();
    await expect(page.locator('text=עמלה על מכירות')).toBeVisible();
  });

  test('should be responsive at mobile width', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    await expect(page.locator('text=צרו את האתר שלכם')).toBeVisible();
    await expect(page.locator('text=קורסים דיגיטליים').first()).toBeVisible();
    await expect(page.locator('text=תוכניות ומחירים')).toBeVisible();
  });
});
