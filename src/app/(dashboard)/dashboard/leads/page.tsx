"use client";

import { useEffect, useState } from "react";
import { UserPlus, Search, Phone, Mail, Plus, X, ArrowLeftRight, MoreVertical, Grip } from "lucide-react";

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

const statusColumns = [
  { value: "waiting", label: "ממתין", color: "bg-amber-500", bgLight: "bg-amber-50 border-amber-200", textColor: "text-amber-700", emoji: "⏳" },
  { value: "scheduled", label: "נקבעה פגישה", color: "bg-blue-500", bgLight: "bg-blue-50 border-blue-200", textColor: "text-blue-700", emoji: "📅" },
  { value: "completed", label: "הושלם", color: "bg-emerald-500", bgLight: "bg-emerald-50 border-emerald-200", textColor: "text-emerald-700", emoji: "✅" },
  { value: "cancelled", label: "בוטל", color: "bg-red-500", bgLight: "bg-red-50 border-red-200", textColor: "text-red-600", emoji: "❌" },
];

const sourceLabels: Record<string, { text: string; color: string }> = {
  manual: { text: "ידני", color: "bg-gray-100 text-gray-600" },
  website: { text: "אתר", color: "bg-blue-50 text-blue-600" },
  whatsapp: { text: "וואטסאפ", color: "bg-green-50 text-green-600" },
  facebook: { text: "פייסבוק", color: "bg-indigo-50 text-indigo-600" },
  instagram: { text: "אינסטגרם", color: "bg-pink-50 text-pink-600" },
};

