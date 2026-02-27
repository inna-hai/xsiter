import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const webinars = await prisma.webinar.findMany({
    where: { userId: user.id },
    include: { _count: { select: { purchases: true } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(webinars);
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const webinar = await prisma.webinar.create({
    data: {
      userId: user.id,
      title: body.title,
      description: body.description || null,
      price: body.price || 0,
      currency: body.currency || "ILS",
      imageUrl: body.imageUrl || null,
      status: body.status || "draft",
      scheduledAt: body.scheduledAt ? new Date(body.scheduledAt) : null,
      durationMinutes: body.durationMinutes || null,
      maxParticipants: body.maxParticipants || null,
      meetingUrl: body.meetingUrl || null,
    },
  });

  return NextResponse.json(webinar, { status: 201 });
}
