import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string; lessonId: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id, lessonId } = await params;
    const course = await prisma.course.findFirst({ where: { id, userId: user.id } });
    if (!course) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const existing = await prisma.lesson.findFirst({ where: { id: lessonId, courseId: id } });
    if (!existing) return NextResponse.json({ error: "שיעור לא נמצא" }, { status: 404 });

    const body = await req.json();

    if (body.title !== undefined && (typeof body.title !== "string" || body.title.trim().length === 0)) {
      return NextResponse.json({ error: "שם השיעור לא תקין" }, { status: 400 });
    }

    const lesson = await prisma.lesson.update({
      where: { id: lessonId },
      data: {
        ...(body.title !== undefined && { title: body.title.trim() }),
        ...(body.description !== undefined && { description: body.description }),
        ...(body.content !== undefined && { content: body.content }),
        ...(body.vimeoVideoId !== undefined && { vimeoVideoId: body.vimeoVideoId }),
        ...(body.videoUrl !== undefined && { videoUrl: body.videoUrl }),
        ...(body.durationMinutes !== undefined && { durationMinutes: body.durationMinutes }),
        ...(body.sortOrder !== undefined && { sortOrder: body.sortOrder }),
        ...(body.isFreePreview !== undefined && { isFreePreview: body.isFreePreview }),
        ...(body.dripDays !== undefined && { dripDays: body.dripDays }),
      },
    });

    return NextResponse.json(lesson);
  } catch (error) {
    console.error("Lesson PUT error:", error);
    return NextResponse.json({ error: "שגיאה בעדכון שיעור" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string; lessonId: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id, lessonId } = await params;
    const course = await prisma.course.findFirst({ where: { id, userId: user.id } });
    if (!course) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const existing = await prisma.lesson.findFirst({ where: { id: lessonId, courseId: id } });
    if (!existing) return NextResponse.json({ error: "שיעור לא נמצא" }, { status: 404 });

    await prisma.lesson.delete({ where: { id: lessonId } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Lesson DELETE error:", error);
    return NextResponse.json({ error: "שגיאה במחיקת שיעור" }, { status: 500 });
  }
}
