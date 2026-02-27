"use client";

import { useEffect, useState, useRef } from "react";
import { Save, Upload, User, Link as LinkIcon, ExternalLink } from "lucide-react";

export default function SettingsPage() {
  const [user, setUser] = useState<{ name: string; email: string; avatarUrl: string | null; subdomain: string; plan: string; trialEndsAt: string | null } | null>(null);
  const [name, setName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/settings").then((r) => r.json()).then((u) => {
      setUser(u);
      setName(u.name || "");
      setAvatarUrl(u.avatarUrl || "");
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
      body: JSON.stringify({ name, avatarUrl: avatarUrl || null }),
    });
    if (res.ok) {
      setMessage("נשמר בהצלחה!");
      const updated = await res.json();
      setUser(updated);
    }
    setSaving(false);
    setTimeout(() => setMessage(""), 3000);
  }

  if (!user) return <div className="text-center py-12 text-gray-400">טוען...</div>;

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">הגדרות</h1>

      {message && (
        <div className="bg-green-50 text-green-700 text-sm px-4 py-3 rounded-lg mb-4">{message}</div>
      )}

      <div className="bg-white rounded-2xl border border-gray-100 p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">פרופיל</h2>

        {/* Avatar */}
        <div className="flex items-center gap-4 mb-6">
          <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center overflow-hidden border-2 border-gray-200">
            {avatarUrl ? (
              <img src={avatarUrl} alt="avatar" className="w-full h-full object-cover" />
            ) : (
              <User size={32} className="text-gray-400" />
            )}
          </div>
          <div>
            <button onClick={() => fileRef.current?.click()} disabled={uploading}
              className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50">
              <Upload size={14} />
              {uploading ? "מעלה..." : "העלאת תמונה"}
            </button>
            <input ref={fileRef} type="file" accept="image/*" onChange={handleUpload} className="hidden" />
            <p className="text-xs text-gray-400 mt-1">JPG, PNG, WebP עד 5MB</p>
          </div>
        </div>

        {/* Name */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">שם</label>
          <input value={name} onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>

        {/* Email (read only) */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">אימייל</label>
          <input value={user.email} readOnly
            className="w-full px-4 py-2.5 border border-gray-100 rounded-lg bg-gray-50 text-gray-500" dir="ltr" />
        </div>

        <button onClick={handleSave} disabled={saving}
          className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50">
          <Save size={16} />
          {saving ? "שומר..." : "שמור שינויים"}
        </button>
      </div>

      {/* Public Page */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">העמוד הציבורי שלך</h2>
        <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg">
          <LinkIcon size={16} className="text-gray-400" />
          <span className="text-sm text-gray-600 font-mono" dir="ltr">/s/{user.subdomain}</span>
          <a href={`/s/${user.subdomain}`} target="_blank" className="mr-auto text-blue-600 hover:text-blue-700">
            <ExternalLink size={14} />
          </a>
        </div>
        <p className="text-xs text-gray-400 mt-2">זה הלינק שאתה שולח ללקוחות. כל המוצרים הפעילים שלך מוצגים שם.</p>
      </div>

      {/* Plan */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">מנוי</h2>
        <div className="flex items-center justify-between">
          <div>
            <span className="text-sm font-medium text-gray-700">{user.plan === "trial" ? "תקופת נסיון" : user.plan}</span>
            {user.trialEndsAt && (
              <p className="text-xs text-gray-400 mt-1">
                עד {new Date(user.trialEndsAt).toLocaleDateString("he-IL")}
              </p>
            )}
          </div>
          <span className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-medium">
            {user.plan === "trial" ? "Trial" : user.plan}
          </span>
        </div>
      </div>
    </div>
  );
}
