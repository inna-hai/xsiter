"use client";

import { useEffect, useState } from "react";
import { UserPlus, Search, Phone, Mail, Calendar, MoreVertical, Plus } from "lucide-react";

interface Lead {
  id: string;
  name: string | null;
  phone: string | null;
  email: string | null;
  interest: string | null;
  source: string;
  city: string | null;
  message: string | null;
  meetingStatus: string;
  meetingDate: string | null;
  notes: string | null;
  createdAt: string;
}

const statusOptions = [
  { value: "waiting", label: "ממתין", color: "bg-yellow-50 text-yellow-700" },
  { value: "scheduled", label: "נקבעה פגישה", color: "bg-blue-50 text-blue-700" },
  { value: "completed", label: "הושלם", color: "bg-green-50 text-green-700" },
  { value: "cancelled", label: "בוטל", color: "bg-red-50 text-red-600" },
];

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [formLoading, setFormLoading] = useState(false);

  function loadLeads() {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (filterStatus) params.set("status", filterStatus);
    fetch(`/api/leads?${params}`).then((r) => r.json()).then(setLeads).finally(() => setLoading(false));
  }

  useEffect(() => { loadLeads(); }, [search, filterStatus]);

  async function createLead(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormLoading(true);
    const form = new FormData(e.currentTarget);
    const res = await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.get("name"),
        phone: form.get("phone"),
        email: form.get("email"),
        interest: form.get("interest"),
        source: form.get("source") || "manual",
      }),
    });
    const lead = await res.json();
    setLeads((prev) => [lead, ...prev]);
    setShowForm(false);
    setFormLoading(false);
  }

  async function updateStatus(id: string, meetingStatus: string) {
    await fetch(`/api/leads/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ meetingStatus }),
    });
    setLeads((prev) => prev.map((l) => l.id === id ? { ...l, meetingStatus } : l));
  }

  async function deleteLead(id: string) {
    if (!confirm("למחוק ליד?")) return;
    await fetch(`/api/leads/${id}`, { method: "DELETE" });
    setLeads((prev) => prev.filter((l) => l.id !== id));
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">לידים</h1>
        <button onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700">
          <Plus size={16} /> ליד חדש
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input type="text" placeholder="חיפוש..." value={search} onChange={(e) => setSearch(e.target.value)}
            className="w-full pr-10 pl-4 py-2.5 border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}
          className="px-4 py-2.5 border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm">
          <option value="">כל הסטטוסים</option>
          {statusOptions.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>

      {/* Create form */}
      {showForm && (
        <div className="bg-white rounded-2xl border border-gray-100 p-6 mb-6">
          <form onSubmit={createLead} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">שם</label>
                <input name="name" className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">טלפון</label>
                <input name="phone" dir="ltr" className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">אימייל</label>
                <input name="email" type="email" dir="ltr" className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">עניין</label>
                <input name="interest" className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">מקור</label>
                <select name="source" className="w-full px-4 py-2.5 border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="manual">ידני</option>
                  <option value="website">אתר</option>
                  <option value="whatsapp">וואטסאפ</option>
                  <option value="facebook">פייסבוק</option>
                  <option value="instagram">אינסטגרם</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2">
              <button type="submit" disabled={formLoading} className="bg-blue-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
                {formLoading ? "שומר..." : "הוסף ליד"}
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2.5 rounded-lg text-sm text-gray-600 border border-gray-200 hover:bg-gray-50">ביטול</button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-gray-400">טוען...</div>
      ) : leads.length === 0 ? (
        <div className="text-center py-16">
          <UserPlus size={48} className="mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-600 mb-2">אין לידים</h3>
          <p className="text-gray-400">לידים חדשים יופיעו כאן</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-right px-4 py-3 text-xs font-medium text-gray-500 uppercase">שם</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-gray-500 uppercase">יצירת קשר</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-gray-500 uppercase">עניין</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-gray-500 uppercase">מקור</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-gray-500 uppercase">סטטוס</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-gray-500 uppercase">תאריך</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {leads.map((lead) => {
                const status = statusOptions.find((s) => s.value === lead.meetingStatus) || statusOptions[0];
                return (
                  <tr key={lead.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">{lead.name || "—"}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 text-gray-500">
                        {lead.phone && <span className="flex items-center gap-1"><Phone size={12} /> {lead.phone}</span>}
                        {lead.email && <span className="flex items-center gap-1"><Mail size={12} /> {lead.email}</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{lead.interest || "—"}</td>
                    <td className="px-4 py-3 text-gray-500">{lead.source}</td>
                    <td className="px-4 py-3">
                      <select value={lead.meetingStatus} onChange={(e) => updateStatus(lead.id, e.target.value)}
                        className={`text-xs px-2 py-1 rounded-full font-medium border-0 ${status.color} cursor-pointer`}>
                        {statusOptions.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-xs">
                      {new Date(lead.createdAt).toLocaleDateString("he-IL")}
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => deleteLead(lead.id)} className="text-gray-400 hover:text-red-500">
                        <MoreVertical size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
