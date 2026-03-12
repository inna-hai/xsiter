"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  Users,
  Video,
  Megaphone,
  Settings,
  ChevronLeft,
  X,
  Pencil,
  UserCircle,
  Crown,
  LogOut,
} from "lucide-react";

interface SidebarProps {
  userName: string;
  plan?: string;
  avatarUrl?: string | null;
  isOpen: boolean;
  onClose: () => void;
}

const menuItems = [
  {
    label: "לוח בקרה",
    icon: BarChart3,
    emoji: "📊",
    href: "/dashboard",
  },
  {
    label: "תוכן",
    icon: BookOpen,
    emoji: "📚",
    href: "#",
    children: [
      { label: "קורסים", href: "/dashboard/courses", emoji: "🎓" },
      { label: "פגישות 1 על 1", href: "/dashboard/meetings", emoji: "🤝" },
      { label: "וובינרים", href: "/dashboard/webinars", emoji: "🎥" },
    ],
  },
  {
    label: "CRM",
    icon: Users,
    emoji: "👥",
    href: "#",
    children: [
      { label: "לידים", href: "/dashboard/leads", emoji: "🎯" },
      { label: "לקוחות", href: "/dashboard/customers", emoji: "💼" },
      { label: "קופונים", href: "/dashboard/coupons", emoji: "🎟️" },
    ],
  },
  {
    label: "שיווק",
    icon: Megaphone,
    emoji: "📢",
    href: "/dashboard/marketing",
  },
  {
    label: "הגדרות",
    icon: Settings,
    emoji: "⚙️",
    href: "/dashboard/settings",
  },
];

export default function Sidebar({ userName, plan, avatarUrl, isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const planBadge = plan === "pro" ? { label: "Pro", color: "bg-gradient-to-r from-violet-500 to-purple-600 text-white" }
    : plan === "business" ? { label: "Business", color: "bg-gradient-to-r from-amber-500 to-orange-500 text-white" }
    : { label: "Trial", color: "bg-blue-50 text-blue-600 border border-blue-200" };

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`
          fixed top-0 right-0 h-full w-[260px] bg-white border-l border-gray-100
          z-50 transition-transform duration-300 flex flex-col shadow-xl lg:shadow-none
          lg:translate-x-0
          ${isOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0"}
        `}
      >
        {/* Logo */}
        <div className="p-5 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-black text-gray-900 tracking-tight">
              XSIT<span className="text-blue-600">ER</span>
            </h1>
            <button onClick={onClose} className="lg:hidden p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors">
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Navigation */}
        <nav className="p-3 flex-1 overflow-y-auto">
          {menuItems.map((item) => (
            <div key={item.label} className="mb-0.5">
              {item.children ? (
                <ContentMenu item={item} pathname={pathname} />
              ) : (
                <Link
                  href={item.href}
                  onClick={onClose}
                  className={`
                    flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium
                    transition-all duration-150
                    ${pathname === item.href
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                      : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                    }
                  `}
                >
                  <span className="text-base">{item.emoji}</span>
                  <span>{item.label}</span>
                  <ChevronLeft size={14} className={`mr-auto ${pathname === item.href ? "text-blue-200" : "text-gray-300"}`} />
                </Link>
              )}
            </div>
          ))}
        </nav>

        {/* Bottom: User + Plan */}
        <div className="p-4 border-t border-gray-100 space-y-3">
          {/* Your site link */}
          <Link
            href="/dashboard/site"
            className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 hover:border-gray-300 transition-all"
          >
            <Pencil size={14} />
            <span>האתר שלך</span>
            <span className="mr-auto text-gray-300">→</span>
          </Link>

          {/* User card */}
          <div className="flex items-center gap-3 px-3 py-3 rounded-xl bg-gray-50">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white text-sm font-bold overflow-hidden flex-shrink-0">
              {avatarUrl ? (
                <img src={avatarUrl} alt="" className="w-full h-full object-cover" />
              ) : (
                userName?.charAt(0)?.toUpperCase() || "U"
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-900 truncate">{userName}</p>
              <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${planBadge.color}`}>
                {plan === "pro" || plan === "business" ? <Crown size={10} /> : null}
                {planBadge.label}
              </span>
            </div>
            <button
              onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" });
                router.push("/login");
              }}
              title="התנתק"
              className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

function ContentMenu({ item, pathname }: { item: (typeof menuItems)[1]; pathname: string }) {
  const isActive = item.children?.some((child) => pathname === child.href || pathname.startsWith(child.href + "/"));

  return (
    <div>
      <div
        className={`
          flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium
          ${isActive ? "text-blue-700" : "text-gray-600"}
        `}
      >
        <span className="text-base">{item.emoji}</span>
        <span>{item.label}</span>
      </div>
      <div className="mr-9 space-y-0.5 pb-1">
        {item.children?.map((child) => (
          <Link
            key={child.href}
            href={child.href}
            className={`
              flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all duration-150
              ${pathname === child.href || pathname.startsWith(child.href + "/")
                ? "bg-blue-50 text-blue-700 font-medium"
                : "text-gray-500 hover:bg-gray-50 hover:text-gray-700"
              }
            `}
          >
            <span className="text-xs">{child.emoji}</span>
            {child.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
