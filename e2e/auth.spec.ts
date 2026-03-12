import { test, expect } from '@playwright/test';
import { registerUser, loginUser, testEmail, testName } from './helpers';

test.describe('Login Page', () => {
  test('should load login page with all elements', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('h1:has-text("XSIT")')).toBeVisible();
    await expect(page.locator('text=התחברות לחשבון')).toBeVisible();
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.locator('button:has-text("התחברות")')).toBeVisible();
  });

  test('should have forgot password link', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('text=שכחת סיסמה?')).toBeVisible();
  });

  test('should have link to register', async ({ page }) => {
    await page.goto('/login');
    const registerLink = page.locator('a:has-text("הרשמה חינם")');
    await expect(registerLink).toBeVisible();
    await registerLink.click();
    await expect(page).toHaveURL(/\/register/);
  });

  test('should type in email and password fields', async ({ page }) => {
    await page.goto('/login');
    await page.locator('input[type="email"]').fill('test@example.com');
    await page.locator('input[type="password"]').fill('password123');
    await expect(page.locator('input[type="email"]')).toHaveValue('test@example.com');
    await expect(page.locator('input[type="password"]')).toHaveValue('password123');
  });

  test('should show error with invalid credentials', async ({ page }) => {
    await page.goto('/login');
    await page.locator('input[type="email"]').fill('nonexistent@test.com');
    await page.locator('input[type="password"]').fill('wrongpassword');
    await page.locator('button:has-text("התחברות")').click();
    await expect(page.locator('text=פרטים שגויים')).toBeVisible({ timeout: 10000 });
  });

  test('should login with valid credentials and redirect to dashboard', async ({ page }) => {
    const user = await registerUser(page);
    await page.goto('/login');
    await page.locator('input[type="email"]').fill(user.email);
    await page.locator('input[type="password"]').fill(user.password);
    await page.locator('button:has-text("התחברות")').click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10000 });
  });
});

test.describe('Register Page', () => {
  test('should load register page with all elements', async ({ page }) => {
    await page.goto('/register');
    // Logo - rendered as XSIT<span>ER</span>
    await expect(page.locator('h1:has-text("XSIT")')).toBeVisible();
    // Title
    await expect(page.locator('text=יצירת חשבון חדש')).toBeVisible();
    // Trial badge
    await expect(page.locator('text=14 ימי נסיון חינם')).toBeVisible();
    // Name field
    await expect(page.locator('input[placeholder="השם שלך"]')).toBeVisible();
    // Email field
    await expect(page.locator('input[type="email"]')).toBeVisible();
    // Password field
    await expect(page.locator('input[type="password"]')).toBeVisible();
    // Subdomain domain suffix
    await expect(page.locator('text=xsiter.hai.tech/').first()).toBeVisible();
    // Terms checkbox
    await expect(page.locator('input[type="checkbox"]')).toBeVisible();
    // Submit button
    await expect(page.locator('button:has-text("צור חשבון חינם")')).toBeVisible();
  });

  test('should have link to login', async ({ page }) => {
    await page.goto('/register');
    const loginLink = page.locator('a:has-text("התחברות")');
    await expect(loginLink).toBeVisible();
    await loginLink.click();
    await expect(page).toHaveURL(/\/login/);
  });

  test('should type in all form fields', async ({ page }) => {
    await page.goto('/register');
    const nameField = page.locator('input[placeholder="השם שלך"]');
    await nameField.fill('John Test');
    await expect(nameField).toHaveValue('John Test');

    await page.locator('input[type="email"]').fill('john@test.com');
    await expect(page.locator('input[type="email"]')).toHaveValue('john@test.com');

    await page.locator('input[type="password"]').fill('password123');
    await expect(page.locator('input[type="password"]')).toHaveValue('password123');
  });

  test('should update subdomain preview when name is typed with latin chars', async ({ page }) => {
    await page.goto('/register');
    const nameField = page.locator('input[placeholder="השם שלך"]');
    await nameField.fill('testuser');
    const subdomainField = page.locator('input[placeholder="yourname"]');
    await expect(subdomainField).toHaveValue('testuser');
    await expect(page.locator('text=xsiter.hai.tech/testuser')).toBeVisible();
  });

  test('should allow clicking terms checkbox', async ({ page }) => {
    await page.goto('/register');
    const checkbox = page.locator('input[type="checkbox"]');
    await expect(checkbox).not.toBeChecked();
    await checkbox.check();
    await expect(checkbox).toBeChecked();
  });

  test('should show error when registering without terms checkbox', async ({ page }) => {
    await page.goto('/register');
    await page.locator('input[placeholder="השם שלך"]').fill('Test User');
    await page.locator('input[type="email"]').fill(testEmail());
    await page.locator('input[type="password"]').fill('password123');
    await page.locator('button:has-text("צור חשבון חינם")').click();
    await expect(page.locator('text=יש לאשר את תנאי השימוש')).toBeVisible({ timeout: 5000 });
  });

  test('should register with valid data and redirect to dashboard', async ({ page }) => {
    await page.goto('/register');
    const email = testEmail();
    await page.locator('input[placeholder="השם שלך"]').fill('New Test User');
    await page.locator('input[type="email"]').fill(email);
    await page.locator('input[type="password"]').fill('password12345');
    await page.locator('input[type="checkbox"]').check();
    await page.locator('button:has-text("צור חשבון חינם")').click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10000 });
  });
});
