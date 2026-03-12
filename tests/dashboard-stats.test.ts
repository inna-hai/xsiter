import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { createTestUser, getTestPrisma } from "./helpers";

describe("Dashboard Stats", () => {
  let prisma: PrismaClient;
  let userId: string;
  let customerId1: string;
  let customerId2: string;
  let courseId1: string;
  let courseId2: string;
  let meetingId: string;
  let webinarId: string;

  beforeAll(async () => {
    prisma = getTestPrisma();
    const user = await createTestUser(prisma, {
      email: "dash-stats@test.com",
      subdomain: "dash-stats",
    });
    userId = user.id;

    // Create content
    const c1 = await prisma.course.create({ data: { userId, title: "Course A", price: 500, status: "published" } });
    const c2 = await prisma.course.create({ data: { userId, title: "Course B", price: 300, status: "draft" } });
    courseId1 = c1.id;
    courseId2 = c2.id;

    const m = await prisma.meeting.create({ data: { userId, title: "Meeting A", price: 200, status: "published" } });
    meetingId = m.id;

    const w = await prisma.webinar.create({ data: { userId, title: "Webinar A", price: 100, status: "published" } });
    webinarId = w.id;

    // Create customers
    const cu1 = await prisma.customer.create({ data: { userId, name: "Customer 1", email: "c1@test.com" } });
    const cu2 = await prisma.customer.create({ data: { userId, name: "Customer 2", email: "c2@test.com" } });
    customerId1 = cu1.id;
    customerId2 = cu2.id;

    // Create leads
    await prisma.lead.create({ data: { userId, name: "Lead 1", email: "l1@test.com", meetingStatus: "waiting" } });
    await prisma.lead.create({ data: { userId, name: "Lead 2", email: "l2@test.com", meetingStatus: "converted" } });
    await prisma.lead.create({ data: { userId, name: "Lead 3", email: "l3@test.com", meetingStatus: "converted" } });

    // Create purchases
    await prisma.purchase.create({
      data: { userId, customerId: customerId1, itemType: "course", courseId: courseId1, amount: 500, status: "completed" },
    });
    await prisma.purchase.create({
      data: { userId, customerId: customerId2, itemType: "course", courseId: courseId1, amount: 500, status: "completed" },
    });
    await prisma.purchase.create({
      data: { userId, customerId: customerId1, itemType: "course", courseId: courseId2, amount: 300, status: "completed" },
    });
    await prisma.purchase.create({
      data: { userId, customerId: customerId1, itemType: "meeting", meetingId, amount: 200, status: "completed" },
    });
    await prisma.purchase.create({
      data: { userId, customerId: customerId2, itemType: "webinar", webinarId, amount: 100, status: "completed" },
    });
  });

  afterAll(async () => { await prisma.$disconnect(); });

  it("should count courses", async () => {
    const count = await prisma.course.count({ where: { userId } });
    expect(count).toBe(2);
  });

  it("should count meetings", async () => {
    const count = await prisma.meeting.count({ where: { userId } });
    expect(count).toBe(1);
  });

  it("should count webinars", async () => {
    const count = await prisma.webinar.count({ where: { userId } });
    expect(count).toBe(1);
  });

  it("should count customers", async () => {
    const count = await prisma.customer.count({ where: { userId } });
    expect(count).toBe(2);
  });

  it("should count leads", async () => {
    const count = await prisma.lead.count({ where: { userId } });
    expect(count).toBe(3);
  });

  it("should calculate total revenue", async () => {
    const revenue = await prisma.purchase.aggregate({
      where: { userId },
      _sum: { amount: true },
    });
    expect(revenue._sum.amount).toBe(500 + 500 + 300 + 200 + 100);
  });

  it("should count converted leads", async () => {
    const count = await prisma.lead.count({
      where: { userId, meetingStatus: "converted" },
    });
    expect(count).toBe(2);
  });

  it("should count unique active students (distinct course purchasers)", async () => {
    const activeStudents = await prisma.purchase.findMany({
      where: { userId, itemType: "course" },
      select: { customerId: true },
      distinct: ["customerId"],
    });
    // customerId1 has 2 course purchases, customerId2 has 1
    expect(activeStudents.length).toBe(2);
  });

  it("should get recent purchases with customer info", async () => {
    const purchases = await prisma.purchase.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        customer: { select: { name: true, email: true } },
        course: { select: { title: true } },
      },
    });
    expect(purchases.length).toBe(5);
    // All should have customer info
    for (const p of purchases) {
      expect(p.customer.email).toBeTruthy();
    }
  });

  it("should get recent enrollments (course-only purchases)", async () => {
    const enrollments = await prisma.purchase.findMany({
      where: { userId, itemType: "course" },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: {
        customer: { select: { name: true, email: true } },
        course: { select: { title: true } },
      },
    });
    expect(enrollments.length).toBe(3); // 3 course purchases
    for (const e of enrollments) {
      expect(e.course).not.toBeNull();
    }
  });

  it("should isolate stats between users", async () => {
    const user2 = await createTestUser(prisma, {
      email: "dash-stats2@test.com",
      subdomain: "dash-stats2",
    });

    const [courses, customers, revenue] = await Promise.all([
      prisma.course.count({ where: { userId: user2.id } }),
      prisma.customer.count({ where: { userId: user2.id } }),
      prisma.purchase.aggregate({ where: { userId: user2.id }, _sum: { amount: true } }),
    ]);

    expect(courses).toBe(0);
    expect(customers).toBe(0);
    expect(revenue._sum.amount).toBeNull();
  });

  it("should return all stats matching dashboard API shape", async () => {
    const [courses, meetings, webinars, customers, leads, revenue, convertedLeads] =
      await Promise.all([
        prisma.course.count({ where: { userId } }),
        prisma.meeting.count({ where: { userId } }),
        prisma.webinar.count({ where: { userId } }),
        prisma.customer.count({ where: { userId } }),
        prisma.lead.count({ where: { userId } }),
        prisma.purchase.aggregate({ where: { userId }, _sum: { amount: true } }),
        prisma.lead.count({ where: { userId, meetingStatus: "converted" } }),
      ]);

    const activeStudents = await prisma.purchase.findMany({
      where: { userId, itemType: "course" },
      select: { customerId: true },
      distinct: ["customerId"],
    });

    const stats = {
      courses,
      meetings,
      webinars,
      customers,
      leads,
      totalRevenue: revenue._sum.amount || 0,
      activeStudents: activeStudents.length,
      convertedLeads,
    };

    expect(stats).toEqual({
      courses: 2,
      meetings: 1,
      webinars: 1,
      customers: 2,
      leads: 3,
      totalRevenue: 1600,
      activeStudents: 2,
      convertedLeads: 2,
    });
  });
});
