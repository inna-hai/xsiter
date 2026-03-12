import { Page, expect } from '@playwright/test';

let testCounter = 0;

function uniqueId() {
  testCounter++;
  return `${Date.now()}-${testCounter}`;
}

export function testEmail() {
  return `test-${uniqueId()}@test.com`;
}

export function testName() {
  return `Test User ${uniqueId()}`;
}

export interface TestUser {
  name: string;
  email: string;
  password: string;
  subdomain: string;
}

/** Register a user via API and return credentials */
export async function registerUser(page: Page, overrides?: Partial<TestUser>): Promise<TestUser> {
  const uid = uniqueId();
  const user: TestUser = {
    name: overrides?.name || `TestUser${uid}`,
    email: overrides?.email || `test${uid}@test.com`,
    password: overrides?.password || 'TestPass123!',
    subdomain: '',
  };

  const res = await page.request.post('/api/auth/register', {
    data: { name: user.name, email: user.email, password: user.password },
  });
  expect(res.ok()).toBeTruthy();
  const body = await res.json();
  user.subdomain = body.user?.subdomain || '';
  return user;
}

/** Login via API (sets cookie) */
export async function loginUser(page: Page, email: string, password: string) {
  const res = await page.request.post('/api/auth/login', {
    data: { email, password },
  });
  expect(res.ok()).toBeTruthy();
}

/** Register + login via API, then navigate to dashboard */
export async function setupLoggedInUser(page: Page): Promise<TestUser> {
  const user = await registerUser(page);
  await loginUser(page, user.email, user.password);
  return user;
}

/** Create a course via API, returns course object */
export async function createCourse(page: Page, data?: { title?: string; description?: string; price?: number; status?: string }) {
  const res = await page.request.post('/api/courses', {
    data: {
      title: data?.title || `קורס טסט ${uniqueId()}`,
      description: data?.description || 'תיאור הקורס לבדיקה',
      price: data?.price ?? 99,
      status: data?.status || 'published',
    },
  });
  expect(res.ok()).toBeTruthy();
  return res.json();
}

/** Create a meeting via API */
export async function createMeeting(page: Page, data?: { title?: string; description?: string; price?: number; durationMinutes?: number; status?: string }) {
  const res = await page.request.post('/api/meetings', {
    data: {
      title: data?.title || `פגישה טסט ${uniqueId()}`,
      description: data?.description || 'תיאור פגישה',
      price: data?.price ?? 50,
      durationMinutes: data?.durationMinutes ?? 60,
      status: data?.status || 'published',
    },
  });
  expect(res.ok()).toBeTruthy();
  return res.json();
}

/** Create a webinar via API */
export async function createWebinar(page: Page, data?: { title?: string; description?: string; price?: number; scheduledAt?: string; status?: string }) {
  const res = await page.request.post('/api/webinars', {
    data: {
      title: data?.title || `וובינר טסט ${uniqueId()}`,
      description: data?.description || 'תיאור וובינר',
      price: data?.price ?? 30,
      scheduledAt: data?.scheduledAt || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      durationMinutes: 90,
      status: data?.status || 'published',
    },
  });
  expect(res.ok()).toBeTruthy();
  return res.json();
}

/** Create a customer via API */
export async function createCustomer(page: Page, data?: { name?: string; email?: string; phone?: string }) {
  const uid = uniqueId();
  const res = await page.request.post('/api/customers', {
    data: {
      name: data?.name || `לקוח ${uid}`,
      email: data?.email || `customer${uid}@test.com`,
      phone: data?.phone || `050-${String(uid).slice(-7)}`,
      source: 'manual',
    },
  });
  if (!res.ok()) {
    const text = await res.text();
    throw new Error(`createCustomer failed (${res.status()}): ${text}`);
  }
  return res.json();
}

/** Create a lead via API */
export async function createLead(page: Page, data?: { name?: string; phone?: string; email?: string }) {
  const uid = uniqueId();
  const res = await page.request.post('/api/leads', {
    data: {
      name: data?.name || `ליד ${uid}`,
      phone: data?.phone || `050-${String(uid).slice(-7)}`,
      email: data?.email || `lead${uid}@test.com`,
      source: 'manual',
    },
  });
  expect(res.ok()).toBeTruthy();
  return res.json();
}
