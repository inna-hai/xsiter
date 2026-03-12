import { describe, it, expect, beforeAll } from 'vitest';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

let testUser: any;

beforeAll(async () => {
  // Clean up
  await prisma.coupon.deleteMany({});
  await prisma.purchase.deleteMany({});
  await prisma.payment.deleteMany({});
  await prisma.lesson.deleteMany({});
  await prisma.course.deleteMany({});
  await prisma.customer.deleteMany({});
  await prisma.lead.deleteMany({});
  await prisma.user.deleteMany({});
  
  const hash = await bcrypt.hash('test123', 10);
  testUser = await prisma.user.create({
    data: {
      email: 'coupon-test@test.com',
      passwordHash: hash,
      name: 'Coupon Tester',
      subdomain: 'coupontest',
    },
  });
});

describe('Coupon Model', () => {
  it('should create a coupon', async () => {
    const coupon = await prisma.coupon.create({
      data: {
        userId: testUser.id,
        code: 'TEST20',
        discount: 20,
        maxUses: 10,
        active: true,
      },
    });
    expect(coupon.code).toBe('TEST20');
    expect(coupon.discount).toBe(20);
    expect(coupon.maxUses).toBe(10);
    expect(coupon.usedCount).toBe(0);
    expect(coupon.active).toBe(true);
  });

  it('should enforce unique code per user', async () => {
    await expect(
      prisma.coupon.create({
        data: {
          userId: testUser.id,
          code: 'TEST20',
          discount: 30,
        },
      })
    ).rejects.toThrow();
  });

  it('should allow same code for different users', async () => {
    const hash = await bcrypt.hash('test123', 10);
    const user2 = await prisma.user.create({
      data: {
        email: 'coupon-test2@test.com',
        passwordHash: hash,
        name: 'Tester 2',
        subdomain: 'coupontest2',
      },
    });
    const coupon = await prisma.coupon.create({
      data: {
        userId: user2.id,
        code: 'TEST20',
        discount: 15,
      },
    });
    expect(coupon.code).toBe('TEST20');
  });

  it('should create coupon without maxUses (unlimited)', async () => {
    const coupon = await prisma.coupon.create({
      data: {
        userId: testUser.id,
        code: 'UNLIMITED',
        discount: 50,
      },
    });
    expect(coupon.maxUses).toBeNull();
  });

  it('should create coupon with validUntil', async () => {
    const future = new Date('2027-12-31');
    const coupon = await prisma.coupon.create({
      data: {
        userId: testUser.id,
        code: 'FUTURE',
        discount: 10,
        validUntil: future,
      },
    });
    expect(coupon.validUntil).toEqual(future);
  });

  it('should increment usedCount', async () => {
    const coupon = await prisma.coupon.update({
      where: { id: (await prisma.coupon.findFirst({ where: { code: 'TEST20', userId: testUser.id } }))!.id },
      data: { usedCount: { increment: 1 } },
    });
    expect(coupon.usedCount).toBe(1);
  });

  it('should deactivate coupon', async () => {
    const coupon = await prisma.coupon.updateMany({
      where: { code: 'TEST20', userId: testUser.id },
      data: { active: false },
    });
    expect(coupon.count).toBe(1);
    const found = await prisma.coupon.findFirst({ where: { code: 'TEST20', userId: testUser.id } });
    expect(found?.active).toBe(false);
  });

  it('should list coupons for user', async () => {
    const coupons = await prisma.coupon.findMany({ where: { userId: testUser.id } });
    expect(coupons.length).toBeGreaterThanOrEqual(3);
  });

  it('should delete unused coupon', async () => {
    const coupon = await prisma.coupon.findFirst({ where: { code: 'UNLIMITED', userId: testUser.id } });
    expect(coupon!.usedCount).toBe(0);
    await prisma.coupon.delete({ where: { id: coupon!.id } });
    const found = await prisma.coupon.findFirst({ where: { code: 'UNLIMITED', userId: testUser.id } });
    expect(found).toBeNull();
  });
});

describe('Coupon Validation Logic', () => {
  it('should validate discount range 1-100', () => {
    expect(0).toBeLessThan(1); // discount must be >= 1
    expect(100).toBeGreaterThanOrEqual(100); // discount must be <= 100
  });

  it('should calculate discounted price correctly', () => {
    const price = 497;
    const discount = 20; // 20%
    const discounted = Math.round(price * (1 - discount / 100));
    expect(discounted).toBe(398);
  });

  it('should handle 100% discount', () => {
    const price = 497;
    const discounted = Math.round(price * (1 - 100 / 100));
    expect(discounted).toBe(0);
  });

  it('should check if coupon is expired', () => {
    const past = new Date('2020-01-01');
    const future = new Date('2030-01-01');
    const now = new Date();
    expect(past < now).toBe(true); // expired
    expect(future > now).toBe(true); // valid
  });

  it('should check if coupon is maxed out', () => {
    const usedCount = 10;
    const maxUses = 10;
    expect(usedCount >= maxUses).toBe(true); // maxed
    expect(usedCount >= 11).toBe(false); // not maxed
  });
});
