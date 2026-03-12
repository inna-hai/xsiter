"use client";

import { useEffect, useState, useCallback } from "react";
import { Ticket, Plus, Copy, Trash2, Pencil, X, RefreshCw } from "lucide-react";

interface Coupon {
  id: string;
  code: string;
  discount: number;
  maxUses: number | null;
  usedCount: number;
  validUntil: string | null;
  active: boolean;
  createdAt: string;
}

function generateCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 8; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

type CouponStatus = "active" | "inactive" | "expired" | "maxed";

function getCouponStatus(coupon: Coupon): CouponStatus {
  if (!coupon.active) return "inactive";
  if (coupon.validUntil && new Date(coupon.validUntil) < new Date()) return "expired";
  if (coupon.maxUses && coupon.usedCount >= coupon.maxUses) return "maxed";
  return "active";
}

const statusConfig: Record<CouponStatus, { label: string; emoji: string; bg: string; text: string }> = {
  active: { label: "פעיל", emoji: "🟢", bg: "bg-emerald-50", text: "text-emerald-700" },
  inactive: { label: "לא פעיל", emoji: "🔴", bg: "bg-red-50", text: "text-red-700" },
  expired: { label: "פג תוקף", emoji: "🟡", bg: "bg-amber-50", text: "text-amber-700" },
  maxed: { label: "מיצה שימושים", emoji: "🟠", bg: "bg-orange-50", text: "text-orange-700" },
};

interface FormData {
  code: string;
  discount: number;
  maxUses: string;
  validUntil: string;
  active: boolean;
}

const emptyForm: FormData = { code: "", discount: 10, maxUses: "", validUntil: "", active: true };

