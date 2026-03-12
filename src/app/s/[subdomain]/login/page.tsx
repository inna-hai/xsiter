"use client";

import { useState, useEffect } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { LogIn, Eye, EyeOff, User } from "lucide-react";

export default function StudentLoginPage() {
  const { subdomain } = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const returnUrl = searchParams.get("returnUrl");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [creatorName, setCreatorName] = useState("");
  const [creatorAvatar, setCreatorAvatar] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/public/${subdomain}`)
      .then((r) => r.ok ? r.json() : null)
      .then((d) => {
        if (d) {
          setCreatorName(d.name);
          setCreatorAvatar(d.avatarUrl);
        }
      })
      .catch(() => {});
  }, [subdomain]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch(`/api/public/${subdomain}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      router.push(returnUrl || `/s/${subdomain}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "שגיאה בהתחברות");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f8f9fb] to-blue-50/30 flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-md w-full">
        {/* Creator branding */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 mx-auto mb-4 flex items-center justify-center overflow-hidden shadow-lg shadow-blue-500/25">
            {creatorAvatar ? (
              <img src={creatorAvatar} alt={creatorName} className="w-full h-full object-cover" />
            ) : (
              <User size={28} className="text-white" />
            )}
          </div>
          {creatorName && <p className="text-sm text-gray-500 mb-1">{creatorName}</p>}
          <h1 className="text-2xl font-bold text-gray-900">התחברות</h1>
          <p className="text-gray-500 text-sm mt-2">היכנסו לחשבון שלכם כדי לגשת לקורסים</p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 p-6 sm:p-8 shadow-sm">
          {error && (
            <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl mb-5 flex items-center gap-2">
              <span className="flex-shrink-0">⚠️</span> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">אימייל</label>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                required
                dir="ltr"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-base transition-shadow"
                placeholder="email@example.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">סיסמה</label>
              <div className="relative">
                <input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  type={showPassword ? "text" : "password"}
                  required
                  dir="ltr"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-base transition-shadow pl-12"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="text-left">
              <button type="button" className="text-sm text-blue-600 hover:text-blue-700 hover:underline">
                שכחתי סיסמה
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-3.5 rounded-xl font-semibold hover:bg-blue-700 disabled:opacity-50 transition-colors shadow-lg shadow-blue-600/25"
            >
              <LogIn size={16} />
              {loading ? "מתחבר..." : "התחברות"}
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-gray-500 mt-6">
          אין לכם חשבון?{" "}
          <Link
            href={`/s/${subdomain}/register${returnUrl ? `?returnUrl=${encodeURIComponent(returnUrl)}` : ""}`}
            className="text-blue-600 hover:underline font-medium"
          >
            הירשמו עכשיו
          </Link>
        </p>
      </div>
    </div>
  );
}
