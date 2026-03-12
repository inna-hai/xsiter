"use client";

import { useEffect, useState } from "react";
import { Users, Plus, MoreVertical, Clock, Edit2, Trash2, X } from "lucide-react";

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
  const [editingId, setEditingId] = useState<string | null>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/meetings").then((r) => r.json()).then(setMeetings).finally(() => setLoading(false));
  }, []);

  function resetForm() {
    setShowForm(false);
    setEditingId(null);
  }

  function startEdit(meeting: Meeting) {
    setEditingId(meeting.id);
    setShowForm(true);
    setOpenMenu(null);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormLoading(true);
    const form = new FormData(e.currentTarget);
    const data = {
      title: form.get("title"),
      description: form.get("description") || null,
      price: parseFloat(form.get("price") as string) || 0,
      durationMinutes: parseInt(form.get("durationMinutes") as string) || 60,
      calendarLink: form.get("calendarLink") || null,
      status: form.get("status") || "draft",
    };

    if (editingId) {
      const res = await fetch(`/api/meetings/${editingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const updated = await res.json();
      setMeetings((prev) => prev.map((m) => (m.id === editingId ? { ...m, ...updated } : m)));
    } else {
      const res = await fetch("/api/meetings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const meeting = await res.json();
      setMeetings((prev) => [{ ...meeting, _count: { purchases: 0 } }, ...prev]);
    }
    resetForm();
    setFormLoading(false);
  }

  async function deleteMeeting(id: string) {
    if (!confirm("למחוק את הפגישה?")) return;
    await fetch(`/api/meetings/${id}`, { method: "DELETE" });
    setMeetings((prev) => prev.filter((m) => m.id !== id));
    setOpenMenu(null);
  }

  const editingMeeting = editingId ? meetings.find((m) => m.id === editingId) : null;

  const statusBadge = (status: string) => {
    const styles = status === "published"
      ? "bg-green-50 text-green-700 border-green-200"
      : "bg-gray-50 text-gray-600 border-gray-200";
    const label = status === "published" ? "פורסם" : "טיוטה";
    return <span className={`inline-flex items-center px-2 py-0.5 text-xs font-medium border rounded-full ${styles}`}>{label}</span>;
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">פגישות 1 על 1</h1>
        <button onClick={() => { resetForm(); setShowForm(true); }}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700">
          <Plus size={16} /> פגישה חדשה
        </button>
      </div>

      {/* Create/Edit form modal */}
      {showForm && (
        <div className="bg-white rounded-2xl border border-gray-100 p-6 mb-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">{editingId ? "עריכת פגישה" : "פגישה חדשה"}</h2>
            <button onClick={resetForm} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">שם הפגישה *</label>
                <input name="title" required defaultValue={editingMeeting?.title || ""} className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">מחיר (₪)</label>
                <input name="price" type="number" min="0" defaultValue={editingMeeting?.price ?? 0} dir="ltr" className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">משך (דקות)</label>
                <input name="durationMinutes" type="number" defaultValue={editingMeeting?.durationMinutes ?? 60} dir="ltr" className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">קישור ליומן (Calendly וכד׳)</label>
                <input name="calendarLink" dir="ltr" defaultValue={editingMeeting?.calendarLink || ""} className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="https://calendly.com/..." />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">סטטוס</label>
                <select name="status" defaultValue={editingMeeting?.status || "draft"} className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
                  <option value="draft">טיוטה</option>
                  <option value="published">פורסם</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">תיאור</label>
              <textarea name="description" rows={2} defaultValue={editingMeeting?.description || ""} className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
            </div>
            <div className="flex gap-2">
              <button type="submit" disabled={formLoading} className="bg-blue-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
                {formLoading ? "שומר..." : editingId ? "עדכן פגישה" : "צור פגישה"}
              </button>
              <button type="button" onClick={resetForm} className="px-5 py-2.5 rounded-lg text-sm text-gray-600 border border-gray-200 hover:bg-gray-50">ביטול</button>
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
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-gray-900">{m.title}</h3>
                    {statusBadge(m.status)}
                  </div>
                  <div className="flex items-center gap-3 text-sm text-gray-500 mt-0.5">
                    <span className="flex items-center gap-1"><Clock size={12} /> {m.durationMinutes} דק׳</span>
                    <span>₪{m.price}</span>
                    <span>{m._count.purchases} הזמנות</span>
                  </div>
                </div>
              </div>
              <div className="relative">
                <button onClick={() => setOpenMenu(openMenu === m.id ? null : m.id)} className="p-2 text-gray-400 hover:text-gray-600"><MoreVertical size={16} /></button>
                {openMenu === m.id && (
                  <div className="absolute left-0 top-full bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-10 min-w-[120px]">
                    <button onClick={() => startEdit(m)} className="flex items-center gap-2 w-full text-right px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
                      <Edit2 size={14} /> עריכה
                    </button>
                    <button onClick={() => deleteMeeting(m.id)} className="flex items-center gap-2 w-full text-right px-4 py-2 text-sm text-red-600 hover:bg-red-50">
                      <Trash2 size={14} /> מחיקה
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
