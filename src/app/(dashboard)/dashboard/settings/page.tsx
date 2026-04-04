"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { Save, Upload, User, Link as LinkIcon, ExternalLink, Crown, Palette, CreditCard, Globe, Mail, Bell, CheckCircle, Shield, Sparkles } from "lucide-react";

export default function SettingsPage() {
  const [user, setUser] = useState<{
    name: string;
    email: string;
    avatarUrl: string | null;
    subdomain: string;
    plan: string;
    trialEndsAt: string | null;
    siteTitle?: string;
    siteDescription?: string;
    brandColor?: string;
    logoUrl?: string;
    stripePublishableKey?: string;
    stripeSecretKey?: string;
    emailOnSignup?: boolean;
    emailOnPurchase?: boolean;
    senderName?: string;
    paymentProvider?: string;
    paymentTestMode?: boolean;
    grow?: { businessId: string; apiKey: string };
    tranzila?: { supplier: string; terminalKey: string };
    cardcom?: { terminalNumber: string; apiName: string };
    maxDevices?: number;
  } | null>(null);
  const [name, setName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [siteTitle, setSiteTitle] = useState("");
  const [siteDescription, setSiteDescription] = useState("");
  const [brandColor, setBrandColor] = useState("#2563eb");
  const [logoUrl, setLogoUrl] = useState("");
  const [stripePublishableKey, setStripePublishableKey] = useState("");
  const [stripeSecretKey, setStripeSecretKey] = useState("");
  // Payment provider state
  const [paymentProvider, setPaymentProvider] = useState("");
  const [paymentTestMode, setPaymentTestMode] = useState(false);
  const [growBusinessId, setGrowBusinessId] = useState("");
  const [growApiKey, setGrowApiKey] = useState("");
  const [tranzilaSupplier, setTranzilaSupplier] = useState("");
  const [tranzilaTerminalKey, setTranzilaTerminalKey] = useState("");
  const [cardcomTerminalNumber, setCardcomTerminalNumber] = useState("");
  const [cardcomApiName, setCardcomApiName] = useState("");
  const [emailOnSignup, setEmailOnSignup] = useState(false);
  const [emailOnPurchase, setEmailOnPurchase] = useState(false);
  const [senderName, setSenderName] = useState("");
  const [maxDevices, setMaxDevices] = useState(3);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [activeSection, setActiveSection] = useState("profile");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/settings").then((r) => r.json()).then((u) => {
      setUser(u);
      setName(u.name || "");
      setAvatarUrl(u.avatarUrl || "");
      setSiteTitle(u.siteTitle || "");
      setSiteDescription(u.siteDescription || "");
      setBrandColor(u.brandColor || "#2563eb");
      setLogoUrl(u.logoUrl || "");
      setStripePublishableKey(u.stripePublishableKey || "");
      setStripeSecretKey(u.stripeSecretKey || "");
      setPaymentProvider(u.paymentProvider || "");
      setPaymentTestMode(u.paymentTestMode ?? false);
      setGrowBusinessId(u.grow?.businessId || "");
      setGrowApiKey(u.grow?.apiKey || "");
      setTranzilaSupplier(u.tranzila?.supplier || "");
      setTranzilaTerminalKey(u.tranzila?.terminalKey || "");
      setCardcomTerminalNumber(u.cardcom?.terminalNumber || "");
      setCardcomApiName(u.cardcom?.apiName || "");
      setEmailOnSignup(u.emailOnSignup ?? false);
      setEmailOnPurchase(u.emailOnPurchase ?? false);
      setSenderName(u.senderName || "");
      setMaxDevices(u.maxDevices ?? 3);
    });
  }, []);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (data.url) setAvatarUrl(data.url);
    setUploading(false);
  }

  async function handleSave() {
    setSaving(true);
    setMessage("");
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        avatarUrl: avatarUrl || null,
        siteTitle,
        siteDescription,
        brandColor,
        logoUrl,
        stripePublishableKey,
        stripeSecretKey,
        paymentProvider,
        paymentTestMode,
        grow: { businessId: growBusinessId, apiKey: growApiKey },
        tranzila: { supplier: tranzilaSupplier, terminalKey: tranzilaTerminalKey },
        cardcom: { terminalNumber: cardcomTerminalNumber, apiName: cardcomApiName },
        emailOnSignup,
        emailOnPurchase,
        senderName,
        maxDevices,
      }),
    });
    if (res.ok) {
      setMessage("נשמר בהצלחה!");
      const updated = await res.json();
      setUser(updated);
    }
    setSaving(false);
    setTimeout(() => setMessage(""), 3000);
  }

  if (!user) {
    return (
      <div className="max-w-2xl animate-pulse space-y-6">
        <div className="h-8 bg-gray-200 rounded w-32" />
        <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-4">
          <div className="h-20 bg-gray-100 rounded-full w-20" />
          <div className="h-10 bg-gray-100 rounded w-full" />
          <div className="h-10 bg-gray-100 rounded w-full" />
        </div>
      </div>
    );
  }

  const sections = [
    { id: "profile", label: "פרופיל", icon: "👤" },
    { id: "site", label: "אתר", icon: "🌐" },
    { id: "payment", label: "תשלומים", icon: "💳" },
    { id: "email", label: "מיילים", icon: "📧" },
    { id: "access", label: "גישה", icon: "🔒" },
    { id: "plan", label: "מנוי", icon: "⭐" },
  ];

  const planInfo = user.plan === "pro"
    ? { label: "Pro", color: "from-violet-500 to-purple-600", features: ["מוצרים ללא הגבלה", "דומיין מותאם", "ללא עמלה"] }
    : user.plan === "business"
    ? { label: "Business", color: "from-amber-500 to-orange-500", features: ["הכל ב-Pro", "API גישה", "תמיכה עדיפות"] }
    : { label: "Trial", color: "from-blue-500 to-blue-600", features: ["עד 3 מוצרים", "סאב-דומיין", "14 ימי נסיון"] };

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">הגדרות</h1>
      <p className="text-sm text-gray-500 mb-6">ניהול הפרופיל, האתר והמנוי שלך</p>

      {message && (
        <div className="bg-emerald-50 text-emerald-700 text-sm px-4 py-3 rounded-xl mb-6 flex items-center gap-2">
          ✓ {message}
        </div>
      )}

      {/* Section tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 mb-6 overflow-x-auto">
        {sections.map((s) => (
          <button
            key={s.id}
            onClick={() => setActiveSection(s.id)}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
              activeSection === s.id
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            <span>{s.icon}</span>
            {s.label}
          </button>
        ))}
      </div>

      {/* Profile Section */}
      {activeSection === "profile" && (
        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-5">פרופיל</h2>

          {/* Avatar */}
          <div className="flex items-center gap-5 mb-6">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center overflow-hidden shadow-lg shadow-blue-500/20">
              {avatarUrl ? (
                <img src={avatarUrl} alt="avatar" className="w-full h-full object-cover" />
              ) : (
                <span className="text-2xl font-bold text-white">{name?.[0]?.toUpperCase() || "U"}</span>
              )}
            </div>
            <div>
              <button onClick={() => fileRef.current?.click()} disabled={uploading}
                className="flex items-center gap-2 px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition-colors">
                <Upload size={14} />
                {uploading ? "מעלה..." : "העלאת תמונה"}
              </button>
              <input ref={fileRef} type="file" accept="image/*" onChange={handleUpload} className="hidden" />
              <p className="text-xs text-gray-400 mt-1.5">JPG, PNG, WebP עד 5MB</p>
            </div>
          </div>

          {/* Name */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1.5">שם</label>
            <input value={name} onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-shadow" />
          </div>

          {/* Email (read only) */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-1.5">אימייל</label>
            <input value={user.email} readOnly
              className="w-full px-4 py-3 border border-gray-100 rounded-xl bg-gray-50 text-gray-500" dir="ltr" />
          </div>

          <button onClick={handleSave} disabled={saving}
            className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-xl font-medium hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 transition-all shadow-sm">
            <Save size={16} />
            {saving ? "שומר..." : "שמור שינויים"}
          </button>
        </div>
      )}

      {/* Site Settings */}
      {activeSection === "site" && (
        <div className="space-y-6">
          {/* AI Site Builder Banner */}
          <Link href="/dashboard/site-builder"
            className="block bg-gradient-to-r from-violet-500 to-purple-600 rounded-2xl p-6 text-white hover:from-violet-600 hover:to-purple-700 transition-all shadow-lg shadow-purple-500/20 group">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                <Sparkles size={28} />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-bold mb-1">✨ בנה את האתר עם AI</h3>
                <p className="text-sm text-purple-100">ספר מה אתה רוצה בשיחה פשוטה — צבעים, כותרות, תמונות, המלצות — והאתר נבנה לבד!</p>
              </div>
              <div className="text-purple-200 group-hover:translate-x-[-4px] transition-transform">
                ←
              </div>
            </div>
          </Link>

          <div className="bg-white rounded-2xl border border-gray-100 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-5">הגדרות אתר</h2>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">שם האתר</label>
              <input value={siteTitle} onChange={(e) => setSiteTitle(e.target.value)} placeholder="השם של האתר שלך"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow" />
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">תיאור (SEO)</label>
              <textarea value={siteDescription} onChange={(e) => setSiteDescription(e.target.value)} rows={3}
                placeholder="תיאור קצר שיופיע בתוצאות החיפוש"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none transition-shadow" />
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">קישור ללוגו</label>
              <input value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} dir="ltr" placeholder="https://example.com/logo.png"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow" />
              {logoUrl && (
                <div className="mt-2 p-2 bg-gray-50 rounded-lg inline-block">
                  <img src={logoUrl} alt="logo preview" className="h-10 object-contain" />
                </div>
              )}
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">צבע ראשי</label>
              <div className="flex items-center gap-3">
                <input type="color" value={brandColor} onChange={(e) => setBrandColor(e.target.value)}
                  className="w-12 h-12 rounded-xl border-2 border-gray-200 cursor-pointer" />
                <input value={brandColor} onChange={(e) => setBrandColor(e.target.value)} dir="ltr"
                  className="px-4 py-3 border border-gray-200 rounded-xl w-32 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500" />
                <div className="flex gap-1">
                  {["#2563eb", "#7c3aed", "#059669", "#ea580c", "#dc2626", "#0891b2"].map((c) => (
                    <button key={c} onClick={() => setBrandColor(c)}
                      className={`w-8 h-8 rounded-lg transition-transform hover:scale-110 ${brandColor === c ? "ring-2 ring-offset-2 ring-blue-500" : ""}`}
                      style={{ backgroundColor: c }} />
                  ))}
                </div>
              </div>
            </div>

            <button onClick={handleSave} disabled={saving}
              className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-xl font-medium hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 transition-all shadow-sm">
              <Save size={16} />
              {saving ? "שומר..." : "שמור שינויים"}
            </button>
          </div>

          {/* Public URL */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">העמוד הציבורי שלך</h2>
            <div className="flex items-center gap-2 p-4 bg-gray-50 rounded-xl">
              <Globe size={16} className="text-gray-400 flex-shrink-0" />
              <span className="text-sm text-gray-600 font-mono" dir="ltr">xsiter.hai.tech/{user.subdomain}</span>
              <a href={`/s/${user.subdomain}`} target="_blank"
                className="mr-auto flex items-center gap-1 text-blue-600 hover:text-blue-700 text-sm font-medium">
                <ExternalLink size={14} />
                פתח
              </a>
            </div>
            <p className="text-xs text-gray-400 mt-2">זה הלינק שאתה שולח ללקוחות. כל המוצרים הפעילים שלך מוצגים שם.</p>
          </div>
        </div>
      )}

      {/* Payment Settings */}
      {activeSection === "payment" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-gray-100 p-6">
            <div className="flex items-center gap-2 mb-5">
              <CreditCard size={20} className="text-blue-600" />
              <h2 className="text-lg font-semibold text-gray-900">הגדרות תשלום</h2>
            </div>

            <div className="bg-blue-50 rounded-xl p-4 mb-6">
              <div className="flex items-start gap-3">
                <Shield size={18} className="text-blue-500 mt-0.5 flex-shrink-0" />
                <p className="text-sm text-blue-700">
                  בחרו את ספק הסליקה שלכם, הזינו את פרטי ההתחברות, והתשלומים ייקלטו אוטומטית.
                </p>
              </div>
            </div>

            {/* Provider selector */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-3">ספק סליקה</label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: "grow", name: "Grow (משולם)", desc: "סליקה ישראלית" },
                  { id: "tranzila", name: "Tranzila", desc: "טרנזילה" },
                  { id: "cardcom", name: "CardCom", desc: "קארדקום" },
                ].map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setPaymentProvider(p.id)}
                    className={`relative p-4 rounded-xl border-2 text-center transition-all ${
                      paymentProvider === p.id
                        ? "border-blue-500 bg-blue-50 shadow-sm"
                        : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                    }`}
                  >
                    {paymentProvider === p.id && (
                      <div className="absolute top-2 left-2">
                        <CheckCircle size={16} className="text-blue-600" />
                      </div>
                    )}
                    <p className="font-semibold text-gray-900 text-sm">{p.name}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{p.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Test mode toggle */}
            <label className="flex items-center justify-between p-4 bg-amber-50 rounded-xl cursor-pointer hover:bg-amber-100 transition-colors mb-6">
              <div>
                <p className="text-sm font-medium text-gray-900">🧪 מצב בדיקות (Sandbox)</p>
                <p className="text-xs text-gray-500">להשתמש ב-sandbox URLs לבדיקה</p>
              </div>
              <div className="relative">
                <input type="checkbox" checked={paymentTestMode} onChange={(e) => setPaymentTestMode(e.target.checked)}
                  className="sr-only peer" />
                <div className={`w-11 h-6 rounded-full transition-colors ${paymentTestMode ? "bg-amber-500" : "bg-gray-300"}`}>
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm transition-all ${paymentTestMode ? "left-1" : "right-1"}`} />
                </div>
              </div>
            </label>

            {/* Grow settings */}
            {paymentProvider === "grow" && (
              <div className="space-y-4 mb-6 p-4 bg-gray-50 rounded-xl">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-gray-900">Grow (משולם)</h3>
                  {growBusinessId && growApiKey && (
                    <span className="text-xs font-medium text-green-700 bg-green-100 px-2.5 py-1 rounded-full">מחובר ✅</span>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Business ID</label>
                  <input value={growBusinessId} onChange={(e) => setGrowBusinessId(e.target.value)} dir="ltr"
                    placeholder="מספר העסק במשולם"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm transition-shadow" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">API Key</label>
                  <input value={growApiKey} onChange={(e) => setGrowApiKey(e.target.value)} dir="ltr"
                    type="password" placeholder="מפתח API"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm transition-shadow" />
                </div>
              </div>
            )}

            {/* Tranzila settings */}
            {paymentProvider === "tranzila" && (
              <div className="space-y-4 mb-6 p-4 bg-gray-50 rounded-xl">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-gray-900">Tranzila</h3>
                  {tranzilaSupplier && tranzilaTerminalKey && (
                    <span className="text-xs font-medium text-green-700 bg-green-100 px-2.5 py-1 rounded-full">מחובר ✅</span>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">שם טרמינל (Supplier)</label>
                  <input value={tranzilaSupplier} onChange={(e) => setTranzilaSupplier(e.target.value)} dir="ltr"
                    placeholder="שם הטרמינל"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm transition-shadow" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Terminal Key (TranzilaPW)</label>
                  <input value={tranzilaTerminalKey} onChange={(e) => setTranzilaTerminalKey(e.target.value)} dir="ltr"
                    type="password" placeholder="מפתח טרמינל"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm transition-shadow" />
                </div>
              </div>
            )}

            {/* CardCom settings */}
            {paymentProvider === "cardcom" && (
              <div className="space-y-4 mb-6 p-4 bg-gray-50 rounded-xl">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-gray-900">CardCom</h3>
                  {cardcomTerminalNumber && cardcomApiName && (
                    <span className="text-xs font-medium text-green-700 bg-green-100 px-2.5 py-1 rounded-full">מחובר ✅</span>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">מספר טרמינל</label>
                  <input value={cardcomTerminalNumber} onChange={(e) => setCardcomTerminalNumber(e.target.value)} dir="ltr"
                    placeholder="Terminal Number"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm transition-shadow" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">API Name (UserName)</label>
                  <input value={cardcomApiName} onChange={(e) => setCardcomApiName(e.target.value)} dir="ltr"
                    placeholder="שם API"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm transition-shadow" />
                </div>
              </div>
            )}

            <button onClick={handleSave} disabled={saving}
              className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-xl font-medium hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 transition-all shadow-sm">
              <Save size={16} />
              {saving ? "שומר..." : "שמור שינויים"}
            </button>
          </div>

          {/* Payment info */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6">
            <h4 className="text-sm font-medium text-gray-700 mb-3">איך זה עובד?</h4>
            <ul className="space-y-2.5 text-sm text-gray-500">
              <li className="flex items-start gap-2">
                <span className="text-emerald-500 mt-0.5">✓</span>
                לקוח לוחץ ״לרכישה״ → מועבר לדף תשלום מאובטח
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-500 mt-0.5">✓</span>
                לאחר תשלום מוצלח, הגישה למוצר ניתנת אוטומטית
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-500 mt-0.5">✓</span>
                התשלומים מגיעים ישירות לחשבון שלך בספק הסליקה
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* Email Settings */}
      {activeSection === "email" && (
        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          <div className="flex items-center gap-2 mb-5">
            <Mail size={20} className="text-blue-600" />
            <h2 className="text-lg font-semibold text-gray-900">הגדרות מיילים</h2>
          </div>

          <div className="space-y-4 mb-6">
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">שם שולח</label>
              <input value={senderName} onChange={(e) => setSenderName(e.target.value)}
                placeholder="למשל: הקורסים של יוסי"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow" />
              <p className="text-xs text-gray-400 mt-1">השם שיופיע כשולח המייל</p>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-gray-700">התראות מייל</h3>

              <label className="flex items-center justify-between p-4 bg-gray-50 rounded-xl cursor-pointer hover:bg-gray-100 transition-colors">
                <div>
                  <p className="text-sm font-medium text-gray-900">שלח מייל בהרשמה חדשה</p>
                  <p className="text-xs text-gray-500">קבל התראה כשמישהו נרשם לקורס</p>
                </div>
                <div className="relative">
                  <input type="checkbox" checked={emailOnSignup} onChange={(e) => setEmailOnSignup(e.target.checked)}
                    className="sr-only peer" />
                  <div className={`w-11 h-6 rounded-full transition-colors ${emailOnSignup ? "bg-blue-600" : "bg-gray-300"}`}>
                    <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm transition-all ${emailOnSignup ? "left-1" : "right-1"}`} />
                  </div>
                </div>
              </label>

              <label className="flex items-center justify-between p-4 bg-gray-50 rounded-xl cursor-pointer hover:bg-gray-100 transition-colors">
                <div>
                  <p className="text-sm font-medium text-gray-900">שלח מייל ברכישה</p>
                  <p className="text-xs text-gray-500">קבל התראה כשמישהו רוכש מוצר</p>
                </div>
                <div className="relative">
                  <input type="checkbox" checked={emailOnPurchase} onChange={(e) => setEmailOnPurchase(e.target.checked)}
                    className="sr-only peer" />
                  <div className={`w-11 h-6 rounded-full transition-colors ${emailOnPurchase ? "bg-blue-600" : "bg-gray-300"}`}>
                    <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm transition-all ${emailOnPurchase ? "left-1" : "right-1"}`} />
                  </div>
                </div>
              </label>
            </div>
          </div>

          <button onClick={handleSave} disabled={saving}
            className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-xl font-medium hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 transition-all shadow-sm">
            <Save size={16} />
            {saving ? "שומר..." : "שמור שינויים"}
          </button>
        </div>
      )}

      {/* Access Section */}
      {activeSection === "access" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-gray-100 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-1">הגדרות גישה</h2>
            <p className="text-sm text-gray-500 mb-5">ניהול הרשאות והגבלות גישה ללקוחות</p>

            <div className="space-y-5">
              {/* Max Devices */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">מגבלת מכשירים ללקוח</label>
                <p className="text-xs text-gray-400 mb-2">כמה מכשירים שונים לקוח יכול להיות מחובר מהם בו-זמנית</p>
                <div className="flex items-center gap-3">
                  {[1, 2, 3, 5, 10].map((n) => (
                    <button
                      key={n}
                      onClick={() => setMaxDevices(n)}
                      className={`w-12 h-12 rounded-xl text-sm font-bold transition-all ${
                        maxDevices === n
                          ? "bg-blue-600 text-white shadow-sm shadow-blue-600/20"
                          : "bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-gray-400 mt-2">
                  {maxDevices === 1 ? "מכשיר אחד בלבד — כל כניסה חדשה תנתק את הקודמת" :
                   `עד ${maxDevices} מכשירים — כניסה ממכשיר נוסף תנתק את הישן ביותר`}
                </p>
              </div>
            </div>
          </div>

          <button onClick={handleSave} disabled={saving}
            className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-xl text-sm font-medium hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 transition-all shadow-sm shadow-blue-600/20">
            <Save size={16} />
            {saving ? "שומר..." : "שמור שינויים"}
          </button>
        </div>
      )}

      {/* Plan Section */}
      {activeSection === "plan" && (
        <div className="space-y-6">
          {/* Current plan */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-5">המנוי שלך</h2>

            <div className="flex items-center justify-between p-5 rounded-2xl bg-gradient-to-r from-gray-50 to-gray-100 border border-gray-200 mb-6">
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${planInfo.color} flex items-center justify-center shadow-lg`}>
                  <Crown size={22} className="text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-lg">{planInfo.label}</h3>
                  {user.trialEndsAt && (
                    <p className="text-xs text-gray-500">
                      עד {new Date(user.trialEndsAt).toLocaleDateString("he-IL")}
                    </p>
                  )}
                </div>
              </div>
              <span className={`px-4 py-1.5 bg-gradient-to-r ${planInfo.color} text-white rounded-full text-sm font-semibold shadow-sm`}>
                {planInfo.label}
              </span>
            </div>

            <div className="mb-6">
              <h4 className="text-sm font-medium text-gray-700 mb-3">מה כולל:</h4>
              <ul className="space-y-2">
                {planInfo.features.map((f, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm text-gray-600">
                    <span className="text-emerald-500">✓</span>
                    {f}
                  </li>
                ))}
              </ul>
            </div>

            {user.plan === "trial" && (
              <button className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-3.5 rounded-xl font-medium hover:from-blue-700 hover:to-indigo-700 transition-all shadow-sm text-base">
                שדרג ל-Pro ✨
              </button>
            )}
          </div>

          {/* Plans comparison */}
          {user.plan === "trial" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white rounded-2xl border-2 border-blue-500 p-6 relative">
                <div className="absolute -top-3 right-4 bg-blue-600 text-white text-xs px-3 py-1 rounded-full font-medium">
                  פופולרי
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-1">Pro</h3>
                <p className="text-3xl font-black text-gray-900 mb-4">₪49<span className="text-sm font-normal text-gray-500">/חודש</span></p>
                <ul className="space-y-2 mb-6">
                  {["מוצרים ללא הגבלה", "דומיין מותאם", "0% עמלה", "אנליטיקס מתקדם"].map((f) => (
                    <li key={f} className="flex items-center gap-2 text-sm text-gray-600">
                      <span className="text-emerald-500">✓</span> {f}
                    </li>
                  ))}
                </ul>
                <button className="w-full bg-blue-600 text-white py-2.5 rounded-xl font-medium hover:bg-blue-700 transition-colors">
                  בחר Pro
                </button>
              </div>
              <div className="bg-white rounded-2xl border border-gray-200 p-6">
                <h3 className="text-xl font-bold text-gray-900 mb-1">Business</h3>
                <p className="text-3xl font-black text-gray-900 mb-4">₪99<span className="text-sm font-normal text-gray-500">/חודש</span></p>
                <ul className="space-y-2 mb-6">
                  {["הכל ב-Pro", "API גישה", "White Label", "תמיכה עדיפות"].map((f) => (
                    <li key={f} className="flex items-center gap-2 text-sm text-gray-600">
                      <span className="text-emerald-500">✓</span> {f}
                    </li>
                  ))}
                </ul>
                <button className="w-full border border-gray-200 text-gray-700 py-2.5 rounded-xl font-medium hover:bg-gray-50 transition-colors">
                  בחר Business
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
