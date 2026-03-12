"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Video, Clock, Calendar, Users, CheckCircle, User, Zap } from "lucide-react";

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
  creator: { name: string; avatarUrl: string | null; subdomain: string };
}

function CountdownTimer({ targetDate }: { targetDate: string }) {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    function update() {
      const diff = new Date(targetDate).getTime() - Date.now();
      if (diff <= 0) { setIsExpired(true); return; }
      setTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / (1000 * 60)) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    }
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [targetDate]);

  if (isExpired) return <p className="text-sm text-gray-500">הוובינר כבר התקיים</p>;

  return (
    <div className="flex items-center justify-center gap-3">
      {[
        { value: timeLeft.days, label: "ימים" },
        { value: timeLeft.hours, label: "שעות" },
        { value: timeLeft.minutes, label: "דקות" },
        { value: timeLeft.seconds, label: "שניות" },
      ].map((item, i) => (
        <div key={i} className="text-center">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-white/10 backdrop-blur-sm flex items-center justify-center mb-1">
            <span className="text-2xl sm:text-3xl font-bold">{String(item.value).padStart(2, "0")}</span>
          </div>
          <span className="text-[10px] text-purple-200">{item.label}</span>
        </div>
      ))}
    </div>
  );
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

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[#f8f9fb]">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-purple-600 border-t-transparent rounded-full animate-spin" />
        <span className="text-sm text-gray-400">טוען...</span>
      </div>
    </div>
  );

  if (!webinar) return (
    <div className="min-h-screen flex items-center justify-center bg-[#f8f9fb]">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-gray-200 mb-3">404</h1>
        <p className="text-gray-500 text-lg">וובינר לא נמצא</p>
      </div>
    </div>
  );

  const spotsLeft = webinar.maxParticipants ? webinar.maxParticipants - webinar._count.purchases : null;
  const isSoldOut = spotsLeft !== null && spotsLeft <= 0;

  return (
    <div className="min-h-screen bg-[#f8f9fb]">
      {/* Hero */}
      <div className="relative overflow-hidden bg-gradient-to-bl from-purple-600 via-purple-700 to-indigo-800 text-white">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBvcGFjaXR5PSIuMDUiPjxjaXJjbGUgY3g9IjMwIiBjeT0iMzAiIHI9IjIiIGZpbGw9IndoaXRlIi8+PC9nPjwvc3ZnPg==')] opacity-40" />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <Link href={`/s/${subdomain}`} className="inline-flex items-center gap-1.5 text-purple-200 hover:text-white text-sm mb-6 transition-colors">
            <ArrowRight size={14} /> חזרה
          </Link>

          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center">
              <Video size={24} />
            </div>
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold">{webinar.title}</h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-sm text-purple-200 mb-8">
            {webinar.scheduledAt && (
              <span className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-full">
                <Calendar size={14} />
                {new Date(webinar.scheduledAt).toLocaleDateString("he-IL", { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}
              </span>
            )}
            {webinar.durationMinutes && (
              <span className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-full">
                <Clock size={14} /> {webinar.durationMinutes} דקות
              </span>
            )}
          </div>

          {/* Countdown */}
          {webinar.scheduledAt && (
            <div className="mt-6">
              <p className="text-center text-sm text-purple-200 mb-3">הוובינר מתחיל בעוד</p>
              <CountdownTimer targetDate={webinar.scheduledAt} />
            </div>
          )}
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-2xl border border-gray-100 p-6 sm:p-8 shadow-sm">
              <h2 className="text-xl font-bold text-gray-900 mb-4">על הוובינר</h2>
              {webinar.description ? (
                <p className="text-gray-600 whitespace-pre-line leading-relaxed mb-6">{webinar.description}</p>
              ) : (
                <p className="text-gray-400 mb-6">וובינר חי עם {webinar.creator.name}</p>
              )}

              {/* Features */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-center gap-3 p-3.5 rounded-xl bg-gray-50">
                  <div className="w-9 h-9 rounded-lg bg-purple-100 flex items-center justify-center flex-shrink-0">
                    <Video size={16} className="text-purple-600" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">פורמט</p>
                    <p className="text-sm font-semibold text-gray-900">שידור חי</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3.5 rounded-xl bg-gray-50">
                  <div className="w-9 h-9 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                    <Zap size={16} className="text-blue-600" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">אינטראקציה</p>
                    <p className="text-sm font-semibold text-gray-900">שאלות ותשובות בזמן אמת</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            {/* Creator + Buy card */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm sticky top-20">
              {/* Creator info */}
              <div className="text-center mb-5 pb-5 border-b border-gray-100">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-100 to-violet-100 mx-auto mb-3 flex items-center justify-center overflow-hidden">
                  {webinar.creator.avatarUrl ? (
                    <img src={webinar.creator.avatarUrl} alt={webinar.creator.name} className="w-full h-full object-cover" />
                  ) : (
                    <User size={24} className="text-purple-600" />
                  )}
                </div>
                <h3 className="font-bold text-gray-900">{webinar.creator.name}</h3>
                <p className="text-xs text-gray-400 mt-0.5">מנחה הוובינר</p>
              </div>

              {/* Spots indicator */}
              {spotsLeft !== null && (
                <div className={`text-center mb-4 p-3 rounded-xl ${
                  isSoldOut ? "bg-red-50" : spotsLeft <= 5 ? "bg-orange-50" : "bg-gray-50"
                }`}>
                  <div className="flex items-center justify-center gap-2 text-sm font-medium">
                    <Users size={14} className={isSoldOut ? "text-red-500" : spotsLeft <= 5 ? "text-orange-500" : "text-gray-500"} />
                    <span className={isSoldOut ? "text-red-600" : spotsLeft <= 5 ? "text-orange-600" : "text-gray-600"}>
                      {isSoldOut ? "אזלו המקומות" : `נשארו ${spotsLeft} מקומות`}
                    </span>
                  </div>
                  {!isSoldOut && webinar.maxParticipants && (
                    <div className="mt-2 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-l from-orange-400 to-red-400 rounded-full transition-all"
                        style={{ width: `${((webinar.maxParticipants - spotsLeft) / webinar.maxParticipants) * 100}%` }} />
                    </div>
                  )}
                </div>
              )}

              {/* Price */}
              <div className="text-center mb-5">
                <span className="text-4xl font-bold text-gray-900">
                  {webinar.price > 0 ? `₪${webinar.price}` : <span className="text-green-600">חינם</span>}
                </span>
              </div>

              <Link href={isSoldOut ? "#" : `/s/${subdomain}/checkout?type=webinar&id=${id}`}
                className={`block w-full text-center py-3.5 rounded-xl font-semibold transition-colors mb-4 ${
                  isSoldOut
                    ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                    : "bg-purple-600 text-white hover:bg-purple-700 shadow-lg shadow-purple-600/25"
                }`}>
                {isSoldOut ? "אזלו המקומות" : webinar.price > 0 ? "הרשמה לוובינר" : "הרשמה חינם"}
              </Link>

              <div className="space-y-2.5">
                <div className="flex items-center gap-2.5 text-sm text-gray-600">
                  <CheckCircle size={14} className="text-green-500 flex-shrink-0" />
                  <span>וובינר חי עם {webinar.creator.name}</span>
                </div>
                {webinar.durationMinutes && (
                  <div className="flex items-center gap-2.5 text-sm text-gray-600">
                    <CheckCircle size={14} className="text-green-500 flex-shrink-0" />
                    <span>{webinar.durationMinutes} דקות</span>
                  </div>
                )}
                <div className="flex items-center gap-2.5 text-sm text-gray-600">
                  <CheckCircle size={14} className="text-green-500 flex-shrink-0" />
                  <span>שאלות ותשובות בזמן אמת</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
