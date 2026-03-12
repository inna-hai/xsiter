"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight, BookOpen, Clock, Eye, Lock, CheckCircle, User, Play, BarChart3, GraduationCap } from "lucide-react";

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

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[#f8f9fb]">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <span className="text-sm text-gray-400">טוען...</span>
      </div>
    </div>
  );

  if (!course) return (
    <div className="min-h-screen flex items-center justify-center bg-[#f8f9fb]">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-gray-200 mb-3">404</h1>
        <p className="text-gray-500 text-lg">קורס לא נמצא</p>
      </div>
    </div>
  );

  const totalMinutes = course.lessons.reduce((sum, l) => sum + (l.durationMinutes || 0), 0);
  const freePreviewCount = course.lessons.filter(l => l.isFreePreview).length;
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  const durationText = hours > 0 ? `${hours} שעות ${mins > 0 ? `ו-${mins} דקות` : ""}` : `${mins} דקות`;

  return (
    <div className="min-h-screen bg-[#f8f9fb]">
      {/* Hero */}
      <div className="relative overflow-hidden bg-gradient-to-bl from-blue-600 via-blue-700 to-indigo-800 text-white">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBvcGFjaXR5PSIuMDUiPjxjaXJjbGUgY3g9IjMwIiBjeT0iMzAiIHI9IjIiIGZpbGw9IndoaXRlIi8+PC9nPjwvc3ZnPg==')] opacity-40" />
        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <Link href={`/s/${subdomain}`} className="inline-flex items-center gap-1.5 text-blue-200 hover:text-white text-sm mb-6 transition-colors">
            <ArrowRight size={14} /> חזרה לעמוד של {course.creator.name}
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold mb-4 leading-tight">{course.title}</h1>
              {course.shortDescription && (
                <p className="text-blue-100 text-lg leading-relaxed mb-6">{course.shortDescription}</p>
              )}

              {/* Stats */}
              <div className="flex flex-wrap items-center gap-4 text-sm text-blue-200">
                <span className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-full">
                  <BookOpen size={14} /> {course.lessons.length} שיעורים
                </span>
                {totalMinutes > 0 && (
                  <span className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-full">
                    <Clock size={14} /> {durationText}
                  </span>
                )}
                <span className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-full">
                  <GraduationCap size={14} /> כל הרמות
                </span>
              </div>

              {/* Creator */}
              <div className="flex items-center gap-3 mt-8">
                <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center overflow-hidden">
                  {course.creator.avatarUrl ? (
                    <img src={course.creator.avatarUrl} alt={course.creator.name} className="w-full h-full object-cover" />
                  ) : (
                    <User size={18} className="text-white/60" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-medium">{course.creator.name}</p>
                  <p className="text-xs text-blue-200">מדריך/ה</p>
                </div>
              </div>
            </div>

            {/* Course image (desktop) */}
            <div className="hidden lg:block">
              {course.imageUrl ? (
                <img src={course.imageUrl} alt={course.title} className="w-full rounded-2xl aspect-video object-cover shadow-2xl ring-1 ring-white/10" />
              ) : (
                <div className="w-full rounded-2xl aspect-video bg-white/10 flex items-center justify-center">
                  <BookOpen size={64} className="text-white/20" />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Mobile Buy Card */}
          <div className="lg:hidden">
            <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-3xl font-bold text-gray-900">
                  {course.price > 0 ? `₪${course.price}` : <span className="text-green-600">חינם</span>}
                </span>
              </div>
              <Link href={`/s/${subdomain}/checkout?type=course&id=${id}`}
                className="bg-blue-600 text-white px-7 py-3 rounded-xl font-semibold hover:bg-blue-700 transition-colors shadow-lg shadow-blue-600/25">
                {course.price > 0 ? "לרכישה" : "הרשמה חינם"}
              </Link>
            </div>
          </div>

          {/* Main content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Description */}
            {course.description && (
              <div className="bg-white rounded-2xl border border-gray-100 p-6 sm:p-8 shadow-sm">
                <h2 className="text-xl font-bold text-gray-900 mb-4">על הקורס</h2>
                <p className="text-gray-600 whitespace-pre-line leading-relaxed">{course.description}</p>
              </div>
            )}

            {/* Curriculum */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6 sm:p-8 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900">תוכן הקורס</h2>
                <span className="text-sm text-gray-400">
                  {course.lessons.length} שיעורים
                  {totalMinutes > 0 && ` • ${durationText}`}
                </span>
              </div>
              <div className="space-y-2">
                {course.lessons.map((lesson, i) => {
                  const lessonContent = (
                    <>
                      <span className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${lesson.isFreePreview ? "bg-green-100 text-green-600" : "bg-blue-100 text-blue-600"}`}>
                        {i + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <span className="text-sm font-medium text-gray-900">{lesson.title}</span>
                        {lesson.description && (
                          <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">{lesson.description}</p>
                        )}
                      </div>
                      {lesson.durationMinutes && (
                        <span className="text-xs text-gray-400 flex-shrink-0">{lesson.durationMinutes} דק׳</span>
                      )}
                      {lesson.isFreePreview ? (
                        <span className="flex items-center gap-1 text-xs text-green-600 font-medium bg-green-100 px-2.5 py-1 rounded-full flex-shrink-0">
                          <Eye size={11} /> צפייה חופשית
                        </span>
                      ) : (
                        <Lock size={13} className="text-gray-300 flex-shrink-0" />
                      )}
                    </>
                  );

                  return lesson.isFreePreview ? (
                    <Link key={lesson.id} href={`/s/${subdomain}/learn/${id}?lesson=${lesson.id}`} className={`flex items-center gap-3.5 p-3.5 rounded-xl transition-colors bg-green-50/50 hover:bg-green-100/70 cursor-pointer`}>
                      {lessonContent}
                    </Link>
                  ) : (
                    <div key={lesson.id} className={`flex items-center gap-3.5 p-3.5 rounded-xl transition-colors bg-gray-50 opacity-60`}>
                      {lessonContent}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Desktop Sidebar */}
          <div className="hidden lg:block">
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm sticky top-20">
              {course.imageUrl && (
                <img src={course.imageUrl} alt={course.title} className="w-full rounded-xl mb-5 aspect-video object-cover" />
              )}
              <div className="text-center mb-5">
                <span className="text-4xl font-bold text-gray-900">
                  {course.price > 0 ? `₪${course.price}` : <span className="text-green-600">חינם</span>}
                </span>
              </div>
              <Link href={`/s/${subdomain}/checkout?type=course&id=${id}`}
                className="block w-full bg-blue-600 text-white text-center py-3.5 rounded-xl font-semibold hover:bg-blue-700 transition-colors shadow-lg shadow-blue-600/25 mb-4">
                {course.price > 0 ? "לרכישה" : "הרשמה חינם"}
              </Link>

              <div className="space-y-3 pt-4 border-t border-gray-100">
                <div className="flex items-center gap-2.5 text-sm text-gray-600">
                  <CheckCircle size={15} className="text-green-500 flex-shrink-0" />
                  <span>גישה מלאה לכל {course.lessons.length} השיעורים</span>
                </div>
                {totalMinutes > 0 && (
                  <div className="flex items-center gap-2.5 text-sm text-gray-600">
                    <CheckCircle size={15} className="text-green-500 flex-shrink-0" />
                    <span>{durationText} של תוכן</span>
                  </div>
                )}
                <div className="flex items-center gap-2.5 text-sm text-gray-600">
                  <CheckCircle size={15} className="text-green-500 flex-shrink-0" />
                  <span>גישה ללא הגבלת זמן</span>
                </div>
                <div className="flex items-center gap-2.5 text-sm text-gray-600">
                  <CheckCircle size={15} className="text-green-500 flex-shrink-0" />
                  <span>צפייה בכל מכשיר</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
