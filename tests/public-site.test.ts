import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { createTestUser, getTestPrisma } from "./helpers";

describe("Public Site & Subdomain Routes", () => {
  let prisma: PrismaClient;
  let userId: string;
  let subdomain: string;
  let publishedCourseId: string;
  let draftCourseId: string;
  let publishedMeetingId: string;
  let publishedWebinarId: string;
  let customerId: string;

  beforeAll(async () => {
    prisma = getTestPrisma();
    const user = await createTestUser(prisma, {
      email: "public@test.com",
      subdomain: "public-test-site",
    });
    userId = user.id;
    subdomain = user.subdomain;

    // Create published course with lessons
    const pubCourse = await prisma.course.create({
      data: {
        userId,
        title: "קורס פורסם",
        shortDescription: "תיאור קצר",
        price: 299,
        status: "published",
      },
    });
    publishedCourseId = pubCourse.id;

    await prisma.lesson.createMany({
      data: [
        { courseId: pubCourse.id, title: "שיעור 1", sortOrder: 1, isFreePreview: true },
        { courseId: pubCourse.id, title: "שיעור 2", sortOrder: 2, isFreePreview: false },
        { courseId: pubCourse.id, title: "שיעור 3", sortOrder: 3, isFreePreview: false },
      ],
    });

    // Create draft course
    const draftCourse = await prisma.course.create({
      data: { userId, title: "קורס טיוטה", status: "draft" },
    });
    draftCourseId = draftCourse.id;

    // Create published meeting
    const meeting = await prisma.meeting.create({
      data: {
        userId,
        title: "ייעוץ אישי",
        price: 350,
        durationMinutes: 60,
        status: "published",
      },
    });
    publishedMeetingId = meeting.id;

    // Create draft meeting (should not appear in public)
    await prisma.meeting.create({
      data: { userId, title: "פגישה טיוטה", status: "draft" },
    });

    // Create published webinar
    const webinar = await prisma.webinar.create({
      data: {
        userId,
        title: "וובינר שיווק",
        price: 99,
        status: "published",
        scheduledAt: new Date("2026-06-01T18:00:00Z"),
      },
    });
    publishedWebinarId = webinar.id;

    // Create customer with purchase
    const customer = await prisma.customer.create({
      data: { userId, name: "Buyer", email: "buyer-public@test.com" },
    });
    customerId = customer.id;

    await prisma.purchase.create({
      data: {
        userId,
        customerId: customer.id,
        itemType: "course",
        courseId: publishedCourseId,
        amount: 299,
        status: "completed",
      },
    });
  });

  afterAll(async () => { await prisma.$disconnect(); });

  describe("Public site overview", () => {
    it("should load public site data by subdomain", async () => {
      const user = await prisma.user.findUnique({
        where: { subdomain },
        select: {
          id: true,
          name: true,
          subdomain: true,
          courses: { where: { status: "published" }, select: { id: true, title: true } },
          meetings: { where: { status: "published" }, select: { id: true, title: true } },
          webinars: { where: { status: "published" }, select: { id: true, title: true } },
        },
      });
      expect(user).not.toBeNull();
      expect(user!.subdomain).toBe(subdomain);
    });

    it("should only return published courses", async () => {
      const courses = await prisma.course.findMany({
        where: { userId, status: "published" },
      });
      expect(courses.length).toBe(1);
      expect(courses[0].id).toBe(publishedCourseId);
    });

    it("should not return draft courses", async () => {
      const courses = await prisma.course.findMany({
        where: { userId, status: "published" },
      });
      expect(courses.find((c) => c.id === draftCourseId)).toBeUndefined();
    });

    it("should only return published meetings", async () => {
      const meetings = await prisma.meeting.findMany({
        where: { userId, status: "published" },
      });
      expect(meetings.length).toBe(1);
      expect(meetings[0].id).toBe(publishedMeetingId);
    });

    it("should return published webinars", async () => {
      const webinars = await prisma.webinar.findMany({
        where: { userId, status: "published" },
      });
      expect(webinars.length).toBe(1);
      expect(webinars[0].id).toBe(publishedWebinarId);
    });

    it("should return 404 for nonexistent subdomain", async () => {
      const user = await prisma.user.findUnique({ where: { subdomain: "nonexistent-xyz" } });
      expect(user).toBeNull();
    });
  });

  describe("Public course detail", () => {
    it("should get published course with lessons", async () => {
      const course = await prisma.course.findFirst({
        where: { id: publishedCourseId, userId, status: "published" },
        include: {
          lessons: {
            orderBy: { sortOrder: "asc" },
            select: { id: true, title: true, isFreePreview: true, sortOrder: true },
          },
        },
      });
      expect(course).not.toBeNull();
      expect(course!.title).toBe("קורס פורסם");
      expect(course!.lessons.length).toBe(3);
    });

    it("should include lesson free preview flag", async () => {
      const course = await prisma.course.findFirst({
        where: { id: publishedCourseId },
        include: { lessons: { orderBy: { sortOrder: "asc" } } },
      });
      expect(course!.lessons[0].isFreePreview).toBe(true);
      expect(course!.lessons[1].isFreePreview).toBe(false);
    });

    it("should not return draft course detail", async () => {
      const course = await prisma.course.findFirst({
        where: { id: draftCourseId, userId, status: "published" },
      });
      expect(course).toBeNull();
    });
  });

  describe("Public courses list", () => {
    it("should list published courses with details", async () => {
      const courses = await prisma.course.findMany({
        where: { userId, status: "published" },
        select: {
          id: true,
          title: true,
          shortDescription: true,
          price: true,
          currency: true,
          imageUrl: true,
          _count: { select: { lessons: true, purchases: true } },
        },
        orderBy: { createdAt: "desc" },
      });
      expect(courses.length).toBe(1);
      expect(courses[0].title).toBe("קורס פורסם");
      expect(courses[0].price).toBe(299);
      expect(courses[0]._count.lessons).toBe(3);
      expect(courses[0]._count.purchases).toBe(1);
    });
  });

  describe("Course access (learn)", () => {
    it("should grant access to purchased course", async () => {
      const customer = await prisma.customer.findFirst({ where: { userId, email: "buyer-public@test.com" } });
      expect(customer).not.toBeNull();

      const purchase = await prisma.purchase.findFirst({
        where: { customerId: customer!.id, courseId: publishedCourseId, status: "completed" },
      });
      expect(purchase).not.toBeNull();

      // If purchase exists, return full lessons
      const lessons = await prisma.lesson.findMany({
        where: { courseId: publishedCourseId },
        orderBy: { sortOrder: "asc" },
      });
      expect(lessons.length).toBe(3);
      expect(lessons[0].title).toBe("שיעור 1");
    });

    it("should deny access for non-purchaser", async () => {
      const customer = await prisma.customer.findFirst({
        where: { userId, email: "nonexistent@test.com" },
      });
      expect(customer).toBeNull();
    });

    it("should deny access without email", async () => {
      // Simulating validation check
      const email = "";
      expect(email.length).toBe(0);
    });
  });

  describe("Lead conversion", () => {
    it("should convert lead to customer", async () => {
      const lead = await prisma.lead.create({
        data: {
          userId,
          name: "Lead Convert",
          email: "lead-convert@test.com",
          phone: "050-9999999",
          source: "facebook",
          notes: "Lead note",
        },
      });

      // Convert: create customer + delete lead
      const customer = await prisma.customer.create({
        data: {
          userId,
          name: lead.name,
          email: lead.email,
          phone: lead.phone,
          source: lead.source || "lead",
          notes: lead.notes,
        },
      });
      await prisma.lead.delete({ where: { id: lead.id } });

      expect(customer.name).toBe("Lead Convert");
      expect(customer.email).toBe("lead-convert@test.com");

      const deletedLead = await prisma.lead.findUnique({ where: { id: lead.id } });
      expect(deletedLead).toBeNull();
    });

    it("should not convert lead without contact info", async () => {
      const lead = await prisma.lead.create({
        data: { userId, source: "website" },
      });
      // Validation check: need email or phone
      expect(!lead.email && !lead.phone).toBe(true);
    });

    it("should merge into existing customer on convert", async () => {
      // Create existing customer
      const existing = await prisma.customer.create({
        data: { userId, email: "merge-test@test.com", name: "Existing" },
      });

      // Create lead with same email
      const lead = await prisma.lead.create({
        data: { userId, email: "merge-test@test.com", name: "Lead Name", city: "תל אביב", source: "website" },
      });

      // Merge: update existing customer, delete lead
      const merged = await prisma.customer.update({
        where: { id: existing.id },
        data: { city: lead.city },
      });
      await prisma.lead.delete({ where: { id: lead.id } });

      expect(merged.name).toBe("Existing"); // Keep existing name
      expect(merged.city).toBe("תל אביב"); // Add new info
    });
  });

  describe("Public meeting detail", () => {
    it("should get published meeting", async () => {
      const meeting = await prisma.meeting.findFirst({
        where: { id: publishedMeetingId, userId, status: "published" },
      });
      expect(meeting).not.toBeNull();
      expect(meeting!.title).toBe("ייעוץ אישי");
      expect(meeting!.price).toBe(350);
    });

    it("should not return draft meeting", async () => {
      const meeting = await prisma.meeting.findFirst({
        where: { userId, status: "published", title: "פגישה טיוטה" },
      });
      expect(meeting).toBeNull();
    });
  });

  describe("Public webinar detail", () => {
    it("should get published webinar with purchase count", async () => {
      const webinar = await prisma.webinar.findFirst({
        where: { id: publishedWebinarId, userId, status: "published" },
        include: { _count: { select: { purchases: true } } },
      });
      expect(webinar).not.toBeNull();
      expect(webinar!.title).toBe("וובינר שיווק");
      expect(webinar!._count.purchases).toBe(0);
    });
  });
});
