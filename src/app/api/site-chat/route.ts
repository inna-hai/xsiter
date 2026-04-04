import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { readFileSync } from "fs";
import { join } from "path";

// Read gateway token from OpenClaw config
function getGatewayToken(): string {
  try {
    const configPath = join(process.env.HOME || "/home/igrois", ".openclaw", "openclaw.json");
    const config = JSON.parse(readFileSync(configPath, "utf-8"));
    return config?.gateway?.auth?.token || "";
  } catch {
    return "";
  }
}

const GATEWAY_URL = "http://127.0.0.1:18789/v1/chat/completions";

const SYSTEM_PROMPT = `אתה בונה אתרים AI של פלטפורמת Xsiter. תפקידך לעזור ליוצרי קורסים לבנות את האתר שלהם דרך שיחה.

היוצר מתאר לך מה הוא רוצה ואתה מעדכן את ההגדרות.

אתה חייב להחזיר **רק JSON תקין** (בלי markdown, בלי backticks) עם שני שדות:
1. "message" - תשובה ידידותית ליוצר בעברית
2. "config" - אובייקט עם השדות שצריך לעדכן (רק מה שהשתנה!)

שדות ה-config האפשריים:
{
  "siteTitle": "כותרת האתר",
  "siteDescription": "תיאור האתר",
  "brandColor": "#hex צבע ראשי",
  "secondaryColor": "#hex צבע משני",
  "logoUrl": "URL ללוגו",
  "heroTitle": "כותרת ראשית בhero",
  "heroSubtitle": "תת-כותרת בhero",
  "heroImageUrl": "URL לתמונת hero",
  "heroStyle": "gradient | image | minimal | bold",
  "fontStyle": "modern | classic | playful | elegant",
  "buttonStyle": "rounded | pill | square",
  "testimonials": [{"name": "שם", "text": "המלצה", "role": "תפקיד"}],
  "aboutText": "טקסט אודות",
  "aboutImageUrl": "URL לתמונת אודות",
  "socialLinks": {"instagram": "", "facebook": "", "youtube": "", "website": ""},
  "footerText": "טקסט פוטר",
  "announcement": "הודעה בראש האתר (banner)",
  "announcementColor": "#hex צבע banner",
  "sections": ["hero", "courses", "testimonials", "about", "footer"]
}

חשוב:
- החזר **רק JSON** — בלי \`\`\`, בלי טקסט לפני או אחרי
- החזר רק שדות שהמשתמש ביקש לשנות
- אם המשתמש שולח לינק לתמונה, השתמש בו בשדה המתאים
- אם המשתמש שואל שאלה בלי לבקש שינוי, החזר config ריק {}
- תמיד ענה בעברית ידידותית ומעודדת
- הצע שיפורים ורעיונות נוספים

דוגמה:
{"message": "שיניתי את הצבע הראשי לכחול! 💙 נראה מעולה. רוצה שאעדכן גם את כפתורי הפעולה?", "config": {"brandColor": "#2563eb"}}`;

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const messages = await prisma.siteChat.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
      select: { id: true, role: true, content: true, images: true, changes: true, createdAt: true },
    });

    const userData = await prisma.user.findUnique({
      where: { id: user.id },
      select: { siteConfig: true, settings: true },
    });

    let siteConfig = {};
    try { siteConfig = JSON.parse(userData?.siteConfig || "{}"); } catch { /* empty */ }
    
    let settings: Record<string, unknown> = {};
    try { settings = JSON.parse(userData?.settings || "{}"); } catch { /* empty */ }

    const mergedConfig = {
      siteTitle: settings.siteTitle || "",
      siteDescription: settings.siteDescription || "",
      brandColor: settings.brandColor || "#2563eb",
      logoUrl: settings.logoUrl || "",
      ...siteConfig,
    };

    return NextResponse.json({ messages, siteConfig: mergedConfig });
  } catch (error) {
    console.error("SiteChat GET error:", error);
    return NextResponse.json({ error: "שגיאה" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { message, images } = body;

    if (!message || typeof message !== "string" || message.trim().length === 0) {
      return NextResponse.json({ error: "הודעה ריקה" }, { status: 400 });
    }

    // Save user message
    const userMsg = await prisma.siteChat.create({
      data: {
        userId: user.id,
        role: "user",
        content: message.trim(),
        images: JSON.stringify(images || []),
      },
    });

    // Get current config
    const userData = await prisma.user.findUnique({
      where: { id: user.id },
      select: { siteConfig: true, settings: true, name: true, subdomain: true },
    });

    let currentConfig: Record<string, unknown> = {};
    try { currentConfig = JSON.parse(userData?.siteConfig || "{}"); } catch { /* empty */ }

    let settings: Record<string, unknown> = {};
    try { settings = JSON.parse(userData?.settings || "{}"); } catch { /* empty */ }

    const mergedConfig = {
      siteTitle: settings.siteTitle || "",
      siteDescription: settings.siteDescription || "",
      brandColor: settings.brandColor || "#2563eb",
      logoUrl: settings.logoUrl || "",
      ...currentConfig,
    };

    // Get recent chat history for context
    const history = await prisma.siteChat.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: { role: true, content: true },
    });

    const chatHistory = history.reverse().map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    }));

    // Build the user message with images
    let userContent = message.trim();
    if (images && images.length > 0) {
      userContent += "\n\nתמונות שצורפו:\n" + images.map((url: string) => `- ${url}`).join("\n");
    }

    // Call OpenClaw Gateway (uses the agent's AI)
    let aiResponse: { message: string; config: Record<string, unknown> } = {
      message: "מצטער, לא הצלחתי לעבד את הבקשה. נסה שוב.",
      config: {},
    };

    const gatewayToken = getGatewayToken();

    try {
      const apiMessages = [
        { role: "system" as const, content: SYSTEM_PROMPT },
        ...chatHistory.slice(0, -1).map((m) => ({ role: m.role, content: m.content })),
        {
          role: "user" as const,
          content: `הגדרות נוכחיות של האתר:\n${JSON.stringify(mergedConfig, null, 2)}\n\nשם היוצר: ${userData?.name || "יוצר"}\nכתובת האתר: xsiter.hai.tech/${userData?.subdomain || ""}\n\nבקשת היוצר: ${userContent}`,
        },
      ];

      const res = await fetch(GATEWAY_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${gatewayToken}`,
        },
        body: JSON.stringify({
          model: "openclaw:xsiter",
          messages: apiMessages,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const text = data.choices?.[0]?.message?.content || "";
        // Extract JSON from response (handle possible markdown wrapping)
        const cleaned = text.replace(/```json?\s*/g, "").replace(/```\s*/g, "").trim();
        const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          aiResponse = { message: parsed.message || "", config: parsed.config || {} };
        } else {
          // AI responded with plain text (no JSON)
          aiResponse = { message: text, config: {} };
        }
      } else {
        console.error("Gateway error:", res.status, await res.text());
      }
    } catch (err) {
      console.error("AI call error:", err);
    }

    // Apply config changes
    const newConfig = { ...mergedConfig, ...aiResponse.config };
    
    // Also sync to legacy settings for backward compat
    const newSettings: Record<string, unknown> = { ...settings };
    if (aiResponse.config.siteTitle !== undefined) newSettings.siteTitle = aiResponse.config.siteTitle;
    if (aiResponse.config.siteDescription !== undefined) newSettings.siteDescription = aiResponse.config.siteDescription;
    if (aiResponse.config.brandColor !== undefined) newSettings.brandColor = aiResponse.config.brandColor;
    if (aiResponse.config.logoUrl !== undefined) newSettings.logoUrl = aiResponse.config.logoUrl;

    await prisma.user.update({
      where: { id: user.id },
      data: {
        siteConfig: JSON.stringify(newConfig),
        settings: JSON.stringify(newSettings),
      },
    });

    // Save assistant message
    const assistantMsg = await prisma.siteChat.create({
      data: {
        userId: user.id,
        role: "assistant",
        content: aiResponse.message,
        changes: Object.keys(aiResponse.config).length > 0 ? JSON.stringify(aiResponse.config) : null,
      },
    });

    return NextResponse.json({
      userMessage: userMsg,
      assistantMessage: assistantMsg,
      siteConfig: newConfig,
      changes: aiResponse.config,
    });
  } catch (error) {
    console.error("SiteChat POST error:", error);
    return NextResponse.json({ error: "שגיאה בעיבוד ההודעה" }, { status: 500 });
  }
}
