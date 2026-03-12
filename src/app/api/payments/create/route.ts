import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { subdomain, itemType, itemId, customerEmail, customerName, customerPhone, couponCode } = body;

    if (!subdomain || !itemType || !itemId || !customerEmail) {
      return NextResponse.json({ error: "חסרים שדות חובה" }, { status: 400 });
    }

    if (!["course", "meeting", "webinar"].includes(itemType)) {
      return NextResponse.json({ error: "סוג מוצר לא תקין" }, { status: 400 });
    }

    // Find the site owner
    const user = await prisma.user.findUnique({ where: { subdomain } });
    if (!user) return NextResponse.json({ error: "אתר לא נמצא" }, { status: 404 });

    // Parse user settings
    let settings: Record<string, unknown> = {};
    try { settings = JSON.parse(user.settings || "{}"); } catch { /* empty */ }

    const provider = settings.paymentProvider as string;
    if (!provider || !["grow", "tranzila", "cardcom"].includes(provider)) {
      return NextResponse.json({ error: "לא הוגדר ספק תשלומים" }, { status: 400 });
    }

    // Get item info
    let amount = 0;
    let currency = "ILS";
    let title = "";

    if (itemType === "course") {
      const course = await prisma.course.findFirst({ where: { id: itemId, userId: user.id } });
      if (!course) return NextResponse.json({ error: "מוצר לא נמצא" }, { status: 404 });
      amount = course.price; currency = course.currency; title = course.title;
    } else if (itemType === "meeting") {
      const meeting = await prisma.meeting.findFirst({ where: { id: itemId, userId: user.id } });
      if (!meeting) return NextResponse.json({ error: "מוצר לא נמצא" }, { status: 404 });
      amount = meeting.price; currency = meeting.currency; title = meeting.title;
    } else if (itemType === "webinar") {
      const webinar = await prisma.webinar.findFirst({ where: { id: itemId, userId: user.id } });
      if (!webinar) return NextResponse.json({ error: "מוצר לא נמצא" }, { status: 404 });
      amount = webinar.price; currency = webinar.currency; title = webinar.title;
    }

    // Apply coupon if provided
    if (couponCode) {
      const coupon = await prisma.coupon.findUnique({
        where: { userId_code: { userId: user.id, code: couponCode.toUpperCase() } },
      });
      if (coupon && coupon.active) {
        const valid = (!coupon.validUntil || new Date(coupon.validUntil) >= new Date()) &&
                      (!coupon.maxUses || coupon.usedCount < coupon.maxUses);
        if (valid) {
          const discount = Math.round(amount * (coupon.discount / 100) * 100) / 100;
          amount = Math.max(0, amount - discount);
        }
      }
    }

    if (amount <= 0) {
      return NextResponse.json({ error: "המוצר חינמי, אין צורך בתשלום" }, { status: 400 });
    }

    // Create Payment record
    const payment = await prisma.payment.create({
      data: {
        userId: user.id,
        provider,
        amount,
        currency,
        status: "pending",
        itemType,
        itemId,
        customerEmail,
        customerName: customerName || null,
        customerPhone: customerPhone || null,
        couponCode: couponCode || null,
      },
    });

    const baseUrl = req.headers.get("origin") || `https://${req.headers.get("host")}`;
    const successUrl = `${baseUrl}/s/${subdomain}/checkout/success?paymentId=${payment.id}`;
    const cancelUrl = `${baseUrl}/s/${subdomain}/checkout/cancel`;
    const siteName = (settings.siteTitle as string) || user.name;

    let paymentUrl = "";

    // ===== GROW (Meshulam) =====
    if (provider === "grow") {
      const growSettings = settings.grow as Record<string, string> | undefined;
      if (!growSettings?.businessId || !growSettings?.apiKey) {
        return NextResponse.json({ error: "הגדרות Grow חסרות" }, { status: 400 });
      }

      const params = new URLSearchParams();
      params.append("pageField[business_id]", growSettings.businessId);
      params.append("pageField[api_key]", growSettings.apiKey);
      params.append("pageField[sum]", amount.toString());
      params.append("pageField[currency]", "1");
      params.append("pageField[description]", `רכישת ${title}`);
      params.append("pageField[pageTitle]", `תשלום - ${siteName}`);
      params.append("pageField[successUrl]", successUrl);
      params.append("pageField[cancelUrl]", cancelUrl);
      params.append("pageField[cField1]", payment.id);
      params.append("pageField[cField2]", customerEmail);
      if (customerName) params.append("pageField[full_name]", customerName);
      if (customerPhone) params.append("pageField[phone]", customerPhone);
      if (customerEmail) params.append("pageField[email]", customerEmail);

      const growRes = await fetch("https://secure.meshulam.co.il/api/light/server/1.0/createPaymentProcess", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: params.toString(),
      });

      const growData = await growRes.json();

      if (growData.status !== 1 && growData.status !== "1") {
        console.error("Grow error:", growData);
        await prisma.payment.update({ where: { id: payment.id }, data: { status: "failed", providerData: JSON.stringify(growData) } });
        return NextResponse.json({ error: "שגיאה ביצירת תשלום" }, { status: 500 });
      }

      paymentUrl = growData.data?.url;
      await prisma.payment.update({ where: { id: payment.id }, data: { providerData: JSON.stringify(growData) } });
    }

    // ===== TRANZILA =====
    else if (provider === "tranzila") {
      const tranzilaSettings = settings.tranzila as Record<string, string> | undefined;
      if (!tranzilaSettings?.supplier || !tranzilaSettings?.terminalKey) {
        return NextResponse.json({ error: "הגדרות Tranzila חסרות" }, { status: 400 });
      }

      const webhookUrl = `${baseUrl}/api/payments/webhook/tranzila`;
      const params = new URLSearchParams({
        sum: amount.toString(),
        currency: "1",
        cred_type: "1",
        pdesc: title,
        contact: customerName || "",
        email: customerEmail,
        phone: customerPhone || "",
        notify_url: webhookUrl,
        success_url_address: successUrl,
        fail_url_address: cancelUrl,
        tranmode: "VK",
        TranzilaTK: tranzilaSettings.terminalKey,
        orderId: payment.id,
      });

      paymentUrl = `https://direct.tranzila.com/${tranzilaSettings.supplier}/iframenew.php?${params.toString()}`;
    }

    // ===== CARDCOM =====
    else if (provider === "cardcom") {
      const cardcomSettings = settings.cardcom as Record<string, string> | undefined;
      if (!cardcomSettings?.terminalNumber || !cardcomSettings?.apiName) {
        return NextResponse.json({ error: "הגדרות CardCom חסרות" }, { status: 400 });
      }

      const webhookUrl = `${baseUrl}/api/payments/webhook/cardcom`;
      const params = new URLSearchParams({
        TerminalNumber: cardcomSettings.terminalNumber,
        UserName: cardcomSettings.apiName,
        APILevel: "10",
        codepage: "65001",
        Operation: "1",
        SumToBill: amount.toString(),
        CoinId: "1",
        Language: "he",
        ProductName: title,
        SuccessRedirectUrl: successUrl,
        ErrorRedirectUrl: cancelUrl,
        IndicatorUrl: webhookUrl,
        ReturnValue: payment.id,
      });

      const cardRes = await fetch("https://secure.cardcom.solutions/Interface/LowProfile.aspx", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: params.toString(),
      });

      const cardText = await cardRes.text();
      const cardParams = new URLSearchParams(cardText);
      const lowProfileCode = cardParams.get("LowProfileCode");
      const responseCode = cardParams.get("ResponseCode");

      if (responseCode !== "0" || !lowProfileCode) {
        console.error("CardCom error:", cardText);
        await prisma.payment.update({ where: { id: payment.id }, data: { status: "failed", providerData: cardText } });
        return NextResponse.json({ error: "שגיאה ביצירת תשלום" }, { status: 500 });
      }

      paymentUrl = `https://secure.cardcom.solutions/External/LowProfileClearing2.aspx?LowProfileCode=${lowProfileCode}`;
      await prisma.payment.update({ where: { id: payment.id }, data: { providerData: JSON.stringify({ lowProfileCode }) } });
    }

    if (!paymentUrl) {
      return NextResponse.json({ error: "שגיאה ביצירת קישור תשלום" }, { status: 500 });
    }

    return NextResponse.json({ paymentUrl, paymentId: payment.id });
  } catch (error) {
    console.error("Payment create error:", error);
    return NextResponse.json({ error: "שגיאה ביצירת תשלום" }, { status: 500 });
  }
}
