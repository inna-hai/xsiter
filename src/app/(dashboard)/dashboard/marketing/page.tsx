"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Mail, Link2, Target, BarChart3, Plus, X, Trash2, Edit3,
  Send, Clock, FileText, Copy, Check, ToggleLeft, ToggleRight,
  Eye, MousePointerClick, Users, TrendingUp, DollarSign, Megaphone,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line,
} from "recharts";

// ─── Types ───

interface Campaign {
  id: string;
  subject: string;
  content: string;
  audience: string;
  status: string;
  scheduledAt: string | null;
  sentAt: string | null;
  sentCount: number;
  openCount: number;
  clickCount: number;
  createdAt: string;
}

interface AffiliateType {
  id: string;
  name: string;
  email: string;
  code: string;
  commissionRate: number;
  clicks: number;
  sales: number;
  earnings: number;
  active: boolean;
  createdAt: string;
}

interface PopupType {
  id: string;
  title: string;
  description: string | null;
  ctaText: string;
  trigger: string;
  targetPage: string;
  collectEmail: boolean;
  active: boolean;
  impressions: number;
  conversions: number;
  createdAt: string;
}

interface Analytics {
  overview: {
    totalPageViews: number;
    uniqueVisitors: number;
    conversionRate: number;
    totalRevenue: number;
  };
  courseViews: { name: string; views: number }[];
  dailyVisitors: { date: string; visitors: number }[];
  funnel: { stage: string; count: number }[];
}

type TabKey = "campaigns" | "affiliates" | "popups" | "analytics";

const tabs: { key: TabKey; label: string; icon: React.ReactNode }[] = [
  { key: "campaigns", label: "קמפיינים", icon: <Mail className="w-4 h-4" /> },
  { key: "affiliates", label: "שותפים", icon: <Link2 className="w-4 h-4" /> },
  { key: "popups", label: "פופאפים", icon: <Target className="w-4 h-4" /> },
  { key: "analytics", label: "אנליטיקס", icon: <BarChart3 className="w-4 h-4" /> },
];

const statusBadge: Record<string, { label: string; color: string }> = {
  draft: { label: "טיוטה", color: "bg-gray-100 text-gray-600" },
  scheduled: { label: "מתוזמן", color: "bg-amber-100 text-amber-700" },
  sent: { label: "נשלח", color: "bg-green-100 text-green-700" },
};

const audienceLabels: Record<string, string> = {
  all: "כל התלמידים",
  leads: "לידים",
};

const triggerLabels: Record<string, string> = {
  load: "בטעינת דף",
  exit: "בכוונת יציאה",
};

// ─── Main Page ───

