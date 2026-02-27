"use client";

import { useEffect, useState } from "react";
import { Users, Search, Phone, Mail, ShoppingBag } from "lucide-react";

interface Customer {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  city: string | null;
  source: string | null;
  createdAt: string;
  _count: { purchases: number };
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const params = search ? `?search=${encodeURIComponent(search)}` : "";
    fetch(`/api/customers${params}`).then((r) => r.json()).then(setCustomers).finally(() => setLoading(false));
  }, [search]);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">לקוחות</h1>
        <span className="text-sm text-gray-500">{customers.length} לקוחות</span>
      </div>

      <div className="relative mb-6">
        <Search size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input type="text" placeholder="חיפוש לקוחות..." value={search} onChange={(e) => setSearch(e.target.value)}
          className="w-full pr-10 pl-4 py-2.5 border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500" />
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">טוען...</div>
      ) : customers.length === 0 ? (
        <div className="text-center py-16">
          <Users size={48} className="mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-600 mb-2">אין עדיין לקוחות</h3>
          <p className="text-gray-400">לקוחות שרוכשים מוצרים יופיעו כאן</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-right px-4 py-3 text-xs font-medium text-gray-500 uppercase">שם</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-gray-500 uppercase">יצירת קשר</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-gray-500 uppercase">עיר</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-gray-500 uppercase">מקור</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-gray-500 uppercase">רכישות</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-gray-500 uppercase">הצטרף</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{c.name || "—"}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3 text-gray-500">
                      {c.phone && <span className="flex items-center gap-1"><Phone size={12} /> {c.phone}</span>}
                      {c.email && <span className="flex items-center gap-1"><Mail size={12} /> {c.email}</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{c.city || "—"}</td>
                  <td className="px-4 py-3 text-gray-500">{c.source || "—"}</td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-1 text-gray-600">
                      <ShoppingBag size={12} /> {c._count.purchases}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-400 text-xs">{new Date(c.createdAt).toLocaleDateString("he-IL")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
