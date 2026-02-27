"use client";

import { useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ShieldCheck, CheckCircle } from "lucide-react";

export default function CheckoutPage() {
  const { subdomain } = useParams();
  const searchParams = useSearchParams();
  const itemType = searchParams.get("type") || "";
  const itemId = searchParams.get("id") || "";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subdomain, itemType, itemId, name, email, phone }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSuccess(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "שגיאה");
    } finally {
      setLoading(false);
    }
  }

  const typeLabel = { course: "קורס", meeting: "פגישה", webinar: "וובינר" }[itemType] || "מוצר";

  if (success) {
    return (
      <div className="min-h-screen bg-[#f8f9fb] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl border border-gray-100 p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-green-100 mx-auto mb-4 flex items-center justify-center">
            <CheckCircle size={32} className="text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">ההרשמה בוצעה בהצלחה! 🎉</h1>
          <p className="text-gray-500 mb-6">תודה {name}! שלחנו אליך אישור למייל {email}</p>

          {itemType === "course" && (
            <Link href={`/s/${subdomain}/learn/${itemId}`}
              className="block w-full bg-blue-600 text-white text-center py-3 rounded-xl font-semibold hover:bg-blue-700 transition-colors mb-3">
              התחל ללמוד
            </Link>
          )}

          <Link href={`/s/${subdomain}`}
            className="block w-full text-center py-3 rounded-xl font-medium text-gray-600 border border-gray-200 hover:bg-gray-50">
            חזרה לעמוד הראשי
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f9fb] flex items-center justify-center p-6">
      <div className="max-w-md w-full">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900">הרשמה ל{typeLabel}</h1>
          <p className="text-gray-500 text-sm mt-1">מלאו את הפרטים להשלמת ההרשמה</p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          {error && (
            <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-lg mb-4">{error}</div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">שם מלא *</label>
              <input value={name} onChange={(e) => setName(e.target.value)} required
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-base"
                placeholder="השם שלך" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">אימייל *</label>
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required dir="ltr"
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-base"
                placeholder="email@example.com" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">טלפון</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" dir="ltr"
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-base"
                placeholder="050-0000000" />
            </div>

            <button type="submit" disabled={loading}
              className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50">
              {loading ? "מעבד..." : "השלם הרשמה"}
            </button>
          </form>

          <div className="flex items-center gap-2 justify-center mt-4 text-xs text-gray-400">
            <ShieldCheck size={14} /> הפרטים שלך מאובטחים
          </div>
        </div>
      </div>
    </div>
  );
}
