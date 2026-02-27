import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { createTestUser, getTestPrisma } from "./helpers";

describe("Purchases & Dashboard Stats", () => {
  let prisma: PrismaClient;
  let userId: string;
  let customerId: string;
  let courseId: string;
  let meetingId: string;
  let webinarId: string;

  beforeAll(async () => {
    prisma = getTestPrisma();
    const user = await createTestUser(prisma, { email: "purchases@test.com", subdomain: "purch-test" });
    userId = user.id;

    const customer = await prisma.customer.create({
      data: { userId, name: "Buyer", email: "buyer@test.com" },
    });
    customerId = customer.id;

    const course = await prisma.course.create({
      data: { userId, title: "Purchased Course", price: 499 },
    });
    courseId = course.id;

    const meeting = await prisma.meeting.create({
      data: { userId, title: "Purchased Meeting", price: 350 },
    });
    meetingId = meeting.id;

    const webinar = await prisma.webinar.create({
      data: { userId, title: "Purchased Webinar", price: 99 },
    });
    webinarId = webinar.id;
  });
  afterAll(async () => { await prisma.$disconnect(); });

  it("should create course purchase", async () => {
    const purchase = await prisma.purchase.create({
      data: {
        userId,
        customerId,
        itemType: "course",
        courseId,
        amount: 499,
        currency: "ILS",
        status: "completed",
      },
    });
    expect(purchase.itemType).toBe("course");
    expect(purchase.amount).toBe(499);
  });

  it("should create meeting purchase", async () => {
    const purchase = await prisma.purchase.create({
      data: {
        userId,
        customerId,
        itemType: "meeting",
        meetingId,
        amount: 350,
      },
    });
    expect(purchase.itemType).toBe("meeting");
  });

  it("should create webinar purchase", async () => {
    const purchase = await prisma.purchase.create({
      data: {
        userId,
        customerId,
        itemType: "webinar",
        webinarId,
        amount: 99,
      },
    });
    expect(purchase.itemType).toBe("webinar");
  });

  it("should calculate total revenue", async () => {
    const revenue = await prisma.purchase.aggregate({
      where: { userId },
      _sum: { amount: true },
    });
    expect(revenue._sum.amount).toBe(499 + 350 + 99);
  });

  it("should get recent purchases with customer info", async () => {
    const purchases = await prisma.purchase.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 10,
      include: { customer: { select: { name: true, email: true } } },
    });
    expect(purchases.length).toBe(3);
    expect(purchases[0].customer.name).toBe("Buyer");
  });

  it("should count purchases per course", async () => {
    const course = await prisma.course.findFirst({
      where: { id: courseId },
      include: { _count: { select: { purchases: true } } },
    });
    expect(course!._count.purchases).toBe(1);
  });

  it("should get dashboard stats", async () => {
    const [courses, meetings, webinars, customers, leads, revenue] = await Promise.all([
      prisma.course.count({ where: { userId } }),
      prisma.meeting.count({ where: { userId } }),
      prisma.webinar.count({ where: { userId } }),
      prisma.customer.count({ where: { userId } }),
      prisma.lead.count({ where: { userId } }),
      prisma.purchase.aggregate({ where: { userId }, _sum: { amount: true } }),
    ]);

    expect(courses).toBeGreaterThanOrEqual(1);
    expect(meetings).toBeGreaterThanOrEqual(1);
    expect(webinars).toBeGreaterThanOrEqual(1);
    expect(customers).toBeGreaterThanOrEqual(1);
    expect(revenue._sum.amount).toBe(948);
  });

  it("should isolate purchases between users", async () => {
    const user2 = await createTestUser(prisma, { email: "purch2@test.com", subdomain: "purch-test2" });
    const revenue = await prisma.purchase.aggregate({
      where: { userId: user2.id },
      _sum: { amount: true },
    });
    expect(revenue._sum.amount).toBeNull();
  });
});
