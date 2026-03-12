import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

async function completePayment(paymentId: string, providerTransId: string, providerData: string) {
  const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!payment) return;

  // Idempotent — don't process twice
  if (payment.status === "completed") return;

  // Update payment
  await prisma.payment.update({
    where: { id: payment.id },
    data: { status: "completed", providerTransId, providerData },
  });

  // Increment coupon usage if used
  if (payment.couponCode) {
    const coupon = await prisma.coupon.findUnique({
      where: { userId_code: { userId: payment.userId, code: payment.couponCode.toUpperCase() } },
    });
    if (coupon) {
      await prisma.coupon.update({ where: { id: coupon.id }, data: { usedCount: { increment: 1 } } });
    }
  }

  // Find or create customer
  let customer = await prisma.customer.findFirst({
    where: { userId: payment.userId, email: payment.customerEmail },
  });

  if (!customer) {
    customer = await prisma.customer.create({
      data: {
        userId: payment.userId,
        name: payment.customerName || null,
        email: payment.customerEmail || null,
        phone: payment.customerPhone || null,
        source: "payment",
      },
    });
  }

  // Check for existing purchase to prevent duplicates
  const existingPurchase = await prisma.purchase.findFirst({
    where: {
      customerId: customer.id,
      ...(payment.itemType === "course" && { courseId: payment.itemId }),
      ...(payment.itemType === "meeting" && { meetingId: payment.itemId }),
      ...(payment.itemType === "webinar" && { webinarId: payment.itemId }),
      status: "completed",
    },
  });

  if (existingPurchase) return;

  // Create purchase
  await prisma.purchase.create({
    data: {
      userId: payment.userId,
      customerId: customer.id,
      itemType: payment.itemType,
      ...(payment.itemType === "course" && { courseId: payment.itemId }),
      ...(payment.itemType === "meeting" && { meetingId: payment.itemId }),
      ...(payment.itemType === "webinar" && { webinarId: payment.itemId }),
      amount: payment.amount,
      currency: payment.currency,
      paymentId: payment.id,
      status: "completed",
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    
    if (!body) {
      return NextResponse.json({ status: "error" }, { status: 400 });
    }

    // Meshulam webhook payload
    const data = body.data || body;
    const status = body.status || data.status;

    if (String(status) !== "1") {
      console.error("Grow webhook: status not 1", body);
      return NextResponse.json({ status: "ok" });
    }

    const processId = data.processId || data.processID;
    const processToken = data.processToken;
    const asmachta = data.asmachta;
    const paymentId = data.cField1 || data.customFields?.cField1;

    if (!paymentId) {
      console.error("Grow webhook: no paymentId (cField1)", body);
      return NextResponse.json({ status: "ok" });
    }

    await completePayment(
      paymentId,
      asmachta || processId || "",
      JSON.stringify(body)
    );

    return NextResponse.json({ status: "ok" });
  } catch (error) {
    console.error("Grow webhook error:", error);
    return NextResponse.json({ status: "error" }, { status: 500 });
  }
}
