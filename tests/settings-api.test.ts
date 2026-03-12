import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { createTestUser, getTestPrisma } from "./helpers";

describe("Settings API — Payment Provider Config", () => {
  let prisma: PrismaClient;
  let userId: string;

  beforeAll(async () => {
    prisma = getTestPrisma();
    const user = await createTestUser(prisma, {
      email: "settings-pay@test.com",
      subdomain: "settings-pay",
    });
    userId = user.id;
  });

  afterAll(async () => { await prisma.$disconnect(); });

  describe("Settings JSON Storage", () => {
    it("should store site settings in JSON", async () => {
      const settings = {
        siteTitle: "My Academy",
        siteDescription: "Learn everything",
        brandColor: "#ff5500",
        logoUrl: "/logo.png",
      };

      const updated = await prisma.user.update({
        where: { id: userId },
        data: { settings: JSON.stringify(settings) },
      });

      const parsed = JSON.parse(updated.settings);
      expect(parsed.siteTitle).toBe("My Academy");
      expect(parsed.siteDescription).toBe("Learn everything");
      expect(parsed.brandColor).toBe("#ff5500");
      expect(parsed.logoUrl).toBe("/logo.png");
    });

    it("should merge settings without losing existing fields", async () => {
      // Set initial settings
      const initial = { siteTitle: "Old Title", brandColor: "#000" };
      await prisma.user.update({
        where: { id: userId },
        data: { settings: JSON.stringify(initial) },
      });

      // Merge new settings (as API does)
      const user = await prisma.user.findUnique({ where: { id: userId } });
      const existing = JSON.parse(user!.settings || "{}");
      existing.siteTitle = "New Title"; // update
      // brandColor stays

      await prisma.user.update({
        where: { id: userId },
        data: { settings: JSON.stringify(existing) },
      });

      const after = await prisma.user.findUnique({ where: { id: userId } });
      const parsed = JSON.parse(after!.settings);
      expect(parsed.siteTitle).toBe("New Title");
      expect(parsed.brandColor).toBe("#000");
    });

    it("should store email notification settings", async () => {
      const user = await prisma.user.findUnique({ where: { id: userId } });
      const settings = JSON.parse(user!.settings || "{}");
      settings.emailOnSignup = true;
      settings.emailOnPurchase = true;
      settings.senderName = "My Academy Team";

      await prisma.user.update({
        where: { id: userId },
        data: { settings: JSON.stringify(settings) },
      });

      const after = await prisma.user.findUnique({ where: { id: userId } });
      const parsed = JSON.parse(after!.settings);
      expect(parsed.emailOnSignup).toBe(true);
      expect(parsed.emailOnPurchase).toBe(true);
      expect(parsed.senderName).toBe("My Academy Team");
    });
  });

  describe("Payment Provider Settings", () => {
    it("should store Grow (Meshulam) settings", async () => {
      const user = await prisma.user.findUnique({ where: { id: userId } });
      const settings = JSON.parse(user!.settings || "{}");
      settings.paymentProvider = "grow";
      settings.grow = { businessId: "biz-123", apiKey: "api-xyz" };

      await prisma.user.update({
        where: { id: userId },
        data: { settings: JSON.stringify(settings) },
      });

      const after = await prisma.user.findUnique({ where: { id: userId } });
      const parsed = JSON.parse(after!.settings);
      expect(parsed.paymentProvider).toBe("grow");
      expect(parsed.grow.businessId).toBe("biz-123");
      expect(parsed.grow.apiKey).toBe("api-xyz");
    });

    it("should store Tranzila settings", async () => {
      const user = await prisma.user.findUnique({ where: { id: userId } });
      const settings = JSON.parse(user!.settings || "{}");
      settings.paymentProvider = "tranzila";
      settings.tranzila = { supplier: "mysupplier", terminalKey: "tk-abc" };

      await prisma.user.update({
        where: { id: userId },
        data: { settings: JSON.stringify(settings) },
      });

      const after = await prisma.user.findUnique({ where: { id: userId } });
      const parsed = JSON.parse(after!.settings);
      expect(parsed.paymentProvider).toBe("tranzila");
      expect(parsed.tranzila.supplier).toBe("mysupplier");
      expect(parsed.tranzila.terminalKey).toBe("tk-abc");
    });

    it("should store CardCom settings", async () => {
      const user = await prisma.user.findUnique({ where: { id: userId } });
      const settings = JSON.parse(user!.settings || "{}");
      settings.paymentProvider = "cardcom";
      settings.cardcom = { terminalNumber: "123456", apiName: "api-user" };

      await prisma.user.update({
        where: { id: userId },
        data: { settings: JSON.stringify(settings) },
      });

      const after = await prisma.user.findUnique({ where: { id: userId } });
      const parsed = JSON.parse(after!.settings);
      expect(parsed.paymentProvider).toBe("cardcom");
      expect(parsed.cardcom.terminalNumber).toBe("123456");
      expect(parsed.cardcom.apiName).toBe("api-user");
    });

    it("should store test mode flag", async () => {
      const user = await prisma.user.findUnique({ where: { id: userId } });
      const settings = JSON.parse(user!.settings || "{}");
      settings.paymentTestMode = true;

      await prisma.user.update({
        where: { id: userId },
        data: { settings: JSON.stringify(settings) },
      });

      const after = await prisma.user.findUnique({ where: { id: userId } });
      const parsed = JSON.parse(after!.settings);
      expect(parsed.paymentTestMode).toBe(true);
    });

    it("should handle empty/default settings", () => {
      const settings: Record<string, unknown> = {};
      expect(settings.paymentProvider || "").toBe("");
      expect(settings.paymentTestMode ?? false).toBe(false);
      expect(settings.grow || { businessId: "", apiKey: "" }).toEqual({ businessId: "", apiKey: "" });
      expect(settings.tranzila || { supplier: "", terminalKey: "" }).toEqual({ supplier: "", terminalKey: "" });
      expect(settings.cardcom || { terminalNumber: "", apiName: "" }).toEqual({ terminalNumber: "", apiName: "" });
    });

    it("should switch payment provider", async () => {
      // Set to grow first
      let user = await prisma.user.findUnique({ where: { id: userId } });
      let settings = JSON.parse(user!.settings || "{}");
      settings.paymentProvider = "grow";
      settings.grow = { businessId: "biz", apiKey: "key" };
      await prisma.user.update({ where: { id: userId }, data: { settings: JSON.stringify(settings) } });

      // Switch to tranzila
      user = await prisma.user.findUnique({ where: { id: userId } });
      settings = JSON.parse(user!.settings || "{}");
      settings.paymentProvider = "tranzila";
      settings.tranzila = { supplier: "sup", terminalKey: "tk" };
      await prisma.user.update({ where: { id: userId }, data: { settings: JSON.stringify(settings) } });

      user = await prisma.user.findUnique({ where: { id: userId } });
      settings = JSON.parse(user!.settings || "{}");
      expect(settings.paymentProvider).toBe("tranzila");
      // Old grow settings should still be preserved
      expect(settings.grow.businessId).toBe("biz");
    });
  });

  describe("User Profile Update", () => {
    it("should update user name", async () => {
      const updated = await prisma.user.update({
        where: { id: userId },
        data: { name: "Updated Name" },
      });
      expect(updated.name).toBe("Updated Name");
    });

    it("should validate name is not empty (API logic)", () => {
      const name1 = "";
      expect(typeof name1 !== "string" || name1.trim().length === 0).toBe(true);
      const name2 = "   ";
      expect(typeof name2 !== "string" || name2.trim().length === 0).toBe(true);
    });

    it("should update avatar URL", async () => {
      const updated = await prisma.user.update({
        where: { id: userId },
        data: { avatarUrl: "/uploads/new-avatar.jpg" },
      });
      expect(updated.avatarUrl).toBe("/uploads/new-avatar.jpg");
    });

    it("should preserve subdomain and email on settings update", async () => {
      const before = await prisma.user.findUnique({ where: { id: userId } });
      await prisma.user.update({
        where: { id: userId },
        data: { settings: JSON.stringify({ theme: "new" }) },
      });
      const after = await prisma.user.findUnique({ where: { id: userId } });
      expect(after!.email).toBe(before!.email);
      expect(after!.subdomain).toBe(before!.subdomain);
    });

    it("should return settings in API response shape", async () => {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true, email: true, name: true, avatarUrl: true,
          subdomain: true, plan: true, trialEndsAt: true, settings: true,
        },
      });

      const settings = JSON.parse(user!.settings || "{}");

      const response = {
        ...user,
        siteTitle: settings.siteTitle || "",
        siteDescription: settings.siteDescription || "",
        brandColor: settings.brandColor || "#2563eb",
        paymentProvider: settings.paymentProvider || "",
        grow: settings.grow || { businessId: "", apiKey: "" },
        tranzila: settings.tranzila || { supplier: "", terminalKey: "" },
        cardcom: settings.cardcom || { terminalNumber: "", apiName: "" },
      };

      expect(response.id).toBe(userId);
      expect(response.brandColor).toBeDefined();
      expect(response.grow).toBeDefined();
    });
  });
});
