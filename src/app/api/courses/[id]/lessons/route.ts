import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const course = await prisma.course.findFirst({ where: { id, userId: user.id } });
    if (!course) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const lessons = await prisma.lesson.findMany({
      where: { courseId: id },
      orderBy: { sortOrder: "asc" },
    });

    return NextResponse.json(lessons);
  } catch (error) {
    console.error("Lessons GET error:", error);
    return NextResponse.json({ error: "שגיאה בטעינת שיעורים" }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const course = await prisma.course.findFirst({ where: { id, userId: user.id } });
    if (!course) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const body = await req.json();

    if (!body.title || typeof body.title !== "string" || body.title.trim().length === 0) {
      return NextResponse.json({ error: "שם השיעור הוא שדה חובה" }, { status: 400 });
    }

    const maxOrder = await prisma.lesson.aggregate({ where: { courseId: id }, _max: { sortOrder: true } });

    const lesson = await prisma.lesson.create({
      data: {
        courseId: id,
        title: body.title.trim(),
        description: body.description || null,
        content: body.content || null,
        vimeoVideoId: body.vimeoVideoId || null,
        videoUrl: body.videoUrl || null,
        durationMinutes: body.durationMinutes || null,
        sortOrder: (maxOrder._max.sortOrder || 0) + 1,
        isFreePreview: body.isFreePreview || false,
        dripDays: body.dripDays || null,
      },
    });

    return NextResponse.json(lesson, { status: 201 });
  } catch (error) {
    console.error("Lessons POST error:", error);
    return NextResponse.json({ error: "שגיאה ביצירת שיעור" }, { status: 500 });
  }
}
