import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getStudentFromRequest } from "@/lib/studentAuth";

export async function POST(req: NextRequest, { params }: { params: Promise<{ subdomain: string; courseId: string }> }) {
  try {
    const { subdomain, courseId } = await params;

    const user = await prisma.user.findUnique({ where: { subdomain }, select: { id: true } });
    if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const course = await prisma.course.findFirst({
      where: { id: courseId, userId: user.id },
      select: { id: true, title: true, imageUrl: true, price: true },
    });
    if (!course) return NextResponse.json({ error: "קורס לא נמצא" }, { status: 404 });

    // First: check student_token cookie for logged-in student
    const student = await getStudentFromRequest(req, subdomain);
    if (student) {
      // Student is logged in — check if they have a purchase (for paid courses)
      if (course.price > 0) {
        const purchase = await prisma.purchase.findFirst({
          where: { customerId: student.id, courseId, status: "completed" },
        });
        if (!purchase) {
          return NextResponse.json({ error: "יש לרכוש את הקורס לפני הגישה", paid: true, courseId }, { status: 403 });
        }
      }

      const lessons = await prisma.lesson.findMany({
        where: { courseId },
        orderBy: { sortOrder: "asc" },
      });

      return NextResponse.json({ course, lessons, studentName: student.name });
    }

    // Fallback: email-based access
    const body = await req.json().catch(() => ({}));
    const email = body.email;

    if (!email) return NextResponse.json({ error: "נדרש אימייל" }, { status: 400 });

    // Check purchase — only required for paid courses
    if (course.price > 0) {
      const customer = await prisma.customer.findFirst({ where: { userId: user.id, email } });
      if (!customer) {
        return NextResponse.json({ error: "יש לרכוש את הקורס לפני הגישה", paid: true, courseId }, { status: 403 });
      }

      const purchase = await prisma.purchase.findFirst({
        where: { customerId: customer.id, courseId, status: "completed" },
      });
      if (!purchase) {
        return NextResponse.json({ error: "יש לרכוש את הקורס לפני הגישה", paid: true, courseId }, { status: 403 });
      }
    }

    // Return full lessons
    const lessons = await prisma.lesson.findMany({
      where: { courseId },
      orderBy: { sortOrder: "asc" },
    });

    return NextResponse.json({ course, lessons });
  } catch (error) {
    console.error("Learn access error:", error);
    return NextResponse.json({ error: "שגיאה בגישה לקורס" }, { status: 500 });
  }
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ subdomain: string; courseId: string }> }) {
  try {
    const { subdomain, courseId } = await params;
    const lessonId = req.nextUrl.searchParams.get("lesson");

    const user = await prisma.user.findUnique({ where: { subdomain }, select: { id: true } });
    if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const course = await prisma.course.findFirst({
      where: { id: courseId, userId: user.id },
      select: { id: true, title: true, imageUrl: true, price: true },
    });
    if (!course) return NextResponse.json({ error: "קורס לא נמצא" }, { status: 404 });

    // Only return free preview lessons
    const allLessons = await prisma.lesson.findMany({
      where: { courseId },
      orderBy: { sortOrder: "asc" },
      select: { id: true, title: true, sortOrder: true, isFreePreview: true, videoUrl: true, content: true, description: true, durationMinutes: true },
    });

    // Filter: full data for free preview, titles only for locked
    const lessons = allLessons.map(l => l.isFreePreview ? l : { ...l, videoUrl: null, content: null });
    const targetLesson = lessonId ? allLessons.find(l => l.id === lessonId && l.isFreePreview) : allLessons.find(l => l.isFreePreview);

    if (!targetLesson) {
      return NextResponse.json({ error: "שיעור זה דורש רכישה", paid: true, courseId }, { status: 403 });
    }

    return NextResponse.json({ course, lessons, currentLesson: targetLesson, preview: true });
  } catch (error) {
    console.error("Preview access error:", error);
    return NextResponse.json({ error: "שגיאה" }, { status: 500 });
  }
}
