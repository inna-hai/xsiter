import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

async function completePayment(paymentId: string, providerTransId: string, providerData: string) {
  const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!payment) return;
  if (payment.status === "completed") return;

  await prisma.payment.update({
    where: { id: payment.id },
    data: { status: "completed", providerTransId, providerData },
  });

  if (payment.couponCode) {
    const coupon = await prisma.coupon.findUnique({
      where: { userId_code: { userId: payment.userId, code: payment.couponCode.toUpperCase() } },
    });
    if (coupon) {
      await prisma.coupon.update({ where: { id: coupon.id }, data: { usedCount: { increment: 1 } } });
    }
  }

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
    // Tranzila sends form-encoded data
    const text = await req.text();
    const params = new URLSearchParams(text);
    
    const response = params.get("Response") || params.get("response");
    const confirmationCode = params.get("ConfirmationCode") || params.get("confirmationcode") || "";
    const orderId = params.get("orderId") || params.get("orderid") || "";

    if (!orderId) {
      console.error("Tranzila webhook: no orderId", text);
      return new NextResponse("OK", { status: 200 });
    }

    if (response === "000") {
      await completePayment(orderId, confirmationCode, text);
    } else {
      // Payment failed
      await prisma.payment.update({
        where: { id: orderId },
        data: { status: "failed", providerData: text },
      }).catch(() => {});
    }

    return new NextResponse("OK", { status: 200 });
  } catch (error) {
    console.error("Tranzila webhook error:", error);
    return new NextResponse("OK", { status: 200 });
  }
}
