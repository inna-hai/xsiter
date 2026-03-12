"use client";

import { useEffect, useState, useRef } from "react";
import { useParams, usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { User, LogOut, BookOpen, ChevronDown } from "lucide-react";

interface CreatorInfo {
  name: string;
  avatarUrl: string | null;
  subdomain: string;
}

interface StudentInfo {
  id: string;
  name: string | null;
  email: string | null;
  avatarUrl: string | null;
}

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const { subdomain } = useParams();
  const pathname = usePathname();
  const router = useRouter();
  const [creator, setCreator] = useState<CreatorInfo | null>(null);
  const [student, setStudent] = useState<StudentInfo | null>(null);
  const [studentLoading, setStudentLoading] = useState(true);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isLearnPage = pathname?.includes("/learn/");

  useEffect(() => {
    if (subdomain) {
      fetch(`/api/public/${subdomain}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => d && setCreator({ name: d.name, avatarUrl: d.avatarUrl, subdomain: d.subdomain }))
        .catch(() => {});

      // Check student auth
      fetch(`/api/public/${subdomain}/auth/me`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d && d.id) setStudent(d);
        })
        .catch(() => {})
        .finally(() => setStudentLoading(false));
    }
  }, [subdomain]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  async function handleLogout() {
    await fetch(`/api/public/${subdomain}/auth/logout`, { method: "POST" });
    setStudent(null);
    setDropdownOpen(false);
    router.refresh();
  }

  // Learn page has its own full layout
  if (isLearnPage) return <div dir="rtl">{children}</div>;

  return (
    <div dir="rtl" className="min-h-screen flex flex-col">
      {/* Nav */}
      <nav className="bg-white/80 backdrop-blur-md border-b border-gray-100 sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link href={`/s/${subdomain}`} className="flex items-center gap-2.5">
            {creator?.avatarUrl ? (
              <img src={creator.avatarUrl} alt={creator.name} className="w-8 h-8 rounded-full object-cover" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
                <User size={14} className="text-white" />
              </div>
            )}
            <span className="font-semibold text-gray-900 text-sm">{creator?.name || ""}</span>
          </Link>

          <div className="flex items-center gap-1">
            <Link href={`/s/${subdomain}`}
              className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-lg transition-colors">
              ראשי
            </Link>

            {/* Student auth buttons */}
            {!studentLoading && (
              <>
                {student ? (
                  <div className="relative" ref={dropdownRef}>
                    <button
                      onClick={() => setDropdownOpen(!dropdownOpen)}
                      className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center overflow-hidden flex-shrink-0">
                        {student.avatarUrl ? (
                          <img src={student.avatarUrl} alt={student.name || ""} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-white text-xs font-bold">
                            {(student.name || student.email || "?").charAt(0).toUpperCase()}
                          </span>
                        )}
                      </div>
                      <span className="text-sm font-medium text-gray-700">{student.name || student.email}</span>
                      <ChevronDown size={14} className={`text-gray-400 transition-transform ${dropdownOpen ? "rotate-180" : ""}`} />
                    </button>

                    {dropdownOpen && (
                      <div className="absolute left-0 sm:left-auto sm:right-0 top-full mt-1 w-48 bg-white rounded-xl border border-gray-100 shadow-xl py-1.5 z-50">
                        <Link
                          href={`/s/${subdomain}/my-courses`}
                          onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                        >
                          <BookOpen size={15} className="text-blue-600" />
                          הקורסים שלי
                        </Link>
                        <div className="border-t border-gray-100 my-1" />
                        <button
                          onClick={handleLogout}
                          className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors w-full"
                        >
                          <LogOut size={15} />
                          התנתקו
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    <Link
                      href={`/s/${subdomain}/login`}
                      className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-lg transition-colors"
                    >
                      התחברו
                    </Link>
                    <Link
                      href={`/s/${subdomain}/register`}
                      className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                    >
                      הירשמו
                    </Link>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="border-t border-gray-100 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              {creator?.avatarUrl ? (
                <img src={creator.avatarUrl} alt={creator.name} className="w-8 h-8 rounded-full object-cover" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
                  <User size={14} className="text-white" />
                </div>
              )}
              <span className="text-sm font-medium text-gray-700">{creator?.name}</span>
            </div>
            <p className="text-xs text-gray-400">
              נבנה עם <span className="font-semibold text-gray-500">Xsiter</span> — הפלטפורמה ליוצרי תוכן
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
