import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ subdomain: string; id: string }> }) {
  try {
    const { subdomain, id } = await params;

    const user = await prisma.user.findUnique({ where: { subdomain }, select: { id: true, name: true, avatarUrl: true, subdomain: true } });
    if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const webinar = await prisma.webinar.findFirst({
      where: { id, userId: user.id, status: "published" },
      include: { _count: { select: { purchases: true } } },
    });

    if (!webinar) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ ...webinar, creator: user });
  } catch (error) {
    console.error("Public webinar error:", error);
    return NextResponse.json({ error: "שגיאה בטעינת וובינר" }, { status: 500 });
  }
}
