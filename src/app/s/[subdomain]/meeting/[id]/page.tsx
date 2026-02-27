"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Users, Clock, CheckCircle } from "lucide-react";

interface Meeting {
  id: string;
  title: string;
  description: string | null;
  price: number;
  currency: string;
  durationMinutes: number;
  imageUrl: string | null;
  calendarLink: string | null;
  creator: { name: string; subdomain: string };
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

  if (loading) return <div className="min-h-screen flex items-center justify-center text-gray-400">טוען...</div>;
  if (!meeting) return <div className="min-h-screen flex items-center justify-center"><p className="text-gray-500">פגישה לא נמצאה</p></div>;

  return (
    <div className="min-h-screen bg-[#f8f9fb]">
      <div className="bg-gradient-to-bl from-blue-600 via-blue-700 to-indigo-800 text-white">
        <div className="max-w-3xl mx-auto px-6 py-12">
          <Link href={`/s/${subdomain}`} className="inline-flex items-center gap-1 text-blue-200 hover:text-white text-sm mb-4">
            <ArrowRight size={14} /> חזרה
          </Link>
          <div className="flex items-center gap-3 mb-3">
            <Users size={28} />
            <h1 className="text-3xl font-bold">{meeting.title}</h1>
          </div>
          <p className="text-blue-200">פגישה אישית עם {meeting.creator.name}</p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 -mt-6">
        <div className="bg-white rounded-2xl border border-gray-100 p-8">
          {meeting.description && (
            <p className="text-gray-600 whitespace-pre-line leading-relaxed mb-6">{meeting.description}</p>
          )}

          <div className="flex items-center gap-6 mb-6 text-sm text-gray-500">
            <span className="flex items-center gap-2"><Clock size={16} /> {meeting.durationMinutes} דקות</span>
          </div>

          <div className="border-t border-gray-100 pt-6">
            <div className="flex items-center justify-between mb-4">
              <span className="text-3xl font-bold text-gray-900">
                {meeting.price > 0 ? `₪${meeting.price}` : "חינם"}
              </span>
            </div>

            <Link href={`/s/${subdomain}/checkout?type=meeting&id=${id}`}
              className="block w-full bg-blue-600 text-white text-center py-3 rounded-xl font-semibold hover:bg-blue-700 transition-colors mb-3">
              קביעת פגישה
            </Link>

            <div className="text-xs text-gray-400 space-y-1 mt-3">
              <div className="flex items-center gap-2"><CheckCircle size={12} className="text-green-500" /> פגישה אישית 1 על 1</div>
              <div className="flex items-center gap-2"><CheckCircle size={12} className="text-green-500" /> {meeting.durationMinutes} דקות</div>
            </div>
          </div>
        </div>
      </div>

      <footer className="text-center py-8 text-sm text-gray-400 mt-8">נבנה עם <span className="font-semibold">Xsiter</span></footer>
    </div>
  );
}
