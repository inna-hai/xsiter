import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const [courses, meetings, webinars, customers, leads, revenue, convertedLeads] = await Promise.all([
      prisma.course.count({ where: { userId: user.id } }),
      prisma.meeting.count({ where: { userId: user.id } }),
      prisma.webinar.count({ where: { userId: user.id } }),
      prisma.customer.count({ where: { userId: user.id } }),
      prisma.lead.count({ where: { userId: user.id } }),
      prisma.purchase.aggregate({ where: { userId: user.id }, _sum: { amount: true } }),
      prisma.lead.count({ where: { userId: user.id, meetingStatus: "converted" } }),
    ]);

    // Count unique students (customers with course purchases)
    const activeStudents = await prisma.purchase.findMany({
      where: { userId: user.id, itemType: "course" },
      select: { customerId: true },
      distinct: ["customerId"],
    });

    const recentPurchases = await prisma.purchase.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        customer: { select: { name: true, email: true } },
        course: { select: { title: true } },
      },
    });

    // Recent enrollments (course purchases)
    const recentEnrollments = await prisma.purchase.findMany({
      where: { userId: user.id, itemType: "course" },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: {
        customer: { select: { name: true, email: true } },
        course: { select: { title: true } },
      },
    });

    return NextResponse.json({
      courses,
      meetings,
      webinars,
      customers,
      leads,
      totalRevenue: revenue._sum.amount || 0,
      recentPurchases,
      activeStudents: activeStudents.length,
      convertedLeads,
      recentEnrollments,
    });
  } catch (error) {
    console.error("Dashboard stats error:", error);
    return NextResponse.json({ error: "שגיאה בטעינת נתונים" }, { status: 500 });
  }
}
