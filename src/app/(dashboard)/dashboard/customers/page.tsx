"use client";

import { useEffect, useState } from "react";
import { Users, Search, Phone, Mail, ShoppingBag, Plus, ChevronDown, ChevronUp, X, UserPlus, Download, BookOpen, Copy, Check, Link2 } from "lucide-react";

interface Customer {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  city: string | null;
  source: string | null;
  createdAt: string;
  _count: { purchases: number };
  totalSpent: number;
  courseNames: string[];
  inviteLink: string | null;
}

const sourceLabels: Record<string, { text: string; color: string }> = {
  website: { text: "אתר", color: "bg-blue-50 text-blue-600" },
  whatsapp: { text: "וואטסאפ", color: "bg-green-50 text-green-600" },
  facebook: { text: "פייסבוק", color: "bg-indigo-50 text-indigo-600" },
  instagram: { text: "אינסטגרם", color: "bg-pink-50 text-pink-600" },
  manual: { text: "ידני", color: "bg-gray-100 text-gray-600" },
  checkout: { text: "רכישה", color: "bg-emerald-50 text-emerald-600" },
};

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [inviteLink, setInviteLink] = useState<{ name: string; link: string } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const params = search ? `?search=${encodeURIComponent(search)}` : "";
    fetch(`/api/customers${params}`).then((r) => r.json()).then(setCustomers).finally(() => setLoading(false));
  }, [search]);

  async function createCustomer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormLoading(true);
    const form = new FormData(e.currentTarget);
    const res = await fetch("/api/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.get("name"),
        email: form.get("email"),
        phone: form.get("phone"),
        city: form.get("city"),
        source: form.get("source") || "manual",
      }),
    });
    if (res.ok) {
      const customer = await res.json();
      setCustomers((prev) => [{ ...customer, _count: { purchases: 0 }, totalSpent: 0, courseNames: [] }, ...prev]);
      setShowModal(false);
      if (customer.inviteLink) {
        setInviteLink({ name: customer.name || "לקוח", link: customer.inviteLink });
      }
    }
    setFormLoading(false);
  }

  function exportCSV() {
    const BOM = "\uFEFF"; // UTF-8 BOM for Hebrew support in Excel
    const headers = ["שם", "אימייל", "טלפון", "עיר", "מקור", "רכישות", "סה״כ שולם", "קורסים", "הצטרף"];
    const rows = customers.map((c) => [
      c.name || "",
      c.email || "",
      c.phone || "",
      c.city || "",
      c.source ? (sourceLabels[c.source]?.text || c.source) : "",
      c._count.purchases.toString(),
      `₪${(c.totalSpent || 0).toLocaleString()}`,
      (c.courseNames || []).join("; "),
      new Date(c.createdAt).toLocaleDateString("he-IL"),
    ]);
    const csv = BOM + [headers, ...rows].map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `customers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function getInitials(name: string | null, email: string | null) {
    if (name) {
      const parts = name.split(" ");
      return parts.length > 1 ? parts[0][0] + parts[1][0] : name.substring(0, 2);
    }
    return email?.[0]?.toUpperCase() || "?";
  }

  const colors = ["bg-blue-500", "bg-emerald-500", "bg-violet-500", "bg-amber-500", "bg-rose-500", "bg-cyan-500"];

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">לקוחות</h1>
          <p className="text-sm text-gray-500 mt-1">{customers.length} לקוחות סה״כ</p>
        </div>
        <div className="flex items-center gap-2">
          {customers.length > 0 && (
            <button
              onClick={exportCSV}
              className="flex items-center gap-2 bg-white text-gray-700 px-4 py-2.5 rounded-xl text-sm font-medium border border-gray-200 hover:bg-gray-50 transition-all"
            >
              <Download size={14} />
              ייצא CSV
            </button>
          )}
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:from-blue-700 hover:to-indigo-700 transition-all shadow-sm shadow-blue-600/20"
          >
            <Plus size={16} />
            לקוח חדש
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input type="text" placeholder="חיפוש לפי שם, אימייל או טלפון..." value={search} onChange={(e) => setSearch(e.target.value)}
          className="w-full pr-10 pl-4 py-2.5 border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow" />
      </div>

      {/* Add Customer Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-gray-900">לקוח חדש</h3>
              <button onClick={() => setShowModal(false)} className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={createCustomer} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">שם</label>
                <input name="name" required className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">אימייל</label>
                <input name="email" type="email" dir="ltr" className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">טלפון</label>
                <input name="phone" dir="ltr" className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">עיר</label>
                  <input name="city" className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500" />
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
                  {formLoading ? "שומר..." : "הוסף לקוח"}
                </button>
                <button type="button" onClick={() => setShowModal(false)}
                  className="px-5 py-2.5 rounded-xl text-sm text-gray-600 border border-gray-200 hover:bg-gray-50 transition-colors">
                  ביטול
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Invite Link Modal */}
      {inviteLink && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => { setInviteLink(null); setCopied(false); }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                  <Link2 size={20} className="text-green-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900">לקוח נוצר בהצלחה!</h3>
              </div>
              <button onClick={() => { setInviteLink(null); setCopied(false); }} className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>
            <p className="text-sm text-gray-500 mb-4">שלחו את הלינק ל{inviteLink.name} (WhatsApp, מייל וכו׳). בלחיצה הלקוח/ה ייכנס/תיכנס אוטומטית:</p>
            <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
              <span className="text-xs text-gray-500 block mb-2">🔗 לינק כניסה</span>
              <p className="text-sm font-mono text-blue-600 break-all leading-relaxed" dir="ltr">{inviteLink.link}</p>
            </div>
            <div className="flex gap-2 mt-4">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(inviteLink.link);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  copied
                    ? "bg-green-50 text-green-600 border border-green-200"
                    : "bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-700 hover:to-indigo-700"
                }`}
              >
                {copied ? <><Check size={16} /> הועתק!</> : <><Copy size={16} /> העתק לינק</>}
              </button>
              <button
                onClick={() => { setInviteLink(null); setCopied(false); }}
                className="px-5 py-2.5 rounded-xl text-sm text-gray-600 border border-gray-200 hover:bg-gray-50 transition-colors"
              >
                סגור
              </button>
            </div>
            <p className="text-xs text-gray-400 mt-3 text-center">הלינק לא יוצג שוב — העתיקו אותו עכשיו</p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center gap-4 p-4 border-b border-gray-50 animate-pulse">
              <div className="w-10 h-10 bg-gray-100 rounded-full" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-gray-100 rounded w-32" />
                <div className="h-3 bg-gray-100 rounded w-48" />
              </div>
            </div>
          ))}
        </div>
      ) : customers.length === 0 ? (
        <div className="text-center py-20">
          <div className="w-20 h-20 mx-auto rounded-full bg-gray-50 flex items-center justify-center mb-4">
            <Users size={36} className="text-gray-300" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            {search ? "לא נמצאו לקוחות" : "אין עדיין לקוחות"}
          </h3>
          <p className="text-gray-400 mb-6 max-w-sm mx-auto">
            {search ? "נסה לשנות את החיפוש" : "לקוחות שרוכשים מוצרים יופיעו כאן"}
          </p>
          {!search && (
            <button onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-xl text-sm font-medium">
              <UserPlus size={16} /> הוסף לקוח ראשון
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          {/* Table header */}
          <div className="hidden md:grid grid-cols-[auto_1fr_1fr_auto_auto_auto_auto] gap-4 px-5 py-3 border-b border-gray-100 bg-gray-50/50">
            <div className="w-10" />
            <span className="text-xs font-medium text-gray-500 uppercase">שם</span>
            <span className="text-xs font-medium text-gray-500 uppercase">יצירת קשר</span>
            <span className="text-xs font-medium text-gray-500 uppercase">קורסים</span>
            <span className="text-xs font-medium text-gray-500 uppercase">סה״כ שולם</span>
            <span className="text-xs font-medium text-gray-500 uppercase">רכישות</span>
            <span className="text-xs font-medium text-gray-500 uppercase">הצטרף</span>
          </div>
          {customers.map((c, idx) => {
            const initials = getInitials(c.name, c.email);
            const colorClass = colors[idx % colors.length];
            const isExpanded = expandedId === c.id;
            const source = c.source ? sourceLabels[c.source] || { text: c.source, color: "bg-gray-100 text-gray-600" } : null;

            return (
              <div key={c.id}>
                <div
                  className={`flex flex-col md:grid md:grid-cols-[auto_1fr_1fr_auto_auto_auto_auto] gap-2 md:gap-4 items-start md:items-center px-5 py-4 border-b border-gray-50 hover:bg-gray-50/50 cursor-pointer transition-colors ${isExpanded ? "bg-blue-50/30" : ""}`}
                  onClick={() => setExpandedId(isExpanded ? null : c.id)}
                >
                  {/* Avatar */}
                  <div className={`w-10 h-10 rounded-full ${colorClass} flex items-center justify-center text-white text-sm font-bold flex-shrink-0`}>
                    {initials}
                  </div>
                  {/* Name */}
                  <div>
                    <p className="font-medium text-gray-900 text-sm">{c.name || "—"}</p>
                    <p className="text-xs text-gray-400 md:hidden">{c.email}</p>
                  </div>
                  {/* Contact */}
                  <div className="hidden md:flex items-center gap-3 text-gray-500 text-sm">
                    {c.email && <span className="flex items-center gap-1 truncate"><Mail size={13} /> {c.email}</span>}
                    {c.phone && <span className="flex items-center gap-1"><Phone size={13} /> {c.phone}</span>}
                  </div>
                  {/* Courses */}
                  <div className="hidden md:block">
                    {c.courseNames && c.courseNames.length > 0 ? (
                      <div className="flex items-center gap-1">
                        <BookOpen size={13} className="text-blue-500" />
                        <span className="text-xs text-gray-600 truncate max-w-[120px]" title={c.courseNames.join(", ")}>
                          {c.courseNames.length === 1 ? c.courseNames[0] : `${c.courseNames.length} קורסים`}
                        </span>
                      </div>
                    ) : (
                      <span className="text-gray-400 text-xs">—</span>
                    )}
                  </div>
                  {/* Total Spent */}
                  <div className="hidden md:block">
                    <span className="text-sm font-semibold text-gray-700">
                      {(c.totalSpent || 0) > 0 ? `₪${c.totalSpent.toLocaleString()}` : "—"}
                    </span>
                  </div>
                  {/* Purchases */}
                  <div className="hidden md:flex items-center gap-1 text-gray-600 text-sm">
                    <ShoppingBag size={14} className="text-gray-400" />
                    <span className="font-medium">{c._count.purchases}</span>
                  </div>
                  {/* Date */}
                  <span className="hidden md:block text-gray-400 text-xs whitespace-nowrap">
                    {new Date(c.createdAt).toLocaleDateString("he-IL")}
                  </span>
                </div>

                {/* Expanded details */}
                {isExpanded && (
                  <div className="px-5 py-4 bg-gray-50/50 border-b border-gray-100 md:pr-20">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="text-xs text-gray-500 block mb-1">אימייל</span>
                        <span className="text-gray-900 font-medium" dir="ltr">{c.email || "—"}</span>
                      </div>
                      <div>
                        <span className="text-xs text-gray-500 block mb-1">טלפון</span>
                        <span className="text-gray-900 font-medium" dir="ltr">{c.phone || "—"}</span>
                      </div>
                      <div>
                        <span className="text-xs text-gray-500 block mb-1">עיר</span>
                        <span className="text-gray-900 font-medium">{c.city || "—"}</span>
                      </div>
                      <div>
                        <span className="text-xs text-gray-500 block mb-1">סה״כ שולם</span>
                        <span className="text-gray-900 font-bold">{(c.totalSpent || 0) > 0 ? `₪${c.totalSpent.toLocaleString()}` : "₪0"}</span>
                      </div>
                    </div>
                    {c.inviteLink && (
                      <div className="mt-3 pt-3 border-t border-gray-200">
                        <span className="text-xs text-gray-500 block mb-1.5">🔗 לינק כניסה</span>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            readOnly
                            value={c.inviteLink}
                            dir="ltr"
                            className="flex-1 text-xs font-mono text-blue-600 bg-white border border-gray-200 rounded-lg px-3 py-2 truncate"
                            onClick={(e) => (e.target as HTMLInputElement).select()}
                          />
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              navigator.clipboard.writeText(c.inviteLink!);
                              setCopied(true);
                              setTimeout(() => setCopied(false), 2000);
                            }}
                            className="flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors whitespace-nowrap"
                          >
                            {copied ? <><Check size={12} /> הועתק</> : <><Copy size={12} /> העתק</>}
                          </button>
                        </div>
                      </div>
                    )}
                    {c.courseNames && c.courseNames.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-gray-200">
                        <span className="text-xs text-gray-500 block mb-1.5">קורסים שנרכשו</span>
                        <div className="flex flex-wrap gap-1.5">
                          {c.courseNames.map((name, i) => (
                            <span key={i} className="text-xs bg-blue-50 text-blue-600 px-2.5 py-1 rounded-full font-medium">
                              {name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
