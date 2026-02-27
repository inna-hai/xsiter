import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ subdomain: string }> }) {
  const { subdomain } = await params;

  const user = await prisma.user.findUnique({
    where: { subdomain },
    select: {
      id: true,
      name: true,
      avatarUrl: true,
      subdomain: true,
      courses: {
        where: { status: "published" },
        select: { id: true, title: true, shortDescription: true, price: true, currency: true, imageUrl: true, _count: { select: { lessons: true } } },
        orderBy: { createdAt: "desc" },
      },
      meetings: {
        where: { status: "published" },
        select: { id: true, title: true, description: true, price: true, currency: true, durationMinutes: true, imageUrl: true },
        orderBy: { createdAt: "desc" },
      },
      webinars: {
        where: { status: "published" },
        select: { id: true, title: true, description: true, price: true, currency: true, scheduledAt: true, durationMinutes: true, maxParticipants: true, imageUrl: true, _count: { select: { purchases: true } } },
        orderBy: { scheduledAt: "desc" },
      },
    },
  });

  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(user);
}
