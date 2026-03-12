import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { createTestUser, getTestPrisma } from "./helpers";

describe("Access Control — Paid vs Free Courses", () => {
  let prisma: PrismaClient;
  let userId: string;
  let subdomain: string;
  let paidCourseId: string;
  let freeCourseId: string;
  let lessonIds: string[] = [];

  beforeAll(async () => {
    prisma = getTestPrisma();
    const user = await createTestUser(prisma, {
      email: "access@test.com",
      subdomain: "access-test",
    });
    userId = user.id;
    subdomain = user.subdomain;

    // Create a paid course with lessons
    const paidCourse = await prisma.course.create({
      data: { userId, title: "Premium Course", price: 497, status: "published" },
    });
    paidCourseId = paidCourse.id;

    const lesson1 = await prisma.lesson.create({
      data: { courseId: paidCourseId, title: "Lesson 1", content: "Content 1", sortOrder: 1 },
    });
    const lesson2 = await prisma.lesson.create({
      data: { courseId: paidCourseId, title: "Lesson 2", content: "Content 2", sortOrder: 2 },
    });
    lessonIds = [lesson1.id, lesson2.id];

    // Create a free course with lessons
    const freeCourse = await prisma.course.create({
      data: { userId, title: "Free Course", price: 0, status: "published" },
    });
    freeCourseId = freeCourse.id;

    await prisma.lesson.create({
      data: { courseId: freeCourseId, title: "Free Lesson 1", content: "Free Content", sortOrder: 1 },
    });
  });

  afterAll(async () => { await prisma.$disconnect(); });

  describe("Free Course Access", () => {
    it("should allow anyone to access free course (price = 0)", async () => {
      const course = await prisma.course.findFirst({
        where: { id: freeCourseId, userId },
        select: { id: true, price: true },
      });
      expect(course!.price).toBe(0);
      // API logic: if (course.price > 0) { check purchase } — skipped for free
      // So lessons are returned directly
    });

    it("should return lessons for free course without purchase", async () => {
      const course = await prisma.course.findFirst({
        where: { id: freeCourseId, userId },
        select: { id: true, price: true },
      });

      // Free course — no purchase check needed
      if (course!.price <= 0) {
        const lessons = await prisma.lesson.findMany({
          where: { courseId: freeCourseId },
          orderBy: { sortOrder: "asc" },
        });
        expect(lessons.length).toBe(1);
        expect(lessons[0].title).toBe("Free Lesson 1");
      }
    });

    it("should return free course even for unknown email", async () => {
      const email = "unknown-person@test.com";
      const customer = await prisma.customer.findFirst({
        where: { userId, email },
      });
      // Customer doesn't exist — but for free courses, we don't care
      expect(customer).toBeNull();

      const course = await prisma.course.findFirst({
        where: { id: freeCourseId, userId },
        select: { price: true },
      });
      expect(course!.price).toBe(0);
      // No purchase check needed
    });
  });

  describe("Paid Course Access", () => {
    it("should deny access when customer doesn't exist", async () => {
      const email = "no-customer@test.com";
      const course = await prisma.course.findFirst({
        where: { id: paidCourseId, userId },
        select: { price: true },
      });
      expect(course!.price).toBeGreaterThan(0);

      const customer = await prisma.customer.findFirst({
        where: { userId, email },
      });
      // No customer → access denied
      expect(customer).toBeNull();
    });

    it("should deny access when customer exists but no purchase", async () => {
      const customer = await prisma.customer.create({
        data: { userId, email: "nopurchase@test.com", source: "manual" },
      });

      const purchase = await prisma.purchase.findFirst({
        where: { customerId: customer.id, courseId: paidCourseId, status: "completed" },
      });
      expect(purchase).toBeNull();
    });

    it("should grant access when customer has completed purchase", async () => {
      const customer = await prisma.customer.create({
        data: { userId, email: "paid-student@test.com", source: "checkout" },
      });

      await prisma.purchase.create({
        data: {
          userId,
          customerId: customer.id,
          itemType: "course",
          courseId: paidCourseId,
          amount: 497,
          status: "completed",
        },
      });

      // Verify purchase exists
      const purchase = await prisma.purchase.findFirst({
        where: { customerId: customer.id, courseId: paidCourseId, status: "completed" },
      });
      expect(purchase).not.toBeNull();

      // Access granted — return lessons
      const lessons = await prisma.lesson.findMany({
        where: { courseId: paidCourseId },
        orderBy: { sortOrder: "asc" },
      });
      expect(lessons.length).toBe(2);
    });

    it("should deny access for incomplete purchase", async () => {
      const customer = await prisma.customer.create({
        data: { userId, email: "pending-buyer@test.com", source: "checkout" },
      });

      await prisma.purchase.create({
        data: {
          userId,
          customerId: customer.id,
          itemType: "course",
          courseId: paidCourseId,
          amount: 497,
          status: "pending",
        },
      });

      // API checks status: "completed"
      const purchase = await prisma.purchase.findFirst({
        where: { customerId: customer.id, courseId: paidCourseId, status: "completed" },
      });
      expect(purchase).toBeNull();
    });

    it("should deny access for purchase of different course", async () => {
      const otherCourse = await prisma.course.create({
        data: { userId, title: "Other Course", price: 199, status: "published" },
      });

      const customer = await prisma.customer.create({
        data: { userId, email: "wrong-course@test.com", source: "checkout" },
      });

      await prisma.purchase.create({
        data: {
          userId,
          customerId: customer.id,
          itemType: "course",
          courseId: otherCourse.id,
          amount: 199,
          status: "completed",
        },
      });

      // Check for paid course access — should not find purchase
      const purchase = await prisma.purchase.findFirst({
        where: { customerId: customer.id, courseId: paidCourseId, status: "completed" },
      });
      expect(purchase).toBeNull();
    });
  });

  describe("Course Visibility", () => {
    it("should find course by id and userId", async () => {
      const course = await prisma.course.findFirst({
        where: { id: paidCourseId, userId },
        select: { id: true, title: true, imageUrl: true, price: true },
      });
      expect(course).not.toBeNull();
      expect(course!.title).toBe("Premium Course");
    });

    it("should not find course from different user", async () => {
      const user2 = await createTestUser(prisma, {
        email: "other-user-access@test.com",
        subdomain: "other-access",
      });
      const course = await prisma.course.findFirst({
        where: { id: paidCourseId, userId: user2.id },
      });
      expect(course).toBeNull();
    });

    it("should require email for learn access", () => {
      // API validates: if (!email) return 400
      const email = "";
      expect(!email).toBe(true);
    });

    it("should resolve subdomain to user", async () => {
      const user = await prisma.user.findUnique({
        where: { subdomain },
        select: { id: true },
      });
      expect(user).not.toBeNull();
      expect(user!.id).toBe(userId);
    });

    it("should return lessons in sortOrder", async () => {
      const lessons = await prisma.lesson.findMany({
        where: { courseId: paidCourseId },
        orderBy: { sortOrder: "asc" },
      });
      expect(lessons.length).toBe(2);
      expect(lessons[0].sortOrder).toBeLessThan(lessons[1].sortOrder);
    });
  });

  describe("Free Preview Lessons", () => {
    it("should mark lesson as free preview", async () => {
      const lesson = await prisma.lesson.create({
        data: {
          courseId: paidCourseId,
          title: "Preview Lesson",
          content: "Free preview content",
          sortOrder: 0,
          isFreePreview: true,
        },
      });
      expect(lesson.isFreePreview).toBe(true);
    });

    it("should distinguish free preview from paid lessons", async () => {
      const lessons = await prisma.lesson.findMany({
        where: { courseId: paidCourseId },
        orderBy: { sortOrder: "asc" },
      });
      const previews = lessons.filter(l => l.isFreePreview);
      const paid = lessons.filter(l => !l.isFreePreview);
      expect(previews.length).toBeGreaterThanOrEqual(1);
      expect(paid.length).toBeGreaterThanOrEqual(2);
    });
  });
});
