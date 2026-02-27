import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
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

  const customers = await prisma.customer.findMany({
    where,
    include: { _count: { select: { purchases: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return NextResponse.json(customers);
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const customer = await prisma.customer.create({
    data: {
      userId: user.id,
      name: body.name || null,
      email: body.email || null,
      phone: body.phone || null,
      city: body.city || null,
      source: body.source || "website",
      notes: body.notes || null,
    },
  });

  return NextResponse.json(customer, { status: 201 });
}
