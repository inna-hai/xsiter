import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { createTestUser, getTestPrisma } from "./helpers";

describe("Courses & Lessons CRUD", () => {
  let prisma: PrismaClient;
  let userId: string;

  beforeAll(async () => {
    prisma = getTestPrisma();
    const user = await createTestUser(prisma, { email: "courses@test.com", subdomain: "courses-test" });
    userId = user.id;
  });
  afterAll(async () => { await prisma.$disconnect(); });

  describe("Courses", () => {
    it("should create a course with all fields", async () => {
      const course = await prisma.course.create({
        data: {
          userId,
          title: "קורס פייתון למתחילים",
          description: "קורס מקיף ללימוד פייתון",
          shortDescription: "פייתון מ-0",
          price: 499,
          currency: "ILS",
          status: "published",
          startDate: new Date("2026-04-01"),
        },
      });
      expect(course.title).toBe("קורס פייתון למתחילים");
      expect(course.price).toBe(499);
      expect(course.status).toBe("published");
      expect(course.aiGenerated).toBe(false);
    });

    it("should default to draft status", async () => {
      const course = await prisma.course.create({
        data: { userId, title: "Draft Course" },
      });
      expect(course.status).toBe("draft");
      expect(course.price).toBe(0);
      expect(course.currency).toBe("ILS");
    });

    it("should update course", async () => {
      const course = await prisma.course.create({
        data: { userId, title: "To Update" },
      });
      const updated = await prisma.course.update({
        where: { id: course.id },
        data: { title: "Updated Title", price: 199, status: "published" },
      });
      expect(updated.title).toBe("Updated Title");
      expect(updated.price).toBe(199);
    });

    it("should delete course and cascade lessons", async () => {
      const course = await prisma.course.create({
        data: { userId, title: "Cascade Test" },
      });
      await prisma.lesson.create({
        data: { courseId: course.id, title: "Lesson 1", sortOrder: 1 },
      });
      await prisma.course.delete({ where: { id: course.id } });
      const lessons = await prisma.lesson.findMany({ where: { courseId: course.id } });
      expect(lessons.length).toBe(0);
    });

    it("should include lesson count and purchase count", async () => {
      const course = await prisma.course.create({
        data: { userId, title: "Count Test" },
      });
      await prisma.lesson.createMany({
        data: [
          { courseId: course.id, title: "L1", sortOrder: 1 },
          { courseId: course.id, title: "L2", sortOrder: 2 },
        ],
      });
      const result = await prisma.course.findFirst({
        where: { id: course.id },
        include: { lessons: { select: { id: true } }, _count: { select: { purchases: true } } },
      });
      expect(result!.lessons.length).toBe(2);
      expect(result!._count.purchases).toBe(0);
    });

    it("should filter by status", async () => {
      await prisma.course.create({ data: { userId, title: "Pub", status: "published" } });
      const published = await prisma.course.findMany({
        where: { userId, status: "published" },
      });
      expect(published.length).toBeGreaterThanOrEqual(1);
    });

    it("should order by creation date desc", async () => {
      const courses = await prisma.course.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
      });
      for (let i = 1; i < courses.length; i++) {
        expect(courses[i - 1].createdAt.getTime()).toBeGreaterThanOrEqual(courses[i].createdAt.getTime());
      }
    });
  });

  describe("Lessons", () => {
    let courseId: string;

    beforeAll(async () => {
      const course = await prisma.course.create({
        data: { userId, title: "Lesson Test Course" },
      });
      courseId = course.id;
    });

    it("should create lesson with all fields", async () => {
      const lesson = await prisma.lesson.create({
        data: {
          courseId,
          title: "מבוא לפייתון",
          description: "שיעור ראשון",
          content: "# Welcome\nFirst lesson content",
          vimeoVideoId: "123456",
          videoUrl: "https://vimeo.com/123456",
          durationMinutes: 45,
          sortOrder: 1,
          isFreePreview: true,
        },
      });
      expect(lesson.title).toBe("מבוא לפייתון");
      expect(lesson.isFreePreview).toBe(true);
      expect(lesson.durationMinutes).toBe(45);
    });

    it("should auto-calculate next sort order", async () => {
      const maxOrder = await prisma.lesson.aggregate({
        where: { courseId },
        _max: { sortOrder: true },
      });
      const nextOrder = (maxOrder._max.sortOrder || 0) + 1;
      const lesson = await prisma.lesson.create({
        data: { courseId, title: "Auto Order", sortOrder: nextOrder },
      });
      expect(lesson.sortOrder).toBe(nextOrder);
    });

    it("should update lesson content", async () => {
      const lesson = await prisma.lesson.create({
        data: { courseId, title: "Edit Me", sortOrder: 99 },
      });
      const updated = await prisma.lesson.update({
        where: { id: lesson.id },
        data: { content: "Updated content", title: "Edited" },
      });
      expect(updated.content).toBe("Updated content");
      expect(updated.title).toBe("Edited");
    });

    it("should delete a lesson", async () => {
      const lesson = await prisma.lesson.create({
        data: { courseId, title: "To Delete", sortOrder: 100 },
      });
      await prisma.lesson.delete({ where: { id: lesson.id } });
      expect(await prisma.lesson.findUnique({ where: { id: lesson.id } })).toBeNull();
    });

    it("should order lessons by sortOrder", async () => {
      const lessons = await prisma.lesson.findMany({
        where: { courseId },
        orderBy: { sortOrder: "asc" },
      });
      for (let i = 1; i < lessons.length; i++) {
        expect(lessons[i].sortOrder).toBeGreaterThanOrEqual(lessons[i - 1].sortOrder);
      }
    });

    it("should default isFreePreview to false", async () => {
      const lesson = await prisma.lesson.create({
        data: { courseId, title: "Default Preview", sortOrder: 101 },
      });
      expect(lesson.isFreePreview).toBe(false);
    });
  });
});
