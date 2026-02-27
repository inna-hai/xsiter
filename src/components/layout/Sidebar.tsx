"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  Users,
  Video,
  Megaphone,
  Settings,
  ChevronLeft,
  ChevronRight,
  X,
  Pencil,
} from "lucide-react";

interface SidebarProps {
  userName: string;
  isOpen: boolean;
  onClose: () => void;
}

const menuItems = [
  {
    label: "לוח בקרה",
    icon: BarChart3,
    href: "/dashboard",
  },
  {
    label: "תוכן",
    icon: BookOpen,
    href: "#",
    children: [
      { label: "קורסים", href: "/dashboard/courses" },
      { label: "פגישות 1 על 1", href: "/dashboard/meetings" },
      { label: "וובינרים", href: "/dashboard/webinars" },
    ],
  },
  {
    label: "CRM",
    icon: Users,
    href: "#",
    children: [
      { label: "לידים", href: "/dashboard/leads" },
      { label: "לקוחות", href: "/dashboard/customers" },
    ],
  },
  {
    label: "שיווק",
    icon: Megaphone,
    href: "/dashboard/marketing",
  },
  {
    label: "הגדרות",
    icon: Settings,
    href: "/dashboard/settings",
  },
];

export default function Sidebar({ userName, isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`
          fixed top-0 right-0 h-full w-[240px] bg-white border-l border-gray-200
          z-50 transition-transform duration-300
          lg:translate-x-0
          ${isOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0"}
        `}
      >
        {/* Logo */}
        <div className="p-6 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
              XSIT<span className="text-blue-600">ER</span>
            </h1>
            <button onClick={onClose} className="lg:hidden text-gray-400 hover:text-gray-600">
              <X size={20} />
            </button>
          </div>
        </div>

        {/* User */}
        <div className="p-4 border-b border-gray-100">
          <p className="text-sm text-gray-500">שלום, <span className="font-semibold text-gray-900">{userName}</span>!</p>
        </div>

        {/* Navigation */}
        <nav className="p-3 flex-1 overflow-y-auto">
          {menuItems.map((item) => (
            <div key={item.label} className="mb-1">
              {item.children ? (
                <ContentMenu item={item} pathname={pathname} />
              ) : (
                <Link
                  href={item.href}
                  className={`
                    flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium
                    transition-colors
                    ${pathname === item.href
                      ? "bg-blue-50 text-blue-700"
                      : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                    }
                  `}
                >
                  <item.icon size={18} />
                  <span>{item.label}</span>
                  <ChevronLeft size={14} className="mr-auto text-gray-400" />
                </Link>
              )}
            </div>
          ))}
        </nav>

        {/* Bottom */}
        <div className="p-4 border-t border-gray-100">
          <Link
            href="/dashboard/site"
            className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 transition-colors"
          >
            <Pencil size={14} />
            <span>האתר שלך</span>
          </Link>
        </div>
      </aside>
    </>
  );
}

function ContentMenu({ item, pathname }: { item: typeof menuItems[1]; pathname: string }) {
  const isActive = item.children?.some((child) => pathname === child.href);

  return (
    <div>
      <div
        className={`
          flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium
          ${isActive ? "text-blue-700" : "text-gray-600"}
        `}
      >
        <item.icon size={18} />
        <span>{item.label}</span>
        <ChevronLeft size={14} className="mr-auto text-gray-400" />
      </div>
      <div className="mr-8 space-y-0.5">
        {item.children?.map((child) => (
          <Link
            key={child.href}
            href={child.href}
            className={`
              block px-3 py-2 rounded-lg text-sm transition-colors
              ${pathname === child.href
                ? "bg-blue-50 text-blue-700 font-medium"
                : "text-gray-500 hover:bg-gray-50 hover:text-gray-700"
              }
            `}
          >
            {child.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
