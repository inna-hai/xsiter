import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const coupons = await prisma.coupon.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(coupons);
  } catch {
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { code, discount, maxUses, validUntil, active } = body;

    if (!code || typeof code !== "string" || code.trim().length === 0) {
      return NextResponse.json({ error: "קוד קופון נדרש" }, { status: 400 });
    }

    if (typeof discount !== "number" || discount < 1 || discount > 100) {
      return NextResponse.json({ error: "אחוז הנחה חייב להיות בין 1 ל-100" }, { status: 400 });
    }

    // Check uniqueness
    const existing = await prisma.coupon.findUnique({
      where: { userId_code: { userId: user.id, code: code.trim().toUpperCase() } },
    });
    if (existing) {
      return NextResponse.json({ error: "קוד קופון כבר קיים" }, { status: 409 });
    }

    const coupon = await prisma.coupon.create({
      data: {
        userId: user.id,
        code: code.trim().toUpperCase(),
        discount,
        maxUses: maxUses || null,
        validUntil: validUntil ? new Date(validUntil) : null,
        active: active !== undefined ? active : true,
      },
    });

    return NextResponse.json(coupon, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
