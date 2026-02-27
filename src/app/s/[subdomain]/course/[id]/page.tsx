"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight, BookOpen, Clock, Eye, Lock, CheckCircle } from "lucide-react";

interface Lesson {
  id: string;
  title: string;
  description: string | null;
  durationMinutes: number | null;
  sortOrder: number;
  isFreePreview: boolean;
}

interface Course {
  id: string;
  title: string;
  description: string | null;
  shortDescription: string | null;
  price: number;
  currency: string;
  imageUrl: string | null;
  lessons: Lesson[];
  creator: { name: string; avatarUrl: string | null; subdomain: string };
}

export default function CoursePublicPage() {
  const { subdomain, id } = useParams();
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/public/${subdomain}/course/${id}`)
      .then((r) => r.ok ? r.json() : null)
      .then(setCourse)
      .finally(() => setLoading(false));
  }, [subdomain, id]);

  if (loading) return <div className="min-h-screen flex items-center justify-center text-gray-400">טוען...</div>;
  if (!course) return <div className="min-h-screen flex items-center justify-center"><p className="text-gray-500">קורס לא נמצא</p></div>;

  const totalMinutes = course.lessons.reduce((sum, l) => sum + (l.durationMinutes || 0), 0);

  return (
    <div className="min-h-screen bg-[#f8f9fb]">
      {/* Header */}
      <div className="bg-gradient-to-bl from-blue-600 via-blue-700 to-indigo-800 text-white">
        <div className="max-w-4xl mx-auto px-6 py-12">
          <Link href={`/s/${subdomain}`} className="inline-flex items-center gap-1 text-blue-200 hover:text-white text-sm mb-4">
            <ArrowRight size={14} /> חזרה לעמוד של {course.creator.name}
          </Link>
          <h1 className="text-3xl font-bold mb-3">{course.title}</h1>
          {course.shortDescription && <p className="text-blue-200 text-lg mb-4">{course.shortDescription}</p>}
          <div className="flex items-center gap-4 text-sm text-blue-200">
            <span>{course.lessons.length} שיעורים</span>
            {totalMinutes > 0 && <span className="flex items-center gap-1"><Clock size={14} /> {totalMinutes} דקות</span>}
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 -mt-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Sidebar - Buy (mobile first) */}
          <div className="lg:hidden">
            <div className="bg-white rounded-2xl border border-gray-100 p-5 flex items-center justify-between">
              <span className="text-2xl font-bold text-gray-900">
                {course.price > 0 ? `₪${course.price}` : "חינם"}
              </span>
              <Link href={`/s/${subdomain}/checkout?type=course&id=${id}`}
                className="bg-blue-600 text-white px-6 py-2.5 rounded-xl font-semibold hover:bg-blue-700 transition-colors">
                {course.price > 0 ? "לרכישה" : "הרשמה חינם"}
              </Link>
            </div>
          </div>

          {/* Main content */}
          <div className="lg:col-span-2">
            {course.description && (
              <div className="bg-white rounded-2xl border border-gray-100 p-6 mb-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-3">על הקורס</h2>
                <p className="text-gray-600 whitespace-pre-line leading-relaxed">{course.description}</p>
              </div>
            )}

            {/* Lessons */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">תוכן הקורס</h2>
              <div className="space-y-2">
                {course.lessons.map((lesson, i) => (
                  <div key={lesson.id} className="flex items-center gap-3 p-3 rounded-lg bg-gray-50">
                    <span className="w-7 h-7 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold flex-shrink-0">
                      {i + 1}
                    </span>
                    <div className="flex-1">
                      <span className="text-sm font-medium text-gray-900">{lesson.title}</span>
                      {lesson.description && <p className="text-xs text-gray-500 mt-0.5">{lesson.description}</p>}
                    </div>
                    {lesson.durationMinutes && (
                      <span className="text-xs text-gray-400">{lesson.durationMinutes} דק׳</span>
                    )}
                    {lesson.isFreePreview ? (
                      <span className="flex items-center gap-1 text-xs text-green-600"><Eye size={12} /> חינם</span>
                    ) : (
                      <Lock size={12} className="text-gray-300" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar - Buy (desktop) */}
          <div className="hidden lg:block">
            <div className="bg-white rounded-2xl border border-gray-100 p-6 sticky top-6">
              {course.imageUrl && (
                <img src={course.imageUrl} alt={course.title} className="w-full rounded-xl mb-4 aspect-video object-cover" />
              )}
              <div className="text-center mb-4">
                <span className="text-4xl font-bold text-gray-900">
                  {course.price > 0 ? `₪${course.price}` : "חינם"}
                </span>
              </div>
              <Link href={`/s/${subdomain}/checkout?type=course&id=${id}`}
                className="block w-full bg-blue-600 text-white text-center py-3 rounded-xl font-semibold hover:bg-blue-700 transition-colors mb-3">
                {course.price > 0 ? "לרכישה" : "הרשמה חינם"}
              </Link>
              <div className="text-xs text-gray-400 space-y-1">
                <div className="flex items-center gap-2"><CheckCircle size={12} className="text-green-500" /> גישה מלאה לכל השיעורים</div>
                <div className="flex items-center gap-2"><CheckCircle size={12} className="text-green-500" /> {course.lessons.length} שיעורים</div>
                {totalMinutes > 0 && <div className="flex items-center gap-2"><CheckCircle size={12} className="text-green-500" /> {totalMinutes} דקות תוכן</div>}
              </div>
            </div>
          </div>
        </div>
      </div>

      <footer className="text-center py-8 text-sm text-gray-400 mt-8">
        נבנה עם <span className="font-semibold">Xsiter</span>
      </footer>
    </div>
  );
}
