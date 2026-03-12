import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { createStudentToken, registerDeviceSession } from "@/lib/studentAuth";

export async function POST(req: NextRequest, { params }: { params: Promise<{ subdomain: string }> }) {
  try {
    const { subdomain } = await params;
    const { name, email, phone, password } = await req.json();

    if (!name || !email || !password) {
      return NextResponse.json({ error: "נא למלא שם, אימייל וסיסמה" }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json({ error: "הסיסמה חייבת להכיל לפחות 6 תווים" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { subdomain }, select: { id: true, settings: true } });
    if (!user) return NextResponse.json({ error: "אתר לא נמצא" }, { status: 404 });

    const passwordHash = await bcrypt.hash(password, 12);

    // Check if customer with this email already exists for this creator
    let customer = await prisma.customer.findFirst({
      where: { userId: user.id, email },
    });

    if (customer) {
      // Customer exists (e.g., from a previous purchase)
      if (customer.passwordHash) {
        return NextResponse.json({ error: "כבר קיים חשבון עם אימייל זה. נסו להתחבר" }, { status: 409 });
      }
      // Set password on existing customer record
      customer = await prisma.customer.update({
        where: { id: customer.id },
        data: {
          passwordHash,
          name: customer.name || name,
          phone: customer.phone || phone || null,
        },
      });
    } else {
      // Create new customer
      customer = await prisma.customer.create({
        data: {
          userId: user.id,
          name,
          email,
          phone: phone || null,
          passwordHash,
          source: "registration",
        },
      });
    }

    // Register device session
    const deviceInfo = req.headers.get("user-agent")?.substring(0, 200) || null;
    let maxDevices = 3;
    try { maxDevices = JSON.parse(user.settings || "{}").maxDevices ?? 3; } catch {}
    const sessionId = await registerDeviceSession(customer.id, "reg-" + Date.now(), deviceInfo, maxDevices);

    const token = createStudentToken(customer, subdomain, sessionId);

    const response = NextResponse.json({
      success: true,
      student: { id: customer.id, name: customer.name, email: customer.email, avatarUrl: customer.avatarUrl },
    });

    response.cookies.set("student_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 30 * 24 * 60 * 60, // 30 days
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("Student register error:", error);
    return NextResponse.json({ error: "שגיאה בהרשמה" }, { status: 500 });
  }
}
