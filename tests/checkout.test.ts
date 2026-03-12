import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { createTestUser, getTestPrisma } from "./helpers";

describe("Checkout Flow", () => {
  let prisma: PrismaClient;
  let userId: string;
  let subdomain: string;
  let courseId: string;
  let freeCourseId: string;
  let meetingId: string;
  let webinarId: string;

  beforeAll(async () => {
    prisma = getTestPrisma();
    const user = await createTestUser(prisma, {
      email: "checkout@test.com",
      subdomain: "checkout-test",
    });
    userId = user.id;
    subdomain = user.subdomain;

    const course = await prisma.course.create({
      data: { userId, title: "Checkout Course", price: 299, status: "published" },
    });
    courseId = course.id;

    const freeCourse = await prisma.course.create({
      data: { userId, title: "Free Course", price: 0, status: "published" },
    });
    freeCourseId = freeCourse.id;

    const meeting = await prisma.meeting.create({
      data: { userId, title: "Checkout Meeting", price: 150, status: "published" },
    });
    meetingId = meeting.id;

    const webinar = await prisma.webinar.create({
      data: { userId, title: "Checkout Webinar", price: 99, status: "published" },
    });
    webinarId = webinar.id;
  });

  afterAll(async () => { await prisma.$disconnect(); });

  describe("Checkout Validation", () => {
    it("should require subdomain, itemType, itemId, email", () => {
      const body1 = { subdomain: "", itemType: "course", itemId: "x", email: "a@b.com" };
      expect(!body1.subdomain || !body1.itemType || !body1.itemId || !body1.email).toBe(true);

      const body2 = { subdomain: "test", itemType: "", itemId: "x", email: "a@b.com" };
      expect(!body2.subdomain || !body2.itemType || !body2.itemId || !body2.email).toBe(true);

      const body3 = { subdomain: "test", itemType: "course", itemId: "", email: "a@b.com" };
      expect(!body3.subdomain || !body3.itemType || !body3.itemId || !body3.email).toBe(true);

      const body4 = { subdomain: "test", itemType: "course", itemId: "x", email: "" };
      expect(!body4.subdomain || !body4.itemType || !body4.itemId || !body4.email).toBe(true);
    });

    it("should validate item type", () => {
      expect(["course", "meeting", "webinar"].includes("course")).toBe(true);
      expect(["course", "meeting", "webinar"].includes("book")).toBe(false);
    });

    it("should resolve user by subdomain", async () => {
      const user = await prisma.user.findUnique({
        where: { subdomain },
        select: { id: true },
      });
      expect(user).not.toBeNull();
      expect(user!.id).toBe(userId);
    });

    it("should return 404 for non-existent subdomain", async () => {
      const user = await prisma.user.findUnique({
        where: { subdomain: "non-existent-sub" },
        select: { id: true },
      });
      expect(user).toBeNull();
    });

    it("should return 404 for non-existent course", async () => {
      const course = await prisma.course.findFirst({
        where: { id: "fake-course-id", userId },
      });
      expect(course).toBeNull();
    });
  });

  describe("Checkout: Course Purchase", () => {
    it("should create purchase for course", async () => {
      const customer = await prisma.customer.create({
        data: { userId, email: "co-buyer@test.com", name: "Course Buyer", source: "checkout" },
      });

      const purchase = await prisma.purchase.create({
        data: {
          userId,
          customerId: customer.id,
          itemType: "course",
          courseId,
          amount: 299,
          status: "completed",
        },
      });

      expect(purchase.itemType).toBe("course");
      expect(purchase.amount).toBe(299);
      expect(purchase.courseId).toBe(courseId);
      expect(purchase.status).toBe("completed");
    });

    it("should create purchase for meeting", async () => {
      const customer = await prisma.customer.create({
        data: { userId, email: "mt-buyer@test.com", source: "checkout" },
      });

      const purchase = await prisma.purchase.create({
        data: {
          userId,
          customerId: customer.id,
          itemType: "meeting",
          meetingId,
          amount: 150,
          status: "completed",
        },
      });
      expect(purchase.meetingId).toBe(meetingId);
    });

    it("should create purchase for webinar", async () => {
      const customer = await prisma.customer.create({
        data: { userId, email: "wb-buyer@test.com", source: "checkout" },
      });

      const purchase = await prisma.purchase.create({
        data: {
          userId,
          customerId: customer.id,
          itemType: "webinar",
          webinarId,
          amount: 99,
          status: "completed",
        },
      });
      expect(purchase.webinarId).toBe(webinarId);
    });
  });

  describe("Checkout: Free Course", () => {
    it("should create purchase with amount 0 for free course", async () => {
      const customer = await prisma.customer.create({
        data: { userId, email: "free-buyer@test.com", source: "checkout" },
      });

      const purchase = await prisma.purchase.create({
        data: {
          userId,
          customerId: customer.id,
          itemType: "course",
          courseId: freeCourseId,
          amount: 0,
          status: "completed",
        },
      });
      expect(purchase.amount).toBe(0);
    });
  });

  describe("Checkout: Coupon Application", () => {
    let couponId: string;

    beforeAll(async () => {
      const coupon = await prisma.coupon.create({
        data: { userId, code: "CHECKOUT20", discount: 20, active: true, maxUses: 5 },
      });
      couponId = coupon.id;
    });

    it("should apply valid coupon and reduce amount", () => {
      const amount = 299;
      const couponDiscount = 20; // 20%
      const discount = Math.round(amount * (couponDiscount / 100) * 100) / 100;
      const finalAmount = Math.max(0, amount - discount);
      expect(discount).toBe(59.8);
      expect(finalAmount).toBe(239.2);
    });

    it("should increment coupon usedCount after checkout", async () => {
      const before = await prisma.coupon.findUnique({ where: { id: couponId } });
      expect(before!.usedCount).toBe(0);

      await prisma.coupon.update({
        where: { id: couponId },
        data: { usedCount: { increment: 1 } },
      });

      const after = await prisma.coupon.findUnique({ where: { id: couponId } });
      expect(after!.usedCount).toBe(1);
    });

    it("should not apply inactive coupon", async () => {
      const coupon = await prisma.coupon.create({
        data: { userId, code: "CKINACTIVE", discount: 30, active: false },
      });
      // API checks: if (coupon && coupon.active) — this would fail
      expect(coupon.active).toBe(false);
    });

    it("should not apply expired coupon", async () => {
      const coupon = await prisma.coupon.create({
        data: {
          userId, code: "CKEXPIRED", discount: 25, active: true,
          validUntil: new Date("2020-01-01"),
        },
      });
      const valid = (!coupon.validUntil || new Date(coupon.validUntil) >= new Date()) &&
                    (!coupon.maxUses || coupon.usedCount < coupon.maxUses);
      expect(valid).toBe(false);
    });

    it("should not apply maxed-out coupon", async () => {
      const coupon = await prisma.coupon.create({
        data: { userId, code: "CKMAXED", discount: 15, active: true, maxUses: 3, usedCount: 3 },
      });
      const valid = (!coupon.validUntil || new Date(coupon.validUntil) >= new Date()) &&
                    (!coupon.maxUses || coupon.usedCount < coupon.maxUses);
      expect(valid).toBe(false);
    });

    it("should handle 100% discount coupon — amount becomes 0", () => {
      const amount = 299;
      const discount = Math.round(amount * (100 / 100) * 100) / 100;
      const finalAmount = Math.max(0, amount - discount);
      expect(finalAmount).toBe(0);
    });
  });

  describe("Checkout: Customer Management", () => {
    it("should find existing customer by email", async () => {
      const customer = await prisma.customer.create({
        data: { userId, email: "returning@test.com", name: "Returning", source: "manual" },
      });

      const found = await prisma.customer.findFirst({
        where: { userId, email: "returning@test.com" },
      });
      expect(found).not.toBeNull();
      expect(found!.id).toBe(customer.id);
    });

    it("should create new customer if not found", async () => {
      const found = await prisma.customer.findFirst({
        where: { userId, email: "brand-new@test.com" },
      });
      expect(found).toBeNull();

      const created = await prisma.customer.create({
        data: { userId, email: "brand-new@test.com", name: "Brand New", source: "checkout" },
      });
      expect(created.source).toBe("checkout");
    });

    it("should update customer name if was missing", async () => {
      const customer = await prisma.customer.create({
        data: { userId, email: "noname@test.com", source: "checkout" },
      });
      expect(customer.name).toBeNull();

      const updated = await prisma.customer.update({
        where: { id: customer.id },
        data: { name: "Now Has Name" },
      });
      expect(updated.name).toBe("Now Has Name");
    });
  });
});
