import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword, createToken, generateSubdomain } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const { email, password, name } = await request.json();

    if (!email || !password || !name) {
      return NextResponse.json({ error: "חסרים שדות חובה" }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "המייל כבר רשום במערכת" }, { status: 400 });
    }

    const passwordHash = await hashPassword(password);
    const subdomain = generateSubdomain(name);
    const trialEndsAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

    const user = await prisma.user.create({
      data: { email, passwordHash, name, subdomain, trialEndsAt },
    });

    const token = createToken(user.id);

    const response = NextResponse.json({
      user: { id: user.id, email: user.email, name: user.name, subdomain: user.subdomain },
    });

    response.cookies.set("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60,
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json({ error: "שגיאה בהרשמה" }, { status: 500 });
  }
}
