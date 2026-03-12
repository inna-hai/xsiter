import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "";

    const where: Record<string, unknown> = { userId: user.id };
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } },
        { phone: { contains: search } },
      ];
    }
    if (status) where.meetingStatus = status;

    const leads = await prisma.lead.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return NextResponse.json(leads);
  } catch (error) {
    console.error("Leads GET error:", error);
    return NextResponse.json({ error: "שגיאה בטעינת לידים" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();

    // At least one contact field required
    if (!body.name && !body.email && !body.phone) {
      return NextResponse.json({ error: "נדרש לפחות שם, אימייל או טלפון" }, { status: 400 });
    }

    const lead = await prisma.lead.create({
      data: {
        userId: user.id,
        name: body.name || null,
        phone: body.phone || null,
        email: body.email || null,
        interest: body.interest || null,
        source: body.source || "website",
        city: body.city || null,
        message: body.message || null,
        notes: body.notes || null,
      },
    });

    return NextResponse.json(lead, { status: 201 });
  } catch (error) {
    console.error("Leads POST error:", error);
    return NextResponse.json({ error: "שגיאה ביצירת ליד" }, { status: 500 });
  }
}
