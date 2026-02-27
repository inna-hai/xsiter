"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, Plus, MoreVertical, Search } from "lucide-react";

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

export default function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/courses")
      .then((r) => r.json())
      .then(setCourses)
      .finally(() => setLoading(false));
  }, []);

  const filtered = courses.filter((c) =>
    c.title.toLowerCase().includes(search.toLowerCase())
  );

  const statusLabel: Record<string, { text: string; color: string }> = {
    draft: { text: "טיוטה", color: "bg-gray-100 text-gray-600" },
    published: { text: "פעיל", color: "bg-green-50 text-green-700" },
    archived: { text: "ארכיון", color: "bg-yellow-50 text-yellow-700" },
  };

  async function deleteCourse(id: string) {
    if (!confirm("למחוק את הקורס?")) return;
    await fetch(`/api/courses/${id}`, { method: "DELETE" });
    setCourses((prev) => prev.filter((c) => c.id !== id));
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">קורסים</h1>
        <Link
          href="/dashboard/courses/new"
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          <Plus size={16} />
          קורס חדש
        </Link>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          placeholder="חיפוש קורסים..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pr-10 pl-4 py-2.5 border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">טוען...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16">
          <BookOpen size={48} className="mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-600 mb-2">עדיין אין קורסים</h3>
          <p className="text-gray-400 mb-6">צור את הקורס הראשון שלך ותתחיל למכור!</p>
          <Link
            href="/dashboard/courses/new"
            className="inline-flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700"
          >
            <Plus size={16} />
            קורס חדש
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((course) => (
            <div key={course.id} className="bg-white rounded-2xl border border-gray-100 overflow-hidden hover:shadow-md transition-shadow">
              {/* Image */}
              <div className="h-40 bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center">
                {course.imageUrl ? (
                  <img src={course.imageUrl} alt={course.title} className="w-full h-full object-cover" />
                ) : (
                  <BookOpen size={40} className="text-blue-300" />
                )}
              </div>

              <div className="p-5">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-semibold text-gray-900 line-clamp-1">{course.title}</h3>
                  <div className="relative group">
                    <button className="p-1 text-gray-400 hover:text-gray-600">
                      <MoreVertical size={16} />
                    </button>
                    <div className="absolute left-0 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg py-1 hidden group-hover:block z-10 min-w-[120px]">
                      <Link href={`/dashboard/courses/${course.id}`} className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">עריכה</Link>
                      <button onClick={() => deleteCourse(course.id)} className="block w-full text-right px-4 py-2 text-sm text-red-600 hover:bg-red-50">מחיקה</button>
                    </div>
                  </div>
                </div>

                {course.description && (
                  <p className="text-sm text-gray-500 line-clamp-2 mb-3">{course.description}</p>
                )}

                <div className="flex items-center justify-between text-sm">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusLabel[course.status]?.color || "bg-gray-100"}`}>
                    {statusLabel[course.status]?.text || course.status}
                  </span>
                  <div className="flex items-center gap-3 text-gray-500">
                    <span>{course.lessons.length} שיעורים</span>
                    <span className="font-semibold text-gray-900">₪{course.price}</span>
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-gray-100 text-xs text-gray-400">
                  {course._count.purchases} רכישות
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
