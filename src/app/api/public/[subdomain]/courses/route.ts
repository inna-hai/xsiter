import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ subdomain: string }> }) {
  try {
    const { subdomain } = await params;

    const user = await prisma.user.findUnique({
      where: { subdomain },
      select: { id: true },
    });

    if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const courses = await prisma.course.findMany({
      where: { userId: user.id, status: "published" },
      select: {
        id: true,
        title: true,
        shortDescription: true,
        description: true,
        price: true,
        currency: true,
        imageUrl: true,
        startDate: true,
        _count: { select: { lessons: true, purchases: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(courses);
  } catch (error) {
    console.error("Public courses error:", error);
    return NextResponse.json({ error: "שגיאה בטעינת קורסים" }, { status: 500 });
  }
}
