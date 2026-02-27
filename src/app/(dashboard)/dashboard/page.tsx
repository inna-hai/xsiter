"use client";

import { useEffect, useState } from "react";
import { PlayCircle, Users, Video, DollarSign, Clock, UserCheck, UserPlus, TrendingUp, TrendingDown } from "lucide-react";

interface Stats {
  courses: number;
  meetings: number;
  webinars: number;
  customers: number;
  leads: number;
  totalRevenue: number;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    fetch("/api/dashboard/stats").then((r) => r.json()).then(setStats);
  }, []);

  const cards = stats ? [
    { label: "קורסים", value: stats.courses, icon: PlayCircle, color: "blue" },
    { label: "פגישות", value: stats.meetings, icon: Users, color: "blue" },
    { label: "וובינרים", value: stats.webinars, icon: Video, color: "blue" },
  ] : [];

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">לוח בקרה</h1>
        <div className="flex items-center gap-3">
          <select className="text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white">
            <option>כל הזמן</option>
            <option>7 ימים אחרונים</option>
            <option>30 ימים אחרונים</option>
          </select>
        </div>
      </div>

      {!stats ? (
        <div className="text-center py-12 text-gray-400">טוען...</div>
      ) : (
        <>
          {/* Top Row */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
            {/* Revenue donut */}
            <div className="bg-white rounded-2xl p-6 border border-gray-100 flex flex-col items-center justify-center">
              <div className="relative w-32 h-32">
                <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                  <circle cx="60" cy="60" r="50" fill="none" stroke="#e2e8f0" strokeWidth="12" />
                  <circle cx="60" cy="60" r="50" fill="none" stroke="#1e40af" strokeWidth="12"
                    strokeDasharray="314" strokeDashoffset={stats.totalRevenue > 0 ? "94" : "314"} strokeLinecap="round" />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold text-gray-900">₪{stats.totalRevenue.toLocaleString()}</span>
                  <span className="text-xs text-gray-500">סה&quot;כ הכנסות</span>
                </div>
              </div>
            </div>

            {/* Stat cards */}
            {cards.map((stat, i) => (
              <div key={i} className="bg-white rounded-2xl p-6 border border-gray-100">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">{stat.label}</p>
                    <span className="text-3xl font-bold text-gray-900">{stat.value}</span>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
                    <stat.icon size={20} className="text-blue-600" />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Bottom stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            <div className="bg-white rounded-2xl p-6 border border-gray-100 flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 mb-1">לקוחות פעילים</p>
                <span className="text-3xl font-bold text-gray-900">{stats.customers}</span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center">
                <UserCheck size={22} className="text-blue-600" />
              </div>
            </div>
            <div className="bg-white rounded-2xl p-6 border border-gray-100 flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 mb-1">לידים חדשים</p>
                <span className="text-3xl font-bold text-gray-900">{stats.leads}</span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center">
                <UserPlus size={22} className="text-blue-600" />
              </div>
            </div>
          </div>

          {/* Empty state hint */}
          {stats.courses === 0 && stats.meetings === 0 && stats.webinars === 0 && (
            <div className="bg-blue-50 rounded-2xl p-8 text-center">
              <h3 className="text-lg font-semibold text-blue-900 mb-2">ברוך הבא! 🎉</h3>
              <p className="text-blue-700 mb-4">התחל ליצור תוכן — קורסים, פגישות, או וובינרים — ותתחיל למכור!</p>
              <div className="flex justify-center gap-3">
                <a href="/dashboard/courses/new" className="bg-blue-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700">צור קורס</a>
                <a href="/dashboard/meetings" className="bg-white text-blue-700 px-5 py-2.5 rounded-lg text-sm font-medium border border-blue-200 hover:bg-blue-50">הוסף פגישה</a>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
