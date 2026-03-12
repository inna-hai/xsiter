import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const { subdomain, code } = await req.json();

    if (!subdomain || !code) {
      return NextResponse.json({ error: "חסרים שדות" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { subdomain }, select: { id: true } });
    if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const coupon = await prisma.coupon.findUnique({
      where: { userId_code: { userId: user.id, code: code.toUpperCase() } },
    });

    if (!coupon || !coupon.active) {
      return NextResponse.json({ error: "קוד קופון לא תקין" }, { status: 404 });
    }

    if (coupon.validUntil && new Date(coupon.validUntil) < new Date()) {
      return NextResponse.json({ error: "הקופון פג תוקף" }, { status: 400 });
    }

    if (coupon.maxUses && coupon.usedCount >= coupon.maxUses) {
      return NextResponse.json({ error: "הקופון מיצה את מכסת השימושים" }, { status: 400 });
    }

    return NextResponse.json({ discount: coupon.discount, code: coupon.code });
  } catch (error) {
    console.error("Coupon validate error:", error);
    return NextResponse.json({ error: "שגיאה" }, { status: 500 });
  }
}
