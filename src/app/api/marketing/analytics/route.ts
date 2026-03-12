import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // Real data from DB
    const [totalCustomers, totalLeads, totalPurchases, courses, purchases] = await Promise.all([
      prisma.customer.count({ where: { userId: user.id } }),
      prisma.lead.count({ where: { userId: user.id } }),
      prisma.purchase.count({ where: { userId: user.id } }),
      prisma.course.findMany({
        where: { userId: user.id, status: "published" },
        select: { id: true, title: true },
      }),
      prisma.purchase.findMany({
        where: { userId: user.id },
        select: { amount: true, createdAt: true, courseId: true },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    const totalRevenue = purchases.reduce((sum, p) => sum + p.amount, 0);
    const conversionRate = totalLeads > 0 ? Math.round((totalCustomers / totalLeads) * 100) : 0;

    // Mock page views (no real tracking yet)
    const totalPageViews = totalCustomers * 12 + totalLeads * 5 + 150;
    const uniqueVisitors = Math.round(totalPageViews * 0.6);

    // Course views (mock based on purchases)
    const courseViews = courses.map((c) => {
      const coursePurchases = purchases.filter((p) => p.courseId === c.id).length;
      return {
        name: c.title.length > 20 ? c.title.slice(0, 20) + "..." : c.title,
        views: coursePurchases * 8 + Math.floor(Math.random() * 50) + 10,
      };
    }).sort((a, b) => b.views - a.views).slice(0, 5);

    // Daily visitors (last 30 days mock)
    const dailyVisitors = Array.from({ length: 30 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (29 - i));
      return {
        date: `${date.getDate()}/${date.getMonth() + 1}`,
        visitors: Math.floor(Math.random() * 40) + 5 + Math.floor(uniqueVisitors / 30),
      };
    });

    // Funnel
    const funnel = [
      { stage: "מבקרים", count: uniqueVisitors },
      { stage: "לידים", count: totalLeads },
      { stage: "לקוחות", count: totalCustomers },
      { stage: "רכישות", count: totalPurchases },
    ];

    return NextResponse.json({
      overview: {
        totalPageViews,
        uniqueVisitors,
        conversionRate,
        totalRevenue,
      },
      courseViews,
      dailyVisitors,
      funnel,
    });
  } catch (error) {
    console.error("Analytics GET error:", error);
    return NextResponse.json({ error: "שגיאה בטעינת אנליטיקס" }, { status: 500 });
  }
}
