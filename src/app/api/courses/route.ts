import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const courses = await prisma.course.findMany({
    where: { userId: user.id },
    include: { lessons: { select: { id: true } }, _count: { select: { purchases: true } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(courses);
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const course = await prisma.course.create({
    data: {
      userId: user.id,
      title: body.title,
      description: body.description || null,
      shortDescription: body.shortDescription || null,
      price: body.price || 0,
      currency: body.currency || "ILS",
      imageUrl: body.imageUrl || null,
      status: body.status || "draft",
      startDate: body.startDate ? new Date(body.startDate) : null,
    },
  });

  return NextResponse.json(course, { status: 201 });
}
