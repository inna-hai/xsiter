import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ subdomain: string }> }) {
  try {
    const { subdomain } = await params;

    const user = await prisma.user.findUnique({
      where: { subdomain },
      select: {
        id: true,
        name: true,
        avatarUrl: true,
        subdomain: true,
        settings: true,
        siteConfig: true,
        courses: {
          where: { status: "published" },
          select: { id: true, title: true, shortDescription: true, price: true, currency: true, imageUrl: true, _count: { select: { lessons: true } } },
          orderBy: { createdAt: "desc" },
        },
        meetings: {
          where: { status: "published" },
          select: { id: true, title: true, description: true, price: true, currency: true, durationMinutes: true, imageUrl: true },
          orderBy: { createdAt: "desc" },
        },
        webinars: {
          where: { status: "published" },
          select: { id: true, title: true, description: true, price: true, currency: true, scheduledAt: true, durationMinutes: true, maxParticipants: true, imageUrl: true, _count: { select: { purchases: true } } },
          orderBy: { scheduledAt: "desc" },
        },
      },
    });

    if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Parse settings to expose paymentProvider (don't expose credentials)
    let settings: Record<string, unknown> = {};
    try { settings = JSON.parse(user.settings || "{}"); } catch { /* empty */ }

    let siteConfig: Record<string, unknown> = {};
    try { siteConfig = JSON.parse(user.siteConfig || "{}"); } catch { /* empty */ }

    const { settings: _rawSettings, siteConfig: _rawSiteConfig, ...rest } = user;
    return NextResponse.json({
      ...rest,
      paymentProvider: settings.paymentProvider || null,
      siteTitle: siteConfig.siteTitle || settings.siteTitle || "",
      siteDescription: siteConfig.siteDescription || settings.siteDescription || "",
      brandColor: siteConfig.brandColor || settings.brandColor || "#2563eb",
      logoUrl: siteConfig.logoUrl || settings.logoUrl || "",
      heroTitle: siteConfig.heroTitle || "",
      heroSubtitle: siteConfig.heroSubtitle || "",
      heroImageUrl: siteConfig.heroImageUrl || "",
      heroStyle: siteConfig.heroStyle || "gradient",
      secondaryColor: siteConfig.secondaryColor || "",
      fontStyle: siteConfig.fontStyle || "modern",
      buttonStyle: siteConfig.buttonStyle || "rounded",
      aboutText: siteConfig.aboutText || "",
      aboutImageUrl: siteConfig.aboutImageUrl || "",
      announcement: siteConfig.announcement || "",
      announcementColor: siteConfig.announcementColor || "",
      footerText: siteConfig.footerText || "",
      testimonials: siteConfig.testimonials || [],
      socialLinks: siteConfig.socialLinks || {},
    });
  } catch (error) {
    console.error("Public site error:", error);
    return NextResponse.json({ error: "שגיאה בטעינת האתר" }, { status: 500 });
  }
}
