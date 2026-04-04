import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // Parse settings JSON
    let settings: Record<string, unknown> = {};
    try {
      settings = JSON.parse((user as Record<string, unknown>).settings as string || "{}");
    } catch { /* empty */ }

    return NextResponse.json({
      ...user,
      siteTitle: settings.siteTitle || "",
      siteDescription: settings.siteDescription || "",
      brandColor: settings.brandColor || "#2563eb",
      logoUrl: settings.logoUrl || "",
      stripePublishableKey: settings.stripePublishableKey || "",
      stripeSecretKey: settings.stripeSecretKey || "",
      emailOnSignup: settings.emailOnSignup ?? false,
      emailOnPurchase: settings.emailOnPurchase ?? false,
      senderName: settings.senderName || "",
      maxDevices: settings.maxDevices ?? 3,
      // Payment provider settings
      paymentProvider: settings.paymentProvider || "",
      paymentTestMode: settings.paymentTestMode ?? false,
      grow: settings.grow || { businessId: "", apiKey: "" },
      tranzila: settings.tranzila || { supplier: "", terminalKey: "" },
      cardcom: settings.cardcom || { terminalNumber: "", apiName: "" },
    });
  } catch (error) {
    console.error("Settings GET error:", error);
    return NextResponse.json({ error: "שגיאה בטעינת הגדרות" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();

    if (body.name !== undefined && (typeof body.name !== "string" || body.name.trim().length === 0)) {
      return NextResponse.json({ error: "שם לא תקין" }, { status: 400 });
    }

    // Merge settings
    let existingSettings: Record<string, unknown> = {};
    try {
      existingSettings = JSON.parse((user as Record<string, unknown>).settings as string || "{}");
    } catch { /* empty */ }

    const settingsFields = [
      "siteTitle", "siteDescription", "brandColor", "logoUrl",
      "stripePublishableKey", "stripeSecretKey",
      "emailOnSignup", "emailOnPurchase", "senderName",
      "paymentProvider", "paymentTestMode", "grow", "tranzila", "cardcom",
      "maxDevices",
    ];

    for (const field of settingsFields) {
      if (body[field] !== undefined) {
        existingSettings[field] = body[field];
      }
    }

    // Sync site fields to siteConfig too
    let existingSiteConfig: Record<string, unknown> = {};
    try { existingSiteConfig = JSON.parse((user as Record<string, unknown>).siteConfig as string || "{}"); } catch { /* empty */ }
    
    const siteFields = ["siteTitle", "siteDescription", "brandColor", "logoUrl"];
    for (const field of siteFields) {
      if (body[field] !== undefined) {
        existingSiteConfig[field] = body[field];
      }
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(body.name !== undefined && { name: body.name.trim() }),
        ...(body.avatarUrl !== undefined && { avatarUrl: body.avatarUrl }),
        settings: JSON.stringify(existingSettings),
        siteConfig: JSON.stringify(existingSiteConfig),
      },
      select: {
        id: true, email: true, name: true, avatarUrl: true,
        subdomain: true, plan: true, trialEndsAt: true, settings: true,
      },
    });

    // Parse settings for response
    let parsedSettings: Record<string, unknown> = {};
    try { parsedSettings = JSON.parse(updated.settings || "{}"); } catch { /* empty */ }

    return NextResponse.json({
      ...updated,
      siteTitle: parsedSettings.siteTitle || "",
      siteDescription: parsedSettings.siteDescription || "",
      brandColor: parsedSettings.brandColor || "#2563eb",
      logoUrl: parsedSettings.logoUrl || "",
      stripePublishableKey: parsedSettings.stripePublishableKey || "",
      stripeSecretKey: parsedSettings.stripeSecretKey || "",
      emailOnSignup: parsedSettings.emailOnSignup ?? false,
      emailOnPurchase: parsedSettings.emailOnPurchase ?? false,
      senderName: parsedSettings.senderName || "",
      maxDevices: parsedSettings.maxDevices ?? 3,
      paymentProvider: parsedSettings.paymentProvider || "",
      paymentTestMode: parsedSettings.paymentTestMode ?? false,
      grow: parsedSettings.grow || { businessId: "", apiKey: "" },
      tranzila: parsedSettings.tranzila || { supplier: "", terminalKey: "" },
      cardcom: parsedSettings.cardcom || { terminalNumber: "", apiName: "" },
    });
  } catch (error) {
    console.error("Settings PUT error:", error);
    return NextResponse.json({ error: "שגיאה בעדכון הגדרות" }, { status: 500 });
  }
}
