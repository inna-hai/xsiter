import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import crypto from "crypto";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";

    const where: Record<string, unknown> = { userId: user.id };
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } },
        { phone: { contains: search } },
      ];
    }

    const creator = await prisma.user.findUnique({ where: { id: user.id }, select: { subdomain: true } });
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://xsiter.hai.tech";

    const customers = await prisma.customer.findMany({
      where,
      include: {
        _count: { select: { purchases: true } },
        purchases: {
          select: {
            amount: true,
            course: { select: { title: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    // Augment with totalSpent, courseNames, inviteLink
    const result = customers.map((c) => {
      const totalSpent = c.purchases.reduce((sum, p) => sum + (p.amount || 0), 0);
      const courseNames = [...new Set(
        c.purchases.filter((p) => p.course).map((p) => p.course!.title)
      )];
      const inviteLink = c.inviteToken && creator?.subdomain
        ? `${baseUrl}/api/public/${creator.subdomain}/auth/invite?token=${c.inviteToken}`
        : null;
      return {
        ...c,
        purchases: undefined,
        inviteToken: undefined,
        totalSpent,
        courseNames,
        inviteLink,
      };
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Customers GET error:", error);
    return NextResponse.json({ error: "שגיאה בטעינת לקוחות" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();

    if (!body.name && !body.email && !body.phone) {
      return NextResponse.json({ error: "נדרש לפחות שם, אימייל או טלפון" }, { status: 400 });
    }

    // Generate invite token if email is provided
    let inviteToken: string | null = null;
    if (body.email) {
      inviteToken = crypto.randomBytes(24).toString("hex");
    }

    const creator = await prisma.user.findUnique({ where: { id: user.id }, select: { subdomain: true } });

    const customer = await prisma.customer.create({
      data: {
        userId: user.id,
        name: body.name || null,
        email: body.email || null,
        phone: body.phone || null,
        city: body.city || null,
        source: body.source || "manual",
        notes: body.notes || null,
        inviteToken,
        inviteTokenExp: null, // no expiry
      },
    });

    // Build invite link
    let inviteLink: string | null = null;
    if (inviteToken && creator?.subdomain) {
      const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://xsiter.hai.tech";
      inviteLink = `${baseUrl}/api/public/${creator.subdomain}/auth/invite?token=${inviteToken}`;
    }

    return NextResponse.json({ ...customer, inviteLink }, { status: 201 });
  } catch (error) {
    console.error("Customers POST error:", error);
    return NextResponse.json({ error: "שגיאה ביצירת לקוח" }, { status: 500 });
  }
}
