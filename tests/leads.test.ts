import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { createTestUser, getTestPrisma } from "./helpers";

describe("Leads CRUD", () => {
  let prisma: PrismaClient;
  let userId: string;

  beforeAll(async () => {
    prisma = getTestPrisma();
    const user = await createTestUser(prisma, { email: "leads@test.com", subdomain: "leads-test" });
    userId = user.id;
  });
  afterAll(async () => { await prisma.$disconnect(); });

  it("should create a lead with all fields", async () => {
    const lead = await prisma.lead.create({
      data: {
        userId,
        name: "John Doe",
        phone: "050-1234567",
        email: "john@example.com",
        interest: "קורס פייתון",
        source: "facebook",
        city: "תל אביב",
        message: "מעוניין בקורס",
        notes: "שיחה טובה",
      },
    });
    expect(lead.id).toBeDefined();
    expect(lead.name).toBe("John Doe");
    expect(lead.meetingStatus).toBe("waiting");
    expect(lead.whatsappSent).toBe(false);
  });

  it("should create a lead with minimal fields", async () => {
    const lead = await prisma.lead.create({
      data: { userId, source: "website" },
    });
    expect(lead.name).toBeNull();
    expect(lead.phone).toBeNull();
    expect(lead.source).toBe("website");
  });

  it("should update lead meeting status", async () => {
    const lead = await prisma.lead.create({
      data: { userId, name: "Meeting Lead", source: "website" },
    });
    const updated = await prisma.lead.update({
      where: { id: lead.id },
      data: { meetingStatus: "scheduled", meetingDate: new Date("2026-03-01"), meetingTime: "14:00" },
    });
    expect(updated.meetingStatus).toBe("scheduled");
    expect(updated.meetingTime).toBe("14:00");
  });

  it("should search leads by name", async () => {
    await prisma.lead.create({ data: { userId, name: "SearchableAlpha", source: "website" } });
    const results = await prisma.lead.findMany({
      where: { userId, name: { contains: "SearchableAlpha" } },
    });
    expect(results.length).toBeGreaterThanOrEqual(1);
  });

  it("should search leads by email", async () => {
    await prisma.lead.create({ data: { userId, email: "searchme@unique.com", source: "website" } });
    const results = await prisma.lead.findMany({
      where: { userId, email: { contains: "searchme@unique" } },
    });
    expect(results.length).toBe(1);
  });

  it("should filter leads by meeting status", async () => {
    await prisma.lead.create({ data: { userId, name: "Done Lead", meetingStatus: "completed", source: "website" } });
    const results = await prisma.lead.findMany({
      where: { userId, meetingStatus: "completed" },
    });
    expect(results.length).toBeGreaterThanOrEqual(1);
  });

  it("should delete a lead", async () => {
    const lead = await prisma.lead.create({ data: { userId, name: "Delete Me", source: "website" } });
    await prisma.lead.delete({ where: { id: lead.id } });
    const found = await prisma.lead.findUnique({ where: { id: lead.id } });
    expect(found).toBeNull();
  });

  it("should order leads by creation date desc", async () => {
    const leads = await prisma.lead.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 5,
    });
    for (let i = 1; i < leads.length; i++) {
      expect(leads[i - 1].createdAt.getTime()).toBeGreaterThanOrEqual(leads[i].createdAt.getTime());
    }
  });

  it("should isolate leads between users", async () => {
    const user2 = await createTestUser(prisma, { email: "leads2@test.com", subdomain: "leads-test2" });
    await prisma.lead.create({ data: { userId: user2.id, name: "Other User Lead", source: "website" } });
    const myLeads = await prisma.lead.findMany({ where: { userId } });
    expect(myLeads.every(l => l.userId === userId)).toBe(true);
  });

  it("should update whatsappSent flag", async () => {
    const lead = await prisma.lead.create({ data: { userId, name: "WA Lead", source: "website" } });
    expect(lead.whatsappSent).toBe(false);
    const updated = await prisma.lead.update({
      where: { id: lead.id },
      data: { whatsappSent: true },
    });
    expect(updated.whatsappSent).toBe(true);
  });
});
