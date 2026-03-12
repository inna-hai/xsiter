import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const course = await prisma.course.findFirst({
      where: { id, userId: user.id },
      include: { lessons: { orderBy: { sortOrder: "asc" } }, _count: { select: { purchases: true } } },
    });

    if (!course) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(course);
  } catch (error) {
    console.error("Course GET error:", error);
    return NextResponse.json({ error: "שגיאה בטעינת קורס" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const existing = await prisma.course.findFirst({ where: { id, userId: user.id } });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const body = await req.json();

    if (body.title !== undefined && (typeof body.title !== "string" || body.title.trim().length === 0)) {
      return NextResponse.json({ error: "שם הקורס לא תקין" }, { status: 400 });
    }

    if (body.price !== undefined && (typeof body.price !== "number" || body.price < 0)) {
      return NextResponse.json({ error: "מחיר לא תקין" }, { status: 400 });
    }

    const course = await prisma.course.update({
      where: { id },
      data: {
        ...(body.title !== undefined && { title: body.title.trim() }),
        ...(body.description !== undefined && { description: body.description }),
        ...(body.shortDescription !== undefined && { shortDescription: body.shortDescription }),
        ...(body.price !== undefined && { price: body.price }),
        ...(body.imageUrl !== undefined && { imageUrl: body.imageUrl }),
        ...(body.status !== undefined && { status: body.status }),
        ...(body.startDate !== undefined && { startDate: body.startDate ? new Date(body.startDate) : null }),
      },
    });

    return NextResponse.json(course);
  } catch (error) {
    console.error("Course PUT error:", error);
    return NextResponse.json({ error: "שגיאה בעדכון קורס" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const existing = await prisma.course.findFirst({ where: { id, userId: user.id } });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const body = await req.json();

    if (!body.status || !["draft", "published"].includes(body.status)) {
      return NextResponse.json({ error: "סטטוס לא תקין (draft / published)" }, { status: 400 });
    }

    const course = await prisma.course.update({
      where: { id },
      data: { status: body.status },
    });

    return NextResponse.json(course);
  } catch (error) {
    console.error("Course PATCH error:", error);
    return NextResponse.json({ error: "שגיאה בעדכון סטטוס" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const existing = await prisma.course.findFirst({ where: { id, userId: user.id } });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    await prisma.course.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Course DELETE error:", error);
    return NextResponse.json({ error: "שגיאה במחיקת קורס" }, { status: 500 });
  }
}
