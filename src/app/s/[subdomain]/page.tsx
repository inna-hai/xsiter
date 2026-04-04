"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { BookOpen, Users, Video, Clock, Calendar, User, Star, ArrowLeft, Sparkles } from "lucide-react";

interface CreatorData {
  id: string;
  name: string;
  avatarUrl: string | null;
  subdomain: string;
  siteTitle?: string;
  siteDescription?: string;
  brandColor?: string;
  secondaryColor?: string;
  logoUrl?: string;
  heroTitle?: string;
  heroSubtitle?: string;
  heroImageUrl?: string;
  heroStyle?: string;
  fontStyle?: string;
  buttonStyle?: string;
  aboutText?: string;
  aboutImageUrl?: string;
  announcement?: string;
  announcementColor?: string;
  footerText?: string;
  testimonials?: { name: string; text: string; role?: string }[];
  socialLinks?: { instagram?: string; facebook?: string; youtube?: string; website?: string };
  courses: { id: string; title: string; shortDescription: string | null; price: number; currency: string; imageUrl: string | null; _count: { lessons: number } }[];
  meetings: { id: string; title: string; description: string | null; price: number; currency: string; durationMinutes: number; imageUrl: string | null }[];
  webinars: { id: string; title: string; description: string | null; price: number; currency: string; scheduledAt: string | null; durationMinutes: number | null; maxParticipants: number | null; imageUrl: string | null; _count: { purchases: number } }[];
}

