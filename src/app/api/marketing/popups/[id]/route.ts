import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const body = await req.json();

    const existing = await prisma.popup.findFirst({
      where: { id, userId: user.id },
    });
    if (!existing) return NextResponse.json({ error: "לא נמצא" }, { status: 404 });

    const popup = await prisma.popup.update({
      where: { id },
      data: {
        title: body.title ?? existing.title,
        description: body.description !== undefined ? body.description : existing.description,
        ctaText: body.ctaText ?? existing.ctaText,
        trigger: body.trigger ?? existing.trigger,
        targetPage: body.targetPage ?? existing.targetPage,
        collectEmail: body.collectEmail ?? existing.collectEmail,
        active: body.active ?? existing.active,
      },
    });

    return NextResponse.json(popup);
  } catch (error) {
    console.error("Popup PUT error:", error);
    return NextResponse.json({ error: "שגיאה בעדכון פופאפ" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;

    const existing = await prisma.popup.findFirst({
      where: { id, userId: user.id },
    });
    if (!existing) return NextResponse.json({ error: "לא נמצא" }, { status: 404 });

    await prisma.popup.delete({ where: { id } });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Popup DELETE error:", error);
    return NextResponse.json({ error: "שגיאה במחיקת פופאפ" }, { status: 500 });
  }
}
