"use client";

import { useState } from "react";
import Sidebar from "./Sidebar";
import { Menu, Bell } from "lucide-react";

interface User {
  id: string;
  name: string;
  email: string;
  subdomain: string;
  plan: string;
  avatarUrl?: string | null;
  trialEndsAt?: string | Date | null;
}

export default function DashboardShell({
  user,
  children,
}: {
  user: User;
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const daysLeft = user.trialEndsAt
    ? Math.max(0, Math.ceil((new Date(user.trialEndsAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : 0;

  return (
    <div className="min-h-screen bg-[#f8fafc]" dir="rtl">
      <Sidebar
        userName={user.name}
        plan={user.plan}
        avatarUrl={user.avatarUrl}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Main content */}
      <div className="lg:mr-[260px]">
        {/* Top bar */}
        <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-gray-100">
          <div className="flex items-center justify-between px-4 sm:px-6 h-14">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 text-gray-500 hover:text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <Menu size={20} />
              </button>

              {user.plan === "trial" ? (
                <div className="text-xs bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-700 px-3 py-1.5 rounded-full font-medium border border-blue-100">
                  ⏳ {daysLeft} ימים נותרו בתקופת הנסיון
                </div>
              ) : (
                <div className="text-xs bg-gradient-to-r from-amber-50 to-yellow-50 text-amber-700 px-3 py-1.5 rounded-full font-medium border border-amber-200">
                  ⭐ {user.plan === "business" ? "Business" : "Pro"}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors relative">
                <Bell size={18} />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full"></span>
              </button>
              <button className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs px-4 py-2 rounded-lg font-medium hover:from-blue-700 hover:to-indigo-700 transition-all shadow-sm">
                שדרג עכשיו ✨
              </button>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
