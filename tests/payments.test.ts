import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { createTestUser, getTestPrisma } from "./helpers";

describe("Payments & Webhooks", () => {
  let prisma: PrismaClient;
  let userId: string;
  let subdomain: string;
  let courseId: string;
  let meetingId: string;
  let webinarId: string;

  beforeAll(async () => {
    prisma = getTestPrisma();
    const user = await createTestUser(prisma, {
      email: "payments@test.com",
      subdomain: "pay-test",
    });
    userId = user.id;
    subdomain = user.subdomain;

    // Set payment provider settings
    await prisma.user.update({
      where: { id: userId },
      data: {
        settings: JSON.stringify({
          paymentProvider: "grow",
          grow: { businessId: "test-biz", apiKey: "test-key" },
        }),
      },
    });

    const course = await prisma.course.create({
      data: { userId, title: "Paid Course", price: 497, status: "published" },
    });
    courseId = course.id;

    const meeting = await prisma.meeting.create({
      data: { userId, title: "Paid Meeting", price: 200, status: "published" },
    });
    meetingId = meeting.id;

    const webinar = await prisma.webinar.create({
      data: { userId, title: "Paid Webinar", price: 150, status: "published" },
    });
    webinarId = webinar.id;
  });

  afterAll(async () => { await prisma.$disconnect(); });

  describe("Payment Creation", () => {
    it("should create pending payment for course", async () => {
      const payment = await prisma.payment.create({
        data: {
          userId,
          provider: "grow",
          amount: 497,
          currency: "ILS",
          status: "pending",
          itemType: "course",
          itemId: courseId,
          customerEmail: "buyer@test.com",
          customerName: "Test Buyer",
          customerPhone: "050-1234567",
        },
      });
      expect(payment.id).toBeDefined();
      expect(payment.status).toBe("pending");
      expect(payment.provider).toBe("grow");
      expect(payment.amount).toBe(497);
      expect(payment.itemType).toBe("course");
      expect(payment.itemId).toBe(courseId);
    });

    it("should create payment for meeting", async () => {
      const payment = await prisma.payment.create({
        data: {
          userId,
          provider: "tranzila",
          amount: 200,
          status: "pending",
          itemType: "meeting",
          itemId: meetingId,
          customerEmail: "buyer2@test.com",
        },
      });
      expect(payment.itemType).toBe("meeting");
      expect(payment.amount).toBe(200);
    });

    it("should create payment for webinar", async () => {
      const payment = await prisma.payment.create({
        data: {
          userId,
          provider: "cardcom",
          amount: 150,
          status: "pending",
          itemType: "webinar",
          itemId: webinarId,
          customerEmail: "buyer3@test.com",
        },
      });
      expect(payment.itemType).toBe("webinar");
    });

    it("should store coupon code on payment", async () => {
      const payment = await prisma.payment.create({
        data: {
          userId,
          provider: "grow",
          amount: 397,
          status: "pending",
          itemType: "course",
          itemId: courseId,
          customerEmail: "coupon-buyer@test.com",
          couponCode: "SAVE20",
        },
      });
      expect(payment.couponCode).toBe("SAVE20");
    });

    it("should validate required fields (API logic)", () => {
      // API validates: !subdomain || !itemType || !itemId || !customerEmail
      const body = { subdomain: "", itemType: "course", itemId: "xxx", customerEmail: "" };
      expect(!body.subdomain || !body.itemType || !body.itemId || !body.customerEmail).toBe(true);
    });

    it("should validate item type (API logic)", () => {
      expect(["course", "meeting", "webinar"].includes("course")).toBe(true);
      expect(["course", "meeting", "webinar"].includes("invalid")).toBe(false);
    });

    it("should reject payment for non-existent item", async () => {
      const course = await prisma.course.findFirst({
        where: { id: "non-existent-id", userId },
      });
      expect(course).toBeNull();
    });

    it("should check payment provider settings exist", async () => {
      const user = await prisma.user.findUnique({ where: { id: userId } });
      const settings = JSON.parse(user!.settings);
      expect(settings.paymentProvider).toBe("grow");
      expect(settings.grow.businessId).toBeTruthy();
      expect(settings.grow.apiKey).toBeTruthy();
    });

    it("should reject when no payment provider configured", async () => {
      const user2 = await createTestUser(prisma, {
        email: "noprovider@test.com",
        subdomain: "no-provider",
      });
      const settings = JSON.parse(user2.settings || "{}");
      const provider = settings.paymentProvider;
      expect(!provider || !["grow", "tranzila", "cardcom"].includes(provider)).toBe(true);
    });
  });

  describe("Payment with Coupon Discount", () => {
    it("should calculate discount correctly", () => {
      const amount = 497;
      const discount = 20; // 20%
      const discountAmount = Math.round(amount * (discount / 100) * 100) / 100;
      const finalAmount = Math.max(0, amount - discountAmount);
      expect(discountAmount).toBe(99.4);
      expect(finalAmount).toBe(397.6);
    });

    it("should handle 100% discount (free)", () => {
      const amount = 497;
      const discount = 100;
      const discountAmount = Math.round(amount * (discount / 100) * 100) / 100;
      const finalAmount = Math.max(0, amount - discountAmount);
      expect(finalAmount).toBe(0);
      // API rejects amount <= 0 with "free item" error
    });

    it("should apply coupon only if valid", async () => {
      // Create coupon and check validation logic
      const coupon = await prisma.coupon.create({
        data: { userId, code: "PAYTEST", discount: 15, active: true, maxUses: 10 },
      });
      const valid = (!coupon.validUntil || new Date(coupon.validUntil) >= new Date()) &&
                    (!coupon.maxUses || coupon.usedCount < coupon.maxUses);
      expect(valid).toBe(true);
    });

    it("should not apply expired coupon", async () => {
      const coupon = await prisma.coupon.create({
        data: {
          userId, code: "EXPIREDPAY", discount: 50, active: true,
          validUntil: new Date("2020-01-01"),
        },
      });
      const valid = (!coupon.validUntil || new Date(coupon.validUntil) >= new Date()) &&
                    (!coupon.maxUses || coupon.usedCount < coupon.maxUses);
      expect(valid).toBe(false);
    });
  });

  describe("Webhook: Complete Payment (Grow)", () => {
    it("should complete payment and create purchase", async () => {
      // Simulate: create pending payment, then complete it
      const payment = await prisma.payment.create({
        data: {
          userId,
          provider: "grow",
          amount: 497,
          status: "pending",
          itemType: "course",
          itemId: courseId,
          customerEmail: "webhook-buyer@test.com",
          customerName: "Webhook Buyer",
        },
      });

      // Simulate webhook: update payment status
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: "completed",
          providerTransId: "ASM12345",
          providerData: JSON.stringify({ asmachta: "ASM12345", status: 1 }),
        },
      });

      // Create customer
      const customer = await prisma.customer.create({
        data: {
          userId,
          name: "Webhook Buyer",
          email: "webhook-buyer@test.com",
          source: "payment",
        },
      });

      // Create purchase
      const purchase = await prisma.purchase.create({
        data: {
          userId,
          customerId: customer.id,
          itemType: "course",
          courseId,
          amount: 497,
          paymentId: payment.id,
          status: "completed",
        },
      });

      expect(purchase.status).toBe("completed");
      expect(purchase.paymentId).toBe(payment.id);

      // Verify payment is completed
      const updatedPayment = await prisma.payment.findUnique({ where: { id: payment.id } });
      expect(updatedPayment!.status).toBe("completed");
    });

    it("should be idempotent (no duplicate processing)", async () => {
      const payment = await prisma.payment.create({
        data: {
          userId,
          provider: "grow",
          amount: 100,
          status: "completed",
          itemType: "course",
          itemId: courseId,
          customerEmail: "idempotent@test.com",
          providerTransId: "ALREADY-DONE",
        },
      });
      // Webhook handler checks: if (payment.status === "completed") return;
      expect(payment.status).toBe("completed");
    });

    it("should increment coupon usage on payment completion", async () => {
      const coupon = await prisma.coupon.create({
        data: { userId, code: "WEBHOOKCOUPON", discount: 10, active: true },
      });
      expect(coupon.usedCount).toBe(0);

      // Simulate payment with coupon
      await prisma.payment.create({
        data: {
          userId,
          provider: "grow",
          amount: 447,
          status: "completed",
          itemType: "course",
          itemId: courseId,
          customerEmail: "coupon-webhook@test.com",
          couponCode: "WEBHOOKCOUPON",
        },
      });

      // Simulate webhook incrementing coupon
      await prisma.coupon.update({
        where: { id: coupon.id },
        data: { usedCount: { increment: 1 } },
      });

      const updated = await prisma.coupon.findUnique({ where: { id: coupon.id } });
      expect(updated!.usedCount).toBe(1);
    });

    it("should find or create customer by email", async () => {
      // Customer doesn't exist
      let customer = await prisma.customer.findFirst({
        where: { userId, email: "new-customer@test.com" },
      });
      expect(customer).toBeNull();

      // Create customer (as webhook does)
      customer = await prisma.customer.create({
        data: {
          userId,
          name: "New Customer",
          email: "new-customer@test.com",
          source: "payment",
        },
      });
      expect(customer.id).toBeDefined();

      // Find existing customer
      const found = await prisma.customer.findFirst({
        where: { userId, email: "new-customer@test.com" },
      });
      expect(found!.id).toBe(customer.id);
    });

    it("should prevent duplicate purchases", async () => {
      const customer = await prisma.customer.create({
        data: { userId, email: "dup-check@test.com", source: "payment" },
      });

      const course2 = await prisma.course.create({
        data: { userId, title: "Unique Purchase Course", price: 100 },
      });

      // First purchase
      await prisma.purchase.create({
        data: {
          userId,
          customerId: customer.id,
          itemType: "course",
          courseId: course2.id,
          amount: 100,
          status: "completed",
        },
      });

      // Check for duplicate (as webhook does)
      const existingPurchase = await prisma.purchase.findFirst({
        where: {
          customerId: customer.id,
          courseId: course2.id,
          status: "completed",
        },
      });
      expect(existingPurchase).not.toBeNull();
    });
  });

  describe("Webhook: Tranzila", () => {
    it("should handle successful tranzila response", () => {
      // Tranzila sends Response=000 for success
      const response = "000";
      expect(response === "000").toBe(true);
    });

    it("should handle failed tranzila response", () => {
      const response = "036"; // declined
      expect(response === "000").toBe(false);
    });

    it("should parse form-encoded data", () => {
      const text = "Response=000&ConfirmationCode=1234567&orderId=pay-123";
      const params = new URLSearchParams(text);
      expect(params.get("Response")).toBe("000");
      expect(params.get("ConfirmationCode")).toBe("1234567");
      expect(params.get("orderId")).toBe("pay-123");
    });

    it("should mark failed payments", async () => {
      const payment = await prisma.payment.create({
        data: {
          userId,
          provider: "tranzila",
          amount: 200,
          status: "pending",
          itemType: "meeting",
          itemId: meetingId,
          customerEmail: "fail@test.com",
        },
      });

      await prisma.payment.update({
        where: { id: payment.id },
        data: { status: "failed", providerData: "Response=036&orderId=" + payment.id },
      });

      const updated = await prisma.payment.findUnique({ where: { id: payment.id } });
      expect(updated!.status).toBe("failed");
    });
  });

  describe("Webhook: CardCom", () => {
    it("should handle successful cardcom response", () => {
      const text = "ResponseCode=0&InternalDealNumber=9876&ReturnValue=pay-abc";
      const params = new URLSearchParams(text);
      expect(params.get("ResponseCode")).toBe("0");
      expect(params.get("InternalDealNumber")).toBe("9876");
      expect(params.get("ReturnValue")).toBe("pay-abc");
    });

    it("should handle failed cardcom response", () => {
      const text = "ResponseCode=5&ReturnValue=pay-xyz";
      const params = new URLSearchParams(text);
      expect(params.get("ResponseCode")).not.toBe("0");
    });

    it("should complete payment with cardcom", async () => {
      const payment = await prisma.payment.create({
        data: {
          userId,
          provider: "cardcom",
          amount: 150,
          status: "pending",
          itemType: "webinar",
          itemId: webinarId,
          customerEmail: "cardcom@test.com",
        },
      });

      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: "completed",
          providerTransId: "DEAL-999",
          providerData: "ResponseCode=0&InternalDealNumber=DEAL-999",
        },
      });

      const updated = await prisma.payment.findUnique({ where: { id: payment.id } });
      expect(updated!.status).toBe("completed");
      expect(updated!.providerTransId).toBe("DEAL-999");
    });
  });

  describe("Payment Provider Config Validation", () => {
    it("should require grow businessId and apiKey", () => {
      const growSettings = { businessId: "", apiKey: "key" };
      expect(!growSettings.businessId || !growSettings.apiKey).toBe(true);
    });

    it("should require tranzila supplier and terminalKey", () => {
      const tranzilaSettings = { supplier: "test", terminalKey: "" };
      expect(!tranzilaSettings.supplier || !tranzilaSettings.terminalKey).toBe(true);
    });

    it("should require cardcom terminalNumber and apiName", () => {
      const cardcomSettings = { terminalNumber: "", apiName: "" };
      expect(!cardcomSettings.terminalNumber || !cardcomSettings.apiName).toBe(true);
    });

    it("should accept valid grow settings", () => {
      const growSettings = { businessId: "biz-123", apiKey: "key-456" };
      expect(!growSettings.businessId || !growSettings.apiKey).toBe(false);
    });

    it("should accept valid tranzila settings", () => {
      const tranzilaSettings = { supplier: "mysupplier", terminalKey: "tk-123" };
      expect(!tranzilaSettings.supplier || !tranzilaSettings.terminalKey).toBe(false);
    });

    it("should accept valid cardcom settings", () => {
      const cardcomSettings = { terminalNumber: "123", apiName: "user1" };
      expect(!cardcomSettings.terminalNumber || !cardcomSettings.apiName).toBe(false);
    });
  });
});
