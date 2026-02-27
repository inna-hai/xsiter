import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const JWT_SECRET = "test-secret-key-for-testing";

export function getTestPrisma() {
  return new PrismaClient({
    datasources: {
      db: { url: process.env.DATABASE_URL },
    },
  });
}

export async function createTestUser(prisma: PrismaClient, overrides: Partial<{
  email: string; name: string; password: string; subdomain: string;
}> = {}) {
  const passwordHash = await bcrypt.hash(overrides.password || "Test1234!", 4);
  return prisma.user.create({
    data: {
      email: overrides.email || `test-${Date.now()}@test.com`,
      passwordHash,
      name: overrides.name || "Test User",
      subdomain: overrides.subdomain || `test-${Date.now()}`,
      trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    },
  });
}

export function createTestToken(userId: string) {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: "7d" });
}

export function makeRequest(path: string, options: {
  method?: string;
  body?: unknown;
  token?: string;
} = {}) {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (options.token) {
    headers.Cookie = `token=${options.token}`;
  }
  return new Request(`http://localhost:3000${path}`, {
    method: options.method || "GET",
    headers,
    ...(options.body ? { body: JSON.stringify(options.body) } : {}),
  });
}
