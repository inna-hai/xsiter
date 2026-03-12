import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const lead = await prisma.lead.findFirst({ where: { id, userId: user.id } });
    if (!lead) return NextResponse.json({ error: "Not found" }, { status: 404 });

    if (!lead.email && !lead.phone) {
      return NextResponse.json({ error: "ללקוח חייב להיות אימייל או טלפון" }, { status: 400 });
    }

    // Check if customer already exists with same email or phone
    let customer = null;
    if (lead.email) {
      customer = await prisma.customer.findFirst({
        where: { userId: user.id, email: lead.email },
      });
    }
    if (!customer && lead.phone) {
      customer = await prisma.customer.findFirst({
        where: { userId: user.id, phone: lead.phone },
      });
    }

    if (customer) {
      // Update existing customer with any new info from lead
      customer = await prisma.customer.update({
        where: { id: customer.id },
        data: {
          ...(lead.name && !customer.name && { name: lead.name }),
          ...(lead.email && !customer.email && { email: lead.email }),
          ...(lead.phone && !customer.phone && { phone: lead.phone }),
          ...(lead.city && !customer.city && { city: lead.city }),
          notes: [customer.notes, lead.notes].filter(Boolean).join("\n") || null,
        },
      });
    } else {
      // Create new customer from lead data
      customer = await prisma.customer.create({
        data: {
          userId: user.id,
          name: lead.name,
          email: lead.email,
          phone: lead.phone,
          city: lead.city,
          source: lead.source || "lead",
          notes: lead.notes,
        },
      });
    }

    // Delete the lead after conversion
    await prisma.lead.delete({ where: { id } });

    return NextResponse.json({ customer, converted: true }, { status: 201 });
  } catch (error) {
    console.error("Lead convert error:", error);
    return NextResponse.json({ error: "שגיאה בהמרת ליד ללקוח" }, { status: 500 });
  }
}
