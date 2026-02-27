import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createTestUser, createTestToken, getTestPrisma } from "./helpers";

// Unit tests for auth utilities
import { hashPassword, verifyPassword, createToken, verifyToken, generateSubdomain } from "@/lib/auth";

const JWT_SECRET = "test-secret-key-for-testing";

describe("Auth Utilities", () => {
  describe("hashPassword / verifyPassword", () => {
    it("should hash a password and verify it correctly", async () => {
      const password = "MySecret123!";
      const hash = await hashPassword(password);
      expect(hash).not.toBe(password);
      expect(await verifyPassword(password, hash)).toBe(true);
    });

    it("should reject wrong password", async () => {
      const hash = await hashPassword("correct-password");
      expect(await verifyPassword("wrong-password", hash)).toBe(false);
    });

    it("should produce different hashes for same password", async () => {
      const hash1 = await hashPassword("same-pass");
      const hash2 = await hashPassword("same-pass");
      expect(hash1).not.toBe(hash2);
    });

    it("should handle empty password", async () => {
      const hash = await hashPassword("");
      expect(await verifyPassword("", hash)).toBe(true);
      expect(await verifyPassword("not-empty", hash)).toBe(false);
    });

    it("should handle unicode passwords", async () => {
      const password = "סיסמה🔑מורכבת";
      const hash = await hashPassword(password);
      expect(await verifyPassword(password, hash)).toBe(true);
    });
  });

  describe("createToken / verifyToken", () => {
    it("should create and verify a valid token", () => {
      const token = createToken("user-123");
      const result = verifyToken(token);
      expect(result).not.toBeNull();
      expect(result!.userId).toBe("user-123");
    });

    it("should return null for invalid token", () => {
      expect(verifyToken("invalid-token")).toBeNull();
    });

    it("should return null for empty string", () => {
      expect(verifyToken("")).toBeNull();
    });

    it("should return null for expired token", () => {
      const token = jwt.sign({ userId: "user-1" }, JWT_SECRET, { expiresIn: "-1s" });
      expect(verifyToken(token)).toBeNull();
    });

    it("should return null for token signed with wrong secret", () => {
      const token = jwt.sign({ userId: "user-1" }, "wrong-secret", { expiresIn: "7d" });
      expect(verifyToken(token)).toBeNull();
    });
  });

  describe("generateSubdomain", () => {
    it("should generate lowercase subdomain from name", () => {
      const sub = generateSubdomain("My Business");
      expect(sub).toMatch(/^my-business-[a-z0-9]{4}$/);
    });

    it("should remove special characters", () => {
      const sub = generateSubdomain("Hello!@#World");
      expect(sub).toMatch(/^hello-world-[a-z0-9]{4}$/);
    });

    it("should handle Hebrew name", () => {
      const sub = generateSubdomain("עסק שלי");
      // Hebrew chars are non-ascii, stripped out
      expect(sub).toMatch(/^-[a-z0-9]{4}$|^[a-z0-9]{4}$/);
    });

    it("should truncate long names to 30 chars", () => {
      const longName = "A".repeat(50);
      const sub = generateSubdomain(longName);
      // 30 chars of name + dash + 4 random
      expect(sub.length).toBeLessThanOrEqual(36);
    });

    it("should generate unique subdomains", () => {
      const subs = new Set(Array.from({ length: 10 }, () => generateSubdomain("Test")));
      expect(subs.size).toBeGreaterThan(1);
    });
  });
});

describe("Auth DB Operations", () => {
  let prisma: PrismaClient;

  beforeAll(() => { prisma = getTestPrisma(); });
  afterAll(async () => { await prisma.$disconnect(); });

  describe("User Registration", () => {
    it("should create user with hashed password", async () => {
      const passwordHash = await bcrypt.hash("TestPass123!", 4);
      const user = await prisma.user.create({
        data: {
          email: "reg-test@test.com",
          passwordHash,
          name: "Reg Test",
          subdomain: "reg-test-1234",
          trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        },
      });
      expect(user.id).toBeDefined();
      expect(user.email).toBe("reg-test@test.com");
      expect(user.plan).toBe("trial");
    });

    it("should enforce unique email", async () => {
      await createTestUser(prisma, { email: "unique@test.com", subdomain: "unique-1" });
      await expect(
        createTestUser(prisma, { email: "unique@test.com", subdomain: "unique-2" })
      ).rejects.toThrow();
    });

    it("should enforce unique subdomain", async () => {
      await createTestUser(prisma, { email: "sub1@test.com", subdomain: "same-sub" });
      await expect(
        createTestUser(prisma, { email: "sub2@test.com", subdomain: "same-sub" })
      ).rejects.toThrow();
    });
  });

  describe("Token Authentication Flow", () => {
    it("should authenticate user end-to-end", async () => {
      const user = await createTestUser(prisma, { email: "flow@test.com", password: "Flow123!", subdomain: "flow-1" });
      const token = createToken(user.id);
      const payload = verifyToken(token);
      expect(payload).not.toBeNull();
      
      const dbUser = await prisma.user.findUnique({ where: { id: payload!.userId } });
      expect(dbUser).not.toBeNull();
      expect(dbUser!.email).toBe("flow@test.com");
    });
  });
});
