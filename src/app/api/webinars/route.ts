import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const webinars = await prisma.webinar.findMany({
      where: { userId: user.id },
      include: { _count: { select: { purchases: true } } },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(webinars);
  } catch (error) {
    console.error("Webinars GET error:", error);
    return NextResponse.json({ error: "שגיאה בטעינת וובינרים" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();

    if (!body.title || typeof body.title !== "string" || body.title.trim().length === 0) {
      return NextResponse.json({ error: "שם הוובינר הוא שדה חובה" }, { status: 400 });
    }

    if (body.price !== undefined && (typeof body.price !== "number" || body.price < 0)) {
      return NextResponse.json({ error: "מחיר לא תקין" }, { status: 400 });
    }

    const webinar = await prisma.webinar.create({
      data: {
        userId: user.id,
        title: body.title.trim(),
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
  } catch (error) {
    console.error("Webinars POST error:", error);
    return NextResponse.json({ error: "שגיאה ביצירת וובינר" }, { status: 500 });
  }
}
