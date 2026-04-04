"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Users,
  DollarSign,
  UserPlus,
  Plus,
  Calendar,
  TrendingUp,
  ShoppingBag,
  Clock,
  GraduationCap,
  Percent,
} from "lucide-react";

interface Purchase {
  id: string;
  amount: number;
  createdAt: string;
  itemType: string;
  customer: { name: string | null; email: string | null };
  course?: { title: string } | null;
}

interface Enrollment {
  id: string;
  createdAt: string;
  customer: { name: string | null; email: string | null };
  course: { title: string } | null;
}

interface Stats {
  courses: number;
  meetings: number;
  webinars: number;
  customers: number;
  leads: number;
  totalRevenue: number;
  recentPurchases: Purchase[];
  activeStudents: number;
  convertedLeads: number;
  recentEnrollments: Enrollment[];
}

const MONTHS = ["ינו", "פבר", "מרץ", "אפר", "מאי", "יונ", "יול", "אוג", "ספט", "אוק", "נוב", "דצמ"];

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    fetch("/api/dashboard/stats").then((r) => r.json()).then(setStats);
  }, []);

  const monthlyRevenue = stats ? getMonthlyRevenue(stats.recentPurchases) : [];
  const conversionRate = stats && stats.leads > 0
    ? Math.round((stats.convertedLeads / stats.leads) * 100)
    : 0;

  const statCards = stats
    ? [
        { label: "סה״כ קורסים", value: stats.courses, icon: BookOpen, color: "from-blue-500 to-blue-600", bg: "bg-blue-50", href: "/dashboard/courses" },
        { label: "תלמידים פעילים", value: stats.activeStudents, icon: GraduationCap, color: "from-cyan-500 to-teal-600", bg: "bg-cyan-50", href: "/dashboard/customers" },
        { label: "הכנסות", value: `₪${stats.totalRevenue.toLocaleString()}`, icon: DollarSign, color: "from-violet-500 to-purple-600", bg: "bg-violet-50", href: "/dashboard/payments" },
        { label: "לידים פעילים", value: stats.leads, icon: UserPlus, color: "from-amber-500 to-orange-500", bg: "bg-amber-50", href: "/dashboard/leads" },
        { label: "לקוחות", value: stats.customers, icon: Users, color: "from-emerald-500 to-emerald-600", bg: "bg-emerald-50", href: "/dashboard/customers" },
        { label: "שיעור המרה", value: `${conversionRate}%`, icon: Percent, color: "from-rose-500 to-pink-600", bg: "bg-rose-50", href: "/dashboard/leads" },
      ]
    : [];

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">לוח בקרה</h1>
          <p className="text-sm text-gray-500 mt-1">סקירה כללית של העסק שלך</p>
        </div>
        <div className="flex items-center gap-2">
          <select className="text-sm border border-gray-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option>30 ימים אחרונים</option>
            <option>7 ימים אחרונים</option>
            <option>כל הזמן</option>
          </select>
        </div>
      </div>

      {!stats ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl p-6 border border-gray-100 animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-20 mb-3"></div>
              <div className="h-8 bg-gray-200 rounded w-16"></div>
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
            {statCards.map((stat, i) => (
              <Link key={i} href={stat.href} className="bg-white rounded-2xl p-5 border border-gray-100 hover:shadow-lg hover:shadow-gray-100 hover:border-gray-200 transition-all duration-200 group cursor-pointer block">
                <div className="flex items-start justify-between mb-4">
                  <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center shadow-sm`}>
                    <stat.icon size={20} className="text-white" />
                  </div>
                  <TrendingUp size={16} className="text-emerald-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <p className="text-sm text-gray-500 mb-1">{stat.label}</p>
                <span className="text-2xl font-bold text-gray-900">{stat.value}</span>
              </Link>
            ))}
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap gap-3 mb-8">
            <Link
              href="/dashboard/courses/new"
              className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:from-blue-700 hover:to-indigo-700 transition-all shadow-sm shadow-blue-600/20"
            >
              <Plus size={16} />
              צור קורס חדש
            </Link>
            <Link
              href="/dashboard/meetings"
              className="inline-flex items-center gap-2 bg-white text-gray-700 px-5 py-2.5 rounded-xl text-sm font-medium border border-gray-200 hover:bg-gray-50 hover:border-gray-300 transition-all"
            >
              <Calendar size={16} />
              הוסף פגישה
            </Link>
            <Link
              href="/dashboard/leads"
              className="inline-flex items-center gap-2 bg-white text-gray-700 px-5 py-2.5 rounded-xl text-sm font-medium border border-gray-200 hover:bg-gray-50 hover:border-gray-300 transition-all"
            >
              <UserPlus size={16} />
              ליד חדש
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            {/* Revenue Chart */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold text-gray-900">הכנסות</h2>
                <span className="text-sm text-gray-500">6 חודשים אחרונים</span>
              </div>
              <div className="flex items-end gap-3 h-48">
                {monthlyRevenue.map((m, i) => {
                  const maxVal = Math.max(...monthlyRevenue.map((x) => x.amount), 1);
                  const pct = (m.amount / maxVal) * 100;
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center gap-2">
                      <span className="text-xs text-gray-500 font-medium">
                        {m.amount > 0 ? `₪${m.amount.toLocaleString()}` : ""}
                      </span>
                      <div className="w-full flex justify-center">
                        <div
                          className="w-full max-w-[48px] rounded-t-lg bg-gradient-to-t from-blue-500 to-blue-400 transition-all duration-500 hover:from-blue-600 hover:to-blue-500"
                          style={{ height: `${Math.max(pct, 4)}%`, minHeight: "8px" }}
                        />
                      </div>
                      <span className="text-xs text-gray-400">{m.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Recent Activity */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">פעילות אחרונה</h2>
              {stats.recentPurchases.length === 0 ? (
                <div className="text-center py-8">
                  <Clock size={32} className="mx-auto text-gray-300 mb-2" />
                  <p className="text-sm text-gray-400">אין פעילות עדיין</p>
                </div>
              ) : (
                <div className="space-y-1">
                  {stats.recentPurchases.slice(0, 6).map((p) => (
                    <div key={p.id} className="flex items-center gap-3 py-3 border-b border-gray-50 last:border-0">
                      <div className="w-8 h-8 rounded-full bg-emerald-50 flex items-center justify-center flex-shrink-0">
                        <ShoppingBag size={14} className="text-emerald-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {p.customer?.name || p.customer?.email || "לקוח"}
                        </p>
                        <p className="text-xs text-gray-400">
                          {new Date(p.createdAt).toLocaleDateString("he-IL")}
                        </p>
                      </div>
                      <span className="text-sm font-semibold text-emerald-600">
                        +₪{p.amount.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Recent Enrollments */}
          {stats.recentEnrollments && stats.recentEnrollments.length > 0 && (
            <div className="bg-white rounded-2xl border border-gray-100 p-6 mb-8">
              <div className="flex items-center gap-2 mb-4">
                <GraduationCap size={18} className="text-blue-600" />
                <h2 className="text-lg font-semibold text-gray-900">הרשמות אחרונות לקורסים</h2>
              </div>
              <div className="space-y-3">
                {stats.recentEnrollments.map((e) => (
                  <div key={e.id} className="flex items-center gap-3 p-3 rounded-xl bg-gray-50/50 hover:bg-gray-50 transition-colors">
                    <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                      <GraduationCap size={16} className="text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {e.customer?.name || e.customer?.email || "תלמיד"}
                      </p>
                      <p className="text-xs text-gray-500 truncate">
                        נרשם ל: {e.course?.title || "קורס"}
                      </p>
                    </div>
                    <span className="text-xs text-gray-400 whitespace-nowrap">
                      {new Date(e.createdAt).toLocaleDateString("he-IL")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Empty state for new users */}
          {stats.courses === 0 && stats.meetings === 0 && stats.webinars === 0 && (
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-8 text-center border border-blue-100">
              <div className="text-4xl mb-3">🚀</div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">ברוך הבא ל-Xsiter!</h3>
              <p className="text-gray-600 mb-6 max-w-md mx-auto">
                התחל ליצור תוכן — קורסים, פגישות, או וובינרים — ותתחיל למכור!
              </p>
              <div className="flex justify-center gap-3">
                <Link
                  href="/dashboard/courses/new"
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-xl text-sm font-medium hover:from-blue-700 hover:to-indigo-700 shadow-sm"
                >
                  צור קורס ראשון
                </Link>
                <Link
                  href="/dashboard/meetings"
                  className="bg-white text-gray-700 px-6 py-3 rounded-xl text-sm font-medium border border-gray-200 hover:bg-gray-50"
                >
                  הוסף פגישה
                </Link>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function getMonthlyRevenue(purchases: Purchase[]) {
  const now = new Date();
  const months: { label: string; amount: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthIdx = d.getMonth();
    const amount = purchases
      .filter((p) => {
        const pd = new Date(p.createdAt);
        return pd.getMonth() === monthIdx && pd.getFullYear() === d.getFullYear();
      })
      .reduce((sum, p) => sum + (p.amount || 0), 0);
    months.push({ label: MONTHS[monthIdx], amount });
  }
  return months;
}
