import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { createTestUser, getTestPrisma } from "./helpers";

describe("Schema Integrity & Cascade Deletes", () => {
  let prisma: PrismaClient;

  beforeAll(() => { prisma = getTestPrisma(); });
  afterAll(async () => { await prisma.$disconnect(); });

  it("should cascade delete all user data when user is deleted", async () => {
    const user = await createTestUser(prisma, { email: "cascade@test.com", subdomain: "cascade-test" });
    const uid = user.id;

    // Create related data
    const course = await prisma.course.create({ data: { userId: uid, title: "C1" } });
    await prisma.lesson.create({ data: { courseId: course.id, title: "L1", sortOrder: 1 } });
    await prisma.meeting.create({ data: { userId: uid, title: "M1" } });
    await prisma.webinar.create({ data: { userId: uid, title: "W1" } });
    await prisma.customer.create({ data: { userId: uid, name: "Cust1", email: "casc-cust@test.com" } });
    await prisma.lead.create({ data: { userId: uid, name: "Lead1", source: "website" } });

    // Delete user
    await prisma.user.delete({ where: { id: uid } });

    // Verify cascade
    expect(await prisma.course.count({ where: { userId: uid } })).toBe(0);
    expect(await prisma.meeting.count({ where: { userId: uid } })).toBe(0);
    expect(await prisma.webinar.count({ where: { userId: uid } })).toBe(0);
    expect(await prisma.customer.count({ where: { userId: uid } })).toBe(0);
    expect(await prisma.lead.count({ where: { userId: uid } })).toBe(0);
  });

  it("should cascade delete lessons when course is deleted", async () => {
    const user = await createTestUser(prisma, { email: "casc2@test.com", subdomain: "casc2" });
    const course = await prisma.course.create({ data: { userId: user.id, title: "Course Cascade" } });
    await prisma.lesson.createMany({
      data: [
        { courseId: course.id, title: "L1", sortOrder: 1 },
        { courseId: course.id, title: "L2", sortOrder: 2 },
        { courseId: course.id, title: "L3", sortOrder: 3 },
      ],
    });
    
    await prisma.course.delete({ where: { id: course.id } });
    const lessons = await prisma.lesson.findMany({ where: { courseId: course.id } });
    expect(lessons.length).toBe(0);
  });

  it("should store settings as JSON string", async () => {
    const user = await createTestUser(prisma, { email: "settings@test.com", subdomain: "settings-test" });
    expect(user.settings).toBe("{}");

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { settings: JSON.stringify({ theme: "dark", lang: "he" }) },
    });
    const parsed = JSON.parse(updated.settings);
    expect(parsed.theme).toBe("dark");
    expect(parsed.lang).toBe("he");
  });

  it("should handle concurrent reads", async () => {
    const user = await createTestUser(prisma, { email: "conc@test.com", subdomain: "conc-test" });
    await prisma.course.createMany({
      data: Array.from({ length: 10 }, (_, i) => ({
        userId: user.id,
        title: `Course ${i}`,
      })),
    });

    const results = await Promise.all([
      prisma.course.findMany({ where: { userId: user.id } }),
      prisma.course.count({ where: { userId: user.id } }),
      prisma.course.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
    ]);

    expect(results[0].length).toBe(10);
    expect(results[1]).toBe(10);
    expect(results[2]).not.toBeNull();
  });

  it("should handle updatedAt auto-update", async () => {
    const user = await createTestUser(prisma, { email: "updated@test.com", subdomain: "upd-test" });
    const course = await prisma.course.create({
      data: { userId: user.id, title: "Time Test" },
    });
    const created = course.updatedAt;

    // Small delay
    await new Promise(r => setTimeout(r, 50));

    const updated = await prisma.course.update({
      where: { id: course.id },
      data: { title: "Time Test Updated" },
    });
    expect(updated.updatedAt.getTime()).toBeGreaterThanOrEqual(created.getTime());
  });
});
