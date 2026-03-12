import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { createTestUser, getTestPrisma } from "./helpers";

describe("Settings CRUD", () => {
  let prisma: PrismaClient;
  let userId: string;

  beforeAll(async () => {
    prisma = getTestPrisma();
    const user = await createTestUser(prisma, { email: "settings-api@test.com", subdomain: "settings-api-test" });
    userId = user.id;
  });
  afterAll(async () => { await prisma.$disconnect(); });

  it("should return user profile as settings", async () => {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true, avatarUrl: true, subdomain: true, plan: true, trialEndsAt: true },
    });
    expect(user).not.toBeNull();
    expect(user!.email).toBe("settings-api@test.com");
    expect(user!.plan).toBe("trial");
  });

  it("should update user name", async () => {
    const updated = await prisma.user.update({
      where: { id: userId },
      data: { name: "Updated Name" },
      select: { name: true },
    });
    expect(updated.name).toBe("Updated Name");
  });

  it("should update avatar URL", async () => {
    const updated = await prisma.user.update({
      where: { id: userId },
      data: { avatarUrl: "/uploads/avatar.jpg" },
      select: { avatarUrl: true },
    });
    expect(updated.avatarUrl).toBe("/uploads/avatar.jpg");
  });

  it("should clear avatar URL", async () => {
    await prisma.user.update({
      where: { id: userId },
      data: { avatarUrl: "/uploads/old.jpg" },
    });
    const updated = await prisma.user.update({
      where: { id: userId },
      data: { avatarUrl: null },
      select: { avatarUrl: true },
    });
    expect(updated.avatarUrl).toBeNull();
  });

  it("should preserve email and subdomain on update", async () => {
    const before = await prisma.user.findUnique({ where: { id: userId } });
    await prisma.user.update({
      where: { id: userId },
      data: { name: "Different Name" },
    });
    const after = await prisma.user.findUnique({ where: { id: userId } });
    expect(after!.email).toBe(before!.email);
    expect(after!.subdomain).toBe(before!.subdomain);
  });

  it("should store and retrieve settings JSON", async () => {
    const settings = { theme: "dark", lang: "he", notifications: true };
    const updated = await prisma.user.update({
      where: { id: userId },
      data: { settings: JSON.stringify(settings) },
    });
    const parsed = JSON.parse(updated.settings);
    expect(parsed.theme).toBe("dark");
    expect(parsed.lang).toBe("he");
    expect(parsed.notifications).toBe(true);
  });

  it("should handle empty settings", async () => {
    const updated = await prisma.user.update({
      where: { id: userId },
      data: { settings: "{}" },
    });
    expect(JSON.parse(updated.settings)).toEqual({});
  });

  it("should not allow duplicate email", async () => {
    await createTestUser(prisma, { email: "other-settings@test.com", subdomain: "other-settings" });
    await expect(
      prisma.user.update({ where: { id: userId }, data: { email: "other-settings@test.com" } })
    ).rejects.toThrow();
  });

  it("should return trial end date", async () => {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { trialEndsAt: true },
    });
    expect(user!.trialEndsAt).not.toBeNull();
    expect(user!.trialEndsAt!.getTime()).toBeGreaterThan(Date.now());
  });
});
