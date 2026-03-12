import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const body = await req.json();

    const existing = await prisma.affiliate.findFirst({
      where: { id, userId: user.id },
    });
    if (!existing) return NextResponse.json({ error: "לא נמצא" }, { status: 404 });

    const affiliate = await prisma.affiliate.update({
      where: { id },
      data: {
        name: body.name ?? existing.name,
        email: body.email ?? existing.email,
        commissionRate: body.commissionRate ?? existing.commissionRate,
        active: body.active ?? existing.active,
        clicks: body.clicks ?? existing.clicks,
        sales: body.sales ?? existing.sales,
        earnings: body.earnings ?? existing.earnings,
      },
    });

    return NextResponse.json(affiliate);
  } catch (error) {
    console.error("Affiliate PUT error:", error);
    return NextResponse.json({ error: "שגיאה בעדכון שותף" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;

    const existing = await prisma.affiliate.findFirst({
      where: { id, userId: user.id },
    });
    if (!existing) return NextResponse.json({ error: "לא נמצא" }, { status: 404 });

    await prisma.affiliate.delete({ where: { id } });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Affiliate DELETE error:", error);
    return NextResponse.json({ error: "שגיאה במחיקת שותף" }, { status: 500 });
  }
}
