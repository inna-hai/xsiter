"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { BookOpen, Users, Video, Clock, Calendar, User } from "lucide-react";

interface CreatorData {
  id: string;
  name: string;
  avatarUrl: string | null;
  subdomain: string;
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

  if (loading) return <div className="min-h-screen flex items-center justify-center text-gray-400">טוען...</div>;
  if (notFound || !data) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-300 mb-2">404</h1>
        <p className="text-gray-500">העמוד לא נמצא</p>
      </div>
    </div>
  );

  const hasContent = data.courses.length > 0 || data.meetings.length > 0 || data.webinars.length > 0;

  return (
    <div className="min-h-screen bg-[#f8f9fb]">
      {/* Hero */}
      <div className="bg-gradient-to-bl from-blue-600 via-blue-700 to-indigo-800 text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 text-center">
          <div className="w-20 h-20 rounded-full bg-white/20 mx-auto mb-4 flex items-center justify-center overflow-hidden">
            {data.avatarUrl ? (
              <img src={data.avatarUrl} alt={data.name} className="w-full h-full object-cover" />
            ) : (
              <User size={36} className="text-white/70" />
            )}
          </div>
          <h1 className="text-3xl font-bold mb-2">{data.name}</h1>
          <p className="text-blue-200">ברוכים הבאים! כאן תמצאו את כל התכנים שלי</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 -mt-8">
        {!hasContent && (
          <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
            <p className="text-gray-500">עדיין אין תכנים פעילים</p>
          </div>
        )}

        {/* Courses */}
        {data.courses.length > 0 && (
          <section className="mb-10">
            <h2 className="flex items-center gap-2 text-xl font-bold text-gray-900 mb-4">
              <BookOpen size={20} className="text-blue-600" /> קורסים
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {data.courses.map((c) => (
                <Link key={c.id} href={`/s/${subdomain}/course/${c.id}`}
                  className="bg-white rounded-2xl border border-gray-100 overflow-hidden hover:shadow-lg transition-shadow">
                  <div className="h-36 bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center">
                    {c.imageUrl ? <img src={c.imageUrl} alt={c.title} className="w-full h-full object-cover" /> : <BookOpen size={36} className="text-blue-300" />}
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold text-gray-900 mb-1">{c.title}</h3>
                    {c.shortDescription && <p className="text-sm text-gray-500 line-clamp-2 mb-3">{c.shortDescription}</p>}
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-400">{c._count.lessons} שיעורים</span>
                      <span className="font-bold text-blue-600">{c.price > 0 ? `₪${c.price}` : "חינם"}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Meetings */}
        {data.meetings.length > 0 && (
          <section className="mb-10">
            <h2 className="flex items-center gap-2 text-xl font-bold text-gray-900 mb-4">
              <Users size={20} className="text-blue-600" /> פגישות 1 על 1
            </h2>
            <div className="space-y-3">
              {data.meetings.map((m) => (
                <Link key={m.id} href={`/s/${subdomain}/meeting/${m.id}`}
                  className="flex items-center gap-4 bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-lg transition-shadow">
                  <div className="w-14 h-14 rounded-xl bg-blue-50 flex items-center justify-center flex-shrink-0">
                    <Users size={24} className="text-blue-600" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900">{m.title}</h3>
                    <div className="flex items-center gap-3 text-sm text-gray-500 mt-1">
                      <span className="flex items-center gap-1"><Clock size={12} /> {m.durationMinutes} דקות</span>
                    </div>
                  </div>
                  <span className="font-bold text-blue-600 text-lg">{m.price > 0 ? `₪${m.price}` : "חינם"}</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Webinars */}
        {data.webinars.length > 0 && (
          <section className="mb-10">
            <h2 className="flex items-center gap-2 text-xl font-bold text-gray-900 mb-4">
              <Video size={20} className="text-blue-600" /> וובינרים
            </h2>
            <div className="space-y-3">
              {data.webinars.map((w) => (
                <Link key={w.id} href={`/s/${subdomain}/webinar/${w.id}`}
                  className="flex items-center gap-4 bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-lg transition-shadow">
                  <div className="w-14 h-14 rounded-xl bg-purple-50 flex items-center justify-center flex-shrink-0">
                    <Video size={24} className="text-purple-600" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900">{w.title}</h3>
                    <div className="flex items-center gap-3 text-sm text-gray-500 mt-1">
                      {w.scheduledAt && <span className="flex items-center gap-1"><Calendar size={12} /> {new Date(w.scheduledAt).toLocaleDateString("he-IL")}</span>}
                      {w.durationMinutes && <span className="flex items-center gap-1"><Clock size={12} /> {w.durationMinutes} דקות</span>}
                    </div>
                  </div>
                  <span className="font-bold text-blue-600 text-lg">{w.price > 0 ? `₪${w.price}` : "חינם"}</span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Footer */}
      <footer className="text-center py-8 text-sm text-gray-400">
        נבנה עם <span className="font-semibold">Xsiter</span>
      </footer>
    </div>
  );
}