export default function MarketingPage() {
  const [activeTab, setActiveTab] = useState<TabKey>("campaigns");

  return (
    <div dir="rtl" className="min-h-screen bg-gray-50 p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
            <Megaphone className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">שיווק</h1>
            <p className="text-sm text-gray-500">קמפיינים, שותפים, פופאפים ואנליטיקס</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-white rounded-xl p-1 shadow-sm border border-gray-100">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all flex-1 justify-center ${
                activeTab === tab.key
                  ? "bg-blue-500 text-white shadow-sm"
                  : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
              }`}
            >
              {tab.icon}
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === "campaigns" && <CampaignsTab />}
        {activeTab === "affiliates" && <AffiliatesTab />}
        {activeTab === "popups" && <PopupsTab />}
        {activeTab === "analytics" && <AnalyticsTab />}
      </div>
    </div>
  );
}

// ─── Campaigns Tab ───

function CampaignsTab() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Campaign | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  const load = useCallback(() => {
    fetch("/api/marketing/campaigns").then((r) => r.json()).then(setCampaigns).finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormLoading(true);
    const fd = new FormData(e.currentTarget);
    const scheduleType = fd.get("scheduleType");
    const body = {
      subject: fd.get("subject"),
      content: fd.get("content"),
      audience: fd.get("audience"),
      scheduledAt: scheduleType === "scheduled" ? fd.get("scheduledAt") : null,
      status: scheduleType === "now" ? "sent" : scheduleType === "scheduled" ? "scheduled" : "draft",
      sentAt: scheduleType === "now" ? new Date().toISOString() : null,
      sentCount: scheduleType === "now" ? Math.floor(Math.random() * 200) + 50 : 0,
    };

    if (editing) {
      const res = await fetch(`/api/marketing/campaigns/${editing.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const updated = await res.json();
      setCampaigns((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    } else {
      const res = await fetch("/api/marketing/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const created = await res.json();
      setCampaigns((prev) => [created, ...prev]);
    }
    setShowModal(false);
    setEditing(null);
    setFormLoading(false);
  }

  async function deleteCampaign(id: string) {
    if (!confirm("למחוק את הקמפיין?")) return;
    await fetch(`/api/marketing/campaigns/${id}`, { method: "DELETE" });
    setCampaigns((prev) => prev.filter((c) => c.id !== id));
  }

  function openEdit(c: Campaign) {
    setEditing(c);
    setShowModal(true);
  }

  if (loading) return <LoadingSkeleton />;

  return (
    <>
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{campaigns.length} קמפיינים</p>
        <button
          onClick={() => { setEditing(null); setShowModal(true); }}
          className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          <Plus className="w-4 h-4" />
          קמפיין חדש
        </button>
      </div>

      {campaigns.length === 0 ? (
        <EmptyState icon={<Mail className="w-8 h-8" />} text="אין קמפיינים עדיין" sub="צרו את הקמפיין הראשון שלכם" />
      ) : (
        <div className="space-y-3">
          {campaigns.map((c) => (
            <div key={c.id} className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-gray-900 truncate">{c.subject}</h3>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusBadge[c.status]?.color || "bg-gray-100 text-gray-600"}`}>
                      {statusBadge[c.status]?.label || c.status}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 truncate mb-3">{c.content.slice(0, 100)}</p>
                  <div className="flex items-center gap-4 text-xs text-gray-400">
                    <span className="flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      {audienceLabels[c.audience] || c.audience}
                    </span>
                    {c.status === "sent" && (
                      <>
                        <span className="flex items-center gap-1"><Send className="w-3 h-3" />{c.sentCount} נשלחו</span>
                        <span className="flex items-center gap-1"><Eye className="w-3 h-3" />{c.openCount} נפתחו</span>
                        <span className="flex items-center gap-1"><MousePointerClick className="w-3 h-3" />{c.clickCount} הקליקו</span>
                      </>
                    )}
                    {c.status === "scheduled" && c.scheduledAt && (
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(c.scheduledAt).toLocaleString("he-IL")}
                      </span>
                    )}
                    <span>{new Date(c.createdAt).toLocaleDateString("he-IL")}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 mr-2">
                  <button onClick={() => openEdit(c)} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                    <Edit3 className="w-4 h-4 text-gray-400" />
                  </button>
                  <button onClick={() => deleteCampaign(c.id)} className="p-2 hover:bg-red-50 rounded-lg transition-colors">
                    <Trash2 className="w-4 h-4 text-red-400" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <Modal title={editing ? "עריכת קמפיין" : "קמפיין חדש"} onClose={() => { setShowModal(false); setEditing(null); }}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField label="נושא">
              <input name="subject" defaultValue={editing?.subject || ""} required className="input-field" placeholder="נושא המייל" />
            </FormField>
            <FormField label="תוכן">
              <textarea name="content" defaultValue={editing?.content || ""} required rows={5} className="input-field resize-none" placeholder="תוכן ההודעה..." />
            </FormField>
            <FormField label="קהל יעד">
              <select name="audience" defaultValue={editing?.audience || "all"} className="input-field">
                <option value="all">כל התלמידים</option>
                <option value="leads">לידים</option>
              </select>
            </FormField>
            <FormField label="תזמון">
              <select name="scheduleType" defaultValue={editing?.status === "scheduled" ? "scheduled" : "draft"} className="input-field" onChange={(e) => {
                const dateInput = e.target.form?.querySelector<HTMLInputElement>("[name=scheduledAt]");
                if (dateInput) dateInput.style.display = e.target.value === "scheduled" ? "block" : "none";
              }}>
                <option value="draft">שמור כטיוטה</option>
                <option value="now">שלח עכשיו</option>
                <option value="scheduled">תזמן לתאריך</option>
              </select>
              <input
                type="datetime-local"
                name="scheduledAt"
                defaultValue={editing?.scheduledAt?.slice(0, 16) || ""}
                className="input-field mt-2"
                style={{ display: editing?.status === "scheduled" ? "block" : "none" }}
              />
            </FormField>
            <div className="flex gap-2 pt-2">
              <button type="submit" disabled={formLoading} className="btn-primary flex-1">
                {formLoading ? "שומר..." : editing ? "עדכן" : "צור קמפיין"}
              </button>
              <button type="button" onClick={() => { setShowModal(false); setEditing(null); }} className="btn-secondary">
                ביטול
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

// ─── Affiliates Tab ───

function AffiliatesTab() {
  const [affiliates, setAffiliates] = useState<AffiliateType[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [programEnabled, setProgramEnabled] = useState(true);
  const [commissionRate, setCommissionRate] = useState(20);

  const load = useCallback(() => {
    fetch("/api/marketing/affiliates").then((r) => r.json()).then(setAffiliates).finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormLoading(true);
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/marketing/affiliates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: fd.get("name"),
        email: fd.get("email"),
        commissionRate,
      }),
    });
    const created = await res.json();
    setAffiliates((prev) => [created, ...prev]);
    setShowModal(false);
    setFormLoading(false);
  }

  async function toggleActive(aff: AffiliateType) {
    const res = await fetch(`/api/marketing/affiliates/${aff.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !aff.active }),
    });
    const updated = await res.json();
    setAffiliates((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
  }

  async function deleteAffiliate(id: string) {
    if (!confirm("למחוק את השותף?")) return;
    await fetch(`/api/marketing/affiliates/${id}`, { method: "DELETE" });
    setAffiliates((prev) => prev.filter((a) => a.id !== id));
  }

  function copyLink(aff: AffiliateType) {
    const link = `${window.location.origin}?ref=${aff.code}`;
    navigator.clipboard.writeText(link);
    setCopiedId(aff.id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  if (loading) return <LoadingSkeleton />;

  return (
    <>
      {/* Program Settings */}
      <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-semibold text-gray-900">תוכנית שותפים</h3>
            <p className="text-sm text-gray-500">אפשרו לשותפים להביא לקוחות ולקבל עמלה</p>
          </div>
          <button onClick={() => setProgramEnabled(!programEnabled)} className="transition-colors">
            {programEnabled ? (
              <ToggleRight className="w-10 h-10 text-blue-500" />
            ) : (
              <ToggleLeft className="w-10 h-10 text-gray-300" />
            )}
          </button>
        </div>
        {programEnabled && (
          <div className="flex items-center gap-3 pt-3 border-t border-gray-100">
            <label className="text-sm text-gray-600">אחוז עמלה:</label>
            <div className="flex items-center gap-1">
              <input
                type="number"
                value={commissionRate}
                onChange={(e) => setCommissionRate(Number(e.target.value))}
                min={1}
                max={100}
                className="w-16 px-2 py-1 border border-gray-200 rounded-lg text-center text-sm"
              />
              <span className="text-sm text-gray-500">%</span>
            </div>
          </div>
        )}
      </div>

      {programEnabled && (
        <>
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">{affiliates.length} שותפים</p>
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
            >
              <Plus className="w-4 h-4" />
              הוסף שותף
            </button>
          </div>

          {affiliates.length === 0 ? (
            <EmptyState icon={<Link2 className="w-8 h-8" />} text="אין שותפים עדיין" sub="הוסיפו את השותף הראשון" />
          ) : (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100 bg-gray-50/50">
                      <th className="text-right px-4 py-3 font-medium text-gray-500">שם</th>
                      <th className="text-right px-4 py-3 font-medium text-gray-500">אימייל</th>
                      <th className="text-right px-4 py-3 font-medium text-gray-500">קוד</th>
                      <th className="text-center px-4 py-3 font-medium text-gray-500">קליקים</th>
                      <th className="text-center px-4 py-3 font-medium text-gray-500">מכירות</th>
                      <th className="text-center px-4 py-3 font-medium text-gray-500">רווחים</th>
                      <th className="text-center px-4 py-3 font-medium text-gray-500">סטטוס</th>
                      <th className="text-center px-4 py-3 font-medium text-gray-500">פעולות</th>
                    </tr>
                  </thead>
                  <tbody>
                    {affiliates.map((aff) => (
                      <tr key={aff.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                        <td className="px-4 py-3 font-medium text-gray-900">{aff.name}</td>
                        <td className="px-4 py-3 text-gray-500">{aff.email}</td>
                        <td className="px-4 py-3">
                          <code className="bg-gray-100 px-2 py-0.5 rounded text-xs">{aff.code}</code>
                        </td>
                        <td className="px-4 py-3 text-center">{aff.clicks}</td>
                        <td className="px-4 py-3 text-center">{aff.sales}</td>
                        <td className="px-4 py-3 text-center font-medium">₪{aff.earnings.toFixed(0)}</td>
                        <td className="px-4 py-3 text-center">
                          <button onClick={() => toggleActive(aff)}>
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${aff.active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                              {aff.active ? "פעיל" : "מושבת"}
                            </span>
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center gap-1">
                            <button onClick={() => copyLink(aff)} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors" title="העתק קישור">
                              {copiedId === aff.id ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4 text-gray-400" />}
                            </button>
                            <button onClick={() => deleteAffiliate(aff.id)} className="p-1.5 hover:bg-red-50 rounded-lg transition-colors" title="מחק">
                              <Trash2 className="w-4 h-4 text-red-400" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Modal */}
      {showModal && (
        <Modal title="הוסף שותף" onClose={() => setShowModal(false)}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField label="שם">
              <input name="name" required className="input-field" placeholder="שם השותף" />
            </FormField>
            <FormField label="אימייל">
              <input name="email" type="email" required className="input-field" placeholder="email@example.com" />
            </FormField>
            <div className="flex gap-2 pt-2">
              <button type="submit" disabled={formLoading} className="btn-primary flex-1">
                {formLoading ? "שומר..." : "הוסף שותף"}
              </button>
              <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">
                ביטול
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

// ─── Popups Tab ───

function PopupsTab() {
  const [popups, setPopups] = useState<PopupType[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<PopupType | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  const load = useCallback(() => {
    fetch("/api/marketing/popups").then((r) => r.json()).then(setPopups).finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormLoading(true);
    const fd = new FormData(e.currentTarget);
    const triggerType = fd.get("triggerType") as string;
    const delaySeconds = fd.get("delaySeconds") as string;
    const trigger = triggerType === "delay" ? `delay:${delaySeconds || "5"}` : triggerType;

    const body = {
      title: fd.get("title"),
      description: fd.get("description") || null,
      ctaText: fd.get("ctaText") || "הירשמו עכשיו",
      trigger,
      targetPage: fd.get("targetPage") || "all",
      collectEmail: fd.get("collectEmail") === "on",
    };

    if (editing) {
      const res = await fetch(`/api/marketing/popups/${editing.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const updated = await res.json();
      setPopups((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    } else {
      const res = await fetch("/api/marketing/popups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const created = await res.json();
      setPopups((prev) => [created, ...prev]);
    }
    setShowModal(false);
    setEditing(null);
    setFormLoading(false);
  }

  async function toggleActive(popup: PopupType) {
    const res = await fetch(`/api/marketing/popups/${popup.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !popup.active }),
    });
    const updated = await res.json();
    setPopups((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  }

  async function deletePopup(id: string) {
    if (!confirm("למחוק את הפופאפ?")) return;
    await fetch(`/api/marketing/popups/${id}`, { method: "DELETE" });
    setPopups((prev) => prev.filter((p) => p.id !== id));
  }

  function getTriggerLabel(trigger: string) {
    if (trigger.startsWith("delay:")) return `אחרי ${trigger.split(":")[1]} שניות`;
    return triggerLabels[trigger] || trigger;
  }

  if (loading) return <LoadingSkeleton />;

  return (
    <>
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{popups.length} פופאפים</p>
        <button
          onClick={() => { setEditing(null); setShowModal(true); }}
          className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          <Plus className="w-4 h-4" />
          פופאפ חדש
        </button>
      </div>

      {popups.length === 0 ? (
        <EmptyState icon={<Target className="w-8 h-8" />} text="אין פופאפים עדיין" sub="צרו פופאפ ללכידת לידים" />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {popups.map((p) => (
            <div key={p.id} className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-gray-900 truncate">{p.title}</h3>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${p.active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                      {p.active ? "פעיל" : "מושבת"}
                    </span>
                  </div>
                  {p.description && <p className="text-sm text-gray-500 truncate">{p.description}</p>}
                </div>
                <div className="flex items-center gap-1 mr-2">
                  <button onClick={() => toggleActive(p)} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                    {p.active ? <ToggleRight className="w-5 h-5 text-blue-500" /> : <ToggleLeft className="w-5 h-5 text-gray-300" />}
                  </button>
                  <button onClick={() => { setEditing(p); setShowModal(true); }} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                    <Edit3 className="w-4 h-4 text-gray-400" />
                  </button>
                  <button onClick={() => deletePopup(p.id)} className="p-2 hover:bg-red-50 rounded-lg transition-colors">
                    <Trash2 className="w-4 h-4 text-red-400" />
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded-lg">{getTriggerLabel(p.trigger)}</span>
                <span className="bg-purple-50 text-purple-600 px-2 py-1 rounded-lg">CTA: {p.ctaText}</span>
                {p.collectEmail && <span className="bg-green-50 text-green-600 px-2 py-1 rounded-lg">📧 איסוף מיילים</span>}
              </div>
              <div className="flex gap-4 mt-3 pt-3 border-t border-gray-100 text-xs text-gray-400">
                <span className="flex items-center gap-1"><Eye className="w-3 h-3" />{p.impressions} חשיפות</span>
                <span className="flex items-center gap-1"><MousePointerClick className="w-3 h-3" />{p.conversions} המרות</span>
                <span>{p.impressions > 0 ? ((p.conversions / p.impressions) * 100).toFixed(1) : 0}% המרה</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <Modal title={editing ? "עריכת פופאפ" : "פופאפ חדש"} onClose={() => { setShowModal(false); setEditing(null); }}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField label="כותרת">
              <input name="title" defaultValue={editing?.title || ""} required className="input-field" placeholder="כותרת הפופאפ" />
            </FormField>
            <FormField label="תיאור">
              <textarea name="description" defaultValue={editing?.description || ""} rows={3} className="input-field resize-none" placeholder="תיאור קצר (אופציונלי)" />
            </FormField>
            <FormField label="טקסט כפתור CTA">
              <input name="ctaText" defaultValue={editing?.ctaText || "הירשמו עכשיו"} className="input-field" />
            </FormField>
            <FormField label="טריגר">
              <select
                name="triggerType"
                defaultValue={editing?.trigger.startsWith("delay:") ? "delay" : editing?.trigger || "load"}
                className="input-field"
                onChange={(e) => {
                  const delayInput = e.target.form?.querySelector<HTMLDivElement>("[data-delay-input]");
                  if (delayInput) delayInput.style.display = e.target.value === "delay" ? "block" : "none";
                }}
              >
                <option value="load">בטעינת הדף</option>
                <option value="delay">אחרי X שניות</option>
                <option value="exit">בכוונת יציאה</option>
              </select>
              <div
                data-delay-input=""
                className="mt-2"
                style={{ display: editing?.trigger.startsWith("delay:") ? "block" : "none" }}
              >
                <input
                  name="delaySeconds"
                  type="number"
                  defaultValue={editing?.trigger.startsWith("delay:") ? editing.trigger.split(":")[1] : "5"}
                  min={1}
                  className="input-field"
                  placeholder="שניות"
                />
              </div>
            </FormField>
            <FormField label="דף יעד">
              <select name="targetPage" defaultValue={editing?.targetPage || "all"} className="input-field">
                <option value="all">כל הדפים</option>
              </select>
            </FormField>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" name="collectEmail" defaultChecked={editing?.collectEmail ?? true} className="w-4 h-4 rounded border-gray-300 text-blue-500 focus:ring-blue-500" />
              <span className="text-sm text-gray-700">איסוף כתובות מייל</span>
            </label>
            <div className="flex gap-2 pt-2">
              <button type="submit" disabled={formLoading} className="btn-primary flex-1">
                {formLoading ? "שומר..." : editing ? "עדכן" : "צור פופאפ"}
              </button>
              <button type="button" onClick={() => { setShowModal(false); setEditing(null); }} className="btn-secondary">
                ביטול
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

// ─── Analytics Tab ───

const FUNNEL_COLORS = ["#3b82f6", "#6366f1", "#8b5cf6", "#a855f7"];

function AnalyticsTab() {
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/marketing/analytics").then((r) => r.json()).then(setData).finally(() => setLoading(false));
  }, []);

  if (loading || !data) return <LoadingSkeleton />;

  const overviewCards = [
    { label: "צפיות בדף", value: data.overview.totalPageViews.toLocaleString(), icon: <Eye className="w-5 h-5 text-blue-500" />, bg: "bg-blue-50" },
    { label: "מבקרים ייחודיים", value: data.overview.uniqueVisitors.toLocaleString(), icon: <Users className="w-5 h-5 text-purple-500" />, bg: "bg-purple-50" },
    { label: "אחוז המרה", value: `${data.overview.conversionRate}%`, icon: <TrendingUp className="w-5 h-5 text-green-500" />, bg: "bg-green-50" },
    { label: "הכנסות", value: `₪${data.overview.totalRevenue.toLocaleString()}`, icon: <DollarSign className="w-5 h-5 text-amber-500" />, bg: "bg-amber-50" },
  ];

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {overviewCards.map((card) => (
          <div key={card.label} className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
            <div className={`w-10 h-10 ${card.bg} rounded-lg flex items-center justify-center mb-3`}>
              {card.icon}
            </div>
            <p className="text-2xl font-bold text-gray-900">{card.value}</p>
            <p className="text-xs text-gray-500 mt-1">{card.label}</p>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid md:grid-cols-2 gap-4">
        {/* Bar Chart - Course Views */}
        <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
          <h3 className="font-semibold text-gray-900 mb-4">צפיות לפי קורס</h3>
          {data.courseViews.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">אין נתונים עדיין</p>
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={data.courseViews} layout="vertical" margin={{ left: 10, right: 10 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" />
                <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 12 }} />
                <Tooltip formatter={(value) => [`${value} צפיות`, ""]} />
                <Bar dataKey="views" fill="#3b82f6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Line Chart - Daily Visitors */}
        <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
          <h3 className="font-semibold text-gray-900 mb-4">מבקרים יומיים (30 ימים)</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={data.dailyVisitors}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(value) => [`${value} מבקרים`, ""]} />
              <Line type="monotone" dataKey="visitors" stroke="#3b82f6" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Funnel */}
      <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
        <h3 className="font-semibold text-gray-900 mb-4">משפך המרות</h3>
        <div className="grid grid-cols-4 gap-2">
          {data.funnel.map((step, i) => (
            <div key={step.stage} className="text-center">
              <div
                className="mx-auto rounded-xl flex items-center justify-center text-white font-bold text-lg mb-2"
                style={{
                  backgroundColor: FUNNEL_COLORS[i],
                  width: `${100 - i * 15}%`,
                  height: 60,
                }}
              >
                {step.count}
              </div>
              <p className="text-sm font-medium text-gray-700">{step.stage}</p>
              {i < data.funnel.length - 1 && data.funnel[i].count > 0 && (
                <p className="text-xs text-gray-400 mt-1">
                  {((data.funnel[i + 1].count / data.funnel[i].count) * 100).toFixed(0)}% →
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Shared Components ───

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <div
        className="relative bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6"
        onClick={(e) => e.stopPropagation()}
        dir="rtl"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-gray-900">{title}</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      {children}
    </div>
  );
}

function EmptyState({ icon, text, sub }: { icon: React.ReactNode; text: string; sub: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-12 shadow-sm text-center">
      <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4 text-gray-400">
        {icon}
      </div>
      <p className="text-gray-600 font-medium">{text}</p>
      <p className="text-sm text-gray-400 mt-1">{sub}</p>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2, 3].map((i) => (
        <div key={i} className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/3 mb-3" />
          <div className="h-3 bg-gray-100 rounded w-2/3 mb-2" />
          <div className="h-3 bg-gray-100 rounded w-1/2" />
        </div>
      ))}
    </div>
  );
}
