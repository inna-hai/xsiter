import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const body = await req.json();

    const existing = await prisma.emailCampaign.findFirst({
      where: { id, userId: user.id },
    });
    if (!existing) return NextResponse.json({ error: "לא נמצא" }, { status: 404 });

    const campaign = await prisma.emailCampaign.update({
      where: { id },
      data: {
        subject: body.subject ?? existing.subject,
        content: body.content ?? existing.content,
        audience: body.audience ?? existing.audience,
        status: body.status ?? existing.status,
        scheduledAt: body.scheduledAt !== undefined ? (body.scheduledAt ? new Date(body.scheduledAt) : null) : existing.scheduledAt,
        sentAt: body.sentAt !== undefined ? (body.sentAt ? new Date(body.sentAt) : null) : existing.sentAt,
        sentCount: body.sentCount ?? existing.sentCount,
        openCount: body.openCount ?? existing.openCount,
        clickCount: body.clickCount ?? existing.clickCount,
      },
    });

    return NextResponse.json(campaign);
  } catch (error) {
    console.error("Campaign PUT error:", error);
    return NextResponse.json({ error: "שגיאה בעדכון קמפיין" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;

    const existing = await prisma.emailCampaign.findFirst({
      where: { id, userId: user.id },
    });
    if (!existing) return NextResponse.json({ error: "לא נמצא" }, { status: 404 });

    await prisma.emailCampaign.delete({ where: { id } });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Campaign DELETE error:", error);
    return NextResponse.json({ error: "שגיאה במחיקת קמפיין" }, { status: 500 });
  }
}
