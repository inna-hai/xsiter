"use client";

import { useEffect, useState } from "react";
import { Video, Plus, MoreVertical, Calendar, Users as UsersIcon, Edit2, Trash2, X } from "lucide-react";

interface Webinar {
  id: string;
  title: string;
  description: string | null;
  price: number;
  status: string;
  scheduledAt: string | null;
  durationMinutes: number | null;
  maxParticipants: number | null;
  meetingUrl: string | null;
  _count: { purchases: number };
}

export default function WebinarsPage() {
  const [webinars, setWebinars] = useState<Webinar[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [isFree, setIsFree] = useState(true);

  useEffect(() => {
    fetch("/api/webinars").then((r) => r.json()).then(setWebinars).finally(() => setLoading(false));
  }, []);

  function resetForm() {
    setShowForm(false);
    setEditingId(null);
    setIsFree(true);
  }

  function startEdit(webinar: Webinar) {
    setEditingId(webinar.id);
    setIsFree(webinar.price === 0);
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
      price: isFree ? 0 : (parseFloat(form.get("price") as string) || 0),
      scheduledAt: form.get("scheduledAt") || null,
      durationMinutes: parseInt(form.get("durationMinutes") as string) || null,
      maxParticipants: parseInt(form.get("maxParticipants") as string) || null,
      meetingUrl: form.get("meetingUrl") || null,
      status: form.get("status") || "draft",
    };

    if (editingId) {
      const res = await fetch(`/api/webinars/${editingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const updated = await res.json();
      setWebinars((prev) => prev.map((w) => (w.id === editingId ? { ...w, ...updated } : w)));
    } else {
      const res = await fetch("/api/webinars", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const webinar = await res.json();
      setWebinars((prev) => [{ ...webinar, _count: { purchases: 0 } }, ...prev]);
    }
    resetForm();
    setFormLoading(false);
  }

  async function deleteWebinar(id: string) {
    if (!confirm("למחוק את הוובינר?")) return;
    await fetch(`/api/webinars/${id}`, { method: "DELETE" });
    setWebinars((prev) => prev.filter((w) => w.id !== id));
    setOpenMenu(null);
  }

  function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleDateString("he-IL", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  }

  function formatDateInput(dateStr: string | null) {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    return d.toISOString().slice(0, 16);
  }

  const editingWebinar = editingId ? webinars.find((w) => w.id === editingId) : null;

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
        <h1 className="text-2xl font-bold text-gray-900">וובינרים</h1>
        <button onClick={() => { resetForm(); setShowForm(true); }}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700">
          <Plus size={16} /> וובינר חדש
        </button>
      </div>

      {/* Create/Edit form modal */}
      {showForm && (
        <div className="bg-white rounded-2xl border border-gray-100 p-6 mb-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">{editingId ? "עריכת וובינר" : "וובינר חדש"}</h2>
            <button onClick={resetForm} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">שם הוובינר *</label>
                <input name="title" required defaultValue={editingWebinar?.title || ""} className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">סוג הוובינר</label>
                <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
                  <button type="button" onClick={() => setIsFree(true)}
                    className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-all ${isFree ? "bg-green-500 text-white shadow-sm" : "text-gray-600 hover:text-gray-800"}`}>
                    חינם 🎁
                  </button>
                  <button type="button" onClick={() => setIsFree(false)}
                    className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-all ${!isFree ? "bg-blue-600 text-white shadow-sm" : "text-gray-600 hover:text-gray-800"}`}>
                    בתשלום 💰
                  </button>
                </div>
                {!isFree && (
                  <div className="mt-2">
                    <input name="price" type="number" min="1" placeholder="מחיר ב-₪" defaultValue={editingWebinar?.price && editingWebinar.price > 0 ? editingWebinar.price : ""} dir="ltr" className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                )}
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">תאריך ושעה</label>
                <input name="scheduledAt" type="datetime-local" dir="ltr" defaultValue={formatDateInput(editingWebinar?.scheduledAt || null)} className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">משך (דקות)</label>
                <input name="durationMinutes" type="number" defaultValue={editingWebinar?.durationMinutes ?? 60} dir="ltr" className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">מקס׳ משתתפים</label>
                <input name="maxParticipants" type="number" defaultValue={editingWebinar?.maxParticipants ?? ""} dir="ltr" className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">סטטוס</label>
                <select name="status" defaultValue={editingWebinar?.status || "draft"} className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
                  <option value="draft">טיוטה</option>
                  <option value="published">פורסם</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">קישור למפגש (Zoom וכד׳)</label>
              <input name="meetingUrl" dir="ltr" placeholder="https://zoom.us/j/..." defaultValue={editingWebinar?.meetingUrl || ""} className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">תיאור</label>
              <textarea name="description" rows={2} defaultValue={editingWebinar?.description || ""} className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
            </div>
            <div className="flex gap-2">
              <button type="submit" disabled={formLoading} className="bg-blue-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
                {formLoading ? "שומר..." : editingId ? "עדכן וובינר" : "צור וובינר"}
              </button>
              <button type="button" onClick={resetForm} className="px-5 py-2.5 rounded-lg text-sm text-gray-600 border border-gray-200 hover:bg-gray-50">ביטול</button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-gray-400">טוען...</div>
      ) : webinars.length === 0 ? (
        <div className="text-center py-16">
          <Video size={48} className="mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-600 mb-2">אין עדיין וובינרים</h3>
          <p className="text-gray-400">צור וובינר ותזמין משתתפים</p>
        </div>
      ) : (
        <div className="space-y-3">
          {webinars.map((w) => (
            <div key={w.id} className="bg-white rounded-2xl border border-gray-100 p-5 flex items-center justify-between hover:shadow-sm transition-shadow">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center">
                  <Video size={22} className="text-blue-600" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-gray-900">{w.title}</h3>
                    {statusBadge(w.status)}
                  </div>
                  <div className="flex items-center gap-3 text-sm text-gray-500 mt-0.5">
                    {w.scheduledAt && (
                      <span className="flex items-center gap-1"><Calendar size={12} /> {formatDate(w.scheduledAt)}</span>
                    )}
                    <span>₪{w.price}</span>
                    <span className="flex items-center gap-1"><UsersIcon size={12} /> {w._count.purchases} נרשמו</span>
                    {w.maxParticipants && <span>/ {w.maxParticipants}</span>}
                  </div>
                </div>
              </div>
              <div className="relative">
                <button onClick={() => setOpenMenu(openMenu === w.id ? null : w.id)} className="p-2 text-gray-400 hover:text-gray-600"><MoreVertical size={16} /></button>
                {openMenu === w.id && (
                  <div className="absolute left-0 top-full bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-10 min-w-[120px]">
                    <button onClick={() => startEdit(w)} className="flex items-center gap-2 w-full text-right px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
                      <Edit2 size={14} /> עריכה
                    </button>
                    <button onClick={() => deleteWebinar(w.id)} className="flex items-center gap-2 w-full text-right px-4 py-2 text-sm text-red-600 hover:bg-red-50">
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
