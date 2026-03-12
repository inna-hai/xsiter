import { NextRequest, NextResponse } from "next/server";
import { getStudentFromRequest } from "@/lib/studentAuth";

export async function GET(req: NextRequest, { params }: { params: Promise<{ subdomain: string }> }) {
  try {
    const { subdomain } = await params;
    const student = await getStudentFromRequest(req, subdomain);

    if (!student) {
      return NextResponse.json({ error: "לא מחובר" }, { status: 401 });
    }

    return NextResponse.json({
      id: student.id,
      name: student.name,
      email: student.email,
      phone: student.phone,
      avatarUrl: student.avatarUrl,
    });
  } catch (error) {
    console.error("Student me error:", error);
    return NextResponse.json({ error: "שגיאה" }, { status: 500 });
  }
}
