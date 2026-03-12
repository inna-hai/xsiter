import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const popups = await prisma.popup.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(popups);
  } catch (error) {
    console.error("Popups GET error:", error);
    return NextResponse.json({ error: "שגיאה בטעינת פופאפים" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    if (!body.title) {
      return NextResponse.json({ error: "נדרש כותרת" }, { status: 400 });
    }

    const popup = await prisma.popup.create({
      data: {
        userId: user.id,
        title: body.title,
        description: body.description || null,
        ctaText: body.ctaText || "הירשמו עכשיו",
        trigger: body.trigger || "load",
        targetPage: body.targetPage || "all",
        collectEmail: body.collectEmail ?? true,
        active: body.active ?? true,
      },
    });

    return NextResponse.json(popup, { status: 201 });
  } catch (error) {
    console.error("Popups POST error:", error);
    return NextResponse.json({ error: "שגיאה ביצירת פופאפ" }, { status: 500 });
  }
}
