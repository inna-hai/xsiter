import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const body = await req.json();

    const coupon = await prisma.coupon.findFirst({
      where: { id, userId: user.id },
    });
    if (!coupon) return NextResponse.json({ error: "לא נמצא" }, { status: 404 });

    const data: Record<string, unknown> = {};
    if (body.code !== undefined) {
      const code = body.code.trim().toUpperCase();
      // Check uniqueness if code changed
      if (code !== coupon.code) {
        const existing = await prisma.coupon.findUnique({
          where: { userId_code: { userId: user.id, code } },
        });
        if (existing) {
          return NextResponse.json({ error: "קוד קופון כבר קיים" }, { status: 409 });
        }
      }
      data.code = code;
    }
    if (body.discount !== undefined) {
      if (typeof body.discount !== "number" || body.discount < 1 || body.discount > 100) {
        return NextResponse.json({ error: "אחוז הנחה חייב להיות בין 1 ל-100" }, { status: 400 });
      }
      data.discount = body.discount;
    }
    if (body.maxUses !== undefined) data.maxUses = body.maxUses || null;
    if (body.validUntil !== undefined) data.validUntil = body.validUntil ? new Date(body.validUntil) : null;
    if (body.active !== undefined) data.active = body.active;

    const updated = await prisma.coupon.update({
      where: { id },
      data,
    });

    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;

    const coupon = await prisma.coupon.findFirst({
      where: { id, userId: user.id },
    });
    if (!coupon) return NextResponse.json({ error: "לא נמצא" }, { status: 404 });

    if (coupon.usedCount > 0) {
      return NextResponse.json(
        { error: "לא ניתן למחוק קופון שכבר נוצל. ניתן לבטל אותו." },
        { status: 400 }
      );
    }

    await prisma.coupon.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
