"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Video, Clock, Calendar, Users, CheckCircle } from "lucide-react";

interface Webinar {
  id: string;
  title: string;
  description: string | null;
  price: number;
  currency: string;
  scheduledAt: string | null;
  durationMinutes: number | null;
  maxParticipants: number | null;
  imageUrl: string | null;
  _count: { purchases: number };
  creator: { name: string; subdomain: string };
}

export default function WebinarPublicPage() {
  const { subdomain, id } = useParams();
  const [webinar, setWebinar] = useState<Webinar | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/public/${subdomain}/webinar/${id}`)
      .then((r) => r.ok ? r.json() : null)
      .then(setWebinar)
      .finally(() => setLoading(false));
  }, [subdomain, id]);

  if (loading) return <div className="min-h-screen flex items-center justify-center text-gray-400">טוען...</div>;
  if (!webinar) return <div className="min-h-screen flex items-center justify-center"><p className="text-gray-500">וובינר לא נמצא</p></div>;

  const spotsLeft = webinar.maxParticipants ? webinar.maxParticipants - webinar._count.purchases : null;

  return (
    <div className="min-h-screen bg-[#f8f9fb]">
      <div className="bg-gradient-to-bl from-purple-600 via-purple-700 to-indigo-800 text-white">
        <div className="max-w-3xl mx-auto px-6 py-12">
          <Link href={`/s/${subdomain}`} className="inline-flex items-center gap-1 text-purple-200 hover:text-white text-sm mb-4">
            <ArrowRight size={14} /> חזרה
          </Link>
          <div className="flex items-center gap-3 mb-3">
            <Video size={28} />
            <h1 className="text-3xl font-bold">{webinar.title}</h1>
          </div>
          <div className="flex items-center gap-4 text-sm text-purple-200 mt-2">
            {webinar.scheduledAt && (
              <span className="flex items-center gap-1">
                <Calendar size={14} />
                {new Date(webinar.scheduledAt).toLocaleDateString("he-IL", { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}
              </span>
            )}
            {webinar.durationMinutes && <span className="flex items-center gap-1"><Clock size={14} /> {webinar.durationMinutes} דקות</span>}
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 -mt-6">
        <div className="bg-white rounded-2xl border border-gray-100 p-8">
          {webinar.description && (
            <p className="text-gray-600 whitespace-pre-line leading-relaxed mb-6">{webinar.description}</p>
          )}

          {spotsLeft !== null && (
            <div className="flex items-center gap-2 mb-4 text-sm">
              <Users size={14} className="text-orange-500" />
              <span className={spotsLeft <= 5 ? "text-orange-600 font-medium" : "text-gray-500"}>
                {spotsLeft > 0 ? `נשארו ${spotsLeft} מקומות` : "אזלו המקומות"}
              </span>
            </div>
          )}

          <div className="border-t border-gray-100 pt-6">
            <div className="flex items-center justify-between mb-4">
              <span className="text-3xl font-bold text-gray-900">
                {webinar.price > 0 ? `₪${webinar.price}` : "חינם"}
              </span>
            </div>

            <Link href={`/s/${subdomain}/checkout?type=webinar&id=${id}`}
              className="block w-full bg-purple-600 text-white text-center py-3 rounded-xl font-semibold hover:bg-purple-700 transition-colors mb-3">
              הרשמה לוובינר
            </Link>

            <div className="text-xs text-gray-400 space-y-1 mt-3">
              <div className="flex items-center gap-2"><CheckCircle size={12} className="text-green-500" /> וובינר חי עם {webinar.creator.name}</div>
              {webinar.durationMinutes && <div className="flex items-center gap-2"><CheckCircle size={12} className="text-green-500" /> {webinar.durationMinutes} דקות</div>}
            </div>
          </div>
        </div>
      </div>

      <footer className="text-center py-8 text-sm text-gray-400 mt-8">נבנה עם <span className="font-semibold">Xsiter</span></footer>
    </div>
  );
}
