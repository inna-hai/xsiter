import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createStudentToken, registerDeviceSession } from "@/lib/studentAuth";

function getMaxDevices(user: { settings: string }): number {
  try {
    const s = JSON.parse(user.settings || "{}");
    return s.maxDevices ?? 3;
  } catch { return 3; }
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ subdomain: string }> }) {
  try {
    const { subdomain } = await params;
    const { searchParams } = new URL(req.url);
    const token = searchParams.get("token");

    if (!token) {
      return NextResponse.json({ error: "טוקן חסר" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { subdomain }, select: { id: true, settings: true } });
    if (!user) return NextResponse.json({ error: "אתר לא נמצא" }, { status: 404 });

    // Find customer by invite token
    const customer = await prisma.customer.findFirst({
      where: {
        inviteToken: token,
        userId: user.id,
      },
    });

    if (!customer) {
      return NextResponse.json({ error: "הלינק לא תקף" }, { status: 401 });
    }

    // Check expiry
    if (customer.inviteTokenExp && customer.inviteTokenExp < new Date()) {
      return NextResponse.json({ error: "הלינק פג תוקף. בקשו לינק חדש מהמנהל/ת" }, { status: 401 });
    }

    // Device info from User-Agent
    const deviceInfo = req.headers.get("user-agent")?.substring(0, 200) || null;
    const maxDevices = getMaxDevices(user);

    // Register device session (enforces max devices, kicks oldest if exceeded)
    const sessionId = await registerDeviceSession(
      customer.id,
      token + "-" + Date.now(),
      deviceInfo,
      maxDevices
    );

    // Create session token
    const studentToken = createStudentToken(customer, subdomain, sessionId);

    // Redirect to storefront (or specific course) with cookie set
    const forwardedHost = req.headers.get("x-forwarded-host") || req.headers.get("host");
    const forwardedProto = req.headers.get("x-forwarded-proto") || "https";
    const baseUrl = forwardedHost ? `${forwardedProto}://${forwardedHost}` : req.nextUrl.origin;
    const courseId = searchParams.get("course");
    const redirectUrl = courseId
      ? `${baseUrl}/s/${subdomain}/learn/${courseId}`
      : `${baseUrl}/s/${subdomain}/my-courses`;
    const response = NextResponse.redirect(redirectUrl);

    response.cookies.set("student_token", studentToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 30 * 24 * 60 * 60,
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("Invite login error:", error);
    return NextResponse.json({ error: "שגיאה בהתחברות" }, { status: 500 });
  }
}
