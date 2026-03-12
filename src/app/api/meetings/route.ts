import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const meetings = await prisma.meeting.findMany({
      where: { userId: user.id },
      include: { _count: { select: { purchases: true } } },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(meetings);
  } catch (error) {
    console.error("Meetings GET error:", error);
    return NextResponse.json({ error: "שגיאה בטעינת פגישות" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();

    if (!body.title || typeof body.title !== "string" || body.title.trim().length === 0) {
      return NextResponse.json({ error: "שם הפגישה הוא שדה חובה" }, { status: 400 });
    }

    if (body.price !== undefined && (typeof body.price !== "number" || body.price < 0)) {
      return NextResponse.json({ error: "מחיר לא תקין" }, { status: 400 });
    }

    const meeting = await prisma.meeting.create({
      data: {
        userId: user.id,
        title: body.title.trim(),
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
  } catch (error) {
    console.error("Meetings POST error:", error);
    return NextResponse.json({ error: "שגיאה ביצירת פגישה" }, { status: 500 });
  }
}
