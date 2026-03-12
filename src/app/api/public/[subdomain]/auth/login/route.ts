import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { createStudentToken, registerDeviceSession } from "@/lib/studentAuth";

function getMaxDevices(user: { settings: string }): number {
  try {
    const s = JSON.parse(user.settings || "{}");
    return s.maxDevices ?? 3;
  } catch { return 3; }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ subdomain: string }> }) {
  try {
    const { subdomain } = await params;
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json({ error: "נא למלא אימייל וסיסמה" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { subdomain }, select: { id: true, settings: true } });
    if (!user) return NextResponse.json({ error: "אתר לא נמצא" }, { status: 404 });

    const customer = await prisma.customer.findFirst({
      where: { userId: user.id, email },
    });

    if (!customer || !customer.passwordHash) {
      return NextResponse.json({ error: "אימייל או סיסמה שגויים" }, { status: 401 });
    }

    const isValid = await bcrypt.compare(password, customer.passwordHash);
    if (!isValid) {
      return NextResponse.json({ error: "אימייל או סיסמה שגויים" }, { status: 401 });
    }

    const deviceInfo = req.headers.get("user-agent")?.substring(0, 200) || null;
    const maxDevices = getMaxDevices(user);

    const sessionId = await registerDeviceSession(customer.id, "login-" + Date.now(), deviceInfo, maxDevices);
    const token = createStudentToken(customer, subdomain, sessionId);

    const response = NextResponse.json({
      success: true,
      student: { id: customer.id, name: customer.name, email: customer.email, avatarUrl: customer.avatarUrl },
    });

    response.cookies.set("student_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 30 * 24 * 60 * 60,
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("Student login error:", error);
    return NextResponse.json({ error: "שגיאה בהתחברות" }, { status: 500 });
  }
}
