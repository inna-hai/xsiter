"use client";

import { useEffect, useState } from "react";
import { Users, Plus, MoreVertical, Clock, Search } from "lucide-react";

interface Meeting {
  id: string;
  title: string;
  description: string | null;
  price: number;
  durationMinutes: number;
  status: string;
  imageUrl: string | null;
  calendarLink: string | null;
  _count: { purchases: number };
}

export default function MeetingsPage() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    fetch("/api/meetings").then((r) => r.json()).then(setMeetings).finally(() => setLoading(false));
  }, []);

  async function createMeeting(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormLoading(true);
    const form = new FormData(e.currentTarget);
    const res = await fetch("/api/meetings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: form.get("title"),
        description: form.get("description"),
        price: parseFloat(form.get("price") as string) || 0,
        durationMinutes: parseInt(form.get("durationMinutes") as string) || 60,
        calendarLink: form.get("calendarLink"),
        status: "published",
      }),
    });
    const meeting = await res.json();
    setMeetings((prev) => [meeting, ...prev]);
    setShowForm(false);
    setFormLoading(false);
  }

  async function deleteMeeting(id: string) {
    if (!confirm("למחוק?")) return;
    await fetch(`/api/meetings/${id}`, { method: "DELETE" });
    setMeetings((prev) => prev.filter((m) => m.id !== id));
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">פגישות 1 על 1</h1>
        <button onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700">
          <Plus size={16} /> פגישה חדשה
        </button>
      </div>

      {/* Create form */}
      {showForm && (
        <div className="bg-white rounded-2xl border border-gray-100 p-6 mb-6">
          <form onSubmit={createMeeting} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">שם הפגישה *</label>
                <input name="title" required className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">מחיר (₪)</label>
                <input name="price" type="number" min="0" defaultValue="0" dir="ltr" className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">משך (דקות)</label>
                <input name="durationMinutes" type="number" defaultValue="60" dir="ltr" className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">קישור ליומן (Calendly וכד׳)</label>
                <input name="calendarLink" dir="ltr" className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="https://calendly.com/..." />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">תיאור</label>
              <textarea name="description" rows={2} className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
            </div>
            <div className="flex gap-2">
              <button type="submit" disabled={formLoading} className="bg-blue-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
                {formLoading ? "שומר..." : "צור פגישה"}
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2.5 rounded-lg text-sm text-gray-600 border border-gray-200 hover:bg-gray-50">ביטול</button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-gray-400">טוען...</div>
      ) : meetings.length === 0 ? (
        <div className="text-center py-16">
          <Users size={48} className="mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-600 mb-2">אין עדיין פגישות</h3>
          <p className="text-gray-400">הוסף סוגי פגישות שלקוחות יכולים להזמין</p>
        </div>
      ) : (
        <div className="space-y-3">
          {meetings.map((m) => (
            <div key={m.id} className="bg-white rounded-2xl border border-gray-100 p-5 flex items-center justify-between hover:shadow-sm transition-shadow">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center">
                  <Users size={22} className="text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">{m.title}</h3>
                  <div className="flex items-center gap-3 text-sm text-gray-500 mt-0.5">
                    <span className="flex items-center gap-1"><Clock size={12} /> {m.durationMinutes} דק׳</span>
                    <span>₪{m.price}</span>
                    <span>{m._count.purchases} הזמנות</span>
                  </div>
                </div>
              </div>
              <div className="relative group">
                <button className="p-2 text-gray-400 hover:text-gray-600"><MoreVertical size={16} /></button>
                <div className="absolute left-0 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg py-1 hidden group-hover:block z-10 min-w-[100px]">
                  <button onClick={() => deleteMeeting(m.id)} className="block w-full text-right px-4 py-2 text-sm text-red-600 hover:bg-red-50">מחיקה</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
