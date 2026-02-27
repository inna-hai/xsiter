import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { createTestUser, getTestPrisma } from "./helpers";

describe("Meetings CRUD", () => {
  let prisma: PrismaClient;
  let userId: string;

  beforeAll(async () => {
    prisma = getTestPrisma();
    const user = await createTestUser(prisma, { email: "meetings@test.com", subdomain: "meet-test" });
    userId = user.id;
  });
  afterAll(async () => { await prisma.$disconnect(); });

  it("should create meeting with all fields", async () => {
    const meeting = await prisma.meeting.create({
      data: {
        userId,
        title: "ייעוץ אישי",
        description: "פגישת ייעוץ של שעה",
        price: 350,
        currency: "ILS",
        durationMinutes: 60,
        status: "published",
        startDate: new Date("2026-03-15"),
        calendarLink: "https://calendly.com/test",
      },
    });
    expect(meeting.title).toBe("ייעוץ אישי");
    expect(meeting.price).toBe(350);
    expect(meeting.durationMinutes).toBe(60);
  });

  it("should default to draft and 60 minutes", async () => {
    const meeting = await prisma.meeting.create({
      data: { userId, title: "Default Meeting" },
    });
    expect(meeting.status).toBe("draft");
    expect(meeting.durationMinutes).toBe(60);
    expect(meeting.price).toBe(0);
  });

  it("should update meeting", async () => {
    const meeting = await prisma.meeting.create({
      data: { userId, title: "Update Me" },
    });
    const updated = await prisma.meeting.update({
      where: { id: meeting.id },
      data: { title: "Updated", price: 500, status: "published" },
    });
    expect(updated.title).toBe("Updated");
    expect(updated.price).toBe(500);
  });

  it("should delete meeting", async () => {
    const meeting = await prisma.meeting.create({
      data: { userId, title: "Delete Me" },
    });
    await prisma.meeting.delete({ where: { id: meeting.id } });
    expect(await prisma.meeting.findUnique({ where: { id: meeting.id } })).toBeNull();
  });

  it("should include purchase count", async () => {
    const meeting = await prisma.meeting.create({
      data: { userId, title: "Purchase Count" },
    });
    const result = await prisma.meeting.findFirst({
      where: { id: meeting.id },
      include: { _count: { select: { purchases: true } } },
    });
    expect(result!._count.purchases).toBe(0);
  });

  it("should isolate between users", async () => {
    const user2 = await createTestUser(prisma, { email: "meet2@test.com", subdomain: "meet-test2" });
    await prisma.meeting.create({ data: { userId: user2.id, title: "Other User Meeting" } });
    const myMeetings = await prisma.meeting.findMany({ where: { userId } });
    expect(myMeetings.every(m => m.userId === userId)).toBe(true);
  });

  it("should handle null optional fields", async () => {
    const meeting = await prisma.meeting.create({
      data: { userId, title: "Minimal" },
    });
    expect(meeting.description).toBeNull();
    expect(meeting.imageUrl).toBeNull();
    expect(meeting.startDate).toBeNull();
    expect(meeting.calendarLink).toBeNull();
  });
});