type ViewMode = "kanban" | "table";

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("kanban");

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

  async function convertToCustomer(lead: Lead) {
    if (!confirm(`להמיר את ${lead.name || "הליד"} ללקוח?`)) return;
    const res = await fetch("/api/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: lead.name,
        email: lead.email,
        phone: lead.phone,
        city: lead.city,
        source: lead.source,
      }),
    });
    if (res.ok) {
      await updateStatus(lead.id, "completed");
    }
  }

  async function deleteLead(id: string) {
    if (!confirm("למחוק ליד?")) return;
    await fetch(`/api/leads/${id}`, { method: "DELETE" });
    setLeads((prev) => prev.filter((l) => l.id !== id));
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">לידים</h1>
          <p className="text-sm text-gray-500 mt-1">{leads.length} לידים סה״כ</p>
        </div>
        <div className="flex items-center gap-2">
          {/* View toggle */}
          <div className="flex bg-gray-100 rounded-lg p-0.5">
            <button
              onClick={() => setViewMode("kanban")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${viewMode === "kanban" ? "bg-white shadow-sm text-gray-900" : "text-gray-500"}`}
            >
              קנבן
            </button>
            <button
              onClick={() => setViewMode("table")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${viewMode === "table" ? "bg-white shadow-sm text-gray-900" : "text-gray-500"}`}
            >
              טבלה
            </button>
          </div>
          <button onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:from-blue-700 hover:to-indigo-700 transition-all shadow-sm shadow-blue-600/20">
            <Plus size={16} /> ליד חדש
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input type="text" placeholder="חיפוש לידים..." value={search} onChange={(e) => setSearch(e.target.value)}
            className="w-full pr-10 pl-4 py-2.5 border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow" />
        </div>
        <div className="flex gap-1 bg-white border border-gray-200 rounded-xl p-1">
          {[{ value: "", label: "הכל" }, ...statusColumns].map((s) => (
            <button key={s.value} onClick={() => setFilterStatus(s.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                filterStatus === s.value ? "bg-blue-600 text-white shadow-sm" : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
              }`}>
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Create form modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-gray-900">ליד חדש</h3>
              <button onClick={() => setShowForm(false)} className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={createLead} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">שם</label>
                  <input name="name" className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">טלפון</label>
                  <input name="phone" dir="ltr" className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">אימייל</label>
                <input name="email" type="email" dir="ltr" className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">עניין</label>
                  <input name="interest" className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">מקור</label>
                  <select name="source" className="w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="manual">ידני</option>
                    <option value="website">אתר</option>
                    <option value="whatsapp">וואטסאפ</option>
                    <option value="facebook">פייסבוק</option>
                    <option value="instagram">אינסטגרם</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button type="submit" disabled={formLoading}
                  className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-2.5 rounded-xl text-sm font-medium hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 transition-all">
                  {formLoading ? "שומר..." : "הוסף ליד"}
                </button>
                <button type="button" onClick={() => setShowForm(false)}
                  className="px-5 py-2.5 rounded-xl text-sm text-gray-600 border border-gray-200 hover:bg-gray-50 transition-colors">ביטול</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-gray-100 p-4 animate-pulse">
              <div className="h-4 bg-gray-100 rounded w-20 mb-4" />
              <div className="space-y-3">
                <div className="h-20 bg-gray-50 rounded-xl" />
                <div className="h-20 bg-gray-50 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      ) : leads.length === 0 ? (
        <div className="text-center py-20">
          <div className="w-20 h-20 mx-auto rounded-full bg-gray-50 flex items-center justify-center mb-4">
            <UserPlus size={36} className="text-gray-300" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            {search || filterStatus ? "לא נמצאו לידים" : "אין לידים עדיין"}
          </h3>
          <p className="text-gray-400 mb-6">לידים חדשים יופיעו כאן</p>
          {!search && !filterStatus && (
            <button onClick={() => setShowForm(true)}
              className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-xl text-sm font-medium">
              <Plus size={16} /> הוסף ליד ראשון
            </button>
          )}
        </div>
      ) : viewMode === "kanban" ? (
        /* Kanban View */
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {statusColumns.map((col) => {
            const columnLeads = leads.filter((l) => l.meetingStatus === col.value);
            return (
              <div key={col.value} className="min-h-[200px]">
                {/* Column header */}
                <div className="flex items-center gap-2 mb-3 px-1">
                  <span className="text-base">{col.emoji}</span>
                  <h3 className="text-sm font-semibold text-gray-900">{col.label}</h3>
                  <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-medium">{columnLeads.length}</span>
                </div>
                {/* Cards */}
                <div className="space-y-2">
                  {columnLeads.map((lead) => {
                    const source = sourceLabels[lead.source] || sourceLabels.manual;
                    return (
                      <div key={lead.id} className={`bg-white rounded-xl border p-4 hover:shadow-md transition-all duration-200 ${col.bgLight}`}>
                        <div className="flex items-start justify-between mb-2">
                          <h4 className="text-sm font-semibold text-gray-900">{lead.name || "ליד ללא שם"}</h4>
                          <div className="flex items-center gap-1">
                            {lead.meetingStatus !== "completed" && (
                              <button onClick={() => convertToCustomer(lead)} title="המר ללקוח"
                                className="p-1 text-gray-400 hover:text-emerald-600 rounded transition-colors">
                                <ArrowLeftRight size={13} />
                              </button>
                            )}
                            <button onClick={() => deleteLead(lead.id)}
                              className="p-1 text-gray-400 hover:text-red-500 rounded transition-colors">
                              <X size={13} />
                            </button>
                          </div>
                        </div>

                        {lead.phone && (
                          <p className="text-xs text-gray-500 flex items-center gap-1 mb-1">
                            <Phone size={11} /> {lead.phone}
                          </p>
                        )}
                        {lead.interest && (
                          <p className="text-xs text-gray-600 mb-2">💡 {lead.interest}</p>
                        )}

                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${source.color}`}>
                            {source.text}
                          </span>
                          <span className="text-[10px] text-gray-400">
                            {new Date(lead.createdAt).toLocaleDateString("he-IL")}
                          </span>
                        </div>

                        {/* Status change buttons */}
                        <div className="flex gap-1 mt-2">
                          {statusColumns
                            .filter((s) => s.value !== lead.meetingStatus)
                            .map((s) => (
                              <button key={s.value} onClick={() => updateStatus(lead.id, s.value)}
                                className="text-[10px] px-2 py-1 rounded-lg bg-gray-50 hover:bg-gray-100 text-gray-500 transition-colors truncate">
                                {s.emoji} {s.label}
                              </button>
                            ))}
                        </div>
                      </div>
                    );
                  })}
                  {columnLeads.length === 0 && (
                    <div className="text-center py-8 text-gray-300 text-xs">
                      אין לידים
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Table View */
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/50">
                <th className="text-right px-5 py-3 text-xs font-medium text-gray-500 uppercase">שם</th>
                <th className="text-right px-5 py-3 text-xs font-medium text-gray-500 uppercase">יצירת קשר</th>
                <th className="text-right px-5 py-3 text-xs font-medium text-gray-500 uppercase">עניין</th>
                <th className="text-right px-5 py-3 text-xs font-medium text-gray-500 uppercase">מקור</th>
                <th className="text-right px-5 py-3 text-xs font-medium text-gray-500 uppercase">סטטוס</th>
                <th className="text-right px-5 py-3 text-xs font-medium text-gray-500 uppercase">תאריך</th>
                <th className="px-5 py-3 w-20"></th>
              </tr>
            </thead>
            <tbody>
              {leads.map((lead) => {
                const status = statusColumns.find((s) => s.value === lead.meetingStatus) || statusColumns[0];
                const source = sourceLabels[lead.source] || sourceLabels.manual;
                return (
                  <tr key={lead.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                    <td className="px-5 py-3.5 font-medium text-gray-900">{lead.name || "—"}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2 text-gray-500 text-xs">
                        {lead.phone && <span className="flex items-center gap-1"><Phone size={12} /> {lead.phone}</span>}
                        {lead.email && <span className="flex items-center gap-1"><Mail size={12} /> {lead.email}</span>}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-gray-600">{lead.interest || "—"}</td>
                    <td className="px-5 py-3.5">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${source.color}`}>{source.text}</span>
                    </td>
                    <td className="px-5 py-3.5">
                      <select value={lead.meetingStatus} onChange={(e) => updateStatus(lead.id, e.target.value)}
                        className={`text-xs px-2.5 py-1 rounded-full font-medium border-0 ${status.bgLight} ${status.textColor} cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500`}>
                        {statusColumns.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                      </select>
                    </td>
                    <td className="px-5 py-3.5 text-gray-400 text-xs whitespace-nowrap">
                      {new Date(lead.createdAt).toLocaleDateString("he-IL")}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1">
                        <button onClick={() => convertToCustomer(lead)} title="המר ללקוח"
                          className="p-1.5 text-gray-400 hover:text-emerald-600 rounded-lg hover:bg-emerald-50 transition-colors">
                          <ArrowLeftRight size={14} />
                        </button>
                        <button onClick={() => deleteLead(lead.id)}
                          className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors">
                          <X size={14} />
                        </button>
                      </div>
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
