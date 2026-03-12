import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const webinar = await prisma.webinar.findFirst({
      where: { id, userId: user.id },
      include: { _count: { select: { purchases: true } } },
    });

    if (!webinar) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(webinar);
  } catch (error) {
    console.error("Webinar GET error:", error);
    return NextResponse.json({ error: "שגיאה בטעינת וובינר" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const existing = await prisma.webinar.findFirst({ where: { id, userId: user.id } });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const body = await req.json();

    if (body.title !== undefined && (typeof body.title !== "string" || body.title.trim().length === 0)) {
      return NextResponse.json({ error: "שם הוובינר לא תקין" }, { status: 400 });
    }

    const webinar = await prisma.webinar.update({
      where: { id },
      data: {
        ...(body.title !== undefined && { title: body.title.trim() }),
        ...(body.description !== undefined && { description: body.description }),
        ...(body.price !== undefined && { price: body.price }),
        ...(body.imageUrl !== undefined && { imageUrl: body.imageUrl }),
        ...(body.status !== undefined && { status: body.status }),
        ...(body.scheduledAt !== undefined && { scheduledAt: body.scheduledAt ? new Date(body.scheduledAt) : null }),
        ...(body.durationMinutes !== undefined && { durationMinutes: body.durationMinutes }),
        ...(body.maxParticipants !== undefined && { maxParticipants: body.maxParticipants }),
        ...(body.meetingUrl !== undefined && { meetingUrl: body.meetingUrl }),
      },
    });

    return NextResponse.json(webinar);
  } catch (error) {
    console.error("Webinar PUT error:", error);
    return NextResponse.json({ error: "שגיאה בעדכון וובינר" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const existing = await prisma.webinar.findFirst({ where: { id, userId: user.id } });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    await prisma.webinar.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Webinar DELETE error:", error);
    return NextResponse.json({ error: "שגיאה במחיקת וובינר" }, { status: 500 });
  }
}
