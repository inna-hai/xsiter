import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [courses, meetings, webinars, customers, leads, revenue] = await Promise.all([
    prisma.course.count({ where: { userId: user.id } }),
    prisma.meeting.count({ where: { userId: user.id } }),
    prisma.webinar.count({ where: { userId: user.id } }),
    prisma.customer.count({ where: { userId: user.id } }),
    prisma.lead.count({ where: { userId: user.id } }),
    prisma.purchase.aggregate({ where: { userId: user.id }, _sum: { amount: true } }),
  ]);

  const recentPurchases = await prisma.purchase.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 10,
    include: { customer: { select: { name: true, email: true } } },
  });

  return NextResponse.json({
    courses,
    meetings,
    webinars,
    customers,
    leads,
    totalRevenue: revenue._sum.amount || 0,
    recentPurchases,
  });
}
