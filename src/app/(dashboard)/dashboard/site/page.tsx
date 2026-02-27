"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Copy, Check, Eye, Globe, Smartphone, Monitor } from "lucide-react";

export default function SitePage() {
  const [user, setUser] = useState<{ subdomain: string; name: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");

  useEffect(() => {
    fetch("/api/settings").then((r) => r.json()).then(setUser);
  }, []);

  if (!user) return <div className="text-center py-12 text-gray-400">טוען...</div>;

  const siteUrl = `${window.location.origin}/s/${user.subdomain}`;

  function copyLink() {
    navigator.clipboard.writeText(siteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">האתר שלך</h1>
        <div className="flex items-center gap-2">
          <a href={siteUrl} target="_blank" rel="noopener"
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700">
            <ExternalLink size={16} /> פתח באתר
          </a>
        </div>
      </div>

      {/* URL Bar */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4 mb-6">
        <div className="flex items-center gap-3">
          <Globe size={18} className="text-gray-400 flex-shrink-0" />
          <div className="flex-1 px-3 py-2 bg-gray-50 rounded-lg text-sm font-mono text-gray-600 truncate" dir="ltr">
            {siteUrl}
          </div>
          <button onClick={copyLink}
            className="flex items-center gap-1.5 px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 flex-shrink-0">
            {copied ? <><Check size={14} className="text-green-500" /> הועתק!</> : <><Copy size={14} /> העתק לינק</>}
          </button>
        </div>
        <p className="text-xs text-gray-400 mt-2">שתף את הלינק הזה עם לקוחות כדי שיראו את כל המוצרים שלך</p>
      </div>

      {/* Device toggle */}
      <div className="flex items-center gap-2 mb-4">
        <span className="text-sm text-gray-500">תצוגה מקדימה:</span>
        <div className="flex bg-gray-100 rounded-lg p-0.5">
          <button onClick={() => setDevice("desktop")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              device === "desktop" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
            }`}>
            <Monitor size={14} /> דסקטופ
          </button>
          <button onClick={() => setDevice("mobile")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              device === "mobile" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
            }`}>
            <Smartphone size={14} /> מובייל
          </button>
        </div>
      </div>

      {/* Preview */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4 flex justify-center">
        <div className={`border border-gray-200 rounded-xl overflow-hidden shadow-lg transition-all duration-300 ${
          device === "mobile" ? "w-[390px] h-[700px]" : "w-full h-[700px]"
        }`}>
          <iframe
            src={`/s/${user.subdomain}`}
            className="w-full h-full border-0"
            title="תצוגה מקדימה"
          />
        </div>
      </div>

      {/* Tips */}
      <div className="bg-blue-50 rounded-2xl p-6 mt-6">
        <h3 className="font-semibold text-blue-900 mb-3">💡 טיפים לעמוד מוצלח</h3>
        <ul className="space-y-2 text-sm text-blue-800">
          <li>✅ העלה תמונת פרופיל ב<a href="/dashboard/settings" className="underline font-medium">הגדרות</a></li>
          <li>✅ צור לפחות קורס או פגישה אחת ושנה סטטוס ל&quot;פעיל&quot;</li>
          <li>✅ הוסף תיאור ותמונה לכל מוצר</li>
          <li>✅ שתף את הלינק ברשתות החברתיות ובוואטסאפ</li>
        </ul>
      </div>
    </div>
  );
}
