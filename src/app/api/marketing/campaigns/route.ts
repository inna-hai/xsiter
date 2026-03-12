import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const campaigns = await prisma.emailCampaign.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(campaigns);
  } catch (error) {
    console.error("Campaigns GET error:", error);
    return NextResponse.json({ error: "שגיאה בטעינת קמפיינים" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    if (!body.subject || !body.content) {
      return NextResponse.json({ error: "נדרש נושא ותוכן" }, { status: 400 });
    }

    const campaign = await prisma.emailCampaign.create({
      data: {
        userId: user.id,
        subject: body.subject,
        content: body.content,
        audience: body.audience || "all",
        status: body.scheduledAt ? "scheduled" : "draft",
        scheduledAt: body.scheduledAt ? new Date(body.scheduledAt) : null,
      },
    });

    return NextResponse.json(campaign, { status: 201 });
  } catch (error) {
    console.error("Campaigns POST error:", error);
    return NextResponse.json({ error: "שגיאה ביצירת קמפיין" }, { status: 500 });
  }
}
