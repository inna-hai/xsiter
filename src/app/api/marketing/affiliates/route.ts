import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

function generateCode(): string {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const affiliates = await prisma.affiliate.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(affiliates);
  } catch (error) {
    console.error("Affiliates GET error:", error);
    return NextResponse.json({ error: "שגיאה בטעינת שותפים" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    if (!body.name || !body.email) {
      return NextResponse.json({ error: "נדרש שם ואימייל" }, { status: 400 });
    }

    const affiliate = await prisma.affiliate.create({
      data: {
        userId: user.id,
        name: body.name,
        email: body.email,
        code: generateCode(),
        commissionRate: body.commissionRate ?? 20,
      },
    });

    return NextResponse.json(affiliate, { status: 201 });
  } catch (error) {
    console.error("Affiliates POST error:", error);
    return NextResponse.json({ error: "שגיאה ביצירת שותף" }, { status: 500 });
  }
}
