"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [subdomain, setSubdomain] = useState("");
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!agreedToTerms) {
      setError("יש לאשר את תנאי השימוש");
      return;
    }
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, name, subdomain: subdomain || undefined }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      router.push("/dashboard");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "שגיאה");
    } finally {
      setLoading(false);
    }
  }

  // Generate subdomain suggestion from name
  function handleNameChange(value: string) {
    setName(value);
    if (!subdomain || subdomain === slugify(name)) {
      setSubdomain(slugify(value));
    }
  }

  function slugify(text: string) {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9\u0590-\u05FF]/g, "")
      .replace(/[\u0590-\u05FF]/g, "")
      .slice(0, 20);
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Decorative blurs */}
      <div className="absolute top-20 right-1/4 w-96 h-96 bg-blue-500/15 rounded-full blur-3xl" />
      <div className="absolute bottom-20 left-1/4 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl" />

      <div className="relative w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-block">
            <h1 className="text-4xl font-extrabold text-white tracking-tight">
              XSIT<span className="text-blue-400">ER</span>
            </h1>
          </Link>
          <p className="text-slate-400 mt-2">יצירת חשבון חדש</p>
          <div className="inline-flex items-center gap-2 bg-blue-500/10 text-blue-300 text-sm font-medium px-4 py-1.5 rounded-full mt-3 border border-blue-500/20">
            <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
            14 ימי נסיון חינם
          </div>
        </div>

        {/* Card */}
        <div className="bg-white/[0.07] backdrop-blur-xl rounded-3xl p-8 border border-white/10 shadow-2xl">
          {/* Social login buttons */}

          {/* Divider */}

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-300 text-sm px-4 py-3 rounded-xl">
                {error}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">שם מלא</label>
              <input
                type="text"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                placeholder="השם שלך"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">אימייל</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                placeholder="email@example.com"
                required
                dir="ltr"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">סיסמה</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  placeholder="לפחות 8 תווים"
                  required
                  minLength={8}
                  dir="ltr"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors text-sm"
                >
                  {showPassword ? "🙈" : "👁️"}
                </button>
              </div>
            </div>

            {/* Subdomain picker */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">כתובת האתר שלך</label>
              <div className="flex items-center bg-white/5 border border-white/10 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-blue-500 transition-all" dir="ltr">
                <input
                  type="text"
                  value={subdomain}
                  onChange={(e) => setSubdomain(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                  className="flex-1 px-4 py-3 bg-transparent text-white placeholder-slate-500 focus:outline-none text-left"
                  placeholder="yourname"
                />
                <span className="px-4 py-3 text-slate-400 text-sm bg-white/5 border-r border-white/10 select-none">
                  xsiter.hai.tech/
                </span>
              </div>
              {subdomain && (
                <p className="text-xs text-blue-300 mt-1.5 flex items-center gap-1" dir="ltr">
                  <span className="w-1.5 h-1.5 bg-blue-400 rounded-full" />
                  xsiter.hai.tech/{subdomain}
                </p>
              )}
            </div>

            {/* Terms */}
            <label className="flex items-start gap-3 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={agreedToTerms}
                onChange={(e) => setAgreedToTerms(e.target.checked)}
                className="mt-1 w-4 h-4 rounded border-white/20 bg-white/5 text-blue-600 focus:ring-blue-500 focus:ring-offset-0"
              />
              <span className="text-sm text-slate-400">
                אני מסכים/ה ל
                <a href="#" className="text-blue-400 hover:text-blue-300 mx-1">תנאי השימוש</a>
                ול
                <a href="#" className="text-blue-400 hover:text-blue-300 mx-1">מדיניות הפרטיות</a>
              </span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-500 text-white py-3 rounded-xl font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg hover:shadow-blue-500/25 mt-2"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  נרשם...
                </span>
              ) : (
                "צור חשבון חינם ←"
              )}
            </button>
          </form>
        </div>

        {/* Bottom link */}
        <p className="text-center text-sm text-slate-400 mt-6">
          כבר יש לך חשבון?{" "}
          <Link href="/login" className="text-blue-400 hover:text-blue-300 font-medium transition-colors">
            התחברות
          </Link>
        </p>
      </div>
    </div>
  );
}
