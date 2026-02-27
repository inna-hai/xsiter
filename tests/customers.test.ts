import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { createTestUser, getTestPrisma } from "./helpers";

describe("Customers CRUD", () => {
  let prisma: PrismaClient;
  let userId: string;

  beforeAll(async () => {
    prisma = getTestPrisma();
    const user = await createTestUser(prisma, { email: "customers@test.com", subdomain: "cust-test" });
    userId = user.id;
  });
  afterAll(async () => { await prisma.$disconnect(); });

  it("should create a customer with all fields", async () => {
    const customer = await prisma.customer.create({
      data: {
        userId,
        name: "Jane Smith",
        email: "jane@example.com",
        phone: "052-9876543",
        city: "חיפה",
        source: "referral",
        notes: "לקוחה מצוינת",
      },
    });
    expect(customer.id).toBeDefined();
    expect(customer.name).toBe("Jane Smith");
    expect(customer.source).toBe("referral");
  });

  it("should create a customer with minimal fields", async () => {
    const customer = await prisma.customer.create({
      data: { userId },
    });
    expect(customer.name).toBeNull();
    expect(customer.source).toBe("website");
  });

  it("should enforce unique email per user", async () => {
    await prisma.customer.create({
      data: { userId, email: "dup@test.com", name: "First" },
    });
    await expect(
      prisma.customer.create({ data: { userId, email: "dup@test.com", name: "Second" } })
    ).rejects.toThrow();
  });

  it("should enforce unique phone per user", async () => {
    await prisma.customer.create({
      data: { userId, phone: "050-0000001", name: "Phone1" },
    });
    await expect(
      prisma.customer.create({ data: { userId, phone: "050-0000001", name: "Phone2" } })
    ).rejects.toThrow();
  });

  it("should allow same email for different users", async () => {
    const user2 = await createTestUser(prisma, { email: "cust2@test.com", subdomain: "cust-test2" });
    await prisma.customer.create({ data: { userId: user2.id, email: "shared@test.com" } });
    // This should work because different user
    const c = await prisma.customer.create({ data: { userId, email: "shared@test.com" } });
    expect(c.email).toBe("shared@test.com");
  });

  it("should update customer fields", async () => {
    const customer = await prisma.customer.create({
      data: { userId, name: "Update Me", email: "upd@test.com" },
    });
    const updated = await prisma.customer.update({
      where: { id: customer.id },
      data: { name: "Updated", city: "ירושלים" },
    });
    expect(updated.name).toBe("Updated");
    expect(updated.city).toBe("ירושלים");
  });

  it("should delete a customer", async () => {
    const customer = await prisma.customer.create({
      data: { userId, name: "Delete Cust", email: "delcust@test.com" },
    });
    await prisma.customer.delete({ where: { id: customer.id } });
    const found = await prisma.customer.findUnique({ where: { id: customer.id } });
    expect(found).toBeNull();
  });

  it("should search customers by name", async () => {
    await prisma.customer.create({ data: { userId, name: "UniqueCustomerXYZ" } });
    const results = await prisma.customer.findMany({
      where: { userId, name: { contains: "UniqueCustomerXYZ" } },
    });
    expect(results.length).toBe(1);
  });

  it("should include purchase count", async () => {
    const customer = await prisma.customer.create({
      data: { userId, name: "Purchase Counter", email: "pcount@test.com" },
    });
    const result = await prisma.customer.findFirst({
      where: { id: customer.id },
      include: { _count: { select: { purchases: true } } },
    });
    expect(result!._count.purchases).toBe(0);
  });

  it("should isolate customers between users", async () => {
    const customers = await prisma.customer.findMany({ where: { userId } });
    expect(customers.every(c => c.userId === userId)).toBe(true);
  });
});
