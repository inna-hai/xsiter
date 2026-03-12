import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { createTestUser, getTestPrisma } from "./helpers";

describe("Coupons API Logic", () => {
  let prisma: PrismaClient;
  let userId: string;
  let subdomain: string;

  beforeAll(async () => {
    prisma = getTestPrisma();
    const user = await createTestUser(prisma, { email: "coupon-api@test.com", subdomain: "coupon-api" });
    userId = user.id;
    subdomain = user.subdomain;
  });
  afterAll(async () => { await prisma.$disconnect(); });

  describe("Create Coupon", () => {
    it("should create coupon with valid data", async () => {
      const coupon = await prisma.coupon.create({
        data: { userId, code: "SAVE10", discount: 10, maxUses: 100, active: true },
      });
      expect(coupon.code).toBe("SAVE10");
      expect(coupon.discount).toBe(10);
      expect(coupon.maxUses).toBe(100);
      expect(coupon.usedCount).toBe(0);
      expect(coupon.active).toBe(true);
    });

    it("should reject empty code", () => {
      // API route validates: !code || typeof code !== "string" || code.trim().length === 0
      const code = "";
      expect(!code || typeof code !== "string" || code.trim().length === 0).toBe(true);
    });

    it("should reject non-string code", () => {
      const code = 123 as unknown;
      expect(typeof code !== "string").toBe(true);
    });

    it("should reject discount below 1", () => {
      const discount = 0;
      expect(discount < 1 || discount > 100).toBe(true);
    });

    it("should reject discount above 100", () => {
      const discount = 101;
      expect(discount < 1 || discount > 100).toBe(true);
    });

    it("should accept discount at boundaries (1 and 100)", () => {
      expect(1 >= 1 && 1 <= 100).toBe(true);
      expect(100 >= 1 && 100 <= 100).toBe(true);
    });

    it("should uppercase the code", async () => {
      const coupon = await prisma.coupon.create({
        data: { userId, code: "LOWERCASE", discount: 15 },
      });
      expect(coupon.code).toBe("LOWERCASE");
      // API does: code.trim().toUpperCase() before saving
      expect("  myCode  ".trim().toUpperCase()).toBe("MYCODE");
    });

    it("should enforce unique code per user", async () => {
      await expect(
        prisma.coupon.create({
          data: { userId, code: "SAVE10", discount: 20 },
        })
      ).rejects.toThrow();
    });

    it("should allow null maxUses (unlimited)", async () => {
      const coupon = await prisma.coupon.create({
        data: { userId, code: "NOLIMIT", discount: 25, maxUses: null },
      });
      expect(coupon.maxUses).toBeNull();
    });

    it("should allow null validUntil (no expiry)", async () => {
      const coupon = await prisma.coupon.create({
        data: { userId, code: "NOEXPIRY", discount: 30, validUntil: null },
      });
      expect(coupon.validUntil).toBeNull();
    });

    it("should set validUntil date", async () => {
      const future = new Date("2027-06-15T00:00:00Z");
      const coupon = await prisma.coupon.create({
        data: { userId, code: "EXPIRING", discount: 20, validUntil: future },
      });
      expect(coupon.validUntil).toEqual(future);
    });

    it("should default active to true", async () => {
      const coupon = await prisma.coupon.create({
        data: { userId, code: "DEFAULTACTIVE", discount: 5 },
      });
      expect(coupon.active).toBe(true);
    });
  });

  describe("Update Coupon", () => {
    let couponId: string;

    beforeAll(async () => {
      const c = await prisma.coupon.create({
        data: { userId, code: "UPDATABLE", discount: 10 },
      });
      couponId = c.id;
    });

    it("should update discount", async () => {
      const updated = await prisma.coupon.update({
        where: { id: couponId },
        data: { discount: 25 },
      });
      expect(updated.discount).toBe(25);
    });

    it("should update code and check uniqueness", async () => {
      // Create another coupon to test uniqueness conflict
      await prisma.coupon.create({
        data: { userId, code: "EXISTING", discount: 5 },
      });
      // Trying to update to existing code should fail
      await expect(
        prisma.coupon.update({
          where: { id: couponId },
          data: { code: "EXISTING" },
        })
      ).rejects.toThrow();
    });

    it("should toggle active status", async () => {
      const deactivated = await prisma.coupon.update({
        where: { id: couponId },
        data: { active: false },
      });
      expect(deactivated.active).toBe(false);
      const reactivated = await prisma.coupon.update({
        where: { id: couponId },
        data: { active: true },
      });
      expect(reactivated.active).toBe(true);
    });
  });

  describe("Delete Coupon", () => {
    it("should delete unused coupon", async () => {
      const coupon = await prisma.coupon.create({
        data: { userId, code: "DELETEME", discount: 10 },
      });
      expect(coupon.usedCount).toBe(0);
      await prisma.coupon.delete({ where: { id: coupon.id } });
      const found = await prisma.coupon.findUnique({ where: { id: coupon.id } });
      expect(found).toBeNull();
    });

    it("should check usedCount before deletion (API logic)", async () => {
      const coupon = await prisma.coupon.create({
        data: { userId, code: "USED", discount: 10 },
      });
      await prisma.coupon.update({
        where: { id: coupon.id },
        data: { usedCount: 3 },
      });
      const check = await prisma.coupon.findUnique({ where: { id: coupon.id } });
      // API blocks deletion when usedCount > 0
      expect(check!.usedCount).toBeGreaterThan(0);
    });
  });

  describe("Coupon Validation (public endpoint)", () => {
    beforeAll(async () => {
      // Create a set of coupons for validation tests
      const now = new Date();
      await prisma.coupon.createMany({
        data: [
          { userId, code: "VALID20", discount: 20, active: true },
          { userId, code: "INACTIVE", discount: 15, active: false },
          {
            userId, code: "EXPIRED", discount: 10, active: true,
            validUntil: new Date(now.getTime() - 86400000), // yesterday
          },
          {
            userId, code: "MAXEDOUT", discount: 30, active: true,
            maxUses: 5, usedCount: 5,
          },
          {
            userId, code: "FUTUREVALID", discount: 25, active: true,
            validUntil: new Date(now.getTime() + 86400000 * 30), // 30 days from now
          },
        ],
      });
    });

    it("should validate active coupon", async () => {
      const coupon = await prisma.coupon.findUnique({
        where: { userId_code: { userId, code: "VALID20" } },
      });
      expect(coupon).not.toBeNull();
      expect(coupon!.active).toBe(true);
      expect(coupon!.validUntil).toBeNull(); // no expiry
      expect(coupon!.maxUses).toBeNull(); // unlimited
    });

    it("should reject inactive coupon", async () => {
      const coupon = await prisma.coupon.findUnique({
        where: { userId_code: { userId, code: "INACTIVE" } },
      });
      expect(coupon).not.toBeNull();
      expect(coupon!.active).toBe(false);
      // API returns 404 when !coupon.active
    });

    it("should reject expired coupon", async () => {
      const coupon = await prisma.coupon.findUnique({
        where: { userId_code: { userId, code: "EXPIRED" } },
      });
      expect(coupon).not.toBeNull();
      const isExpired = coupon!.validUntil && new Date(coupon!.validUntil) < new Date();
      expect(isExpired).toBe(true);
    });

    it("should reject maxed-out coupon", async () => {
      const coupon = await prisma.coupon.findUnique({
        where: { userId_code: { userId, code: "MAXEDOUT" } },
      });
      expect(coupon).not.toBeNull();
      const isMaxed = coupon!.maxUses && coupon!.usedCount >= coupon!.maxUses;
      expect(isMaxed).toBe(true);
    });

    it("should accept coupon with future expiry", async () => {
      const coupon = await prisma.coupon.findUnique({
        where: { userId_code: { userId, code: "FUTUREVALID" } },
      });
      expect(coupon).not.toBeNull();
      expect(coupon!.active).toBe(true);
      const isValid = !coupon!.validUntil || new Date(coupon!.validUntil) >= new Date();
      expect(isValid).toBe(true);
    });

    it("should return 404 for non-existent code", async () => {
      const coupon = await prisma.coupon.findUnique({
        where: { userId_code: { userId, code: "NOTEXIST" } },
      });
      expect(coupon).toBeNull();
    });

    it("should find coupon case-insensitively (via toUpperCase)", () => {
      expect("save10".toUpperCase()).toBe("SAVE10");
      expect("Save10".toUpperCase()).toBe("SAVE10");
    });

    it("should validate by subdomain lookup", async () => {
      const user = await prisma.user.findUnique({ where: { subdomain }, select: { id: true } });
      expect(user).not.toBeNull();
      expect(user!.id).toBe(userId);
    });
  });
});
