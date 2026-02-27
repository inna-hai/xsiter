import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string; lessonId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id, lessonId } = await params;
  const course = await prisma.course.findFirst({ where: { id, userId: user.id } });
  if (!course) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json();
  const lesson = await prisma.lesson.update({
    where: { id: lessonId },
    data: {
      ...(body.title !== undefined && { title: body.title }),
      ...(body.description !== undefined && { description: body.description }),
      ...(body.content !== undefined && { content: body.content }),
      ...(body.vimeoVideoId !== undefined && { vimeoVideoId: body.vimeoVideoId }),
      ...(body.videoUrl !== undefined && { videoUrl: body.videoUrl }),
      ...(body.durationMinutes !== undefined && { durationMinutes: body.durationMinutes }),
      ...(body.sortOrder !== undefined && { sortOrder: body.sortOrder }),
      ...(body.isFreePreview !== undefined && { isFreePreview: body.isFreePreview }),
    },
  });

  return NextResponse.json(lesson);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string; lessonId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id, lessonId } = await params;
  const course = await prisma.course.findFirst({ where: { id, userId: user.id } });
  if (!course) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.lesson.delete({ where: { id: lessonId } });
  return NextResponse.json({ ok: true });
}
