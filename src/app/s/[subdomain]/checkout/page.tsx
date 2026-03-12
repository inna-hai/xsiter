"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ShieldCheck, CheckCircle, CreditCard, ArrowRight, Lock, BookOpen, Users, Video, Tag, ChevronDown, User } from "lucide-react";

interface ItemInfo {
  title: string;
  price: number;
  currency: string;
  type: string;
}

interface SiteInfo {
  paymentProvider?: string;
}

interface StudentInfo {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
}

export default function CheckoutPage() {
  const { subdomain } = useParams();
  const searchParams = useSearchParams();
  const itemType = searchParams.get("type") || "";
  const itemId = searchParams.get("id") || "";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [itemInfo, setItemInfo] = useState<ItemInfo | null>(null);
  const [loadingItem, setLoadingItem] = useState(true);
  const [siteInfo, setSiteInfo] = useState<SiteInfo | null>(null);
  const [student, setStudent] = useState<StudentInfo | null>(null);

  // Coupon state
  const [showCoupon, setShowCoupon] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponApplied, setCouponApplied] = useState(false);
  const [couponError, setCouponError] = useState("");
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  // Check student auth + fetch item info
  useEffect(() => {
    if (!subdomain) return;

    // Check student auth
    fetch(`/api/public/${subdomain}/auth/me`)
      .then((r) => r.ok ? r.json() : null)
      .then((d) => {
        if (d && d.id) {
          setStudent(d);
          setName(d.name || "");
          setEmail(d.email || "");
          setPhone(d.phone || "");
        }
      })
      .catch(() => {});

    if (!itemType || !itemId) { setLoadingItem(false); return; }
    
    const endpoint = `/api/public/${subdomain}/${itemType}/${itemId}`;
    fetch(endpoint)
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data) {
          setItemInfo({ title: data.title, price: data.price, currency: data.currency, type: itemType });
        }
      })
      .catch(() => {})
      .finally(() => setLoadingItem(false));

    // Fetch site info to check payment provider
    fetch(`/api/public/${subdomain}`)
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data) setSiteInfo({ paymentProvider: data.paymentProvider });
      })
      .catch(() => {});
  }, [subdomain, itemType, itemId]);

  async function validateCoupon() {
    if (!couponCode.trim()) return;
    setValidatingCoupon(true);
    setCouponError("");

    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subdomain, code: couponCode }),
      });
      const data = await res.json();

      if (!res.ok) {
        setCouponError(data.error || "קופון לא תקין");
        setCouponApplied(false);
        setCouponDiscount(0);
      } else {
        setCouponDiscount(data.discount);
        setCouponApplied(true);
        setCouponError("");
      }
    } catch {
      setCouponError("שגיאה בבדיקת הקופון");
    } finally {
      setValidatingCoupon(false);
    }
  }

  function removeCoupon() {
    setCouponCode("");
    setCouponDiscount(0);
    setCouponApplied(false);
    setCouponError("");
  }

  const originalPrice = itemInfo?.price || 0;
  const discountAmount = couponApplied ? Math.round(originalPrice * (couponDiscount / 100) * 100) / 100 : 0;
  const finalPrice = Math.max(0, originalPrice - discountAmount);

  const hasPaymentProvider = !!siteInfo?.paymentProvider;
  const isPaid = finalPrice > 0 && hasPaymentProvider;

  const providerLabel: Record<string, string> = {
    grow: "Grow (משולם)",
    tranzila: "Tranzila",
    cardcom: "CardCom",
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // If paid item with payment provider → create payment and redirect
      if (isPaid) {
        const res = await fetch("/api/payments/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            subdomain,
            itemType,
            itemId,
            customerEmail: email,
            customerName: name,
            customerPhone: phone,
            couponCode: couponApplied ? couponCode : undefined,
          }),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error);

        // Redirect to payment provider
        if (data.paymentUrl) {
          window.location.href = data.paymentUrl;
          return;
        }
      }

      // Free registration or no payment provider — use existing checkout flow
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subdomain,
          itemType,
          itemId,
          name,
          email,
          phone,
          couponCode: couponApplied ? couponCode : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      // Auto-login: set student_token if not already logged in
      if (!student) {
        try {
          await fetch(`/api/public/${subdomain}/auth/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name,
              email,
              phone,
              password: Math.random().toString(36).slice(2, 10) + "Aa1!", // temp password — student can set later
            }),
          });
        } catch { /* silent — auto-login is best effort */ }
      }

      setSuccess(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "שגיאה");
    } finally {
      setLoading(false);
    }
  }

  const typeLabel = { course: "קורס", meeting: "פגישה", webinar: "וובינר" }[itemType] || "מוצר";
  const TypeIcon = { course: BookOpen, meeting: Users, webinar: Video }[itemType] || BookOpen;
  const accentColor = { course: "blue", meeting: "emerald", webinar: "purple" }[itemType] || "blue";

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#f8f9fb] to-green-50/30 flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-md w-full">
          <div className="bg-white rounded-2xl border border-gray-100 p-8 sm:p-10 text-center shadow-sm">
            <div className="w-20 h-20 rounded-full bg-green-100 mx-auto mb-5 flex items-center justify-center">
              <CheckCircle size={40} className="text-green-600" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3">ההרשמה בוצעה בהצלחה! 🎉</h1>
            <p className="text-gray-500 mb-8 leading-relaxed">
              תודה {name}!<br />שלחנו אישור לכתובת <span dir="ltr" className="font-medium text-gray-700">{email}</span>
            </p>

            <div className="space-y-3">
              <Link href={`/s/${subdomain}/my-courses`}
                className="block w-full bg-blue-600 text-white text-center py-3.5 rounded-xl font-semibold hover:bg-blue-700 transition-colors shadow-lg shadow-blue-600/25">
                📚 הקורסים שלי
              </Link>
              {itemType === "course" && (
                <Link href={`/s/${subdomain}/learn/${itemId}`}
                  className="block w-full text-center py-3 rounded-xl font-medium text-blue-600 border border-blue-200 hover:bg-blue-50 transition-colors">
                  🎓 התחל ללמוד
                </Link>
              )}
              <Link href={`/s/${subdomain}`}
                className="block w-full text-center py-3 rounded-xl font-medium text-gray-600 border border-gray-200 hover:bg-gray-50 transition-colors">
                חזרה לעמוד הראשי
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f9fb]">
      {/* Header */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between">
            <Link href={`/s/${subdomain}`} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors">
              <ArrowRight size={14} /> חזרה
            </Link>
            <div className="flex items-center gap-1.5 text-xs text-gray-400">
              <Lock size={12} /> תשלום מאובטח
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="text-center mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            {isPaid ? "השלמת רכישה" : "השלמת הרשמה"}
          </h1>
          <p className="text-gray-500 text-sm mt-2">מלאו את הפרטים להשלמת הרכישה</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Form */}
          <div className="lg:col-span-3 order-2 lg:order-1">
            <div className="bg-white rounded-2xl border border-gray-100 p-6 sm:p-8 shadow-sm">
              {/* Logged-in badge */}
              {student && (
                <div className="flex items-center gap-2 px-4 py-2.5 bg-blue-50 rounded-xl mb-5">
                  <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0">
                    <User size={12} className="text-white" />
                  </div>
                  <span className="text-sm text-blue-700">מחוברים כ-<strong>{student.name || student.email}</strong></span>
                </div>
              )}

              <h2 className="text-lg font-bold text-gray-900 mb-5">פרטים אישיים</h2>

              {!student && (
                <p className="text-sm text-gray-500 mb-4">
                  יש לכם חשבון?{" "}
                  <Link
                    href={`/s/${subdomain}/login?returnUrl=${encodeURIComponent(`/s/${subdomain}/checkout?type=${itemType}&id=${itemId}`)}`}
                    className="text-blue-600 hover:underline font-medium"
                  >
                    התחברו
                  </Link>
                </p>
              )}

              {error && (
                <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl mb-5 flex items-center gap-2">
                  <span className="flex-shrink-0">⚠️</span> {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">שם מלא *</label>
                  <input value={name} onChange={(e) => setName(e.target.value)} required
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-base transition-shadow"
                    placeholder="השם שלך" />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">אימייל *</label>
                  <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required dir="ltr"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-base transition-shadow"
                    placeholder="email@example.com" />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">טלפון {isPaid ? "*" : ""}</label>
                  <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" dir="ltr"
                    required={isPaid}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-base transition-shadow"
                    placeholder="050-0000000" />
                </div>

                {/* Payment info for paid items */}
                {isPaid ? (
                  <div className="border border-blue-100 rounded-xl p-5 bg-blue-50/50">
                    <div className="flex items-center gap-2 mb-2">
                      <CreditCard size={16} className="text-blue-500" />
                      <span className="text-sm font-medium text-blue-700">תשלום מאובטח</span>
                    </div>
                    <p className="text-xs text-blue-600">
                      לאחר לחיצה על ״שלם״ תועברו לדף תשלום מאובטח של {providerLabel[siteInfo?.paymentProvider || ""] || "ספק הסליקה"}
                    </p>
                  </div>
                ) : (
                  <div className="border border-dashed border-gray-200 rounded-xl p-5 bg-gray-50/50">
                    <div className="flex items-center gap-2 mb-2">
                      <CreditCard size={16} className="text-gray-400" />
                      <span className="text-sm font-medium text-gray-600">תשלום</span>
                    </div>
                    <p className="text-xs text-gray-400">
                      {itemInfo && itemInfo.price > 0 && !hasPaymentProvider
                        ? "לא הוגדר ספק סליקה. ההרשמה חינם."
                        : "ללא תשלום — הרשמה חינם"}
                    </p>
                  </div>
                )}

                {/* Terms */}
                <label className="flex items-start gap-3 cursor-pointer">
                  <input type="checkbox" checked={agreeTerms} onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                  <span className="text-sm text-gray-600">
                    אני מאשר/ת את <span className="text-blue-600 hover:underline cursor-pointer">תנאי השימוש</span> ו<span className="text-blue-600 hover:underline cursor-pointer">מדיניות הפרטיות</span>
                  </span>
                </label>

                <button type="submit" disabled={loading || !agreeTerms}
                  className="w-full bg-blue-600 text-white py-3.5 rounded-xl font-semibold hover:bg-blue-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-lg shadow-blue-600/25 text-lg">
                  {loading ? "מעבד..." : isPaid ? `שלם ₪${finalPrice}` : "השלם הרשמה"}
                </button>
              </form>

              <div className="flex items-center gap-2 justify-center mt-5 text-xs text-gray-400">
                <ShieldCheck size={14} />
                <span>
                  {isPaid && siteInfo?.paymentProvider
                    ? `מאובטח על ידי ${providerLabel[siteInfo.paymentProvider] || siteInfo.paymentProvider}`
                    : "הפרטים שלך מוגנים ומאובטחים"}
                </span>
              </div>
            </div>
          </div>

          {/* Order Summary Sidebar */}
          <div className="lg:col-span-2 order-1 lg:order-2">
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm sticky top-6">
              <h2 className="text-lg font-bold text-gray-900 mb-5">סיכום הזמנה</h2>

              {loadingItem ? (
                <div className="animate-pulse space-y-3">
                  <div className="h-4 bg-gray-100 rounded w-3/4" />
                  <div className="h-4 bg-gray-100 rounded w-1/2" />
                </div>
              ) : itemInfo ? (
                <>
                  <div className="flex items-start gap-3 p-4 rounded-xl bg-gray-50 mb-5">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                      accentColor === "emerald" ? "bg-emerald-100" : accentColor === "purple" ? "bg-purple-100" : "bg-blue-100"
                    }`}>
                      <TypeIcon size={18} className={
                        accentColor === "emerald" ? "text-emerald-600" : accentColor === "purple" ? "text-purple-600" : "text-blue-600"
                      } />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-400 mb-0.5">{typeLabel}</p>
                      <p className="font-semibold text-gray-900 text-sm">{itemInfo.title}</p>
                    </div>
                  </div>

                  {/* Coupon section */}
                  <div className="mb-4">
                    {!showCoupon && !couponApplied ? (
                      <button
                        onClick={() => setShowCoupon(true)}
                        className="flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-700 transition-colors"
                      >
                        <Tag size={14} />
                        יש לך קופון?
                        <ChevronDown size={14} />
                      </button>
                    ) : couponApplied ? (
                      <div className="flex items-center justify-between p-3 bg-green-50 rounded-xl">
                        <div className="flex items-center gap-2">
                          <Tag size={14} className="text-green-600" />
                          <span className="text-sm font-medium text-green-700">קופון {couponCode.toUpperCase()} — {couponDiscount}% הנחה</span>
                        </div>
                        <button onClick={removeCoupon} className="text-xs text-red-500 hover:text-red-700">הסר</button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex gap-2">
                          <input
                            value={couponCode}
                            onChange={(e) => setCouponCode(e.target.value)}
                            placeholder="קוד קופון"
                            dir="ltr"
                            className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                          <button
                            onClick={validateCoupon}
                            disabled={validatingCoupon || !couponCode.trim()}
                            className="px-4 py-2 bg-gray-900 text-white rounded-lg text-sm font-medium hover:bg-gray-800 disabled:opacity-50 transition-colors"
                          >
                            {validatingCoupon ? "..." : "החל"}
                          </button>
                        </div>
                        {couponError && <p className="text-xs text-red-500">{couponError}</p>}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 pb-4 border-b border-gray-100 mb-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">{typeLabel}</span>
                      <span className="text-gray-700">{originalPrice > 0 ? `₪${originalPrice}` : "חינם"}</span>
                    </div>
                    {couponApplied && discountAmount > 0 && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-green-600">הנחה ({couponDiscount}%)</span>
                        <span className="text-green-600">-₪{discountAmount}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="font-bold text-gray-900">סה״כ</span>
                    <span className="text-2xl font-bold text-gray-900">
                      {finalPrice > 0 ? `₪${finalPrice}` : <span className="text-green-600">חינם</span>}
                    </span>
                  </div>
                </>
              ) : (
                <p className="text-sm text-gray-400">לא ניתן לטעון פרטי מוצר</p>
              )}

              <div className="mt-6 pt-5 border-t border-gray-100 space-y-2.5">
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <CheckCircle size={13} className="text-green-500 flex-shrink-0" />
                  <span>גישה מיידית לאחר {isPaid ? "תשלום" : "הרשמה"}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <CheckCircle size={13} className="text-green-500 flex-shrink-0" />
                  <span>אישור יישלח למייל</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <ShieldCheck size={13} className="text-green-500 flex-shrink-0" />
                  <span>תשלום מאובטח</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
