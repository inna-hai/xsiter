import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function POST(req: NextRequest, { params }: { params: Promise<{ subdomain: string; courseId: string }> }) {
  const { subdomain, courseId } = await params;
  const { email } = await req.json();

  if (!email) return NextResponse.json({ error: "נדרש אימייל" }, { status: 400 });

  const user = await prisma.user.findUnique({ where: { subdomain }, select: { id: true } });
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const course = await prisma.course.findFirst({
    where: { id: courseId, userId: user.id },
    select: { id: true, title: true, imageUrl: true },
  });
  if (!course) return NextResponse.json({ error: "קורס לא נמצא" }, { status: 404 });

  // Check purchase
  const customer = await prisma.customer.findFirst({ where: { userId: user.id, email } });
  if (!customer) return NextResponse.json({ error: "לא נמצאה רכישה עבור אימייל זה" }, { status: 403 });

  const purchase = await prisma.purchase.findFirst({
    where: { customerId: customer.id, courseId, status: "completed" },
  });
  if (!purchase) return NextResponse.json({ error: "לא נמצאה רכישה עבור אימייל זה" }, { status: 403 });

  // Return full lessons
  const lessons = await prisma.lesson.findMany({
    where: { courseId },
    orderBy: { sortOrder: "asc" },
  });

  return NextResponse.json({ course, lessons });
}
