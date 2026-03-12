"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Users, Clock, CheckCircle, User, Calendar, ExternalLink, Video, MessageCircle } from "lucide-react";

interface Meeting {
  id: string;
  title: string;
  description: string | null;
  price: number;
  currency: string;
  durationMinutes: number;
  imageUrl: string | null;
  calendarLink: string | null;
  creator: { name: string; avatarUrl: string | null; subdomain: string };
}

export default function MeetingPublicPage() {
  const { subdomain, id } = useParams();
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/public/${subdomain}/meeting/${id}`)
      .then((r) => r.ok ? r.json() : null)
      .then(setMeeting)
      .finally(() => setLoading(false));
  }, [subdomain, id]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[#f8f9fb]">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <span className="text-sm text-gray-400">טוען...</span>
      </div>
    </div>
  );

  if (!meeting) return (
    <div className="min-h-screen flex items-center justify-center bg-[#f8f9fb]">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-gray-200 mb-3">404</h1>
        <p className="text-gray-500 text-lg">פגישה לא נמצאה</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f8f9fb]">
      {/* Hero */}
      <div className="relative overflow-hidden bg-gradient-to-bl from-emerald-600 via-emerald-700 to-teal-800 text-white">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBvcGFjaXR5PSIuMDUiPjxjaXJjbGUgY3g9IjMwIiBjeT0iMzAiIHI9IjIiIGZpbGw9IndoaXRlIi8+PC9nPjwvc3ZnPg==')] opacity-40" />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <Link href={`/s/${subdomain}`} className="inline-flex items-center gap-1.5 text-emerald-200 hover:text-white text-sm mb-6 transition-colors">
            <ArrowRight size={14} /> חזרה
          </Link>
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center">
              <Users size={24} />
            </div>
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold">{meeting.title}</h1>
              <p className="text-emerald-200 mt-1">פגישה אישית עם {meeting.creator.name}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Details */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6 sm:p-8 shadow-sm">
              <h2 className="text-xl font-bold text-gray-900 mb-4">על הפגישה</h2>
              {meeting.description ? (
                <p className="text-gray-600 whitespace-pre-line leading-relaxed mb-6">{meeting.description}</p>
              ) : (
                <p className="text-gray-400 mb-6">פגישה אישית 1 על 1 עם {meeting.creator.name}</p>
              )}

              {/* Features */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-center gap-3 p-3.5 rounded-xl bg-gray-50">
                  <div className="w-9 h-9 rounded-lg bg-emerald-100 flex items-center justify-center flex-shrink-0">
                    <Clock size={16} className="text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">משך הפגישה</p>
                    <p className="text-sm font-semibold text-gray-900">{meeting.durationMinutes} דקות</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3.5 rounded-xl bg-gray-50">
                  <div className="w-9 h-9 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                    <Video size={16} className="text-blue-600" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">פורמט</p>
                    <p className="text-sm font-semibold text-gray-900">פגישה 1:1 אישית</p>
                  </div>
                </div>
              </div>

              {/* Calendar link */}
              {meeting.calendarLink && (
                <div className="mt-6 pt-6 border-t border-gray-100">
                  <a href={meeting.calendarLink} target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-sm text-emerald-600 hover:text-emerald-700 font-medium transition-colors">
                    <Calendar size={15} />
                    צפייה בלוח הזמנים הפנוי
                    <ExternalLink size={12} />
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            {/* Creator card */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm mb-5">
              <div className="text-center mb-5">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-emerald-100 to-teal-100 mx-auto mb-3 flex items-center justify-center overflow-hidden">
                  {meeting.creator.avatarUrl ? (
                    <img src={meeting.creator.avatarUrl} alt={meeting.creator.name} className="w-full h-full object-cover" />
                  ) : (
                    <User size={24} className="text-emerald-600" />
                  )}
                </div>
                <h3 className="font-bold text-gray-900">{meeting.creator.name}</h3>
                <p className="text-xs text-gray-400 mt-0.5">מדריך/ה</p>
              </div>

              <div className="text-center mb-5 pb-5 border-b border-gray-100">
                <span className="text-4xl font-bold text-gray-900">
                  {meeting.price > 0 ? `₪${meeting.price}` : <span className="text-green-600">חינם</span>}
                </span>
              </div>

              <Link href={`/s/${subdomain}/checkout?type=meeting&id=${id}`}
                className="block w-full bg-emerald-600 text-white text-center py-3.5 rounded-xl font-semibold hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-600/25 mb-4">
                {meeting.price > 0 ? "הזמנת פגישה" : "קביעת פגישה חינם"}
              </Link>

              <div className="space-y-2.5">
                <div className="flex items-center gap-2.5 text-sm text-gray-600">
                  <CheckCircle size={14} className="text-green-500 flex-shrink-0" />
                  <span>פגישה אישית 1 על 1</span>
                </div>
                <div className="flex items-center gap-2.5 text-sm text-gray-600">
                  <CheckCircle size={14} className="text-green-500 flex-shrink-0" />
                  <span>{meeting.durationMinutes} דקות</span>
                </div>
                <div className="flex items-center gap-2.5 text-sm text-gray-600">
                  <CheckCircle size={14} className="text-green-500 flex-shrink-0" />
                  <span>תיאום זמן גמיש</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
