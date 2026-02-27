import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const meetings = await prisma.meeting.findMany({
    where: { userId: user.id },
    include: { _count: { select: { purchases: true } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(meetings);
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const meeting = await prisma.meeting.create({
    data: {
      userId: user.id,
      title: body.title,
      description: body.description || null,
      price: body.price || 0,
      currency: body.currency || "ILS",
      durationMinutes: body.durationMinutes || 60,
      imageUrl: body.imageUrl || null,
      status: body.status || "draft",
      startDate: body.startDate ? new Date(body.startDate) : null,
      calendarLink: body.calendarLink || null,
    },
  });

  return NextResponse.json(meeting, { status: 201 });
}
