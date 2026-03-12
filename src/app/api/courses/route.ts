import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const courses = await prisma.course.findMany({
      where: { userId: user.id },
      include: { lessons: { select: { id: true } }, _count: { select: { purchases: true } } },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(courses);
  } catch (error) {
    console.error("Courses GET error:", error);
    return NextResponse.json({ error: "שגיאה בטעינת קורסים" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();

    if (!body.title || typeof body.title !== "string" || body.title.trim().length === 0) {
      return NextResponse.json({ error: "שם הקורס הוא שדה חובה" }, { status: 400 });
    }

    if (body.price !== undefined && (typeof body.price !== "number" || body.price < 0)) {
      return NextResponse.json({ error: "מחיר לא תקין" }, { status: 400 });
    }

    const course = await prisma.course.create({
      data: {
        userId: user.id,
        title: body.title.trim(),
        description: body.description || null,
        shortDescription: body.shortDescription || null,
        price: body.price || 0,
        currency: body.currency || "ILS",
        imageUrl: body.imageUrl || null,
        status: body.status || "draft",
        startDate: body.startDate ? new Date(body.startDate) : null,
      },
    });

    return NextResponse.json(course, { status: 201 });
  } catch (error) {
    console.error("Courses POST error:", error);
    return NextResponse.json({ error: "שגיאה ביצירת קורס" }, { status: 500 });
  }
}
