"use client";

import { useState } from "react";
import Sidebar from "./Sidebar";
import { Menu } from "lucide-react";

interface User {
  id: string;
  name: string;
  email: string;
  subdomain: string;
  plan: string;
}

export default function DashboardShell({
  user,
  children,
}: {
  user: User;
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const daysLeft = 14; // TODO: calculate from trialEndsAt

  return (
    <div className="min-h-screen bg-[#f1f5f9]">
      <Sidebar
        userName={user.name}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Main content */}
      <div className="lg:mr-[240px]">
        {/* Top bar */}
        <header className="sticky top-0 z-30 bg-white/80 backdrop-blur border-b border-gray-200">
          <div className="flex items-center justify-between px-4 sm:px-6 h-14">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 text-gray-500 hover:text-gray-700"
              >
                <Menu size={20} />
              </button>

              {user.plan === "trial" && (
                <div className="text-xs bg-blue-50 text-blue-700 px-3 py-1 rounded-full font-medium">
                  {daysLeft} \ 14 Days left for your free trial
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button className="bg-blue-600 text-white text-xs px-3 py-1.5 rounded-lg font-medium hover:bg-blue-700 transition-colors">
                Upgrade plan ✨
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
