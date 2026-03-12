import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ subdomain: string; id: string }> }) {
  try {
    const { subdomain, id } = await params;

    const user = await prisma.user.findUnique({ where: { subdomain }, select: { id: true, name: true, avatarUrl: true, subdomain: true } });
    if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const course = await prisma.course.findFirst({
      where: { id, userId: user.id, status: "published" },
      include: {
        lessons: {
          orderBy: { sortOrder: "asc" },
          select: { id: true, title: true, description: true, durationMinutes: true, sortOrder: true, isFreePreview: true },
        },
      },
    });

    if (!course) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ ...course, creator: user });
  } catch (error) {
    console.error("Public course error:", error);
    return NextResponse.json({ error: "שגיאה בטעינת קורס" }, { status: 500 });
  }
}