export default function CouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<FormData>(emptyForm);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const loadCoupons = useCallback(() => {
    fetch("/api/coupons")
      .then((r) => r.json())
      .then(setCoupons)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { loadCoupons(); }, [loadCoupons]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  }

  function copyCode(code: string) {
    navigator.clipboard.writeText(code);
    showToast("הקוד הועתק!");
  }

  function openCreate() {
    setEditId(null);
    setForm({ ...emptyForm, code: generateCode() });
    setFormError("");
    setShowForm(true);
  }

  function openEdit(coupon: Coupon) {
    setEditId(coupon.id);
    setForm({
      code: coupon.code,
      discount: coupon.discount,
      maxUses: coupon.maxUses?.toString() || "",
      validUntil: coupon.validUntil ? coupon.validUntil.slice(0, 10) : "",
      active: coupon.active,
    });
    setFormError("");
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    setFormLoading(true);

    const payload = {
      code: form.code,
      discount: form.discount,
      maxUses: form.maxUses ? parseInt(form.maxUses) : null,
      validUntil: form.validUntil || null,
      active: form.active,
    };

    try {
      const url = editId ? `/api/coupons/${editId}` : "/api/coupons";
      const method = editId ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        setFormError(err.error || "שגיאה");
        setFormLoading(false);
        return;
      }

      const coupon = await res.json();
      if (editId) {
        setCoupons((prev) => prev.map((c) => (c.id === editId ? coupon : c)));
        showToast("הקופון עודכן!");
      } else {
        setCoupons((prev) => [coupon, ...prev]);
        showToast("הקופון נוצר!");
      }
      setShowForm(false);
    } catch {
      setFormError("שגיאה בשמירה");
    }
    setFormLoading(false);
  }

  async function deleteCoupon(id: string) {
    const res = await fetch(`/api/coupons/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const err = await res.json();
      showToast(err.error || "שגיאה במחיקה");
      setDeleteConfirm(null);
      return;
    }
    setCoupons((prev) => prev.filter((c) => c.id !== id));
    setDeleteConfirm(null);
    showToast("הקופון נמחק!");
  }

  async function toggleActive(coupon: Coupon) {
    const res = await fetch(`/api/coupons/${coupon.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !coupon.active }),
    });
    if (res.ok) {
      const updated = await res.json();
      setCoupons((prev) => prev.map((c) => (c.id === coupon.id ? updated : c)));
    }
  }

  function usageText(coupon: Coupon): string {
    if (coupon.maxUses) return `${coupon.usedCount}/${coupon.maxUses} שימושים`;
    return `${coupon.usedCount} שימושים (ללא הגבלה)`;
  }

  return (
    <div>
      {/* Toast */}
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] bg-gray-900 text-white px-5 py-2.5 rounded-xl text-sm font-medium shadow-lg animate-fade-in">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">קופונים</h1>
          <p className="text-sm text-gray-500 mt-1">{coupons.length} קופונים סה״כ</p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:from-blue-700 hover:to-indigo-700 transition-all shadow-sm shadow-blue-600/20"
        >
          <Plus size={16} /> קופון חדש
        </button>
      </div>

      {/* Create/Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-gray-900">
                {editId ? "עריכת קופון" : "קופון חדש"}
              </h3>
              <button onClick={() => setShowForm(false)} className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Code */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">קוד קופון</label>
                <div className="flex gap-2">
                  <input
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                    dir="ltr"
                    required
                    className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm tracking-wider"
                    placeholder="SUMMER25"
                  />
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, code: generateCode() })}
                    className="p-2.5 border border-gray-200 rounded-xl text-gray-500 hover:bg-gray-50 hover:text-gray-700 transition-colors"
                    title="צור קוד אקראי"
                  >
                    <RefreshCw size={16} />
                  </button>
                </div>
              </div>

              {/* Discount */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">אחוז הנחה</label>
                <div className="relative">
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={form.discount}
                    onChange={(e) => setForm({ ...form, discount: parseInt(e.target.value) || 0 })}
                    required
                    dir="ltr"
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">%</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {/* Max uses */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">מקסימום שימושים</label>
                  <input
                    type="number"
                    min={1}
                    value={form.maxUses}
                    onChange={(e) => setForm({ ...form, maxUses: e.target.value })}
                    dir="ltr"
                    placeholder="ללא הגבלה"
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* Valid until */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">תוקף עד</label>
                  <input
                    type="date"
                    value={form.validUntil}
                    onChange={(e) => setForm({ ...form, validUntil: e.target.value })}
                    dir="ltr"
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Active toggle */}
              <div className="flex items-center justify-between py-1">
                <label className="text-sm font-medium text-gray-700">קופון פעיל</label>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, active: !form.active })}
                  className={`relative w-11 h-6 rounded-full transition-colors ${form.active ? "bg-blue-600" : "bg-gray-200"}`}
                >
                  <span
                    className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${form.active ? "left-0.5" : "left-[22px]"}`}
                  />
                </button>
              </div>

              {formError && (
                <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{formError}</p>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={formLoading}
                  className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-2.5 rounded-xl text-sm font-medium hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 transition-all"
                >
                  {formLoading ? "שומר..." : editId ? "עדכן קופון" : "צור קופון"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-5 py-2.5 rounded-xl text-sm text-gray-600 border border-gray-200 hover:bg-gray-50 transition-colors"
                >
                  ביטול
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setDeleteConfirm(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">מחיקת קופון</h3>
            <p className="text-sm text-gray-500 mb-5">האם למחוק את הקופון? לא ניתן לשחזר פעולה זו.</p>
            <div className="flex gap-2">
              <button
                onClick={() => deleteCoupon(deleteConfirm)}
                className="flex-1 bg-red-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-red-700 transition-colors"
              >
                מחק
              </button>
              <button
                onClick={() => setDeleteConfirm(null)}
                className="px-5 py-2.5 rounded-xl text-sm text-gray-600 border border-gray-200 hover:bg-gray-50 transition-colors"
              >
                ביטול
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="flex items-center gap-4 p-5 border-b border-gray-50 animate-pulse">
              <div className="w-10 h-10 bg-gray-100 rounded-xl" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-gray-100 rounded w-24" />
                <div className="h-3 bg-gray-100 rounded w-40" />
              </div>
            </div>
          ))}
        </div>
      ) : coupons.length === 0 ? (
        <div className="text-center py-20">
          <div className="w-20 h-20 mx-auto rounded-full bg-gray-50 flex items-center justify-center mb-4">
            <Ticket size={36} className="text-gray-300" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">אין קופונים עדיין</h3>
          <p className="text-gray-400 mb-6">צור קופון הנחה ראשון ללקוחות שלך</p>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-xl text-sm font-medium"
          >
            <Plus size={16} /> צור קופון ראשון
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          {/* Table header */}
          <div className="hidden md:grid grid-cols-[1fr_auto_auto_auto_auto_auto] gap-4 px-5 py-3 border-b border-gray-100 bg-gray-50/50">
            <span className="text-xs font-medium text-gray-500 uppercase">קוד</span>
            <span className="text-xs font-medium text-gray-500 uppercase w-20 text-center">הנחה</span>
            <span className="text-xs font-medium text-gray-500 uppercase w-40 text-center">שימושים</span>
            <span className="text-xs font-medium text-gray-500 uppercase w-28 text-center">תוקף עד</span>
            <span className="text-xs font-medium text-gray-500 uppercase w-32 text-center">סטטוס</span>
            <span className="text-xs font-medium text-gray-500 uppercase w-28">פעולות</span>
          </div>

          {coupons.map((coupon) => {
            const status = getCouponStatus(coupon);
            const cfg = statusConfig[status];
            return (
              <div
                key={coupon.id}
                className="flex flex-col md:grid md:grid-cols-[1fr_auto_auto_auto_auto_auto] gap-2 md:gap-4 items-start md:items-center px-5 py-4 border-b border-gray-50 hover:bg-gray-50/50 transition-colors"
              >
                {/* Code */}
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center flex-shrink-0">
                    <Ticket size={18} className="text-blue-600" />
                  </div>
                  <div>
                    <button
                      onClick={() => copyCode(coupon.code)}
                      className="flex items-center gap-1.5 group"
                      title="העתק קוד"
                    >
                      <span className="font-mono font-bold text-gray-900 tracking-wider text-sm" dir="ltr">
                        {coupon.code}
                      </span>
                      <Copy size={13} className="text-gray-300 group-hover:text-blue-500 transition-colors" />
                    </button>
                    <p className="text-xs text-gray-400 md:hidden mt-0.5">{cfg.emoji} {cfg.label}</p>
                  </div>
                </div>

                {/* Discount */}
                <div className="w-20 text-center">
                  <span className="inline-flex items-center bg-violet-50 text-violet-700 px-2.5 py-1 rounded-lg text-sm font-bold">
                    {coupon.discount}%
                  </span>
                </div>

                {/* Uses */}
                <div className="w-40 text-center">
                  <span className="text-sm text-gray-600">{usageText(coupon)}</span>
                </div>

                {/* Valid until */}
                <div className="w-28 text-center">
                  <span className="text-sm text-gray-500">
                    {coupon.validUntil
                      ? new Date(coupon.validUntil).toLocaleDateString("he-IL")
                      : "—"}
                  </span>
                </div>

                {/* Status */}
                <div className="w-32 text-center hidden md:block">
                  <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${cfg.bg} ${cfg.text}`}>
                    {cfg.emoji} {cfg.label}
                  </span>
                </div>

                {/* Actions */}
                <div className="w-28 flex items-center gap-1">
                  <button
                    onClick={() => toggleActive(coupon)}
                    className={`relative w-9 h-5 rounded-full transition-colors flex-shrink-0 ${coupon.active ? "bg-blue-600" : "bg-gray-200"}`}
                    title={coupon.active ? "בטל" : "הפעל"}
                  >
                    <span
                      className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${coupon.active ? "left-0.5" : "left-[18px]"}`}
                    />
                  </button>
                  <button
                    onClick={() => openEdit(coupon)}
                    className="p-1.5 text-gray-400 hover:text-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
                    title="ערוך"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    onClick={() => setDeleteConfirm(coupon.id)}
                    className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors"
                    title="מחק"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
