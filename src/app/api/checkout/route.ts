import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { subdomain, itemType, itemId, name, email, phone, couponCode } = body;

    if (!subdomain || !itemType || !itemId || !email) {
      return NextResponse.json({ error: "חסרים שדות חובה" }, { status: 400 });
    }

    if (!["course", "meeting", "webinar"].includes(itemType)) {
      return NextResponse.json({ error: "סוג מוצר לא תקין" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { subdomain }, select: { id: true } });
    if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Get item and price
    let amount = 0;
    let currency = "ILS";

    if (itemType === "course") {
      const course = await prisma.course.findFirst({ where: { id: itemId, userId: user.id } });
      if (!course) return NextResponse.json({ error: "מוצר לא נמצא" }, { status: 404 });
      amount = course.price;
      currency = course.currency;
    } else if (itemType === "meeting") {
      const meeting = await prisma.meeting.findFirst({ where: { id: itemId, userId: user.id } });
      if (!meeting) return NextResponse.json({ error: "מוצר לא נמצא" }, { status: 404 });
      amount = meeting.price;
      currency = meeting.currency;
    } else if (itemType === "webinar") {
      const webinar = await prisma.webinar.findFirst({ where: { id: itemId, userId: user.id } });
      if (!webinar) return NextResponse.json({ error: "מוצר לא נמצא" }, { status: 404 });
      amount = webinar.price;
      currency = webinar.currency;
    }

    // Apply coupon if provided
    let discount = 0;
    if (couponCode) {
      const coupon = await prisma.coupon.findUnique({
        where: { userId_code: { userId: user.id, code: couponCode.toUpperCase() } },
      });

      if (coupon && coupon.active) {
        const valid = (!coupon.validUntil || new Date(coupon.validUntil) >= new Date()) &&
                      (!coupon.maxUses || coupon.usedCount < coupon.maxUses);
        if (valid) {
          discount = Math.round(amount * (coupon.discount / 100) * 100) / 100;
          amount = Math.max(0, amount - discount);
          // Increment usage
          await prisma.coupon.update({
            where: { id: coupon.id },
            data: { usedCount: { increment: 1 } },
          });
        }
      }
    }

    // Find or create customer
    let customer = await prisma.customer.findFirst({
      where: { userId: user.id, email },
    });

    if (!customer) {
      customer = await prisma.customer.create({
        data: {
          userId: user.id,
          name: name || null,
          email,
          phone: phone || null,
          source: "checkout",
        },
      });
    } else if (name && !customer.name) {
      // Update name if missing
      customer = await prisma.customer.update({
        where: { id: customer.id },
        data: { name },
      });
    }

    // Create purchase
    const purchase = await prisma.purchase.create({
      data: {
        userId: user.id,
        customerId: customer.id,
        itemType,
        ...(itemType === "course" && { courseId: itemId }),
        ...(itemType === "meeting" && { meetingId: itemId }),
        ...(itemType === "webinar" && { webinarId: itemId }),
        amount,
        currency,
        status: "completed",
      },
    });

    return NextResponse.json({ purchaseId: purchase.id, success: true, discount });
  } catch (error) {
    console.error("Checkout error:", error);
    return NextResponse.json({ error: "שגיאה בביצוע רכישה" }, { status: 500 });
  }
}
