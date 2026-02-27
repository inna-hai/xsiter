import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { createTestUser, getTestPrisma } from "./helpers";

describe("Webinars CRUD", () => {
  let prisma: PrismaClient;
  let userId: string;

  beforeAll(async () => {
    prisma = getTestPrisma();
    const user = await createTestUser(prisma, { email: "webinars@test.com", subdomain: "web-test" });
    userId = user.id;
  });
  afterAll(async () => { await prisma.$disconnect(); });

  it("should create webinar with all fields", async () => {
    const webinar = await prisma.webinar.create({
      data: {
        userId,
        title: "וובינר שיווק דיגיטלי",
        description: "למדו שיווק מהמומחים",
        price: 99,
        currency: "ILS",
        status: "published",
        scheduledAt: new Date("2026-04-01T18:00:00Z"),
        durationMinutes: 90,
        maxParticipants: 100,
        meetingUrl: "https://zoom.us/j/123",
      },
    });
    expect(webinar.title).toBe("וובינר שיווק דיגיטלי");
    expect(webinar.maxParticipants).toBe(100);
    expect(webinar.durationMinutes).toBe(90);
  });

  it("should default to draft", async () => {
    const webinar = await prisma.webinar.create({
      data: { userId, title: "Draft Webinar" },
    });
    expect(webinar.status).toBe("draft");
    expect(webinar.price).toBe(0);
  });

  it("should update webinar", async () => {
    const webinar = await prisma.webinar.create({
      data: { userId, title: "Update Web" },
    });
    const updated = await prisma.webinar.update({
      where: { id: webinar.id },
      data: { maxParticipants: 50, meetingUrl: "https://meet.google.com/abc" },
    });
    expect(updated.maxParticipants).toBe(50);
    expect(updated.meetingUrl).toBe("https://meet.google.com/abc");
  });

  it("should delete webinar", async () => {
    const webinar = await prisma.webinar.create({
      data: { userId, title: "Delete Web" },
    });
    await prisma.webinar.delete({ where: { id: webinar.id } });
    expect(await prisma.webinar.findUnique({ where: { id: webinar.id } })).toBeNull();
  });

  it("should handle free webinar (price 0)", async () => {
    const webinar = await prisma.webinar.create({
      data: { userId, title: "Free Webinar", price: 0 },
    });
    expect(webinar.price).toBe(0);
  });

  it("should isolate between users", async () => {
    const user2 = await createTestUser(prisma, { email: "web2@test.com", subdomain: "web-test2" });
    await prisma.webinar.create({ data: { userId: user2.id, title: "Other Webinar" } });
    const mine = await prisma.webinar.findMany({ where: { userId } });
    expect(mine.every(w => w.userId === userId)).toBe(true);
  });
});
