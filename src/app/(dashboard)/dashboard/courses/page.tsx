"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, Plus, MoreVertical, Search, Users, Filter } from "lucide-react";

interface Course {
  id: string;
  title: string;
  description: string | null;
  price: number;
  currency: string;
  status: string;
  imageUrl: string | null;
  createdAt: string;
  lessons: { id: string }[];
  _count: { purchases: number };
}

const statusConfig: Record<string, { text: string; color: string; dot: string }> = {
  draft: { text: "טיוטה", color: "bg-gray-100 text-gray-600", dot: "bg-gray-400" },
  published: { text: "פעיל", color: "bg-emerald-50 text-emerald-700", dot: "bg-emerald-500" },
  archived: { text: "ארכיון", color: "bg-amber-50 text-amber-700", dot: "bg-amber-500" },
};

export default function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  useEffect(() => {
    fetch("/api/courses")
      .then((r) => r.json())
      .then(setCourses)
      .finally(() => setLoading(false));
  }, []);

  const filtered = courses.filter((c) => {
    const matchSearch = c.title.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || c.status === statusFilter;
    return matchSearch && matchStatus;
  });

  async function deleteCourse(id: string) {
    if (!confirm("למחוק את הקורס?")) return;
    await fetch(`/api/courses/${id}`, { method: "DELETE" });
    setCourses((prev) => prev.filter((c) => c.id !== id));
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">קורסים</h1>
          <p className="text-sm text-gray-500 mt-1">{courses.length} קורסים סה״כ</p>
        </div>
        <Link
          href="/dashboard/courses/new"
          className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:from-blue-700 hover:to-indigo-700 transition-all shadow-sm shadow-blue-600/20"
        >
          <Plus size={16} />
          קורס חדש
        </Link>
      </div>

      {/* Search + Filter */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="חיפוש קורסים..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pr-10 pl-4 py-2.5 border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
          />
        </div>
        <div className="flex gap-1 bg-white border border-gray-200 rounded-xl p-1">
          {[
            { value: "all", label: "הכל" },
            { value: "published", label: "פעיל" },
            { value: "draft", label: "טיוטה" },
            { value: "archived", label: "ארכיון" },
          ].map((f) => (
            <button
              key={f.value}
              onClick={() => setStatusFilter(f.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                statusFilter === f.value
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-gray-100 overflow-hidden animate-pulse">
              <div className="h-40 bg-gray-100" />
              <div className="p-5 space-y-3">
                <div className="h-5 bg-gray-100 rounded w-3/4" />
                <div className="h-4 bg-gray-100 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <div className="w-20 h-20 mx-auto rounded-full bg-gray-50 flex items-center justify-center mb-4">
            <BookOpen size={36} className="text-gray-300" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            {search || statusFilter !== "all" ? "לא נמצאו קורסים" : "עדיין אין קורסים"}
          </h3>
          <p className="text-gray-400 mb-6 max-w-sm mx-auto">
            {search || statusFilter !== "all"
              ? "נסה לשנות את החיפוש או הסינון"
              : "צור את הקורס הראשון שלך ותתחיל למכור!"}
          </p>
          {!search && statusFilter === "all" && (
            <Link
              href="/dashboard/courses/new"
              className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-xl text-sm font-medium hover:from-blue-700 hover:to-indigo-700 shadow-sm"
            >
              <Plus size={16} />
              קורס חדש
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((course) => {
            const status = statusConfig[course.status] || statusConfig.draft;
            return (
              <Link
                key={course.id}
                href={`/dashboard/courses/${course.id}`}
                className="bg-white rounded-2xl border border-gray-100 overflow-hidden hover:shadow-lg hover:shadow-gray-100 transition-all duration-200 group block"
              >
                {/* Image */}
                <div className="h-40 bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center relative overflow-hidden">
                  {course.imageUrl ? (
                    <img src={course.imageUrl} alt={course.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  ) : (
                    <BookOpen size={40} className="text-blue-300" />
                  )}
                  {/* Status badge overlay */}
                  <div className="absolute top-3 right-3">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium backdrop-blur-sm ${status.color}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
                      {status.text}
                    </span>
                  </div>
                </div>

                <div className="p-5">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-gray-900 line-clamp-1 group-hover:text-blue-600 transition-colors">{course.title}</h3>
                    <div className="relative" onClick={(e) => e.preventDefault()}>
                      <button className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors">
                        <MoreVertical size={16} />
                      </button>
                      <div className="absolute left-0 top-full bg-white border border-gray-200 rounded-xl shadow-xl py-1 hidden group-hover/menu:block z-10 min-w-[120px]">
                        <button onClick={() => deleteCourse(course.id)} className="block w-full text-right px-4 py-2 text-sm text-red-600 hover:bg-red-50">מחיקה</button>
                      </div>
                    </div>
                  </div>

                  {course.description && (
                    <p className="text-sm text-gray-500 line-clamp-2 mb-3">{course.description}</p>
                  )}

                  <div className="flex items-center justify-between text-sm mt-3 pt-3 border-t border-gray-100">
                    <div className="flex items-center gap-3 text-gray-500">
                      <span className="flex items-center gap-1">
                        📖 {course.lessons.length} שיעורים
                      </span>
                      <span className="flex items-center gap-1">
                        <Users size={13} /> {course._count.purchases}
                      </span>
                    </div>
                    <span className="font-bold text-gray-900 text-base">₪{course.price}</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
