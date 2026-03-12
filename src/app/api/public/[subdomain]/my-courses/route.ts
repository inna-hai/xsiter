import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getStudentFromRequest } from "@/lib/studentAuth";

export async function GET(req: NextRequest, { params }: { params: Promise<{ subdomain: string }> }) {
  try {
    const { subdomain } = await params;
    const student = await getStudentFromRequest(req, subdomain);

    if (!student) {
      return NextResponse.json({ error: "לא מחובר" }, { status: 401 });
    }

    const purchases = await prisma.purchase.findMany({
      where: {
        customerId: student.id,
        status: "completed",
      },
      include: {
        course: {
          select: {
            id: true,
            title: true,
            imageUrl: true,
            shortDescription: true,
            lessons: {
              select: { id: true },
              orderBy: { sortOrder: "asc" },
            },
          },
        },
        meeting: {
          select: {
            id: true,
            title: true,
            imageUrl: true,
            description: true,
            durationMinutes: true,
          },
        },
        webinar: {
          select: {
            id: true,
            title: true,
            imageUrl: true,
            description: true,
            scheduledAt: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ purchases });
  } catch (error) {
    console.error("My courses error:", error);
    return NextResponse.json({ error: "שגיאה" }, { status: 500 });
  }
}