export default function CreatorPage() {
  const { subdomain } = useParams();
  const [data, setData] = useState<CreatorData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    fetch(`/api/public/${subdomain}`)
      .then((r) => { if (!r.ok) { setNotFound(true); return null; } return r.json(); })
      .then((d) => d && setData(d))
      .finally(() => setLoading(false));
  }, [subdomain]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[#f8f9fb]">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <span className="text-sm text-gray-400">טוען...</span>
      </div>
    </div>
  );

  if (notFound || !data) return (
    <div className="min-h-screen flex items-center justify-center bg-[#f8f9fb]">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-gray-200 mb-3">404</h1>
        <p className="text-gray-500 text-lg">העמוד לא נמצא</p>
        <p className="text-gray-400 text-sm mt-1">כתובת האתר שגויה או שהאתר אינו פעיל</p>
      </div>
    </div>
  );

  const hasContent = data.courses.length > 0 || data.meetings.length > 0 || data.webinars.length > 0;
  const totalProducts = data.courses.length + data.meetings.length + data.webinars.length;
  const brand = data.brandColor || "#2563eb";
  const secondary = data.secondaryColor || "#4338ca";
  const btnRadius = data.buttonStyle === "pill" ? "rounded-full" : data.buttonStyle === "square" ? "rounded-md" : "rounded-xl";

  const heroBackground = data.heroImageUrl
    ? `linear-gradient(rgba(0,0,0,0.5), rgba(0,0,0,0.6)), url(${data.heroImageUrl}) center/cover`
    : `linear-gradient(135deg, ${brand}, ${secondary})`;

  return (
    <div className="min-h-screen bg-[#f8f9fb]">
      {/* Announcement Banner */}
      {data.announcement && (
        <div className="text-center py-2.5 px-4 text-sm text-white font-medium" style={{ backgroundColor: data.announcementColor || brand }}>
          {data.announcement}
        </div>
      )}

      {/* Hero */}
      <div className="relative overflow-hidden text-white" style={{ background: heroBackground }}>
        {!data.heroImageUrl && (
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBvcGFjaXR5PSIuMDUiPjxjaXJjbGUgY3g9IjMwIiBjeT0iMzAiIHI9IjIiIGZpbGw9IndoaXRlIi8+PC9nPjwvc3ZnPg==')] opacity-40" />
        )}
        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 py-16 sm:py-24 text-center">
          {data.logoUrl ? (
            <img src={data.logoUrl} alt={data.name} className="h-16 sm:h-20 mx-auto mb-5 object-contain" />
          ) : (
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-white/10 backdrop-blur-sm mx-auto mb-5 flex items-center justify-center overflow-hidden ring-4 ring-white/20">
              {data.avatarUrl ? (
                <img src={data.avatarUrl} alt={data.name} className="w-full h-full object-cover" />
              ) : (
                <User size={44} className="text-white/60" />
              )}
            </div>
          )}
          <h1 className="text-4xl sm:text-5xl font-bold mb-3 tracking-tight">{data.heroTitle || data.siteTitle || data.name}</h1>
          <p className="text-white/80 text-lg sm:text-xl max-w-lg mx-auto leading-relaxed">
            {data.heroSubtitle || data.siteDescription || "ברוכים הבאים! כאן תמצאו קורסים, פגישות ותכנים בלעדיים"}
          </p>
          {hasContent && (
            <div className="flex items-center justify-center gap-6 mt-8 text-sm text-white/70">
              {data.courses.length > 0 && (
                <span className="flex items-center gap-1.5"><BookOpen size={15} /> {data.courses.length} קורסים</span>
              )}
              {data.meetings.length > 0 && (
                <span className="flex items-center gap-1.5"><Users size={15} /> {data.meetings.length} פגישות</span>
              )}
              {data.webinars.length > 0 && (
                <span className="flex items-center gap-1.5"><Video size={15} /> {data.webinars.length} וובינרים</span>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        {!hasContent && (
          <div className="bg-white rounded-2xl border border-gray-100 p-16 text-center shadow-sm">
            <Sparkles size={40} className="mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500 text-lg">עדיין אין תכנים פעילים</p>
            <p className="text-gray-400 text-sm mt-1">תכנים חדשים יופיעו כאן בקרוב</p>
          </div>
        )}

        {/* Courses */}
        {data.courses.length > 0 && (
          <section className="mb-14">
            <div className="flex items-center gap-2.5 mb-6">
              <div className="w-9 h-9 rounded-xl bg-blue-100 flex items-center justify-center">
                <BookOpen size={18} className="text-blue-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">קורסים</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {data.courses.map((c) => (
                <Link key={c.id} href={`/s/${subdomain}/course/${c.id}`}
                  className="group bg-white rounded-2xl border border-gray-100 overflow-hidden hover:shadow-xl hover:border-gray-200 transition-all duration-300 hover:-translate-y-0.5">
                  <div className="h-44 bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center overflow-hidden">
                    {c.imageUrl ? (
                      <img src={c.imageUrl} alt={c.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    ) : (
                      <BookOpen size={40} className="text-blue-300" />
                    )}
                  </div>
                  <div className="p-5">
                    <h3 className="font-bold text-gray-900 text-lg mb-1.5 line-clamp-1">{c.title}</h3>
                    {c.shortDescription && (
                      <p className="text-sm text-gray-500 line-clamp-2 mb-4 leading-relaxed">{c.shortDescription}</p>
                    )}
                    <div className="flex items-center justify-between pt-3 border-t border-gray-50">
                      <span className="text-xs text-gray-400 flex items-center gap-1">
                        <BookOpen size={12} /> {c._count.lessons} שיעורים
                      </span>
                      <span className="font-bold text-blue-600 text-lg">
                        {c.price > 0 ? `₪${c.price}` : <span className="text-green-600">חינם</span>}
                      </span>
                    </div>
                    <div className="mt-4">
                      <span className="block w-full text-center py-2.5 rounded-xl text-sm font-semibold bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                        {c.price > 0 ? "לפרטים ורכישה" : "צפייה בקורס"}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Meetings */}
        {data.meetings.length > 0 && (
          <section className="mb-14">
            <div className="flex items-center gap-2.5 mb-6">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center">
                <Users size={18} className="text-emerald-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">פגישות אישיות</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {data.meetings.map((m) => (
                <Link key={m.id} href={`/s/${subdomain}/meeting/${m.id}`}
                  className="group bg-white rounded-2xl border border-gray-100 p-6 hover:shadow-xl hover:border-gray-200 transition-all duration-300 hover:-translate-y-0.5">
                  <div className="flex items-start gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-100 flex items-center justify-center flex-shrink-0">
                      <Users size={24} className="text-emerald-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-gray-900 text-lg mb-1">{m.title}</h3>
                      {m.description && (
                        <p className="text-sm text-gray-500 line-clamp-2 mb-3">{m.description}</p>
                      )}
                      <div className="flex items-center gap-3 text-sm text-gray-400">
                        <span className="flex items-center gap-1"><Clock size={13} /> {m.durationMinutes} דקות</span>
                        <span>•</span>
                        <span>פגישה 1:1</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between mt-5 pt-4 border-t border-gray-50">
                    <span className="font-bold text-emerald-600 text-xl">
                      {m.price > 0 ? `₪${m.price}` : <span className="text-green-600">חינם</span>}
                    </span>
                    <span className="px-5 py-2 rounded-xl text-sm font-semibold bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                      קביעת פגישה
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Webinars */}
        {data.webinars.length > 0 && (
          <section className="mb-14">
            <div className="flex items-center gap-2.5 mb-6">
              <div className="w-9 h-9 rounded-xl bg-purple-100 flex items-center justify-center">
                <Video size={18} className="text-purple-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">וובינרים</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {data.webinars.map((w) => {
                const spotsLeft = w.maxParticipants ? w.maxParticipants - w._count.purchases : null;
                return (
                  <Link key={w.id} href={`/s/${subdomain}/webinar/${w.id}`}
                    className="group bg-white rounded-2xl border border-gray-100 p-6 hover:shadow-xl hover:border-gray-200 transition-all duration-300 hover:-translate-y-0.5">
                    <div className="flex items-start gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-50 to-violet-100 flex items-center justify-center flex-shrink-0">
                        <Video size={24} className="text-purple-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-gray-900 text-lg mb-1">{w.title}</h3>
                        <div className="flex flex-wrap items-center gap-3 text-sm text-gray-400 mt-2">
                          {w.scheduledAt && (
                            <span className="flex items-center gap-1">
                              <Calendar size={13} />
                              {new Date(w.scheduledAt).toLocaleDateString("he-IL", { day: "numeric", month: "short" })}
                            </span>
                          )}
                          {w.durationMinutes && (
                            <span className="flex items-center gap-1"><Clock size={13} /> {w.durationMinutes} דקות</span>
                          )}
                          {spotsLeft !== null && spotsLeft > 0 && spotsLeft <= 10 && (
                            <span className="text-orange-500 font-medium">נשארו {spotsLeft} מקומות!</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between mt-5 pt-4 border-t border-gray-50">
                      <span className="font-bold text-purple-600 text-xl">
                        {w.price > 0 ? `₪${w.price}` : <span className="text-green-600">חינם</span>}
                      </span>
                      <span className="px-5 py-2 rounded-xl text-sm font-semibold bg-purple-50 text-purple-600 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                        הרשמה
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Testimonials */}
        {(() => {
          const testimonials = data.testimonials && data.testimonials.length > 0
            ? data.testimonials
            : hasContent
              ? [
                  { text: "תוכן איכותי ומקצועי! למדתי המון ואני ממליצה בחום", name: "לקוח/ה מרוצה" },
                  { text: "חוויית למידה מעולה, הכל מסודר ונגיש. שווה כל שקל", name: "לקוח/ה מרוצה" },
                  { text: "מדריך/ה מקצועי/ת ומסור/ה, תמיד זמין/ה לענות על שאלות", name: "לקוח/ה מרוצה" },
                ]
              : [];
          if (testimonials.length === 0) return null;
          return (
            <section className="mb-14">
              <div className="flex items-center gap-2.5 mb-6">
                <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center">
                  <Star size={18} className="text-amber-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900">מה אומרים עלינו</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                {testimonials.map((t, i) => (
                  <div key={i} className="bg-white rounded-2xl border border-gray-100 p-6">
                    <div className="flex gap-0.5 mb-3">
                      {[1,2,3,4,5].map(n => <Star key={n} size={14} className="fill-amber-400 text-amber-400" />)}
                    </div>
                    <p className="text-gray-600 text-sm leading-relaxed mb-4">&quot;{t.text}&quot;</p>
                    <p className="text-xs text-gray-400 font-medium">— {t.name}</p>
                    {t.role && <p className="text-[10px] text-gray-300">{t.role}</p>}
                  </div>
                ))}
              </div>
            </section>
          );
        })()}

        {/* About Section */}
        {data.aboutText && (
          <section className="mb-14">
            <div className="bg-white rounded-2xl border border-gray-100 p-8 sm:p-10">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">אודות</h2>
              <div className="flex gap-6 items-start">
                {data.aboutImageUrl && (
                  <img src={data.aboutImageUrl} alt="About" className="w-32 h-32 rounded-2xl object-cover flex-shrink-0 hidden sm:block" />
                )}
                <p className="text-gray-600 leading-relaxed whitespace-pre-line">{data.aboutText}</p>
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Footer */}
      <footer className="border-t border-gray-100 py-8 text-center">
        <p className="text-sm text-gray-400">{data.footerText || `© ${new Date().getFullYear()} ${data.name} · נבנה עם Xsiter ✨`}</p>
        {data.socialLinks && Object.values(data.socialLinks).some(Boolean) && (
          <div className="flex justify-center gap-4 mt-3">
            {data.socialLinks.instagram && <a href={data.socialLinks.instagram} target="_blank" rel="noopener noreferrer" className="text-sm text-gray-400 hover:text-gray-600">Instagram</a>}
            {data.socialLinks.facebook && <a href={data.socialLinks.facebook} target="_blank" rel="noopener noreferrer" className="text-sm text-gray-400 hover:text-gray-600">Facebook</a>}
            {data.socialLinks.youtube && <a href={data.socialLinks.youtube} target="_blank" rel="noopener noreferrer" className="text-sm text-gray-400 hover:text-gray-600">YouTube</a>}
            {data.socialLinks.website && <a href={data.socialLinks.website} target="_blank" rel="noopener noreferrer" className="text-sm text-gray-400 hover:text-gray-600">אתר</a>}
          </div>
        )}
      </footer>
    </div>
  );
}
