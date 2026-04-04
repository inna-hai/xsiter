import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import crypto from "crypto";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;

    // Verify course belongs to user
    const course = await prisma.course.findFirst({
      where: { id, userId: user.id },
      select: { id: true, title: true, _count: { select: { lessons: true } } },
    });

    if (!course) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const totalLessons = course._count.lessons;
    const subdomain = (user as Record<string, unknown>).subdomain as string;

    // Get all purchases for this course with customer info
    const purchases = await prisma.purchase.findMany({
      where: { courseId: id, userId: user.id },
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            inviteToken: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    // Ensure each customer has an invite token
    const customersNeedingToken = purchases.filter((p) => !p.customer.inviteToken);
    for (const p of customersNeedingToken) {
      const token = crypto.randomBytes(24).toString("hex");
      await prisma.customer.update({
        where: { id: p.customer.id },
        data: { inviteToken: token },
      });
      p.customer.inviteToken = token;
    }

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://xsiter.hai.tech";
    
    const students = purchases.map((purchase) => {
      const inviteLink = `${baseUrl}/api/public/${subdomain}/auth/invite?token=${purchase.customer.inviteToken}&course=${id}`;
      return {
        id: purchase.customer.id,
        name: purchase.customer.name,
        email: purchase.customer.email,
        phone: purchase.customer.phone,
        purchasedAt: purchase.createdAt.toISOString(),
        amount: purchase.amount,
        progress: 0,
        lessonsCompleted: 0,
        totalLessons,
        inviteLink,
      };
    });

    return NextResponse.json({ students, courseTitle: course.title });
  } catch (error) {
    console.error("Course students error:", error);
    return NextResponse.json({ error: "שגיאה בטעינת תלמידים" }, { status: 500 });
  }
}
